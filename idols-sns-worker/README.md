# Idols SNS Bot (Cloudflare Workers + RSSHub)

追蹤指定成員的 **X / Instagram / TikTok** 新動態，並推送至與 Momona FC Mail 相同的 Telegram 對話。

## 已核對追蹤名單（4 位成員，共 13 個 Feed）

| 成員 | 團體 | X | Instagram | TikTok |
| :--- | :--- | :--- | :--- | :--- |
| 綾瀬 ことり | Rain Tree | `@ayase_kotori_` | `@ayase_kotori_` | `@chimakotori` |
| 遠藤 莉乃 | Rain Tree | `@endo_rino_` | `@endo_rino` | `@endo_rino` |
| 鈴野 みお | Rain Tree | `@suzuno_mio` | `@suzuno_mio` | `@raintree_mio_0129`、`@jimannoanetati` |
| 松本ももな | 高嶺のなでしこ | `@momonamatsumoto` | `@momona.1012` | `@momona.1012` |

## 必要設定

- **KV Binding**：`STATE_KV`（記錄已推送的貼文 ID 與 `/status` 最後檢查狀態；第一次執行時會自動 seed 舊貼文 ID，不會洗版）
- **Secrets**（沿用 Momona FC Mail 同一組）：
  - `TG_BOT_TOKEN`
  - `TG_CHAT_ID`
- **環境變數**：
  - `RSSHUB_BASE_URLS`：逗號分隔的 RSSHub 節點網址（例如自架 RSSHub 或可用鏡像）。

## 注意事項（重要）

公開 `rsshub.app` 目前會限制自動化 reader 抓取（尤其 X / Instagram / TikTok），建議搭配你自己的**免費自架 RSSHub**（例如部署在 Render / Zeabur / Railway / VPS）並把網址填入 `RSSHUB_BASE_URLS`，穩定度會高很多。

## 部署方式

只需在 Cloudflare 建立一條臨時 **Edit Cloudflare Workers** API Token，就可以直接建立 KV、部署 `idols-sns-bot` 並綁定 Cron（預設每 10 分鐘檢查一次 `*/10 * * * *`）。

部署後可開啟：
- `/status`：查看所有 Feed 各自是否正常抓到資料、失敗原因與最後檢查時間。
- `/run`：手動立即執行一次巡檢。
