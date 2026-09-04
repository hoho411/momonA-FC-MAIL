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

LOGIN_PAGE_URL = "https://takanekofc.com/login"
LOGIN_POST_URL = "https://takanekofc.com/login"
MAIL_LIST_URL = "https://takanekofc.com/notification/AcWv_RRroYL5AmEZibuVm"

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
        soup.find("input", {"name": "csrf_token"}) or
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

    # 1. 取得登入頁面與 CSRF Token
    print("--> 1. 正在載入登入頁面...")
    res_login_page = session.get(LOGIN_PAGE_URL, headers=headers)
    soup_login = BeautifulSoup(res_login_page.text, "html.parser")
    csrf_token = get_csrf_token(soup_login)
    print(f"--> CSRF Token: {'已取得' if csrf_token else '未搵到 (可能免 token)'}")

    # 2. 發送登入請求
    print("--> 2. 正在發送登入請求...")
    login_payload = {
        "email": FC_EMAIL,
        "password": FC_PASSWORD,
    }
    if csrf_token:
        login_payload["_token"] = csrf_token

    res_post = session.post(LOGIN_POST_URL, data=login_payload, headers=headers)
    print(f"--> 登入請求完成，狀態碼: {res_post.status_code}")

    # 3. 前往 Momona 專屬信箱列表
    print(f"--> 3. 正在前往信箱列表: {MAIL_LIST_URL}")
    res_list = session.get(MAIL_LIST_URL, headers=headers)
    soup_list = BeautifulSoup(res_list.text, "html.parser")

    # 尋找信件列表中的連結項
    links = soup_list.find_all("a", href=True)
    mail_links = [a['href'] for a in links if '/notification/' in a['href'] and a['href'] != '/notification/AcWv_RRroYL5AmEZibuVm']

    target_url = ""
    if mail_links:
        target_url = mail_links[0]
        if not target_url.startswith("http"):
            target_url = "https://takanekofc.com" + target_url
        print(f"--> 4. 搵到最新信件連結: {target_url}")
    else:
        # 如果通知列表頁面本身就係單一長列表卡片
        cards = soup_list.select(".p-notification, .c-card, li, article")
        print(f"--> 列表頁找到 {len(cards)} 個區塊，正在檢查內文...")

    last_id = ""
    if os.path.exists("last_id.txt"):
        with open("last_id.txt", "r") as f:
            last_id = f.read().strip()

    # 檢查是否有新信件
    current_identifier = target_url if target_url else (cards[0].get_text(strip=True)[:40] if cards else "")

    if not current_identifier:
        print("⚠️ 未能在通知頁面解析出信件內容，輸出頁面文字除錯：")
        print(soup_list.get_text()[:300].strip())
        return

    if current_identifier != last_id:
        print("--> 發現未推送新信件，正在提取內容...")
        
        if target_url:
            res_detail = session.get(target_url, headers=headers)
            soup_detail = BeautifulSoup(res_detail.detail, "html.parser") if hasattr(res_detail, 'detail') else BeautifulSoup(res_detail.text, "html.parser")
            body_text = soup_detail.get_text("\n", strip=True)
        else:
            body_text = cards[0].get_text("\n", strip=True)

        # 整理內文前 500 字，避免過長
        content_preview = body_text[:1200]

        print("--> 呼叫 DeepL 翻譯中...")
        trans_body = translate_with_deepl(content_preview)

        msg = (
            f"🌸 *Momona FC Mail* 🌸\n\n"
            f"💌 *原文*:\n{content_preview}\n\n"
            f"-------------------\n\n"
            f"✨ *DeepL 繁中翻譯*:\n{trans_body}\n\n"
            f"🔗 [查看網頁]({target_url or MAIL_LIST_URL})"
        )
        send_telegram(msg)
        print("--> Telegram 訊息已送出！")

        with open("last_id.txt", "w") as f:
            f.write(current_identifier)
    else:
        print("--> 與上次推送記錄相同，略過發送。")

if __name__ == "__main__":
    check_mailbox()
