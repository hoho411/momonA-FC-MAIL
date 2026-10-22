import asyncio
import json
import os
import requests
from twikit import Client

# 讀取 GitHub Secrets 環境變數
TG_BOT_TOKEN = os.environ.get("TG_BOT_TOKEN")
TG_CHAT_ID = os.environ.get("TG_CHAT_ID")
X_AUTH_TOKEN = os.environ.get("X_AUTH_TOKEN")
X_CT0 = os.environ.get("X_CT0")

STATE_FILE = "sns_state.json"

# ==========================================
# 🎯 追蹤嘅 X 帳號清單 (唔使加 @)
# ==========================================
X_TARGETS = [
    "matsumoto_momo_",   # 松本ももな
    "endo_rino_",        # 遠藤莉乃 (請確認係咪呢個 ID)
    "suzuno_mio",        # 鈴野みお
    "RainTree_RT",       # Rain Tree 官方
]

def load_state():
    if os.path.exists(STATE_FILE):
        with open(STATE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}

def save_state(state):
    with open(STATE_FILE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)

def send_to_tg(text, photos=None, videos=None):
    photos = photos or []
    videos = videos or []
    base_url = f"https://api.telegram.org/bot{TG_BOT_TOKEN}"

    try:
        # 1. 純文字
        if not photos and not videos:
            requests.post(f"{base_url}/sendMessage", data={
                "chat_id": TG_CHAT_ID,
                "text": text,
                "disable_web_page_preview": False
            }, timeout=30)
            return

        # 2. 單張相片
        if len(photos) == 1 and not videos:
            requests.post(f"{base_url}/sendPhoto", data={
                "chat_id": TG_CHAT_ID,
                "photo": photos[0],
                "caption": text[:1024]
            }, timeout=30)
            return

        # 3. 單條影片
        if len(videos) == 1 and not photos:
            requests.post(f"{base_url}/sendVideo", data={
                "chat_id": TG_CHAT_ID,
                "video": videos[0],
                "caption": text[:1024]
            }, timeout=60)
            return

        # 4. 多圖或混合媒體
        media_group = []
        for url in photos:
            media_group.append({"type": "photo", "media": url})
        for url in videos:
            media_group.append({"type": "video", "media": url})

        media_group = media_group[:10]
        media_group[0]["caption"] = text[:1024]

        res = requests.post(f"{base_url}/sendMediaGroup", data={
            "chat_id": TG_CHAT_ID,
            "media": json.dumps(media_group)
        }, timeout=60)

        # 萬一原圖太大 TG 拒收，改用文字+原圖連結發送
        if res.status_code != 200:
            fallback_text = text + "\n\n📸 高清媒體連結：\n" + "\n".join(photos + videos)
            requests.post(f"{base_url}/sendMessage", data={"chat_id": TG_CHAT_ID, "text": fallback_text}, timeout=30)

    except Exception as e:
        print(f"❌ 發送 TG 時發生錯誤: {e}")

async def main():
    if not X_AUTH_TOKEN or not X_CT0:
        print("❌ 請先在 GitHub Secrets 設定 X_AUTH_TOKEN 同 X_CT0")
        return

    state = load_state()
    client = Client('ja')
    client.set_cookies({
        'auth_token': X_AUTH_TOKEN,
        'ct0': X_CT0
    })

    for screen_name in X_TARGETS:
        try:
            print(f"--> 正在檢查 @{screen_name} ...")
            user = await client.get_user_by_screen_name(screen_name)
            tweets = await user.get_tweets('Tweets', count=10)
            if not tweets:
                continue

            # 濾走置頂推文，並按 ID 由舊到新排列
            normal_tweets = [t for t in tweets if not getattr(t, 'is_pinned', False)]
            if not normal_tweets:
                normal_tweets = list(tweets)
            normal_tweets.sort(key=lambda x: int(x.id))

            last_id = state.get(screen_name)

            # 第一次跑：只記錄最新一條 Post ID，防止舊 Post 洗版
            if not last_id:
                state[screen_name] = normal_tweets[-1].id
                print(f"✅ @{screen_name} 首次初始化，已記錄最新 ID: {normal_tweets[-1].id}")
                continue

            new_tweets = [t for t in normal_tweets if int(t.id) > int(last_id)]
            if not new_tweets:
                print(f"➖ @{screen_name} 暫無新推文")
                continue

            for t in new_tweets:
                # 判斷係咪轉推 (Retweet)
                is_rt = getattr(t, 'retweeted_tweet', None) is not None
                prefix = f"🔁 【{user.name} 轉推】" if is_rt else f"🐦 【{user.name} X 更新】"
                target_tweet = t.retweeted_tweet if is_rt else t

                tweet_url = f"https://x.com/{screen_name}/status/{t.id}"
                text = f"{prefix}\n\n{target_tweet.text}\n\n🔗 {tweet_url}"

                photos, videos = [], []
                if getattr(target_tweet, 'media', None):
                    for m in target_tweet.media:
                        if m.type == 'photo':
                            photos.append(f"{m.media_url_https}?name=orig")
                        elif m.type in ['video', 'animated_gif']:
                            streams = getattr(m, 'streams', [])
                            mp4s = [s for s in streams if getattr(s, 'content_type', '') == 'video/mp4']
                            if mp4s:
                                best = max(mp4s, key=lambda x: getattr(x, 'bitrate', 0) or 0)
                                videos.append(best.url)

                send_to_tg(text, photos, videos)
                print(f"📨 已推送 @{screen_name} 的推文: {t.id}")
                state[screen_name] = t.id

            # 每個帳號之間停 2 秒，避免請求太快被 X 限制
            await asyncio.sleep(2)

        except Exception as e:
            print(f"❌ 抓取 @{screen_name} 失敗: {e}")

    save_state(state)

if __name__ == "__main__":
    asyncio.run(main())
