import os
import re
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行 - 圖片 403 終極修復版] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_AUTH_TOKEN = os.getenv("FC_AUTH_TOKEN")

API_URL = "https://api.takanekofc.com/auth/notifications/AcWv_RRroYL5AmEZibuVm"

try:
    translator = deepl.Translator(DEEPL_KEY)
except Exception as e:
    print(f"DeepL 初始化失敗: {e}")
    translator = None

def translate_with_deepl(text):
    if not text.strip() or not translator:
        return ""
    try:
        result = translator.translate_text(text, target_lang="ZH-HANT")
        return result.text
    except Exception as e:
        print(f"翻譯失敗: {e}")
        return text

def send_telegram_message(message):
    url = f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage"
    payload = {
        "chat_id": TG_CHAT_ID,
        "text": message[:4000],
    }
    r = requests.post(url, json=payload)
    print(f"[Telegram 文字發送狀態碼]: {r.status_code}")

def download_image(image_rel, bearer_token):
    path = image_rel.lstrip('/')
    candidate_urls = [
        f"https://api.takanekofc.com/{path}",
        f"https://takanekofc.com/{path}",
        f"https://takanekofc.com/api/{path}",
    ]

    header_profiles = [
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Authorization": f"Bearer {bearer_token}",
            "Referer": "https://takanekofc.com/",
            "Origin": "https://takanekofc.com",
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        },
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Referer": "https://takanekofc.com/",
            "Accept": "*/*",
        },
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        }
    ]

    for target_url in candidate_urls:
        print(f"--> 嘗試請求圖片網址: {target_url}")
        for idx, h in enumerate(header_profiles, 1):
            try:
                res = requests.get(target_url, headers=h, timeout=20)
                print(f"    [組合 {idx}] 狀態碼: {res.status_code}")
                if res.status_code == 200 and len(res.content) > 500:
                    print(f"    --> 成功抓取圖片！大小: {len(res.content)} bytes")
                    return res.content
            except Exception as e:
                print(f"    [組合 {idx}] 連線異常: {e}")
    return None

def send_telegram_photo(img_bytes, fallback_url=None):
    photo_url = f"https://api.telegram.org/bot{TG_TOKEN}/sendPhoto"
    if img_bytes:
        try:
            files = {"photo": ("momona.jpg", img_bytes, "image/jpeg")}
            data = {"chat_id": TG_CHAT_ID}
            r = requests.post(photo_url, data=data, files=files)
            print(f"[Telegram 圖片二進位推送狀態碼]: {r.status_code}")
            if r.status_code == 200:
                return
            print(f"❌ Telegram 推送失敗: {r.text}")
        except Exception as e:
            print(f"❌ 本地推送出錯: {e}")

    # 若二進位失敗或無法取得，嘗試直接送 URL 讓 Telegram 伺服器自抓
    if fallback_url:
        print(f"--> 嘗試由 Telegram 伺服器直接拉取: {fallback_url}")
        try:
            payload = {"chat_id": TG_CHAT_ID, "photo": fallback_url}
            r = requests.post(photo_url, json=payload)
            print(f"[Telegram URL 直拉狀態碼]: {r.status_code}")
        except Exception as e:
            print(f"❌ Telegram URL 拉取出錯: {e}")

def clean_html(raw_html):
    if not raw_html:
        return ""
    formatted = raw_html.replace("</p>", "\n").replace("<br>", "\n").replace("<br/>", "\n")
    soup = BeautifulSoup(formatted, "html.parser")
    text = soup.get_text()
    text = text.replace("{{nickname}}", "").strip()
    return re.sub(r'\n{3,}', '\n\n', text)

def check_momona_mail():
    if not FC_AUTH_TOKEN:
        print("❌ 錯誤: 未找到 FC_AUTH_TOKEN Secrets")
        return

    clean_token = FC_AUTH_TOKEN.strip()
    if clean_token.startswith("Bearer "):
        clean_token = clean_token[7:].strip()

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "*/*",
        "Accept-Language": "ja,zh-HK;q=0.9,en;q=0.8",
        "Authorization": f"Bearer {clean_token}",
        "Origin": "https://takanekofc.com",
        "Referer": "https://takanekofc.com/",
    }

    print(f"--> 正在請求 API: {API_URL}")
    res = requests.get(API_URL, headers=headers)
    print(f"--> API 狀態碼: {res.status_code}")

    if res.status_code != 200:
        print(f"❌ API 請求失敗: {res.text}")
        return

    data = res.json()
    notification_id = data.get("notificationId")
    title = data.get("title", "無標題")
    raw_body = data.get("body01", "")
    body = clean_html(raw_body)
    image_rel = data.get("image02", "")

    print(f"--> 成功取得信件: ID={notification_id}, 標題={title}")

    print("--> 呼叫 DeepL 翻譯中...")
    trans_title = translate_with_deepl(title)
    trans_body = translate_with_deepl(body)

    msg_parts = [
        "🌸 Momona FC Mail 🌸",
        f"標題：{title} ({trans_title})",
        "---------------------------",
        "💌 [原文]",
        body,
        "---------------------------",
        "✨ [繁中翻譯]",
        trans_body,
        "---------------------------",
        "🔗 https://takanekofc.com/notification/AcWv_RRroYL5AmEZibuVm"
    ]

    # 1. 發送文字
    send_telegram_message("\n\n".join(msg_parts))

    # 2. 下載並發送圖片
    if image_rel:
        print(f"--> 偵測到附圖欄位: {image_rel}")
        img_bytes = download_image(image_rel, clean_token)
        direct_url = f"https://takanekofc.com/{image_rel.lstrip('/')}"
        send_telegram_photo(img_bytes, fallback_url=direct_url)
    else:
        print("--> 此封信件無附圖。")

    with open("last_id.txt", "w") as f:
        f.write(notification_id)
    print("--> last_id.txt 已更新！")

if __name__ == "__main__":
    check_momona_mail()
