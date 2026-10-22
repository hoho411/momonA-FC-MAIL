import json
import os
import requests
from xml.etree import ElementTree as ET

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
        requests.post(f"{base_url}/sendMessage", data={
            "chat_id": TG_CHAT_ID,
            "text": text,
            "disable_web_page_preview": False
        }, timeout=30)
    except Exception as e:
        print(f"❌ 發送 TG 失敗: {e}")

def main():
    state = load_state()
    
    for username in X_TARGETS:
        try:
            print(f"--> 正在檢查 @{username} ...")
            # 使用公開穩定的 RSSHub 節點轉譯 X 动态
            rss_url = f"https://rsshub.app/twitter/user/{username}"
            headers = {"User-Agent": "Mozilla/5.0"}
            res = requests.get(rss_url, headers=headers, timeout=15)
            
            if res.status_code != 200:
                print(f"⚠️ 無法讀取 @{username} RSS (狀態碼: {res.status_code})")
                continue

            root = ET.fromstring(res.content)
            items = root.findall(".//item")
            if not items:
                continue

            # 取得最新的一則貼文 Link 或 Guid 作為識別
            latest_item = items[0]
            link = latest_item.find("link").text
            title = latest_item.find("title").text
            pub_date = latest_item.find("pubDate").text

            last_link = state.get(username)

            if not last_link:
                state[username] = link
                print(f"✅ @{username} 首次初始化成功")
                continue

            # 找出新貼文
            new_items = []
            for item in items:
                item_link = item.find("link").text
                if item_link == last_link:
                    break
                new_items.append(item)

            if not new_items:
                print(f"➖ @{username} 暫無新推文")
                continue

            # 由舊到新發送
            for item in reversed(new_items):
                i_link = item.find("link").text
                i_title = item.find("title").text
                
                text = f"🐦 【@{username} X 更新】\n\n{i_title}\n\n🔗 {i_link}"
                send_to_tg(text)
                print(f"📨 已推送推文: {i_link}")
                state[username] = i_link

        except Exception as e:
            print(f"❌ 處理 @{username} 發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
