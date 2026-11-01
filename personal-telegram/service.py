"""Private Telegram personal-account publisher. Run login.py first."""
import os
import secrets
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from telethon import TelegramClient
from telethon.errors import FloodWaitError, RPCError

client = TelegramClient(os.environ.get('TELEGRAM_SESSION_PATH', './private/account'), int(os.environ['TELEGRAM_API_ID']), os.environ['TELEGRAM_API_HASH'])
token = os.environ['PERSONAL_SERVICE_TOKEN']
if len(token) < 32:
    raise RuntimeError('PERSONAL_SERVICE_TOKEN must contain at least 32 characters')

@asynccontextmanager
async def lifespan(app):
    await client.connect()
    if not await client.is_user_authorized():
        raise RuntimeError('Run login.py to connect your Telegram account first')
    yield
    await client.disconnect()

app = FastAPI(lifespan=lifespan)

class Publish(BaseModel):
    target: str = Field(min_length=1, max_length=200)
    text: str = Field(min_length=1, max_length=4096)

@app.post('/publish')
async def publish(body: Publish, authorization: str = Header(default='')):
    if not secrets.compare_digest(authorization, 'Bearer ' + token):
        raise HTTPException(401, 'Unauthorized')
    try:
        target = int(body.target) if body.target.lstrip('-').isdigit() else body.target
        entity = await client.get_entity(target)
        message = await client.send_message(entity, body.text, parse_mode=None)
        return {'ok': True, 'messageId': message.id}
    except FloodWaitError as error:
        raise HTTPException(429, f'Telegram requires waiting {error.seconds} seconds')
    except (RPCError, ValueError):
        raise HTTPException(400, 'Telegram could not publish. Check destination and account posting permission.')
