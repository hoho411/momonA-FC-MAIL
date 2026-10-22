import json
import os
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
IG_STATE_FILE = "ig_state.json"

# 🎯 整合晒你要求嘅全部 IG 帳號 (已對應 momona.1012 等正確 ID)
IG_TARGETS = [
    "momona.1012",
    "raintree_rt",
    "suzuno_mio",
    "endo_rino",
    "ayase_kotori_",
    "treee_itsuki",
]

def load_state():
    if os.path.exists(IG_STATE_FILE):
        with open(IG_STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def save_state(state):
    with open(IG_STATE_FILE, "w", encoding="utf-8") as f:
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
    
    for username in IG_TARGETS:
        try:
            print(f"--> 正在檢查 IG @{username} ...")
            api_url = f"https://r.jina.ai/https://www.instagram.com/{username}/"
            headers = {"Accept": "application/json"}
            res = requests.get(api_url, headers=headers, timeout=20)
            
            if res.status_code != 200:
                print(f"⚠️ 無法讀取 IG @{username} (狀態碼: {res.status_code})")
                continue

            data = res.json()
            content = data.get("data", {}).get("content", "")
            
            if not content:
                print(f"➖ IG @{username} 暫無內容")
                continue

            current_signature = content[:150]
            last_signature = state.get(username)

            if not last_signature:
                state[username] = current_signature
                print(f"✅ IG @{username} 首次初始化成功")
                continue

            if current_signature == last_signature:
                print(f"➖ IG @{username} 暫無新動態")
                continue

            # 發現有新貼文或限時動態特徵變動
            ig_url = f"https://www.instagram.com/{username}/"
            text = f"📸 【IG @{username} 最新動態/貼文更新】\n\n{content[:400]}...\n\n🔗 點擊查看主頁：{ig_url}"
            send_to_tg(text)
            print(f"📨 已成功推送 IG @{username} 的更新！")
            
            state[username] = current_signature

        except Exception as e:
            print(f"❌ 處理 IG @{username} 發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
