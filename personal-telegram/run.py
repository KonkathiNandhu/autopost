"""Start the local service with a private persistent access token."""
import os
import secrets
from pathlib import Path
import uvicorn

os.chdir(Path(__file__).resolve().parent)
os.umask(0o077)
private = Path('private')
private.mkdir(mode=0o700, exist_ok=True)
token_path = private / 'service-token'
if not token_path.exists():
    token_path.write_text(secrets.token_urlsafe(48))
os.environ['PERSONAL_SERVICE_TOKEN'] = token_path.read_text().strip()
uvicorn.run('service:app', host='127.0.0.1', port=8788, access_log=False)
