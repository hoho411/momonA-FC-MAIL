import os
import re
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行 - 附圖下載版] ===")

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
    print(f"[Telegram Message]: {r.status_code}")

def send_telegram_photo(image_url, headers):
    try:
        # 下載 FC 的圖片（帶入原有的驗證 Header 以防圖片有防盜鏈）
        img_res = requests.get(image_url, headers=headers, timeout=30)
        if img_res.status_code == 200:
            photo_url = f"https://api.telegram.org/bot{TG_TOKEN}/sendPhoto"
            files = {"photo": ("photo.jpg", img_res.content)}
            data = {"chat_id": TG_CHAT_ID}
            r = requests.post(photo_url, data=data, files=files)
            print(f"[Telegram Photo Upload]: {r.status_code}")
        else:
            print(f"圖片下載失敗，狀態碼: {img_res.status_code}")
    except Exception as e:
        print(f"發送圖片時發生錯誤: {e}")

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
        print(f"❌ API 請求失敗，回應內容: {res.text}")
        return

    data = res.json()
    notification_id = data.get("notificationId")
    title = data.get("title", "無標題")
    body = clean_html(data.get("body01", ""))
    image_rel = data.get("image02", "")
    image_url = f"https://api.takanekofc.com/{image_rel}" if image_rel else ""

    print(f"--> 成功取得信件: ID={notification_id}, 標題={title}")

    last_id = ""
    if os.path.exists("last_id.txt"):
        with open("last_id.txt", "r") as f:
            last_id = f.read().strip()

    if notification_id != last_id:
        print("--> 發現新信件，呼叫 DeepL 翻譯中...")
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

        # 1. 先發送文字內容
        send_telegram_message("\n\n".join(msg_parts))
        print("--> Telegram 文字訊息已送出！")

        # 2. 若有附圖，下載並發送圖片
        if image_url:
            print(f"--> 偵測到附圖，下載發送中: {image_url}")
            send_telegram_photo(image_url, headers)

        with open("last_id.txt", "w") as f:
            f.write(notification_id)
    else:
        print("--> 該信件與記錄相符，略過發送。")

if __name__ == "__main__":
    check_momona_mail()
