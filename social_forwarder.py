import json
import os
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "social_state.json"

# ==========================================
# 🎯 整合晒 X 同 IG 嘅所有追蹤目標
# ==========================================
X_TARGETS = [
    "matsumoto_momo_",
    "RainTree_RT",
    "suzuno_mio",
    "endo_rino_",
]

IG_TARGETS = [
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
    
    # 1. 檢查 X (Twitter) 帳號
    for username in X_TARGETS:
        try:
            print(f"--> 正在檢查 X @{username} ...")
            api_url = f"https://r.jina.ai/https://x.com/{username}"
            headers = {"Accept": "application/json"}
            res = requests.get(api_url, headers=headers, timeout=20)
            
            if res.status_code != 200:
                print(f"⚠️ 無法讀取 X @{username} (狀態碼: {res.status_code})")
                continue

            data = res.json()
            content = data.get("data", {}).get("content", "")
            
            if not content:
                continue

            #強力過濾 X 介面雜訊
            lines = content.split("\n")
            cleaned_lines = []
            skip_keywords = [
                "log in", "sign up", "onboarding", "posts", "followers", 
                "following", "profile", "![image", "[image", "cookie", "privacy", "X - The Everything App"
            ]
            
            for line in lines:
                line_lower = line.lower()
                if any(kw in line_lower for kw in skip_keywords):
                    continue
                if line.strip().isdigit() or len(line.strip()) <= 1:
                    continue
                cleaned_lines.append(line)

            cleaned_content = "\n".join(cleaned_lines).strip()
            if not cleaned_content or len(cleaned_content) < 10:
                cleaned_content = "（X 有新動態更新）"

            key = f"x_{username}"
            current_signature = cleaned_content[:150]
            last_signature = state.get(key)

            if not last_signature:
                state[key] = current_signature
                print(f"✅ X @{username} 首次初始化成功")
                continue

            if current_signature == last_signature:
                print(f"➖ X @{username} 暫無新動態")
                continue

            tweet_url = f"https://x.com/{username}"
            text = f"🐦 【X @{username} 最新動態】\n\n{cleaned_content[:400]}\n\n🔗 點擊查看主頁：{tweet_url}"
            send_to_tg(text)
            print(f"📨 已成功推送 X @{username} 的更新！")
            
            state[key] = current_signature

        except Exception as e:
            print(f"❌ 處理 X @{username} 發生錯誤: {e}")

    # 2. 檢查 IG 帳號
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
                continue

            key = f"ig_{username}"
            current_signature = content[:150]
            last_signature = state.get(key)

            if not last_signature:
                state[key] = current_signature
                print(f"✅ IG @{username} 首次初始化成功")
                continue

            if current_signature == last_signature:
                print(f"➖ IG @{username} 暫無新動態")
                continue

            ig_url = f"https://www.instagram.com/{username}/"
            text = f"📸 【IG @{username} 最新動態/貼文】\n\n{content[:400]}...\n\n🔗 點擊查看主頁：{ig_url}"
            send_to_tg(text)
            print(f"📨 已成功推送 IG @{username} 的更新！")
            
            state[key] = current_signature

        except Exception as e:
            print(f"❌ 處理 IG @{username} 發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
