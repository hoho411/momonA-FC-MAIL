import os
import re
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行 - 圖片 403 修復版] ===")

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

def download_image_content(image_rel, bearer_token):
    # 嘗試兩種網域名稱：api 網域與主站網域
    clean_path = image_rel.lstrip('/')
    candidate_urls = [
        f"https://api.takanekofc.com/{clean_path}",
        f"https://takanekofc.com/{clean_path}"
    ]
    
    # 嘗試多種 Header 組合以繞過 403
    header_attempts = [
        # 模式 1: 偽裝瀏覽器直接訪問圖片（不帶 Token，只帶正常圖片請求頭）
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://takanekofc.com/",
            "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        },
        # 模式 2: 帶 Bearer Token
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Authorization": f"Bearer {bearer_token}",
            "Referer": "https://takanekofc.com/",
            "Accept": "*/*",
        },
        # 模式 3: 完全乾淨的請求（防反代頭干擾）
        {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        }
    ]

    for url in candidate_urls:
        print(f"--> 嘗試圖片網址: {url}")
        for idx, h in enumerate(header_attempts, 1):
            try:
                res = requests.get(url, headers=h, timeout=20)
                print(f"    [方案 {idx}] 狀態碼: {res.status_code}")
                if res.status_code == 200 and len(res.content) > 1000:
                    return res.content
            except Exception as e:
                print(f"    [方案 {idx}] 請求異常: {e}")
    return None

def send_telegram_photo(img_bytes):
    try:
        photo_url = f"https://api.telegram.org/bot{TG_TOKEN}/sendPhoto"
        files = {"photo": ("photo.jpg", img_bytes, "image/jpeg")}
        data = {"chat_id": TG_CHAT_ID}
        r = requests.post(photo_url, data=data, files=files)
        print(f"[Telegram 圖片發送狀態碼]: {r.status_code}")
        if r.status_code != 200:
            print(f"❌ Telegram 發圖回應: {r.text}")
    except Exception as e:
        print(f"❌ 發送圖片至 Telegram 時出錯: {e}")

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

    # 執行翻譯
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
        print(f"--> 開始多方案下載圖片: {image_rel}")
        img_bytes = download_image_content(image_rel, clean_token)
        if img_bytes:
            print("--> 圖片下載成功，傳送至 Telegram...")
            send_telegram_photo(img_bytes)
        else:
            print("❌ 所有圖片下載方案均失敗 (403/404)")
    else:
        print("--> 此封信件無附圖。")

    # 更新記錄
    with open("last_id.txt", "w") as f:
        f.write(notification_id)
    print("--> last_id.txt 已更新！")

if __name__ == "__main__":
    check_momona_mail()
