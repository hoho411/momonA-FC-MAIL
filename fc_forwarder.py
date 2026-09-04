import os
import requests
from bs4 import BeautifulSoup
import deepl

print("=== [腳本開始執行 - 深入分析版] ===")

TG_TOKEN = os.getenv("TG_BOT_TOKEN")
TG_CHAT_ID = os.getenv("TG_CHAT_ID")
DEEPL_KEY = os.getenv("DEEPL_API_KEY")
FC_EMAIL = os.getenv("FC_USER")
FC_PASSWORD = os.getenv("FC_PASS")

LOGIN_PAGE_URL = "https://takanekofc.com/login"
MAIL_LIST_URL = "https://takanekofc.com/notification/AcWv_RRroYL5AmEZibuVm"

session = requests.Session()
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
}

# 1. 檢視登入頁面實際表單欄位
res_login = session.get(LOGIN_PAGE_URL, headers=headers)
res_login.encoding = "utf-8"
soup_login = BeautifulSoup(res_login.text, "html.parser")

form = soup_login.find("form")
form_action = form.get("action") if form else LOGIN_PAGE_URL
inputs = soup_login.find_all("input")
input_names = [inp.get("name") for inp in inputs if inp.get("name")]
print(f"--> 登入表單目標: {form_action}")
print(f"--> 偵測到的表單輸入欄位: {input_names}")

# 組合登入資料
post_url = form_action if form_action.startswith("http") else f"https://takanekofc.com{form_action}"
login_data = {}
for inp in inputs:
    name = inp.get("name")
    val = inp.get("value", "")
    if name:
        login_data[name] = val

# 自動配對帳密欄位名稱
for key in list(login_data.keys()):
    k_lower = key.lower()
    if "mail" in k_lower or "login" in k_lower or "user" in k_lower:
        login_data[key] = FC_EMAIL
    elif "pass" in k_lower:
        login_data[key] = FC_PASSWORD

print("--> 正在發送登入請求...")
res_post = session.post(post_url, data=login_data, headers=headers, allow_redirects=True)
res_post.encoding = "utf-8"
print(f"--> 登入後當前網址: {res_post.url}")

# 2. 前往通知專頁
print(f"--> 正在抓取專屬通知頁: {MAIL_LIST_URL}")
res_notify = session.get(MAIL_LIST_URL, headers=headers)
res_notify.encoding = "utf-8"
soup_notify = BeautifulSoup(res_notify.text, "html.parser")

print(f"--> 通知頁面 Title: {soup_notify.title.get_text(strip=True) if soup_notify.title else '無'}")
print("--> 前 300 字內容預覽:")
print(soup_notify.get_text("\n", strip=True)[:300])
