import os
import re
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [Momona FC Mail - 官方完整列表動態版] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_REFRESH_TOKEN = os.getenv("FC_REFRESH_TOKEN")
FC_AUTH_TOKEN = os.getenv("FC_AUTH_TOKEN")

REFRESH_URL = "https://api.takanekofc.com/auth/refresh"
LIST_API_URL = "https://api.takanekofc.com/auth/notifications?notificationType=message&offset=0&limit=50&orderType=2&readType=all"

try:
    translator = deepl.Translator(DEEPL_KEY)
except Exception as e:
    print(f"DeepL 初始化失敗: {e}")
    translator = None

def get_valid_access_token():
    if FC_REFRESH_TOKEN:
        print("--> 正在透過 Refresh Token 換取最新 Access Token...")
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Origin": "https://takanekofc.com",
            "Referer": "https://takanekofc.com/",
        }
        payload = {"refreshToken": FC_REFRESH_TOKEN.strip()}
        try:
            res = requests.post(REFRESH_URL, json=payload, headers=headers, timeout=15)
            if res.status_code == 200:
                data = res.json()
                new_token = data.get("accessToken")
                if new_token:
                    print("✅ 成功刷新並取得全新 Access Token！")
                    return new_token
            print(f"⚠️ Refresh Token 交換失敗 (狀態碼: {res.status_code})")
        except Exception as e:
            print(f"⚠️ 請求刷新 Token 時出錯: {e}")

    token = FC_AUTH_TOKEN.strip() if FC_AUTH_TOKEN else ""
    if token.startswith("Bearer "):
        token = token[7:].strip()
    return token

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
        for h in header_profiles:
            try:
                res = requests.get(target_url, headers=h, timeout=20)
                if res.status_code == 200 and len(res.content) > 500:
                    return res.content
            except Exception:
                pass
    return None

def send_telegram_photo(img_bytes, fallback_url=None):
    photo_url = f"https://api.telegram.org/bot{TG_TOKEN}/sendPhoto"
    if img_bytes:
        try:
            files = {"photo": ("momona.jpg", img_bytes, "image/jpeg")}
            data = {"chat_id": TG_CHAT_ID}
            r = requests.post(photo_url, data=data, files=files)
            print(f"[Telegram 圖片發送狀態碼]: {r.status_code}")
            if r.status_code == 200:
                return
        except Exception as e:
            print(f"❌ 圖片推送出錯: {e}")

    if fallback_url:
        try:
            payload = {"chat_id": TG_CHAT_ID, "photo": fallback_url}
            r = requests.post(photo_url, json=payload)
            print(f"[Telegram URL 直發狀態碼]: {r.status_code}")
        except Exception as e:
            print(f"❌ Telegram URL 直發失敗: {e}")

def clean_html(raw_html):
    if not raw_html:
        return ""
    formatted = raw_html.replace("</p>", "\n").replace("<br>", "\n").replace("<br/>", "\n")
    soup = BeautifulSoup(formatted, "html.parser")
    text = soup.get_text()
    text = text.replace("{{nickname}}", "").strip()
    return re.sub(r'\n{3,}', '\n\n', text)

def check_momona_mail():
    clean_token = get_valid_access_token()
    if not clean_token:
        print("❌ 錯誤: 無法取得任何有效的 Token")
        return

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "*/*",
        "Accept-Language": "ja,zh-HK;q=0.9,en;q=0.8",
        "Authorization": f"Bearer {clean_token}",
        "Origin": "https://takanekofc.com",
        "Referer": "https://takanekofc.com/",
    }

    print(f"--> 正在拉取通知信清單: {LIST_API_URL}")
    res = requests.get(LIST_API_URL, headers=headers)
    print(f"--> 清單 API 狀態碼: {res.status_code}")

    if res.status_code != 200:
        print(f"❌ 取得清單失敗: {res.text}")
        return

    list_data = res.json()
    items = []
    if isinstance(list_data, list):
        items = list_data
    elif isinstance(list_data, dict):
        items = list_data.get("notifications") or list_data.get("items") or list_data.get("data") or []

    if not items:
        print("⚠️ 未找到任何信件資料")
        return

    # 清單第一項為最新信件
    latest_item = items[0]
    reservation_id = latest_item.get("notificationReservationId") or latest_item.get("notificationId")
    item_title = latest_item.get("title", "無標題")

    print(f"--> 最新一封信件: 標題={item_title}, ReservationID={reservation_id}")

    # 取得信件完整詳情（內文與圖片）
    detail_url = f"https://api.takanekofc.com/auth/notifications/{reservation_id}"
    detail_res = requests.get(detail_url, headers=headers)
    if detail_res.status_code == 200:
        mail_data = detail_res.json()
    else:
        mail_data = latest_item

    notification_id = mail_data.get("notificationId") or reservation_id
    title = mail_data.get("title", item_title)
    raw_body = mail_data.get("body01", "")
    body = clean_html(raw_body)
    image_rel = mail_data.get("image02") or mail_data.get("image01") or ""

    last_id = ""
    if os.path.exists("last_id.txt"):
        with open("last_id.txt", "r") as f:
            last_id = f.read().strip()

    if notification_id != last_id:
        print(f"--> 偵測到新信件！ID={notification_id}, 標題={title}")
        print("--> 呼叫 DeepL 翻譯中...")
        trans_title = translate_with_deepl(title)
        trans_body = translate_with_deepl(body)

        web_link = f"https://takanekofc.com/notification/{reservation_id}"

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
            f"🔗 {web_link}"
        ]

        # 1. 發送文字
        send_telegram_message("\n\n".join(msg_parts))

        # 2. 發送圖片
        if image_rel:
            print(f"--> 發現附圖，下載發送中: {image_rel}")
            img_bytes = download_image(image_rel, clean_token)
            direct_url = f"https://takanekofc.com/{image_rel.lstrip('/')}"
            send_telegram_photo(img_bytes, fallback_url=direct_url)

        # 3. 記錄最新 ID 防止重複推送
        with open("last_id.txt", "w") as f:
            f.write(notification_id)
        print("--> last_id.txt 更新完成！")
    else:
        print(f"--> 最新信件 (ID: {notification_id}) 已發送過，略過。")

if __name__ == "__main__":
    check_momona_mail()
