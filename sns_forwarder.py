import json
import os
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "sns_state.json"

X_TARGETS = [
    "matsumoto_momo_",
    "endo_rino_",
    "suzuno_mio",
    "RainTree_RT",
]

def send_to_tg(text):
    base_url = f"https://api.telegram.org/bot{TG_BOT_TOKEN}"
    requests.post(f"{base_url}/sendMessage", data={
        "chat_id": TG_CHAT_ID,
        "text": text,
        "disable_web_page_preview": False
    }, timeout=30)

def main():
    # 直接發送一條測試訊息，確保 TG 通道完全暢通！
    send_to_tg("🤖 【SNS Bot 啟動測試】\n\n系統連線正常，準備開始追蹤 Momona、Rino、Mio 與 Rain Tree 官方動態！")
    print("📨 測試訊息已發送至 Telegram")

if __name__ == "__main__":
    main()
