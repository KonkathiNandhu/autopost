FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TELEGRAM_CONFIG_PATH=/data/credentials.json \
    TELEGRAM_SESSION_PATH=/data/account

WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY service.py run.py ./

RUN mkdir -p /data && chmod 700 /data
EXPOSE 8788
CMD ["uvicorn", "service:app", "--host", "0.0.0.0", "--port", "8788", "--proxy-headers"]
