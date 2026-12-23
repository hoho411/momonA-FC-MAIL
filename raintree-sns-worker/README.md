# Rain Tree SNS Bot (Cloudflare Workers + RSSHub + Apify)

獨立運作嘅 **Rain Tree（レインツリー）專用** X / Instagram / TikTok 新動態追蹤 Bot，獨立使用一個全新 **Telegram Bot + Chat** 同獨立 Cloudflare Worker／KV。

## 追蹤名單（官方帳號 + 全部 16 位現任成員，共 52 個帳號）

資料核對來源：[Rain Tree 官方成員頁](https://rt-official.jp/member/)（黒澤禾恋已於 2025-12-31 退出）。

| 成員 | X | Instagram | TikTok |
| :--- | :--- | :--- | :--- |
| **Rain Tree（公式）** | `@RainTree_RT` | `@raintree_rt` | `@raintree_rt` |
| 朝宮 日向 | `@asamiya_hinata_` | `@asamiya_hinata_` | `@asamiya_hinata_319` |
| 綾瀬 ことり | `@ayase_kotori_` | `@ayase_kotori_` | `@chimakotori` |
| 市原 紬希 | `@ichiharatsumugi` | `@ichiharatsumugi` | `@1hara_tumug1` |
| 遠藤 莉乃 | `@endo_rino_` | `@endo_rino` | `@endo_rino` |
| 片瀬 真花 | `@katase_manaka` | `@katase_manaka` | `@katase_manaka` |
| 加藤 柊 | `@kato_shu_` | `@kato_shu_` | `@kato_shu_` |
| 佐藤 莉華 | `@_satorica` | `@_satorica` | `@_satorica` |
| 鈴野 みお | `@suzuno_mio` | `@suzuno_mio` | `@raintree_mio_0129`、`@jimannoanetati`（姉を自慢してみるなど。） |
| 永瀬 真梨 | `@nagase_mari_` | `@nagase_mari_` | `@nagasemari_` |
| 仲俣 美希 | `@nakamata_miki` | `@nakamata_miki` | `@miki_can_do_it` |
| 新野 楓果 | `@niino_fuka` | `@niino_fuka` | `@niino_fuka` |
| 橋本 真希 | `@hashimoto_maki_` | `@hashimoto_maki_` | `@_maki_430` |
| 葉山 莉瑚 | `@hayama_rico_` | `@hayama_rico` | `@hayama._.rico` |
| 水野 乃愛 | `@mizuno_noa_` | `@mizuno_noa_` | `@noachan_u._.u` |
| 百瀬 紗菜 | `@momose_suzuna` | `@momose_suzuna` | `@momose__suzuna` |
| 吉川 海未 | `@yoshikawa_umi` | `@yoshikawa_umi` | `@yoshikawa_umi` |

## 輪詢設計（避免超出 Cloudflare Workers 限制）

由於總帳號數較多，[worker.js](./worker.js) 內建 **KV 游標分批輪詢**（`BATCH_SIZE = 12`，搭配 `*/5 * * * *` Cron，每 15 分鐘左右完整巡完 X + TikTok 全部 35 個 RSSHub Feed），避免超出 Workers 免費版 subrequest 上限或 timeout。

- `/status`：查看最新一批 Feed、IG Story 同 IG 貼文檢查狀態。
- `/run`：手動執行下一批（加 `?all=1` 可一次跑晒全部）。
- `/stories`：手動檢查 IG Stories（加 `?seed=1` 僅建立基準 ID）。
- `/ig-posts`：手動檢查 IG 貼文（加 `?seed=1` 僅建立基準 ID）。

## 獨立 Telegram + Cloudflare 部署步驟

1. **建立獨立 Telegram Bot**
   - 喺 Telegram 搵 `@BotFather`，傳送 `/newbot` 建立一個 Rain Tree 專用 Bot，記低新嘅 `TG_BOT_TOKEN`。
   - 開一個新 Group 或 Channel（或者直接私訊個新 Bot），取得獨立嘅 `TG_CHAT_ID`。
2. **建立獨立 Cloudflare KV Namespace**
   ```bash
   npx wrangler kv namespace create STATE_KV
   ```
   將產生嘅 `id` 填入 [wrangler.jsonc](./wrangler.jsonc) 嘅 `REPLACE_WITH_NEW_RAINTREE_KV_ID`。
3. **設定獨立 Secrets**
   ```bash
   npx wrangler secret put TG_BOT_TOKEN
   npx wrangler secret put TG_CHAT_ID
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put APIFY_TOKEN   # 用於 IG Stories / 貼文（如不需要可略過）
   ```
4. **部署 Worker**
   ```bash
   npx wrangler deploy
   ```
   首次部署後，建議先開 `/stories?seed=1` 同 `/ig-posts?seed=1` 建立初始基準 ID，避免首次洗版。
