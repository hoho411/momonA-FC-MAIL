import json
import os
import re
import time
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "social_state.json"

X_TARGETS = [
    "momonamatsumoto",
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

def send_to_tg(text, photo_url=None):
    base_url = f"https://api.telegram.org/bot{TG_BOT_TOKEN}"
    try:
        if photo_url:
            res = requests.post(f"{base_url}/sendPhoto", data={
                "chat_id": TG_CHAT_ID,
                "photo": photo_url,
                "caption": text[:1024]
            }, timeout=30)
            if res.status_code == 200:
                print("📸 Telegram 圖文發送成功！")
                return
            else:
                print(f"⚠️ 圖片發送失敗 ({res.status_code})，改為發送文字預覽...")

        res = requests.post(f"{base_url}/sendMessage", data={
            "chat_id": TG_CHAT_ID,
            "text": text,
            "disable_web_page_preview": False
        }, timeout=30)
        print(f"📨 Telegram 訊息發送狀態: {res.status_code}")
    except Exception as e:
        print(f"❌ 發送 TG 失敗: {e}")

def check_x(username, state):
    print(f"--> 正在檢查 X @{username} ...")
    
    # 技巧：用 r.jina.ai 代理去開 Twitter 嵌入版面，完美避開 GitHub IP 嘅 429 封鎖！
    target_url = f"https://r.jina.ai/https://syndication.twitter.com/srv/timeline-profile/screen-name/{username}"
    headers = {
        "Accept": "application/json",
        "X-Return-Format": "html"
    }
    
    res = requests.get(target_url, headers=headers, timeout=25)
    if res.status_code != 200:
        print(f"⚠️ 無法讀取 X @{username} (狀態碼: {res.status_code})")
        return

    html_content = res.json().get("data", {}).get("html", "") or res.text

    # 從 HTML 抽出 __NEXT_DATA__ JSON
    match = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', html_content, re.S)
    if not match:
        # 備用方案：直接喺返嚟嘅內容度搵 status/貼文ID
        ids = re.findall(r'/status/(\d{15,20})', html_content)
        if not ids:
            print(f"⚠️ X @{username} 暫時被擋或找不到貼文 ID，跳過")
            return
        tweet_id = max(ids) # 取最大（最新）嘅 Tweet ID
        full_text = "（請點擊下方連結查看最新貼文及圖片）"
        photo_url = None
    else:
        data = json.loads(match.group(1))
        entries = data.get("props", {}).get("pageProps", {}).get("timeline", {}).get("entries", [])
        
        latest_tweet = None
        for entry in entries:
            if entry.get("type") == "tweet":
                tweet_data = entry.get("content", {}).get("tweet", {})
                if tweet_data.get("id_str"):
                    latest_tweet = tweet_data
                    break

        if not latest_tweet:
            print(f"➖ X @{username} 搵唔到貼文")
            return

        tweet_id = latest_tweet.get("id_str")
        full_text = latest_tweet.get("full_text", "")
        
        photo_url = None
        media_list = latest_tweet.get("entities", {}).get("media", [])
        if media_list:
            photo_url = media_list[0].get("media_url_https")

    key = f"x_{username}"
    last_id = state.get(key)

    if not last_id:
        state[key] = tweet_id
        print(f"✅ X @{username} 首次初始化成功 (最新 Tweet ID: {tweet_id})")
        return

    if tweet_id == last_id:
        print(f"➖ X @{username} 暫無新貼文")
        return

    # 使用 fxtwitter 讓 Telegram 自動展開高清大圖 / 影片預覽
    fx_url = f"https://fxtwitter.com/{username}/status/{tweet_id}"
    msg = f"🐦 【X @{username} 最新貼文】\n\n{full_text}\n\n🔗 原文：{fx_url}"
    
    send_to_tg(msg, photo_url=photo_url)
    state[key] = tweet_id

def check_ig(username, state):
    print(f"--> 正在檢查 IG @{username} ...")
    
    # 多路備援鏡像站：邊個冇被擋就用邊個
    mirrors = [
        f"https://r.jina.ai/https://www.picuki.com/profile/{username}",
        f"https://r.jina.ai/https://greatfon.io/v/{username}",
        f"https://r.jina.ai/https://dumpor.io/v/{username}"
    ]
    
    shortcode = None
    photo_url = None

    for api_url in mirrors:
        try:
            res = requests.get(api_url, headers={"Accept": "application/json"}, timeout=20)
            if res.status_code != 200:
                continue
            content = res.json().get("data", {}).get("content", "")
            
            # 略過 Cloudflare 驗證頁
            if not content or "Just a moment" in content or "Verify you are human" in content:
                continue

            # 尋找貼文連結或圖片
            imgs = re.findall(r'!\[.*?\]\((https://[^\s)]+)\)', content)
            # 搵類似 /p/XXXX 或 /media/XXXX 嘅唯一識別碼
            codes = re.findall(r'/(?:p|media|post)/([A-Za-z0-9_-]{8,25})', content)
            
            if codes:
                shortcode = codes[0]
                photo_url = imgs[1] if len(imgs) > 1 else (imgs[0] if imgs else None)
                break
        except Exception:
            continue

    if not shortcode:
        print(f"➖ IG @{username} 所有鏡像暫時受阻，安全跳過（唔發垃圾訊息）")
        return

    key = f"ig_{username}"
    last_code = state.get(key)

    if not last_code:
        state[key] = shortcode
        print(f"✅ IG @{username} 首次初始化成功 (最新識別碼: {shortcode})")
        return

    if shortcode == last_code:
        print(f"➖ IG @{username} 暫無新貼文")
        return

    ig_url = f"https://www.instagram.com/{username}/"
    msg = f"📸 【IG @{username} 有新貼文更新！】\n\n🔗 點擊查看：{ig_url}"
    
    send_to_tg(msg, photo_url=photo_url)
    state[key] = shortcode

def main():
    state = load_state()
    
    for username in X_TARGETS:
        try:
            check_x(username, state)
            time.sleep(2) # 每個帳號之間停 2 秒，防止太快被封鎖
        except Exception as e:
            print(f"❌ 處理 X @{username} 錯誤: {e}")

    for username in IG_TARGETS:
        try:
            check_ig(username, state)
            time.sleep(2)
        except Exception as e:
            print(f"❌ 處理 IG @{username} 錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
