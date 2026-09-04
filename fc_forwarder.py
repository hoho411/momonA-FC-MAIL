import os
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_EMAIL = os.getenv("FC_USER")
FC_PASSWORD = os.getenv("FC_PASS")

print(f"環境變數檢查: TG_TOKEN={'OK' if TG_TOKEN else 'MISSING'}, DEEPL={'OK' if DEEPL_KEY else 'MISSING'}, FC_USER={'OK' if FC_EMAIL else 'MISSING'}")

LOGIN_PAGE_URL = "https://takanekofc.com/login"
LOGIN_POST_URL = "https://takanekofc.com/login"
MAILBOX_URL = "https://takanekofc.com/mypage"

try:
    translator = deepl.Translator(DEEPL_KEY)
except Exception as e:
    print(f"DeepL 初始化失敗: {e}")
    translator = None

def translate_with_deepl(text):
    if not text.strip() or not translator:
        return ""
    result = translator.translate_text(text, target_lang="ZH-HANT")
    return result.text

def send_telegram(message):
    url = f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage"
    payload = {
        "chat_id": TG_CHAT_ID,
        "text": message[:4000],
        "parse_mode": "Markdown"
    }
    r = requests.post(url, json=payload)
    print(f"[Telegram API Response]: {r.status_code} {r.text}")

def get_csrf_token(soup):
    token_input = (
        soup.find("input", {"name": "_token"}) or 
        soup.find("input", {"name": "authenticity_token"}) or 
        soup.find("meta", {"name": "csrf-token"})
    )
    if token_input:
        return token_input.get("content") or token_input.get("value", "")
    return ""

def check_mailbox():
    session = requests.Session()
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": LOGIN_PAGE_URL
    }

    # 1. 取得 CSRF Token
    print("--> 1. 正在載入登入頁面...")
    res_login_page = session.get(LOGIN_PAGE_URL, headers=headers)
    soup_login = BeautifulSoup(res_login_page.text, "html.parser")
    csrf_token = get_csrf_token(soup_login)
    print(f"--> CSRF Token: {'已取得' if csrf_token else '未搵到'}")

    # 2. 登入
    print("--> 2. 正在發送登入請求...")
    login_payload = {
        "email": FC_EMAIL,
        "password": FC_PASSWORD,
    }
    if csrf_token:
        login_payload["_token"] = csrf_token

    res_post = session.post(LOGIN_POST_URL, data=login_payload, headers=headers)
    print(f"--> 登入請求完成，狀態碼: {res_post.status_code}")

    # 3. 獲取 mypage
    print(f"--> 3. 正在前往目標頁面: {MAILBOX_URL}")
    res_mypage = session.get(MAILBOX_URL, headers=headers)
    soup_mypage = BeautifulSoup(res_mypage.text, "html.parser")
    print(f"--> 目標頁面標題: {soup_mypage.title.string if soup_mypage.title else '無'}")

    # 4. 尋找信件區塊
    mail_card = soup_mypage.select_one(".c-mail-card, .mail-item, a[href*='/mail/'], a[href*='/messages/']")
    
    if not mail_card:
        print("⚠️ 頁面上搵唔到信件元素，先發送測試訊息去 Telegram 驗證連線...")
        send_telegram("⚠️ GitHub Actions 測試連線成功！Telegram 設定正常，但 takanekofc 頁面未對準信件欄位。")
        return

    mail_url = mail_card.get("href", "")
    if mail_url and not mail_url.startswith("http"):
        mail_url = "https://takanekofc.com" + mail_url

    print(f"--> 4. 搵到最新信件 URL: {mail_url}")

    last_id = ""
    if os.path.exists("last_id.txt"):
        with open("last_id.txt", "r") as f:
            last_id = f.read().strip()

    if mail_url != last_id:
        print("--> 發現新信件，開始抓取內文並調用 DeepL...")
        res_mail = session.get(mail_url, headers=headers)
        soup_mail = BeautifulSoup(res_mail.text, "html.parser")

        title = soup_mail.find("h1") or soup_mail.find("h2")
        title_text = title.get_text(strip=True) if title else "Momona FC Mail"

        body_div = soup_mail.select_one(".mail-content, .article-body, .c-mail-detail__body")
        body_text = body_div.get_text("\n", strip=True) if body_div else mail_card.get_text("\n", strip=True)

        trans_title = translate_with_deepl(title_text)
        trans_body = translate_with_deepl(body_text)

        msg = (
            f"🌸 *Momona FC Mail* 🌸\n\n"
            f"📌 *標題*: {title_text}\n"
            f"🈸 *譯文*: {trans_title}\n\n"
            f"💌 *原文*:\n{body_text}\n\n"
            f"-------------------\n\n"
            f"✨ *DeepL 繁中翻譯*:\n{trans_body}\n\n"
            f"🔗 [查看網頁原文]({mail_url})"
        )
        send_telegram(msg)
        print("--> Telegram 訊息已送出！")

        with open("last_id.txt", "w") as f:
            f.write(mail_url)
    else:
        print("--> 信件與上次記錄相同，略過發送。")

# 確保直接執行
check_mailbox()
