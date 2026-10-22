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
    
    # 使用穩定的 Nitter 公開 RSS 服務
    nitter_instances = [
        "https://nitter.privacydev.net",
        "https://nitter.poast.org",
        "https://nitter.lucabased.xyz"
    ]

    for username in X_TARGETS:
        success = False
        print(f"--> 正在檢查 @{username} ...")
        
        for instance in nitter_instances:
            try:
                rss_url = f"{instance}/{username}/rss"
                headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.-64; x64)"}
                res = requests.get(rss_url, headers=headers, timeout=15)
                
                if res.status_code == 200:
                    root = ET.fromstring(res.content)
                    items = root.findall(".//item")
                    if items is not None:
                        success = True
                        break
            except Exception:
                continue

        if not success:
            print(f"⚠️ 無法讀取 @{username} (所有節點連線失敗)")
            continue

        try:
            items = root.findall(".//item")
            if not items:
                print(f"➖ @{username} 暫無貼文")
                continue

            latest_item = items[0]
            link = latest_item.find("link").text
            # 將 nitter 連結自動轉回正常的 x.com 連結方便閱讀
            link = link.replace("nitter.privacydev.net", "x.com").replace("nitter.poast.org", "x.com").replace("nitter.lucabased.xyz", "x.com")

            last_link = state.get(username)

            if not last_link:
                state[username] = link
                print(f"✅ @{username} 首次初始化成功")
                continue

            new_items = []
            for item in items:
                i_link = item.find("link").text
                i_link = i_link.replace("nitter.privacydev.net", "x.com").replace("nitter.poast.org", "x.com").replace("nitter.lucabased.xyz", "x.com")
                if i_link == last_link:
                    break
                new_items.append((i_link, item))

            if not new_items:
                print(f"➖ @{username} 暫無新推文")
                continue

            for i_link, item in reversed(new_items):
                title = item.find("title").text if item.find("title") is not None else "有新動態"
                text = f"🐦 【@{username} X 更新】\n\n{title}\n\n🔗 {i_link}"
                send_to_tg(text)
                print(f"📨 已推送推文: {i_link}")
                state[username] = i_link

        except Exception as e:
            print(f"❌ 解析 @{username} RSS 時發生錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
