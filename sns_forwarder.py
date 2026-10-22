import json
import os
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "sns_state.json"

# 要追蹤嘅 X 帳號
X_TARGETS = [
    "matsumoto_momo_",
    "endo_rino_",
    "suzuno_mio",
    "RainTree_RT",
]

def load_state():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)

def send_to_tg(text):
    base_url = f"https://api.telegram.org/bot{TG_BOT_TOKEN}"
    try:
        res = requests.post(f"{base_url}/sendMessage", data={
            "chat_id": TG_CHAT_ID,
            "text": text,
            "disable_web_page_preview": False
        }, timeout=30)
        print(f"📨 Telegram 發送狀態: {res.status_code}")
    except Exception as e:
        print(f"❌ 發送 TG 失敗: {e}")

def main():
    state = load_state()
    
    for username in X_TARGETS:
        try:
            print(f"--> 正在檢查 @{username} ...")
            api_url = f"https://r.jina.ai/https://x.com/{username}"
            headers = {"Accept": "application/json"}
            res = requests.get(api_url, headers=headers, timeout=20)
            
            if res.status_code != 200:
                print(f"⚠️ 無法讀取 @{username} (狀態碼: {res.status_code})")
                continue

            data = res.json()
            content = data.get("data", {}).get("content", "")
            
            if not content:
                print(f"➖ @{username} 暫無內容")
                continue

            current_signature = content[:150]
            last_signature = state.get(username)

            if not last_signature:
                state[username] = current_signature
                print(f"✅ @{username} 首次初始化成功")
                # 順便發送一條提示畀自己知呢個帳號已經啟動監控
                send_to_tg(f"🟢 【SNS Bot】成功開始監控 @{username} 嘅最新動態！")
                continue

            if current_signature == last_signature:
                print(f"➖ @{username} 暫無新動態")
                continue

            # 發現有新動態
            tweet_url = f"https://x.com/{username}"
            text = f"🐦 【@{username} X 最新動態更新】\n\n{content[:400]}...\n\n🔗 點擊查看主頁：{tweet_url}"
            send_to_tg(text)
            print(f"📨 已成功推送 @{username} 的更新！")
            
            state[username] = current_signature

        except Exception as e:
            print(f"❌ 處理 @{username} 發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
