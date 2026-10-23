import json
import os
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "sns_state.json"

X_TARGETS = [
    "matsumoto_momo_",
    "RainTree_RT",
    "suzuno_mio",
    "endo_rino",
    "ayase_kotori_",
    "treee_itsuki",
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
            print(f"--> 正在檢查 X @{username} ...")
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

            # 過濾掉個人主頁常見嘅固定欄位（例如 profile banner、追蹤人數等），只抽取貼文區塊
            lines = content.split("\n")
            tweet_lines = []
            capture = False
            for line in lines:
                # 當遇到貼文內容或年份字眼時開始捕捉
                if "posts" in line.lower() or "202" in line or "·" in line:
                    capture = True
                if capture:
                    # 濾走標頭嘅 banner 圖片標記
                    if "profile banner" not in line and "![Image" not in line:
                        tweet_lines.append(line)

            cleaned_content = "\n".join(tweet_lines).strip()
            if len(cleaned_content) < 20:
                cleaned_content = content[:300] # 如果過濾後太短，直接取前300字

            current_signature = cleaned_content[:150]
            last_signature = state.get(username)

            if not last_signature:
                state[username] = current_signature
                print(f"✅ X @{username} 首次初始化成功")
                continue

            if current_signature == last_signature:
                print(f"➖ X @{username} 暫無新動態")
                continue

            # 發現真正嘅新動態
            tweet_url = f"https://x.com/{username}"
            text = f"🐦 【@{username} X 最新動態更新】\n\n{cleaned_content[:400]}...\n\n🔗 點擊查看主頁：{tweet_url}"
            send_to_tg(text)
            print(f"📨 已成功推送 X @{username} 的更新！")
            
            state[username] = current_signature

        except Exception as e:
            print(f"❌ 處理 X @{username} 發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
