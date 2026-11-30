# Personal Telegram publisher

This service publishes through your own authorized Telegram account using MTProto. It requires a persistent Python host; it does not run inside static Hostinger hosting or a Cloudflare Worker.

## Recommended deployment

Run the included Docker image on an always-on Ubuntu VM (Oracle Cloud Always Free is suitable). Keep `./private` on a persistent disk; it contains the Telegram session and must never be committed.

```bash
cp .env.example .env
# set PERSONAL_SERVICE_TOKEN to a random value of at least 32 characters
docker compose -f docker-compose.example.yml up -d --build
```

Put the service behind HTTPS (for example, Caddy or an HTTPS reverse proxy), then set the dashboard's `PERSONAL_TELEGRAM_URL` and `PERSONAL_SERVICE_TOKEN` to the same service URL/token.

1. Obtain TELEGRAM_API_ID and TELEGRAM_API_HASH from https://my.telegram.org/apps.
2. Install requirements.txt in a virtual environment.
3. Set those two environment variables, TELEGRAM_SESSION_PATH to a private persistent directory, and PERSONAL_SERVICE_TOKEN to a random secret of at least 32 characters.
4. Run `python login.py` on your host and enter your phone, Telegram login code, and two-step password there. Never put these in chat or source control.
5. Run `uvicorn service:app --host 127.0.0.1 --port 8000` behind an HTTPS reverse proxy.
6. Configure PERSONAL_TELEGRAM_URL (HTTPS origin) and PERSONAL_SERVICE_TOKEN as Site secrets, and TELEGRAM_PUBLISH_MODE=personal. Redeploy the Site to apply them.

The current app still stores campaign records in the browser; unattended scheduling needs durable server records and a scheduler. This service enables immediate publishing only. Telegram account permissions still apply; ordinary channel membership does not grant posting rights.
