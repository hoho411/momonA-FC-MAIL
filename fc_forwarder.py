import os
import requests
from bs4 import BeautifulSoup
import deepl

# 讀取 GitHub Secrets 設定嘅環境變數
TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_EMAIL = os.getenv("FC_USER")
FC_PASSWORD = os.getenv("FC_PASS")

LOGIN_PAGE_URL = "https://takanekofc.com/login"
LOGIN_POST_URL = "https://takanekofc.com/login"
MAILBOX_URL = "https://takanekofc.com/mypage"

translator = deepl.Translator(DEEPL_KEY)

def translate_with_deepl(text):
    if not text.strip():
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
    requests.post(url, json=payload)

def get_csrf_token(soup):
    token_input = soup.find("input", {"name": "_token"}) or soup.find("input", {"name": "authenticity_token"})
    return token_input["value"] if token_input else ""

def check_mailbox():
    session = requests.Session()
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": LOGIN_PAGE_URL
    }

    # 1. 取得登入頁面與 CSRF Token
    res_login_page = session.get(LOGIN_PAGE_URL, headers=headers)
    soup_login = BeautifulSoup(res_login_page.text, "html.parser")
    csrf_token = get_csrf_token(soup_login)

    # 2. 執行登入
    login_payload = {
        "email": FC_EMAIL,
        "password": FC_PASSWORD,
    }
    if csrf_token:
        login_payload["_token"] = csrf_token

    session.post(LOGIN_POST_URL, data=login_payload, headers=headers)

    # 3. 前往 mypage 抓取最新信件
    res_mypage = session.get(MAILBOX_URL, headers=headers)
    soup_mypage = BeautifulSoup(res_mypage.text, "html.parser")

    # 4. 尋找最新信件區塊
    mail_card = soup_mypage.select_one(".c-mail-card, .mail-item, a[href*='/mail/']")
    if not mail_card:
        return

    mail_url = mail_card.get("href", "")
    if mail_url and not mail_url.startswith("http"):
        mail_url = "https://takanekofc.com" + mail_url

    # 5. 比對已讀 ID
    last_id = ""
    if os.path.exists("last_id.txt"):
        with open("last_id.txt", "r") as f:
            last_id = f.read().strip()

    if mail_url and mail_url != last_id:
        res_mail = session.get(mail_url, headers=headers)
        soup_mail = BeautifulSoup(res_mail.text, "html.parser")

        title = soup_mail.find("h1") or soup_mail.find("h2")
        title_text = title.get_text(strip=True) if title else "Momona FC Mail"

        body_div = soup_mail.select_one(".mail-content, .article-body, .c-mail-detail__body")
        body_text = body_div.get_text("\n", strip=True) if body_div else mail_card.get_text("\n", strip=True)

        # 6. DeepL 翻譯
        trans_title = translate_with_deepl(title_text)
        trans_body = translate_with_deepl(body_text)

        # 7. Telegram 推送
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

        # 寫入最後讀取紀錄
        with open("last_id.txt", "w") as f:
            f.write(mail_url)

if __name__ == "__main__":
    check_mailbox()
