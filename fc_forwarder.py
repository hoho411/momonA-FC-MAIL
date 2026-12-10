import os
import re
import sys
import time
import requests
from bs4 import BeautifulSoup
from google import genai
from google.genai import types

print("=== [Momona FC Mail - 官方完整列表動態版] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
FC_USER = os.getenv("FC_USER")
FC_PASS = os.getenv("FC_PASS")
FC_REFRESH_TOKEN = os.getenv("FC_REFRESH_TOKEN")
FC_AUTH_TOKEN = os.getenv("FC_AUTH_TOKEN")

REFRESH_URL = "https://api.takanekofc.com/auth/refresh"
SIGNIN_URL = "https://api.takanekofc.com/auth/signin"
LIST_API_URL = "https://api.takanekofc.com/auth/notifications?notificationType=message&offset=0&limit=50&orderType=2&readType=all"
LAST_ID_FILE = "last_id.txt"
MAX_SAVED_IDS = 50

# (model_name, generation_config, retry_sleep_seconds_on_failure, label)
TRANSLATION_ATTEMPTS = [
    ("gemini-4-hydrogen", {"thinking_level": "low"}, 3, "gemini-4-hydrogen (第 1 次)"),
    ("gemini-4-hydrogen", {"thinking_level": "low"}, 0, "gemini-4-hydrogen (第 2 次重試)"),
    ("gemini-3.5-flash-lite", None, 0, "gemini-3.5-flash-lite"),
    ("gemini-3.1-flash-lite", None, 0, "gemini-3.1-flash-lite"),
]

try:
    genai_client = (
        genai.Client(
            api_key=GEMINI_API_KEY,
            http_options=types.HttpOptions(
                timeout=45000,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
        if GEMINI_API_KEY
        else None
    )
except Exception as e:
    print(f"Gemini 初始化失敗: {e}")
    genai_client = None


def send_telegram_message(message):
    if not TG_TOKEN or not TG_CHAT_ID:
        print("❌ 缺少 TG_BOT_TOKEN 或 TG_CHAT_ID")
        return False

    url = f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage"
    chunks = []
    current = ""
    for line in message.splitlines(keepends=True):
        if len(current) + len(line) > 4000:
            if current:
                chunks.append(current.rstrip())
                current = ""
            while len(line) > 4000:
                chunks.append(line[:4000])
                line = line[4000:]
        current += line
    if current.strip():
        chunks.append(current.rstrip())

    all_ok = True
    for idx, chunk in enumerate(chunks, 1):
        try:
            r = requests.post(url, json={"chat_id": TG_CHAT_ID, "text": chunk}, timeout=15)
            print(f"[Telegram 文字發送狀態碼 ({idx}/{len(chunks)})]: {r.status_code}")
            if r.status_code != 200:
                print(f"❌ Telegram 回應錯誤: {r.text}")
                all_ok = False
        except Exception as e:
            print(f"❌ Telegram 發送異常: {e}")
            all_ok = False
    return all_ok


def notify_error(reason):
    print(f"❌ {reason}")
    send_telegram_message(f"⚠️ Momona FC Mail 執行異常\n\n{reason}")


def get_valid_access_token():
    auth_headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Origin": "https://takanekofc.com",
        "Referer": "https://takanekofc.com/",
    }

    if FC_REFRESH_TOKEN:
        print("--> 正在透過 Refresh Token 換取最新 Access Token...")
        try:
            res = requests.post(
                REFRESH_URL,
                json={"refreshToken": FC_REFRESH_TOKEN.strip()},
                headers=auth_headers,
                timeout=15,
            )
            if res.status_code == 200:
                new_token = res.json().get("accessToken")
                if new_token:
                    print("✅ 成功刷新並取得全新 Access Token！")
                    return new_token
            print(f"⚠️ Refresh Token 交換失敗 (狀態碼: {res.status_code})")
        except Exception as e:
            print(f"⚠️ 請求刷新 Token 時出錯: {e}")

    if FC_USER and FC_PASS:
        print("--> Refresh Token 不可用，改用帳號密碼 (FC_USER/FC_PASS) 自動重新登入...")
        try:
            res = requests.post(
                SIGNIN_URL,
                json={
                    "email": FC_USER.strip(),
                    "password": FC_PASS.strip(),
                    "isKeepSession": True,
                },
                headers=auth_headers,
                timeout=15,
            )
            if res.status_code == 200:
                new_token = res.json().get("accessToken")
                if new_token:
                    print("✅ 帳號密碼自動登入成功，已取得全新 Access Token！")
                    return new_token
            print(f"⚠️ 帳號密碼自動登入失敗 (狀態碼: {res.status_code})")
        except Exception as e:
            print(f"⚠️ 帳號密碼自動登入時出錯: {e}")

    token = FC_AUTH_TOKEN.strip() if FC_AUTH_TOKEN else ""
    if token.startswith("Bearer "):
        token = token[7:].strip()
    return token


def translate_mail_with_gemini(title, body):
    if not genai_client:
        print("⚠️ 未設定 GEMINI_API_KEY，略過翻譯")
        return "(未設定 GEMINI_API_KEY)", "(未設定 GEMINI_API_KEY)"

    prompt = f"{title}\n<<<SPLIT>>>\n{body}"
    sys_inst = (
        "你是專業的日本偶像 Fan Club Mail 翻譯員。"
        "使用者會提供一段以 <<<SPLIT>>> 分隔的「日文標題」與「日文內文」。"
        "請將兩者自然流暢地翻譯成繁體中文，保留原本的可愛語氣、表情符號與情感。"
        "請嚴格依照以下格式輸出（必須保留 <<<SPLIT>>> 分隔線，不要附加任何額外解釋或標籤）：\n"
        "翻譯後的繁體中文標題\n<<<SPLIT>>>\n翻譯後的繁體中文內文"
    )

    for model_name, gen_cfg, retry_sleep, label in TRANSLATION_ATTEMPTS:
        try:
            print(f"--> 嘗試使用模型 {label} 翻譯...")
            kwargs = {
                "model": model_name,
                "system_instruction": sys_inst,
                "input": prompt,
                "store": False,
                "timeout": 45.0,
            }
            if gen_cfg is not None:
                kwargs["generation_config"] = gen_cfg

            interaction = genai_client.interactions.create(**kwargs)
            out = (interaction.output_text or "").strip()
            if not out:
                print(f"⚠️ 模型 {label} 回傳空內容，切換下一次嘗試...")
                if retry_sleep > 0:
                    time.sleep(retry_sleep)
                continue

            if "<<<SPLIT>>>" in out:
                t_title, t_body = out.split("<<<SPLIT>>>", 1)
                print(f"✅ 翻譯成功 (使用模型: {label})")
                return t_title.strip(), t_body.strip()
            else:
                lines = out.splitlines()
                t_title = lines[0].strip() if lines else ""
                t_body = "\n".join(lines[1:]).strip() if len(lines) > 1 else out
                print(f"✅ 翻譯成功 (使用模型: {label})")
                return t_title, t_body
        except Exception as e:
            print(f"⚠️ 模型 {label} 翻譯失敗: {e}")
            if retry_sleep > 0:
                print(f"--> 等待 {retry_sleep} 秒後重試 {model_name}...")
                time.sleep(retry_sleep)

    return "(翻譯失敗)", "(翻譯失敗)"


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
        },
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
            r = requests.post(photo_url, data=data, files=files, timeout=20)
            print(f"[Telegram 圖片發送狀態碼]: {r.status_code}")
            if r.status_code == 200:
                return True
        except Exception as e:
            print(f"❌ 圖片推送出錯: {e}")

    if fallback_url:
        try:
            payload = {"chat_id": TG_CHAT_ID, "photo": fallback_url}
            r = requests.post(photo_url, json=payload, timeout=20)
            print(f"[Telegram URL 直發狀態碼]: {r.status_code}")
            return r.status_code == 200
        except Exception as e:
            print(f"❌ Telegram URL 直發失敗: {e}")
    return False


def clean_html(raw_html):
    if not raw_html:
        return ""
    formatted = raw_html.replace("</p>", "\n").replace("<br>", "\n").replace("<br/>", "\n")
    soup = BeautifulSoup(formatted, "html.parser")
    text = soup.get_text()
    text = text.replace("{{nickname}}", "").strip()
    return re.sub(r'\n{3,}', '\n\n', text)


def load_sent_ids():
    if not os.path.exists(LAST_ID_FILE):
        return []
    with open(LAST_ID_FILE, "r", encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip()]


def save_sent_ids(sent_ids):
    trimmed = sent_ids[-MAX_SAVED_IDS:]
    with open(LAST_ID_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(trimmed) + "\n")


def check_momona_mail():
    clean_token = get_valid_access_token()
    if not clean_token:
        notify_error("無法取得任何有效的 FC Token，請檢查 FC_REFRESH_TOKEN 或 FC_USER/FC_PASS。")
        sys.exit(1)

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "*/*",
        "Accept-Language": "ja,zh-HK;q=0.9,en;q=0.8",
        "Authorization": f"Bearer {clean_token}",
        "Origin": "https://takanekofc.com",
        "Referer": "https://takanekofc.com/",
    }

    print(f"--> 正在拉取通知信清單: {LIST_API_URL}")
    try:
        res = requests.get(LIST_API_URL, headers=headers, timeout=15)
    except Exception as e:
        notify_error(f"拉取清單 API 連線失敗: {e}")
        sys.exit(1)

    print(f"--> 清單 API 狀態碼: {res.status_code}")
    if res.status_code != 200:
        notify_error(f"取得清單失敗 (HTTP {res.status_code})，可能 Token 已過期，請更新 Secret。\n{res.text[:300]}")
        sys.exit(1)

    list_data = res.json()
    if isinstance(list_data, list):
        items = list_data
    elif isinstance(list_data, dict):
        items = list_data.get("notifications") or list_data.get("items") or list_data.get("data") or []
    else:
        items = []

    if not items:
        print("⚠️ 未找到任何信件資料")
        return

    sent_ids = load_sent_ids()
    if not sent_ids:
        pending_items = [items[0]]
    else:
        pending_items = []
        for item in items:
            item_nid = item.get("notificationId") or item.get("notificationReservationId")
            if item_nid in sent_ids:
                break
            pending_items.append(item)
        pending_items.reverse()

    if not pending_items:
        latest_id = items[0].get("notificationId") or items[0].get("notificationReservationId")
        print(f"--> 目前無新信件 (最新 ID: {latest_id})，略過。")
        return

    print(f"--> 偵測到 {len(pending_items)} 封新信件！")

    for item in pending_items:
        reservation_id = item.get("notificationReservationId") or item.get("notificationId")
        item_title = item.get("title", "無標題")

        detail_url = f"https://api.takanekofc.com/auth/notifications/{reservation_id}"
        try:
            detail_res = requests.get(detail_url, headers=headers, timeout=15)
            mail_data = detail_res.json() if detail_res.status_code == 200 else item
        except Exception as e:
            print(f"⚠️ 取得信件詳情失敗 ({reservation_id}): {e}，改用清單資料")
            mail_data = item

        notification_id = mail_data.get("notificationId") or reservation_id
        if notification_id in sent_ids:
            continue

        title = mail_data.get("title", item_title)
        body_parts = [clean_html(mail_data.get(k, "")) for k in ("body01", "body02")]
        body = "\n\n".join(p for p in body_parts if p)

        print(f"--> 處理新信件: ID={notification_id}, 標題={title}")
        trans_title, trans_body = translate_mail_with_gemini(title, body)

        msg_parts = [
            "🌸 Momona FC Mail 🌸",
            f"標題：{title}" + (f" ({trans_title})" if trans_title else ""),
            "---------------------------",
            "💌 [原文]",
            body,
            "---------------------------",
            "✨ [繁中翻譯]",
            trans_body,
        ]

        if not send_telegram_message("\n\n".join(msg_parts)):
            print(f"❌ 信件 {notification_id} 發送至 Telegram 失敗，保留狀態待下次重試。")
            sys.exit(1)

        image_rels = []
        for img_key in ("image01", "image02", "image03", "image04"):
            val = mail_data.get(img_key)
            if val and val not in image_rels:
                image_rels.append(val)

        for image_rel in image_rels:
            print(f"--> 發現附圖，下載發送中: {image_rel}")
            img_bytes = download_image(image_rel, clean_token)
            direct_url = f"https://takanekofc.com/{image_rel.lstrip('/')}"
            send_telegram_photo(img_bytes, fallback_url=direct_url)

        sent_ids.append(notification_id)
        save_sent_ids(sent_ids)
        print(f"--> last_id.txt 已更新 (ID: {notification_id})")


if __name__ == "__main__":
    check_momona_mail()
