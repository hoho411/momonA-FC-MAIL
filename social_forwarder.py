import json
import os
import re
import requests

TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
STATE_FILE = "social_state.json"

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

def send_to_tg(text, photo_url=None):
    base_url = f"https://api.telegram.org/bot{TG_BOT_TOKEN}"
    try:
        # 如果抓到圖片，直接用 sendPhoto 發送有圖有字嘅訊息！
        if photo_url:
            res = requests.post(f"{base_url}/sendPhoto", data={
                "chat_id": TG_CHAT_ID,
                "photo": photo_url,
                "caption": text[:1024] # TG 圖片說明上限 1024 字
            }, timeout=30)
            if res.status_code == 200:
                print("📸 Telegram 圖文發送成功！")
                return
            else:
                print(f"⚠️ 圖片發送失敗 ({res.status_code})，改為發送純文字預覽...")

        # 如果冇圖（或者係純文字貼文），發送文字 + 強制開啟預覽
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
    # 使用 Twitter 官方嵌入元件通道 (Syndication API)，免登入直接拎最新 Timeline！
    url = f"https://syndication.twitter.com/srv/timeline-profile/screen-name/{username}"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    }
    res = requests.get(url, headers=headers, timeout=20)
    if res.status_code != 200:
        print(f"⚠️ 無法讀取 X @{username} (狀態碼: {res.status_code})")
        return

    # 從網頁入面精準抽出 __NEXT_DATA__ 嘅貼文 JSON 資料庫
    match = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', res.text)
    if not match:
        print(f"⚠️ 找不到 @{username} 的貼文數據")
        return

    data = json.loads(match.group(1))
    entries = data.get("props", {}).get("pageProps", {}).get("timeline", {}).get("entries", [])
    
    # 搵出最新嘅一條 Tweet（跳過置頂舊 Post，或者直接取第一條真實 Tweet）
    latest_tweet = None
    for entry in entries:
        if entry.get("type") == "tweet":
            tweet_data = entry.get("content", {}).get("tweet", {})
            # 確保有貼文 ID
            if tweet_data.get("id_str"):
                latest_tweet = tweet_data
                break

    if not latest_tweet:
        print(f"➖ X @{username} 搵唔到貼文")
        return

    tweet_id = latest_tweet.get("id_str")
    full_text = latest_tweet.get("full_text", "")
    
    # 嘗試抽出第一張高清相片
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

    # 用 fxtwitter 網址，就算係影片喺 Telegram 都可以直接播放預覽！
    fx_url = f"https://fxtwitter.com/{username}/status/{tweet_id}"
    msg = f"🐦 【X @{username} 最新貼文】\n\n{full_text}\n\n🔗 原文：{fx_url}"
    
    send_to_tg(msg, photo_url=photo_url)
    state[key] = tweet_id

def check_ig(username, state):
    print(f"--> 正在檢查 IG @{username} ...")
    # 改用 Imginn 免登入鏡像通道透過 Jina 抓取最新一則貼文，避開 IG 官方 Login Wall
    api_url = f"https://r.jina.ai/https://imginn.com/{username}/"
    headers = {
        "Accept": "application/json",
        "X-Return-Format": "markdown"
    }
    res = requests.get(api_url, headers=headers, timeout=25)
    if res.status_code != 200:
        print(f"⚠️ IG 鏡像暫時無法連線 ({res.status_code})，跳過")
        return

    data = res.json().get("data", {})
    content = data.get("content", "")

    # 安全閥：如果抓返嚟嘅係登入牆或者 Cloudflare 驗證，立即停止，唔好亂 send 垃圾去 TG！
    bad_signs = ["Log into Instagram", "Just a moment...", "Verify you are human", "Access Denied", "403 Forbidden"]
    if not content or any(bad in content for bad in bad_signs):
        print(f"⚠️ IG @{username} 被防爬蟲攔截，今次跳過（唔會發送垃圾訊息）")
        return

    # 喺內容入面尋找第一張貼文圖片 ![...](https://...) 同埋貼文連結 /p/xxxxx/
    post_match = re.search(r'/p/([A-Za-z0-9_-]+)/', content)
    img_matches = re.findall(r'!\[.*?\]\((https://[^\s)]+)\)', content)

    if not post_match:
        print(f"➖ IG @{username} 未能解析出貼文 ID，跳過")
        return

    shortcode = post_match.group(1)
    # 過濾掉頭像 (通常第一張係頭像，第二張開始係貼文圖)
    photo_url = img_matches[1] if len(img_matches) > 1 else (img_matches[0] if img_matches else None)

    key = f"ig_{username}"
    last_code = state.get(key)

    if not last_code:
        state[key] = shortcode
        print(f"✅ IG @{username} 首次初始化成功 (最新 Post: {shortcode})")
        return

    if shortcode == last_code:
        print(f"➖ IG @{username} 暫無新貼文")
        return

    # 用 ddinstagram 網址，令 Telegram 自動展開 IG 圖片/Reels 預覽！
    ig_url = f"https://www.ddinstagram.com/p/{shortcode}/"
    msg = f"📸 【IG @{username} 最新貼文】\n\n🔗 點擊查看貼文：{ig_url}"
    
    send_to_tg(msg, photo_url=photo_url)
    state[key] = shortcode

def main():
    state = load_state()
    
    for username in X_TARGETS:
        try:
            check_x(username, state)
        except Exception as e:
            print(f"❌ 處理 X @{username} 錯誤: {e}")

    for username in IG_TARGETS:
        try:
            check_ig(username, state)
        except Exception as e:
            print(f"❌ 處理 IG @{username} 錯誤: {e}")

    save_state(state)

if __name__ == "__main__":
    main()
