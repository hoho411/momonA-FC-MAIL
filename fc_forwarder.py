import os
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_EMAIL = os.getenv("FC_USER")
FC_PASSWORD = os.getenv("FC_PASS")

print(f"環境變數: TG_TOKEN={'OK' if TG_TOKEN else 'MISSING'}, DEEPL={'OK' if DEEPL_KEY else 'MISSING'}, FC_USER={'OK' if FC_EMAIL else 'MISSING'}")

def test_telegram_connection():
    url = f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage"
    payload = {
        "chat_id": TG_CHAT_ID,
        "text": "🤖 Momona FC Bot 連線測試成功！",
    }
    r = requests.post(url, json=payload)
    print(f"[Telegram 測試回應]: {r.status_code} {r.text}")

test_telegram_connection()
