import os
import re
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行 - 完整除錯與全欄位圖片支援版] ===")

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

def send_telegram_photo(image_url, headers):
    try:
        print(f"--> 下載圖片中: {image_url}")
        img_res = requests.get(image_url, headers=headers, timeout=30)
        print(f"--> 圖片下載狀態碼: {img_res.status_code}")
        if img_res.status_code == 200:
            photo_url = f"https://api.telegram.org/bot{TG_TOKEN}/sendPhoto"
            files = {"photo": ("photo.jpg", img_res.content)}
            data = {"chat_id": TG_CHAT_ID}
            r = requests.post(photo_url, data=data, files=files)
            print(f"[Telegram 圖片發送狀態碼]: {r.status_code}")
            if r.status_code != 200:
                print(f"❌ Telegram 發圖失敗回應: {r.text}")
        else:
            print(f"❌ 圖片下載失敗，狀態碼: {img_res.status_code}")
    except Exception as e:
        print(f"❌ 發送圖片時發生錯誤: {e}")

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

    print(f"--> 成功取得信件: ID={notification_id}, 標題={title}")

    # 印出 API 回傳的所有欄位名稱，方便排查圖片到底是哪個 Key
    print("--> [DEBUG] API 回傳包含的所有鍵值:", list(data.keys()))

    # 1. 先從 JSON 頂層各個常見欄位找圖片
    image_rel = (
        data.get("image01") 
        or data.get("image02") 
        or data.get("image") 
        or data.get("imageUrl") 
        or data.get("thumbnail")
        or ""
    )

    # 2. 如果頂層欄位沒有，檢查信件 HTML 內容裡面是否有 <img> 標籤
    if not image_rel and "<img" in raw_body:
        soup = BeautifulSoup(raw_body, "html.parser")
        img_tag = soup.find("img")
        if img_tag and img_tag.get("src"):
            image_rel = img_tag["src"]
            print(f"--> [DEBUG] 從內文 HTML 找到圖片標籤: {image_rel}")

    # 組合完整圖片網址
    image_url = ""
    if image_rel:
        if image_rel.startswith("http"):
            image_url = image_rel
        else:
            image_url = f"https://api.takanekofc.com/{image_rel.lstrip('/')}"

    print(f"--> [DEBUG] 最終解析出的圖片網址: {image_url}")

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

    # 1. 發送文字到 Telegram
    send_telegram_message("\n\n".join(msg_parts))

    # 2. 如果有找到圖片，下載並發送到 Telegram
    if image_url:
        print(f"--> 準備發送圖片: {image_url}")
        send_telegram_photo(image_url, headers)
    else:
        print("--> 此封信件無附圖。")

    # 更新記錄
    with open("last_id.txt", "w") as f:
        f.write(notification_id)
    print("--> last_id.txt 已更新！")

if __name__ == "__main__":
    check_momona_mail()
