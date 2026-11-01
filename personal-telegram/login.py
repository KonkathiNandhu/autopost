"""Interactive login; codes and passwords stay in your terminal."""
import os
from pathlib import Path
from telethon.sync import TelegramClient

session = os.environ.get('TELEGRAM_SESSION_PATH', './private/account')
Path(session).parent.mkdir(parents=True, exist_ok=True, mode=0o700)
with TelegramClient(session, int(os.environ['TELEGRAM_API_ID']), os.environ['TELEGRAM_API_HASH']) as client:
    print('Connected personal Telegram account:', client.get_me().id)
os.chmod(session + '.session', 0o600)
