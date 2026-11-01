"""Private Telegram personal-account publisher. Run login.py first."""
import os
import secrets
import json
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from telethon import TelegramClient
from telethon.errors import FloodWaitError, RPCError, SessionPasswordNeededError

pending_login = None

client = None
config_path = Path(os.environ.get('TELEGRAM_CONFIG_PATH', './private/credentials.json'))
token = os.environ['PERSONAL_SERVICE_TOKEN']
if len(token) < 32:
    raise RuntimeError('PERSONAL_SERVICE_TOKEN must contain at least 32 characters')

@asynccontextmanager
async def lifespan(app):
    global client
    if config_path.exists():
        config = json.loads(config_path.read_text())
        client = TelegramClient(os.environ.get('TELEGRAM_SESSION_PATH', './private/account'), config['api_id'], config['api_hash'])
        await client.connect()
    yield
    if client:
        await client.disconnect()

app = FastAPI(lifespan=lifespan)

def authorize(authorization):
    if not secrets.compare_digest(authorization, 'Bearer ' + token):
        raise HTTPException(401, 'Unauthorized')

class Credentials(BaseModel):
    api_id: int = Field(gt=0)
    api_hash: str = Field(pattern=r'^[a-fA-F0-9]{32}$')

@app.get('/status')
async def status(authorization: str = Header(default='')):
    authorize(authorization)
    connected = bool(client and await client.is_user_authorized())
    account = None
    if connected:
        me = await client.get_me()
        account = {'id': me.id, 'username': me.username, 'firstName': me.first_name, 'lastName': me.last_name, 'phone': me.phone[-4:] if me.phone else None}
    return {'ready': True, 'connected': connected, 'configured': config_path.exists(), 'account': account, 'message': 'Account connected.' if connected else 'Save application credentials, then complete account login on the service host.'}

@app.post('/configure')
async def configure(body: Credentials, authorization: str = Header(default='')):
    authorize(authorization)
    global client
    if config_path.exists():
        raise HTTPException(409, 'Application credentials already configured. Change them on the service host.')
    config_path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    descriptor = os.open(str(config_path), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, 'w') as output:
        json.dump(body.model_dump(), output)
    client = TelegramClient(os.environ.get('TELEGRAM_SESSION_PATH', './private/account'), body.api_id, body.api_hash)
    await client.connect()
    return {'ok': True}

class Login(BaseModel):
    phone: str = Field(default='', max_length=30)
    code: str = Field(default='', max_length=20)
    password: str = Field(default='', max_length=256)

@app.post('/login')
async def login(body: Login, authorization: str = Header(default='')):
    authorize(authorization)
    global pending_login
    if not client:
        raise HTTPException(409, 'Save API credentials first.')
    try:
        if body.password:
            await client.sign_in(password=body.password)
            pending_login = None
            return {'ok': True, 'step': 'connected'}
        if body.code:
            if not pending_login:
                raise HTTPException(409, 'Request a new code first.')
            await client.sign_in(phone=pending_login[0], code=body.code, phone_code_hash=pending_login[1])
            pending_login = None
            return {'ok': True, 'step': 'connected'}
        if await client.is_user_authorized():
            return {'ok': True, 'step': 'connected'}
        if not body.phone.startswith('+'):
            raise HTTPException(400, 'Use your full phone number including country code.')
        sent = await client.send_code_request(body.phone)
        pending_login = (body.phone, sent.phone_code_hash)
        return {'ok': True, 'step': 'code'}
    except SessionPasswordNeededError:
        return {'ok': True, 'step': 'password'}
    except FloodWaitError as error:
        raise HTTPException(429, f'Try again in {error.seconds} seconds.')
    except RPCError:
        raise HTTPException(400, 'Telegram could not complete login. Check the details and retry.')

class Publish(BaseModel):
    target: str = Field(min_length=1, max_length=200)
    text: str = Field(min_length=1, max_length=4096)

@app.post('/publish')
async def publish(body: Publish, authorization: str = Header(default='')):
    if not secrets.compare_digest(authorization, 'Bearer ' + token):
        raise HTTPException(401, 'Unauthorized')
    try:
        if not client or not await client.is_user_authorized():
            raise HTTPException(409, 'Connect your personal account before publishing.')
        target = int(body.target) if body.target.lstrip('-').isdigit() else body.target
        entity = await client.get_entity(target)
        message = await client.send_message(entity, body.text, parse_mode=None)
        return {'ok': True, 'messageId': message.id}
    except FloodWaitError as error:
        raise HTTPException(429, f'Telegram requires waiting {error.seconds} seconds')
    except (RPCError, ValueError):
        raise HTTPException(400, 'Telegram could not publish. Check destination and account posting permission.')
