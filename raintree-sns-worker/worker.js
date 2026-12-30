const MAX_SAVED_IDS = 30;
const MAX_SAVED_STORY_IDS = 120;
const STATUS_KV_KEY = "last_status";
const STORIES_STATUS_KV_KEY = "last_stories_status";
const STORIES_SEEN_KV_KEY = "seen_ig_stories";
const STORIES_LAST_RUN_KV_KEY = "last_stories_run_ms";
const STORIES_INTERVAL_MS = 12 * 60 * 60 * 1000; // IG Stories 每 12 小時一次（與 idols-sns-bot 一致）
const APIFY_STORY_ACTOR = "data-slayer~instagram-stories-scraper";
const APIFY_POST_ACTOR = "sones~instagram-posts-scraper-lowcost";
const IG_POSTS_STATUS_KV_KEY = "last_ig_posts_status";
const IG_POSTS_SEEN_KV_KEY = "seen_ig_posts";
const IG_POSTS_LAST_RUN_KV_KEY = "last_ig_posts_run_ms";
const IG_POSTS_INTERVAL_MS = 4.5 * 60 * 60 * 1000; // IG 貼文獨立每 4.5 小時一次（合計約 $4.78/月）
const MAX_SAVED_IG_POST_IDS = 120;

const BATCH_SIZE = 5;
const CURSOR_KV_KEY = "feed_cursor";
const RETRY_QUEUE_KV_KEY = "feed_retry_queue";

const IG_STORY_USERS = {
  raintree_rt: { group: "Rain Tree", name: "Rain Tree（公式）", tag: "RainTree" },
  asamiya_hinata_: { group: "Rain Tree", name: "朝宮日向", tag: "朝宮日向" },
  ayase_kotori_: { group: "Rain Tree", name: "綾瀬ことり", tag: "綾瀬ことり" },
  ichiharatsumugi: { group: "Rain Tree", name: "市原紬希", tag: "市原紬希" },
  endo_rino: { group: "Rain Tree", name: "遠藤莉乃", tag: "遠藤莉乃" },
  katase_manaka: { group: "Rain Tree", name: "片瀬真花", tag: "片瀬真花" },
  kato_shu_: { group: "Rain Tree", name: "加藤柊", tag: "加藤柊" },
  _satorica: { group: "Rain Tree", name: "佐藤莉華", tag: "佐藤莉華" },
  suzuno_mio: { group: "Rain Tree", name: "鈴野みお", tag: "鈴野みお" },
  nagase_mari_: { group: "Rain Tree", name: "永瀬真梨", tag: "永瀬真梨" },
  nakamata_miki: { group: "Rain Tree", name: "仲俣美希", tag: "仲俣美希" },
  niino_fuka: { group: "Rain Tree", name: "新野楓果", tag: "新野楓果" },
  hashimoto_maki_: { group: "Rain Tree", name: "橋本真希", tag: "橋本真希" },
  hayama_rico: { group: "Rain Tree", name: "葉山莉瑚", tag: "葉山莉瑚" },
  mizuno_noa_: { group: "Rain Tree", name: "水野乃愛", tag: "水野乃愛" },
  momose_suzuna: { group: "Rain Tree", name: "百瀬紗菜", tag: "百瀬紗菜" },
  yoshikawa_umi: { group: "Rain Tree", name: "吉川海未", tag: "吉川海未" },
};

const PLATFORM_META = {
  x: { label: "X", icon: "𝕏", route: (h) => `/twitter/user/${h}` },
  instagram: { label: "Instagram", icon: "📸", route: (h) => `/instagram/user/${h}` },
  tiktok: { label: "TikTok", icon: "🎵", route: (h) => `/tiktok/user/@${h}` },
};

const TARGETS = [
  // Rain Tree 公式
  { group: "Rain Tree", name: "Rain Tree（公式）", tag: "RainTree", platform: "x", handle: "RainTree_RT" },
  { group: "Rain Tree", name: "Rain Tree（公式）", tag: "RainTree", platform: "instagram", handle: "raintree_rt" },
  { group: "Rain Tree", name: "Rain Tree（公式）", tag: "RainTree", platform: "tiktok", handle: "raintree_rt" },

  // 朝宮 日向
  { group: "Rain Tree", name: "朝宮日向", tag: "朝宮日向", platform: "x", handle: "asamiya_hinata_" },
  { group: "Rain Tree", name: "朝宮日向", tag: "朝宮日向", platform: "instagram", handle: "asamiya_hinata_" },
  { group: "Rain Tree", name: "朝宮日向", tag: "朝宮日向", platform: "tiktok", handle: "asamiya_hinata_319" },

  // 綾瀬 ことり
  { group: "Rain Tree", name: "綾瀬ことり", tag: "綾瀬ことり", platform: "x", handle: "ayase_kotori_" },
  { group: "Rain Tree", name: "綾瀬ことり", tag: "綾瀬ことり", platform: "instagram", handle: "ayase_kotori_" },
  { group: "Rain Tree", name: "綾瀬ことり", tag: "綾瀬ことり", platform: "tiktok", handle: "chimakotori" },

  // 市原 紬希
  { group: "Rain Tree", name: "市原紬希", tag: "市原紬希", platform: "x", handle: "ichiharatsumugi" },
  { group: "Rain Tree", name: "市原紬希", tag: "市原紬希", platform: "instagram", handle: "ichiharatsumugi" },
  { group: "Rain Tree", name: "市原紬希", tag: "市原紬希", platform: "tiktok", handle: "1hara_tumug1" },

  // 遠藤 莉乃
  { group: "Rain Tree", name: "遠藤莉乃", tag: "遠藤莉乃", platform: "x", handle: "endo_rino_" },
  { group: "Rain Tree", name: "遠藤莉乃", tag: "遠藤莉乃", platform: "instagram", handle: "endo_rino" },
  { group: "Rain Tree", name: "遠藤莉乃", tag: "遠藤莉乃", platform: "tiktok", handle: "endo_rino" },

  // 片瀬 真花
  { group: "Rain Tree", name: "片瀬真花", tag: "片瀬真花", platform: "x", handle: "katase_manaka" },
  { group: "Rain Tree", name: "片瀬真花", tag: "片瀬真花", platform: "instagram", handle: "katase_manaka" },
  { group: "Rain Tree", name: "片瀬真花", tag: "片瀬真花", platform: "tiktok", handle: "katase_manaka" },

  // 加藤 柊
  { group: "Rain Tree", name: "加藤柊", tag: "加藤柊", platform: "x", handle: "kato_shu_" },
  { group: "Rain Tree", name: "加藤柊", tag: "加藤柊", platform: "instagram", handle: "kato_shu_" },
  { group: "Rain Tree", name: "加藤柊", tag: "加藤柊", platform: "tiktok", handle: "kato_shu_" },

  // 佐藤 莉華
  { group: "Rain Tree", name: "佐藤莉華", tag: "佐藤莉華", platform: "x", handle: "_satorica" },
  { group: "Rain Tree", name: "佐藤莉華", tag: "佐藤莉華", platform: "instagram", handle: "_satorica" },
  { group: "Rain Tree", name: "佐藤莉華", tag: "佐藤莉華", platform: "tiktok", handle: "_satorica" },

  // 鈴野 みお
  { group: "Rain Tree", name: "鈴野みお", tag: "鈴野みお", platform: "x", handle: "suzuno_mio" },
  { group: "Rain Tree", name: "鈴野みお", tag: "鈴野みお", platform: "instagram", handle: "suzuno_mio" },
  { group: "Rain Tree", name: "鈴野みお", tag: "鈴野みお", platform: "tiktok", handle: "raintree_mio_0129" },
  { group: "Rain Tree", name: "姉を自慢してみるなど。（鈴野みお）", tag: "鈴野みお", platform: "tiktok", handle: "jimannoanetati" },

  // 永瀬 真梨
  { group: "Rain Tree", name: "永瀬真梨", tag: "永瀬真梨", platform: "x", handle: "nagase_mari_" },
  { group: "Rain Tree", name: "永瀬真梨", tag: "永瀬真梨", platform: "instagram", handle: "nagase_mari_" },
  { group: "Rain Tree", name: "永瀬真梨", tag: "永瀬真梨", platform: "tiktok", handle: "nagasemari_" },

  // 仲俣 美希
  { group: "Rain Tree", name: "仲俣美希", tag: "仲俣美希", platform: "x", handle: "nakamata_miki" },
  { group: "Rain Tree", name: "仲俣美希", tag: "仲俣美希", platform: "instagram", handle: "nakamata_miki" },
  { group: "Rain Tree", name: "仲俣美希", tag: "仲俣美希", platform: "tiktok", handle: "miki_can_do_it" },

  // 新野 楓果
  { group: "Rain Tree", name: "新野楓果", tag: "新野楓果", platform: "x", handle: "niino_fuka" },
  { group: "Rain Tree", name: "新野楓果", tag: "新野楓果", platform: "instagram", handle: "niino_fuka" },
  { group: "Rain Tree", name: "新野楓果", tag: "新野楓果", platform: "tiktok", handle: "niino_fuka" },

  // 橋本 真希
  { group: "Rain Tree", name: "橋本真希", tag: "橋本真希", platform: "x", handle: "hashimoto_maki_" },
  { group: "Rain Tree", name: "橋本真希", tag: "橋本真希", platform: "instagram", handle: "hashimoto_maki_" },
  { group: "Rain Tree", name: "橋本真希", tag: "橋本真希", platform: "tiktok", handle: "_maki_430" },

  // 葉山 莉瑚
  { group: "Rain Tree", name: "葉山莉瑚", tag: "葉山莉瑚", platform: "x", handle: "hayama_rico_" },
  { group: "Rain Tree", name: "葉山莉瑚", tag: "葉山莉瑚", platform: "instagram", handle: "hayama_rico" },
  { group: "Rain Tree", name: "葉山莉瑚", tag: "葉山莉瑚", platform: "tiktok", handle: "hayama._.rico" },

  // 水野 乃愛
  { group: "Rain Tree", name: "水野乃愛", tag: "水野乃愛", platform: "x", handle: "mizuno_noa_" },
  { group: "Rain Tree", name: "水野乃愛", tag: "水野乃愛", platform: "instagram", handle: "mizuno_noa_" },
  { group: "Rain Tree", name: "水野乃愛", tag: "水野乃愛", platform: "tiktok", handle: "noachan_u._.u" },

  // 百瀬 紗菜
  { group: "Rain Tree", name: "百瀬紗菜", tag: "百瀬紗菜", platform: "x", handle: "momose_suzuna" },
  { group: "Rain Tree", name: "百瀬紗菜", tag: "百瀬紗菜", platform: "instagram", handle: "momose_suzuna" },
  { group: "Rain Tree", name: "百瀬紗菜", tag: "百瀬紗菜", platform: "tiktok", handle: "momose__suzuna" },

  // 吉川 海未
  { group: "Rain Tree", name: "吉川海未", tag: "吉川海未", platform: "x", handle: "yoshikawa_umi" },
  { group: "Rain Tree", name: "吉川海未", tag: "吉川海未", platform: "instagram", handle: "yoshikawa_umi" },
  { group: "Rain Tree", name: "吉川海未", tag: "吉川海未", platform: "tiktok", handle: "yoshikawa_umi" },
];

const EVENT_LOGS_KV_KEY = "event_logs";
const MAX_EVENT_LOGS = 100;
let pendingLogs = [];

function inferLogLevel(event) {
  if (/err(or)?|failed|abort|missing|depleted/i.test(event)) return "error";
  if (/fallback|warn|retry|skip/i.test(event)) return "warn";
  return "info";
}

function logEvent(event, data = {}) {
  const now = new Date();
  const hkMs = now.getTime() + 8 * 60 * 60 * 1000;
  const d = new Date(hkMs);
  const p = (n) => String(n).padStart(2, "0");
  const hkTime = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
  const entry = {
    ts: now.toISOString(),
    hkTime,
    level: inferLogLevel(event),
    event,
    ...data,
  };
  console.log(JSON.stringify(entry));
  pendingLogs.push(entry);
  if (pendingLogs.length > MAX_EVENT_LOGS) {
    pendingLogs = pendingLogs.slice(-MAX_EVENT_LOGS);
  }
}

async function flushLogs(env) {
  if (!env.STATE_KV || !pendingLogs.length) return;
  const batch = pendingLogs;
  pendingLogs = [];
  // 靜默無錯且無推送的排程結果只寫 console.log，唔寫 KV（節省每日 1,000 次免費寫入額度）
  const hasNotableEvent = batch.some(
    (e) =>
      e.event !== "scheduled_done" ||
      Number(e.sentCount || 0) > 0 ||
      Number(e.okFeeds || 0) < Number(e.totalFeeds || 0),
  );
  if (!hasNotableEvent) return;
  try {
    const raw = await env.STATE_KV.get(EVENT_LOGS_KV_KEY);
    let existing = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) existing = parsed;
      } catch {
        existing = [];
      }
    }
    const merged = existing.concat(batch).slice(-MAX_EVENT_LOGS);
    await env.STATE_KV.put(EVENT_LOGS_KV_KEY, JSON.stringify(merged));
  } catch (err) {
    console.log(JSON.stringify({ event: "flush_logs_error", error: String(err) }));
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getRssHubBases(env) {
  const raw = env.RSSHUB_BASE_URLS || "https://rsshub.ktachibana.party,https://rsshub.rssforever.com";
  return raw
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function feedKey(target) {
  return `seen:${target.platform}:${target.handle}`;
}

function safeFromCodePoint(code) {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

function decodeXmlEntities(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, c) => safeFromCodePoint(Number(c)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => safeFromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#39;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, c) => safeFromCodePoint(Number(c)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => safeFromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/gi, "&");
}

function stripHtml(html) {
  // 1) 先解開 CDATA 與外層 XML 實體，還原 RSSHub 放進 <description> 的 HTML 標籤
  //    （推文原本的 < / > 在雙層編碼下會保持為 &lt; / &gt;）
  const unescapedXml = decodeXmlEntities(html);
  // 2) 處理 RSSHub 引用區塊與常見標籤
  const cleaned = unescapedXml
    .replace(/<hr[^>]*>\s*<div[^>]*class=["'][^"']*rsshub-quote[^"']*["'][^>]*>/gi, "\n\n")
    .replace(/<hr[^>]*>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div)>/gi, "\n")
    .replace(/<small[^>]*>[\s\S]*?<\/small>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "");
  // 3) 最後再解碼內層 HTML 實體（保留推文原本的 <3、>ω<、^>~<^ 與 emoji），不再跑標籤正則
  return decodeHtmlEntities(cleaned)
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = block.match(re);
  return m ? m[1] : "";
}

function extractAllImages(html) {
  const decoded = decodeXmlEntities(html);
  const imgs = [];
  const re = /<img[^>]+src=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(decoded)) !== null) {
    const src = decodeHtmlEntities(m[1].trim());
    if (src && !imgs.includes(src)) {
      imgs.push(src);
    }
    if (imgs.length >= 10) break;
  }
  return imgs;
}

function parseRssOrAtom(xml) {
  const items = [];

  // RSS 2.0 <item>
  const rssMatches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const block of rssMatches) {
    const guid = stripHtml(extractTag(block, "guid"));
    const link = stripHtml(extractTag(block, "link"));
    const title = stripHtml(extractTag(block, "title"));
    const rawDesc = extractTag(block, "description");
    const desc = stripHtml(rawDesc);
    const pubDate = stripHtml(extractTag(block, "pubDate"));
    const images = extractAllImages(rawDesc);
    const id = guid || link || title;
    if (id) items.push({ id, title, desc, link, pubDate, images, image: images[0] || "" });
  }
  if (items.length > 0) return items;

  // Atom <entry>
  const atomMatches = xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];
  for (const block of atomMatches) {
    const idTag = stripHtml(extractTag(block, "id"));
    const linkMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
    const link = linkMatch ? linkMatch[1].trim() : stripHtml(extractTag(block, "link"));
    const title = stripHtml(extractTag(block, "title"));
    const rawContent = extractTag(block, "content") || extractTag(block, "summary");
    const desc = stripHtml(rawContent);
    const pubDate = stripHtml(extractTag(block, "published") || extractTag(block, "updated"));
    const images = extractAllImages(rawContent);
    const id = idTag || link || title;
    if (id) items.push({ id, title, desc, link, pubDate, images, image: images[0] || "" });
  }
  return items;
}

function formatHkTime(rawDate) {
  if (!rawDate) return "";
  const dt = new Date(rawDate);
  if (Number.isNaN(dt.getTime())) return rawDate;
  const hk = new Date(dt.getTime() + 8 * 60 * 60 * 1000);
  const p = (n) => String(n).padStart(2, "0");
  return `${hk.getUTCFullYear()}-${p(hk.getUTCMonth() + 1)}-${p(hk.getUTCDate())} ${p(hk.getUTCHours())}:${p(hk.getUTCMinutes())}:${p(hk.getUTCSeconds())}`;
}

function extractXStatusId(val) {
  const m = String(val || "").match(/\/status\/(\d+)/i);
  return m ? m[1] : "";
}

function isItemAlreadySeen(seen, item, platform) {
  if (seen.includes(item.id)) return true;
  if (platform === "x") {
    const sid = extractXStatusId(item.id) || extractXStatusId(item.link);
    if (sid && seen.some((s) => extractXStatusId(s) === sid)) return true;
  }
  return false;
}

async function fetchFeedFromRssHub(bases, route, target = null) {
  const errors = [];
  let rateLimited = false;
  for (const base of bases) {
    const url = `${base}${route}`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; IdolsSNSBot/1.0)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 429) {
        rateLimited = true;
        errors.push(`${base} -> HTTP 429 ()`);
        continue;
      }
      const text = await res.text();
      if (res.ok && (text.includes("<rss") || text.includes("<feed"))) {
        return { ok: true, base, items: parseRssOrAtom(text) };
      }
      errors.push(`${base} -> HTTP ${res.status} (${text.slice(0, 80).replace(/\s+/g, " ")})`);
    } catch (err) {
      const msg = String(err);
      if (msg.includes("Timeout") || msg.includes("AbortError")) rateLimited = true;
      errors.push(`${base} -> ${msg}`);
    }
  }
  // X 帳號最終獨立備援：若所有 RSSHub 節點均超時／限流，改試 FxTwitter 免費 RSS
  if (target?.platform === "x" && target?.handle) {
    const fxUrl = `https://fxtwitter.com/${encodeURIComponent(target.handle)}/feed.xml`;
    try {
      const res = await fetch(fxUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; IdolsSNSBot/1.0)",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
        signal: AbortSignal.timeout(12000),
      });
      const text = await res.text();
      if (res.ok && (text.includes("<rss") || text.includes("<feed"))) {
        const items = parseRssOrAtom(text);
        if (items.length) {
          return { ok: true, base: "https://fxtwitter.com", items };
        }
      }
      errors.push(`https://fxtwitter.com -> HTTP ${res.status} (${text.slice(0, 60).replace(/\s+/g, " ")})`);
    } catch (err) {
      errors.push(`https://fxtwitter.com -> ${err}`);
    }
  }
  return { ok: false, rateLimited, errors };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildSourceReplyMarkup(url) {
  const safeUrl = String(url || "").trim();
  if (!/^https?:\/\//i.test(safeUrl)) return undefined;
  return {
    inline_keyboard: [[{ text: "🔗 Source Link", url: safeUrl }]],
  };
}

function buildSourceHtmlLink(url) {
  const safeUrl = String(url || "").trim();
  if (!/^https?:\/\//i.test(safeUrl)) return "";
  const attrUrl = escapeHtml(safeUrl).replace(/"/g, "&quot;");
  return `<a href="${attrUrl}">🔗 原文連結</a>`;
}

// 仿照 @TwitterPreviewbot：透過 FxTwitter API 補齊 X 推文的全部原圖與影片
async function fetchFxTwitterMedia(link) {
  const m = String(link || "").match(/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([^/?#]+)\/status\/(\d+)/i);
  if (!m) return null;
  const [, screenName, statusId] = m;
  try {
    const res = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(screenName)}/status/${statusId}`, {
      headers: { "User-Agent": "IdolsSNSBot/1.0" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const media = data?.tweet?.media;
    if (!media) return null;
    const items = [];
    for (const p of media.photos || []) {
      if (p?.url) items.push({ type: "photo", url: p.url });
    }
    for (const v of media.videos || []) {
      if (v?.url) items.push({ type: "video", url: v.url });
    }
    return items.length ? items.slice(0, 10) : null;
  } catch (err) {
    logEvent("fxtwitter_fetch_error", { link, error: String(err) });
    return null;
  }
}

const MAX_VIDEO_UPLOAD_BYTES = 45 * 1024 * 1024; // 避開 Telegram Bot API 50 MB 上限

async function fetchTikTokMedia(link) {
  const cleanLink = String(link || "").trim();
  if (!/tiktok\.com/i.test(cleanLink)) return null;
  let lastFail = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await sleep(1500);
    try {
      const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(cleanLink)}`, {
        headers: { "User-Agent": "IdolsSNSBot/1.0" },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) {
        lastFail = { status: res.status, link: cleanLink, attempt: attempt + 1 };
        continue;
      }
      const json = await res.json();
      if (json?.code !== 0 || !json?.data) {
        lastFail = { code: json?.code, msg: String(json?.msg || "").slice(0, 120), link: cleanLink, attempt: attempt + 1 };
        if (String(json?.msg || "").includes("1 day")) break; // 每日上限唔好無謂 retry
        continue;
      }
      const d = json.data;
      if (Array.isArray(d.images) && d.images.length) {
        const imgs = d.images.filter((u) => typeof u === "string" && u).slice(0, 10);
        if (imgs.length) return imgs.map((url) => ({ type: "photo", url }));
      }
      if (typeof d.play === "string" && d.play) {
        return [{ type: "video", url: d.play, size: Number(d.size || 0), id: String(d.id || "tiktok") }];
      }
      return null;
    } catch (err) {
      lastFail = { link: cleanLink, error: String(err), attempt: attempt + 1 };
    }
  }
  // 備用方案：當 tikwm JSON API 撞共享 IP 每日上限時，直接改用 tikwm 影片直鏈（不受 JSON API 每日限額影響）
  const vidMatch = cleanLink.match(/\/video\/(\d+)/i);
  if (vidMatch) {
    const vid = vidMatch[1];
    const directUrl = `https://www.tikwm.com/video/media/play/${vid}.mp4`;
    try {
      const head = await fetch(directUrl, {
        method: "HEAD",
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(12000),
      });
      const ct = (head.headers.get("content-type") || "").toLowerCase();
      const cl = Number(head.headers.get("content-length") || 0);
      if (head.ok && ct.startsWith("video/")) {
        logEvent("tiktok_direct_fallback_ok", { vid, size: cl });
        return [{ type: "video", url: directUrl, size: cl, id: vid }];
      }
    } catch (err) {
      logEvent("tiktok_direct_fallback_error", { vid, error: String(err) });
    }
  }
  if (lastFail) logEvent("tiktok_resolve_failed", lastFail);
  return null;
}

async function sendSourceButtonReply(env, replyMarkup, replyToMessageId, text = "🔗 Source Link") {
  if (!replyMarkup) return true;
  const apiBase = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}`;
  const payload = withSendTarget(env, {
    text,
    reply_markup: replyMarkup,
    disable_web_page_preview: true,
  });
  if (replyToMessageId) {
    payload.reply_parameters = { message_id: replyToMessageId };
  }
  try {
    const r = await fetch(`${apiBase}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (r.ok) await captureMessageIds(r);
    return r.ok;
  } catch (err) {
    logEvent("telegram_button_reply_error", { error: String(err) });
    return false;
  }
}

async function readTelegramError(res) {
  const raw = await res.text().catch(() => "");
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.description) return String(parsed.description).slice(0, 200);
  } catch {
    // non-JSON response
  }
  return raw.slice(0, 200).replace(/\s+/g, " ");
}

const MEMBER_LIST = Object.values(IG_STORY_USERS).map(({ name, tag }) => ({ name, tag }));
const MAX_MEMBER_ARCHIVE = 30;
const MEMBERS_PER_PAGE = 6;
const POSTS_PER_PAGE = 5;
const PINNED_MENU_KV_KEY = "pinned_menu_msg_id";
const TOPICS_CONFIG_KV_KEY = "topics_config";

let activeSendTarget = { chatId: null, threadId: null };
let currentSendMessageIds = [];

function getSendChatId(env) {
  return activeSendTarget.chatId || env.TG_CHAT_ID;
}

function withSendTarget(env, payload) {
  const out = { ...payload, chat_id: getSendChatId(env) };
  if (activeSendTarget.threadId) {
    out.message_thread_id = activeSendTarget.threadId;
  }
  return out;
}

function appendSendTarget(env, form) {
  form.append("chat_id", String(getSendChatId(env)));
  if (activeSendTarget.threadId) {
    form.append("message_thread_id", String(activeSendTarget.threadId));
  }
}

async function loadTopicsConfig(env) {
  if (!env.STATE_KV) return null;
  const raw = await env.STATE_KV.get(TOPICS_CONFIG_KV_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && parsed.chatId && parsed.threads) return parsed;
  } catch {
    // ignore malformed config
  }
  return null;
}

async function prepareSendTarget(env, tag, topicsConfig) {
  const cfg = topicsConfig !== undefined ? topicsConfig : await loadTopicsConfig(env);
  if (cfg && cfg.chatId) {
    const threadId = cfg.threads?.[tag] || null;
    activeSendTarget = { chatId: cfg.chatId, threadId };
    return { chatId: cfg.chatId, threadId, mirrorToGeneral: Boolean(threadId) };
  }
  activeSendTarget = { chatId: env.TG_CHAT_ID, threadId: null };
  return { chatId: env.TG_CHAT_ID, threadId: null, mirrorToGeneral: false };
}

async function mirrorToGeneralTopic(env, chatId, messageIds, sourceUrl = "") {
  const ids = (Array.isArray(messageIds) ? messageIds : [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .sort((a, b) => a - b);
  if (!chatId || !ids.length) return;
  if (ids.length > 1) {
    const r = await tgApi(env, "copyMessages", {
      chat_id: chatId,
      from_chat_id: chatId,
      message_ids: ids.slice(0, 100),
    });
    if (!r.ok) {
      logEvent("topics_mirror_failed", { count: ids.length, status: r.status, description: r.data?.description || "" });
    }
  } else {
    const payload = {
      chat_id: chatId,
      from_chat_id: chatId,
      message_id: ids[0],
    };
    const replyMarkup = buildSourceReplyMarkup(sourceUrl);
    if (replyMarkup) payload.reply_markup = replyMarkup;
    const r = await tgApi(env, "copyMessage", payload);
    if (!r.ok) {
      logEvent("topics_mirror_failed", { count: 1, status: r.status, description: r.data?.description || "" });
    }
  }
}

const SYNC_MOMO_TAGS = new Set(["綾瀬ことり", "遠藤莉乃", "鈴野みお"]);
const SYNC_MOMO_PLATFORMS = new Set(["x", "ig_post"]);
let lastPreparedSyncPayload = null;

async function syncPostToIdolsBot(env, payload) {
  if (!payload || !env.IDOLS_BOT || !env.ADMIN_SECRET) return false;
  if (!SYNC_MOMO_TAGS.has(payload.tag) || !SYNC_MOMO_PLATFORMS.has(payload.platform)) return false;
  try {
    const res = await env.IDOLS_BOT.fetch("https://idols-bot/sync-push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.ADMIN_SECRET}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      logEvent("sync_to_idols_ok", { tag: payload.tag, platform: payload.platform });
      return true;
    }
    logEvent("sync_to_idols_failed", { tag: payload.tag, platform: payload.platform, status: res.status, error: data?.error || "" });
    return false;
  } catch (err) {
    logEvent("sync_to_idols_error", { tag: payload.tag, platform: payload.platform, error: String(err) });
    return false;
  }
}

function resetSendMessageIds() {
  currentSendMessageIds = [];
}

function recordMessageIdsFromData(data) {
  const result = data?.result;
  if (Array.isArray(result)) {
    for (const m of result) {
      if (m?.message_id && !currentSendMessageIds.includes(m.message_id)) {
        currentSendMessageIds.push(m.message_id);
      }
    }
  } else if (result?.message_id && !currentSendMessageIds.includes(result.message_id)) {
    currentSendMessageIds.push(result.message_id);
  }
}

async function captureMessageIds(res) {
  const data = await res.json().catch(() => null);
  recordMessageIdsFromData(data);
  return data;
}

function archiveKvKey(tag) {
  return `archive:${tag}`;
}

async function recordMemberArchive(env, { tag, platform, hkTime, preview, messageIds, link }) {
  if (!env.STATE_KV || !tag || !Array.isArray(messageIds) || !messageIds.length) return;
  try {
    const key = archiveKvKey(tag);
    const raw = await env.STATE_KV.get(key);
    let list = [];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = [];
      }
    }
    const cleanPreview = String(preview || "").replace(/\s+/g, " ").trim().slice(0, 60);
    const entry = {
      p: platform || "x",
      t: hkTime || "",
      s: cleanPreview,
      m: messageIds.slice(0, 12),
      u: link || "",
    };
    list.unshift(entry);
    await env.STATE_KV.put(key, JSON.stringify(list.slice(0, MAX_MEMBER_ARCHIVE)));
  } catch (err) {
    logEvent("member_archive_error", { tag, error: String(err) });
  }
}

async function finishMediaGroup(env, data, extraText, replyMarkup) {
  recordMessageIdsFromData(data);
  const firstMessageId = data?.result?.[0]?.message_id || null;
  if (extraText) {
    await sendLongTelegramText(env, extraText, replyMarkup, firstMessageId);
  } else if (replyMarkup) {
    await sendSourceButtonReply(env, replyMarkup, firstMessageId, "👆 原文連結");
  }
  return { ok: true, firstMessageId };
}

async function sendTelegramMediaGroup(env, mediaItems, caption, extraText, replyMarkup) {
  const apiBase = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}`;
  const capped = mediaItems.slice(0, 10);
  const media = capped.map((m, idx) => {
    const entry = {
      type: m.type === "video" ? "video" : "photo",
      media: m.url,
    };
    if (idx === 0 && caption) {
      entry.caption = caption;
      entry.parse_mode = "HTML";
    }
    return entry;
  });

  try {
    const r = await fetch(`${apiBase}/sendMediaGroup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withSendTarget(env, { media })),
    });
    if (r.ok) {
      const data = await r.json().catch(() => null);
      return await finishMediaGroup(env, data, extraText, replyMarkup);
    }
    const description = await readTelegramError(r);
    logEvent("telegram_mediagroup_failed", { status: r.status, description });
  } catch (err) {
    logEvent("telegram_mediagroup_error", { error: String(err) });
  }

  // Fallback：當 Telegram 直抓 URL 失敗（如 WEBPAGE_CURL_FAILED），改由 Worker 下載全部媒體再以 attach:// 上傳相簿
  try {
    const form = new FormData();
    appendSendTarget(env, form);
    const attachedMedia = [];
    for (let i = 0; i < capped.length; i++) {
      const m = capped[i];
      const isVideo = m.type === "video";
      const maxBytes = isVideo ? 20 * 1024 * 1024 : 10 * 1024 * 1024;
      const mRes = await fetch(m.url, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(25000),
      });
      if (!mRes.ok) continue;
      const contentLen = Number(mRes.headers.get("content-length") || 0);
      if (contentLen && contentLen > maxBytes) continue;
      const buf = await mRes.arrayBuffer();
      if (!buf.byteLength || buf.byteLength > maxBytes) continue;
      const field = `media${attachedMedia.length}`;
      const mime = (mRes.headers.get("content-type") || (isVideo ? "video/mp4" : "image/jpeg")).split(";")[0].trim();
      const ext = isVideo ? "mp4" : mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
      form.append(field, new Blob([buf], { type: mime }), `${field}.${ext}`);
      const entry = { type: isVideo ? "video" : "photo", media: `attach://${field}` };
      if (isVideo) entry.supports_streaming = true;
      if (attachedMedia.length === 0 && caption) {
        entry.caption = caption;
        entry.parse_mode = "HTML";
      }
      attachedMedia.push(entry);
    }
    if (attachedMedia.length >= 2) {
      form.append("media", JSON.stringify(attachedMedia));
      const r2 = await fetch(`${apiBase}/sendMediaGroup`, { method: "POST", body: form });
      if (r2.ok) {
        logEvent("telegram_mediagroup_upload_ok", { count: attachedMedia.length });
        const data2 = await r2.json().catch(() => null);
        return await finishMediaGroup(env, data2, extraText, replyMarkup);
      }
      const desc2 = await readTelegramError(r2);
      logEvent("telegram_mediagroup_upload_failed", { status: r2.status, description: desc2 });
    }
  } catch (err) {
    logEvent("telegram_mediagroup_upload_error", { error: String(err) });
  }
  return { ok: false, firstMessageId: null };
}

async function sendTelegram(env, item, target) {
  resetSendMessageIds();
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    logEvent("telegram_missing_env");
    return false;
  }

  const meta = PLATFORM_META[target.platform];
  const hkTime = formatHkTime(item.pubDate);
  const rawBody = (item.desc || item.title || "").trim();
  const zhBody = rawBody ? await translateToZhTW(env, rawBody) : "";

  const headerLines = [
    escapeHtml(`${meta.icon} #${target.tag} | ${meta.label} 新動態`),
    `${escapeHtml(`團體：${target.group}（`)}<code>${escapeHtml(`@${target.handle}`)}</code>）`,
  ];
  if (hkTime) headerLines.push(escapeHtml(`📅 ${hkTime}（香港時間）`));

  const parts = [headerLines.join("\n")];
  if (rawBody) parts.push("---------------------------\n💌 [原文]\n" + escapeHtml(rawBody));
  if (zhBody) parts.push("---------------------------\n✨ [繁中翻譯]\n" + escapeHtml(zhBody));

  const fullText = parts.join("\n\n");
  const sourceHtmlLinkAlways = buildSourceHtmlLink(item.link);
  const extraBody = parts.slice(1).join("\n\n");
  const extraText = sourceHtmlLinkAlways ? (extraBody ? `${extraBody}\n\n${sourceHtmlLinkAlways}` : sourceHtmlLinkAlways) : extraBody;
  const replyMarkup = buildSourceReplyMarkup(item.link);
  const visibleLen =
    headerLines.join("\n").length +
    (rawBody ? rawBody.length + 45 : 0) +
    (zhBody ? zhBody.length + 45 : 0);
  const fitsCaption = visibleLen <= 980;
  const apiBase = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}`;

  // 優先使用 FxTwitter API 補齊 X 推文原圖／影片；TikTok 用 tikwm API 拎無水印 MP4／圖集
  let mediaItems = [];
  if (target.platform === "x" && item.link) {
    const fxMedia = await fetchFxTwitterMedia(item.link);
    if (fxMedia && fxMedia.length) {
      mediaItems = fxMedia;
    }
  } else if (target.platform === "tiktok" && item.link) {
    const ttMedia = await fetchTikTokMedia(item.link);
    if (ttMedia && ttMedia.length) {
      mediaItems = ttMedia;
    }
  }
  const rssImages = Array.isArray(item.images) && item.images.length
    ? item.images
    : (item.image ? [item.image] : []);
  if (!mediaItems.length) {
    mediaItems = rssImages.map((url) => ({ type: "photo", url }));
  }

  lastPreparedSyncPayload = {
    tag: target.tag,
    group: target.group,
    handle: target.handle,
    platform: target.platform,
    hkTime,
    rawBody,
    zhBody,
    mediaItems,
    link: item.link || "",
  };

  // 多圖 / 影片相簿（Telegram sendMediaGroup 不支援 reply_markup，改將連結直接嵌入 caption）
  if (mediaItems.length >= 2) {
    const sourceHtmlLink = fitsCaption ? buildSourceHtmlLink(item.link) : "";
    const groupCaption = fitsCaption
      ? (sourceHtmlLink ? `${fullText}\n\n${sourceHtmlLink}` : fullText)
      : headerLines.join("\n");
    const groupExtra = fitsCaption ? "" : extraText;
    const groupReplyMarkup = sourceHtmlLink ? undefined : replyMarkup;
    const mg = await sendTelegramMediaGroup(env, mediaItems, groupCaption, groupExtra, groupReplyMarkup);
    if (mg.ok) return true;
  }

  // 單一媒體（圖片或影片）：直接把 Source Link 獨立按鈕掛在下方
  if (mediaItems.length >= 1) {
    const first = mediaItems[0];
    const isVideo = first.type === "video";
    const endpoint = isVideo ? "sendVideo" : "sendPhoto";
    const captionForMedia = fitsCaption ? fullText : headerLines.join("\n");
    try {
      const payload = withSendTarget(env, {
        [isVideo ? "video" : "photo"]: first.url,
        caption: captionForMedia,
        parse_mode: "HTML",
      });
      if (isVideo) payload.supports_streaming = true;
      if (fitsCaption && replyMarkup) {
        payload.reply_markup = replyMarkup;
      }
      const r = await fetch(`${apiBase}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (r.ok) {
        await captureMessageIds(r);
        if (!fitsCaption) {
          return await sendLongTelegramText(env, extraText, replyMarkup);
        }
        return true;
      }
      const description = await readTelegramError(r);
      logEvent("telegram_media_fallback_to_text", { status: r.status, type: first.type, description });
    } catch (err) {
      logEvent("telegram_media_error", { error: String(err), type: first.type });
    }

    // TikTok 等影片若 Telegram 直抓 URL 失敗，改由 Worker 代下載再 FormData 上傳（限 <= 45 MB）
    if (isVideo && (!first.size || first.size <= MAX_VIDEO_UPLOAD_BYTES)) {
      try {
        const vRes = await fetch(first.url, {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
          signal: AbortSignal.timeout(45000),
        });
        if (vRes.ok) {
          const contentLen = Number(vRes.headers.get("content-length") || 0);
          if (!contentLen || contentLen <= MAX_VIDEO_UPLOAD_BYTES) {
            const buf = await vRes.arrayBuffer();
            if (buf.byteLength > 0 && buf.byteLength <= MAX_VIDEO_UPLOAD_BYTES) {
              const form = new FormData();
              appendSendTarget(env, form);
              form.append("caption", captionForMedia);
              form.append("parse_mode", "HTML");
              form.append("supports_streaming", "true");
              if (fitsCaption && replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
              form.append("video", new Blob([buf], { type: "video/mp4" }), `${first.id || "video"}.mp4`);
              const r = await fetch(`${apiBase}/sendVideo`, { method: "POST", body: form });
              if (r.ok) {
                await captureMessageIds(r);
                logEvent("telegram_video_upload_ok", { bytes: buf.byteLength, platform: target.platform });
                if (!fitsCaption) {
                  return await sendLongTelegramText(env, extraText, replyMarkup);
                }
                return true;
              }
              const description = await readTelegramError(r);
              logEvent("telegram_video_upload_failed", { status: r.status, description });
            }
          }
        }
      } catch (err) {
        logEvent("telegram_video_upload_error", { error: String(err) });
      }
    }

    // 單張圖片若 Telegram 直抓 URL 失敗（例如 400 failed to get HTTP URL content），改由 Worker 代下載再 FormData 上傳（限 <= 10 MB）
    if (!isVideo) {
      try {
        const pRes = await fetch(first.url, {
          headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
          signal: AbortSignal.timeout(25000),
        });
        if (pRes.ok) {
          const contentLen = Number(pRes.headers.get("content-length") || 0);
          if (!contentLen || contentLen <= 10 * 1024 * 1024) {
            const buf = await pRes.arrayBuffer();
            if (buf.byteLength > 0 && buf.byteLength <= 10 * 1024 * 1024) {
              const mime = (pRes.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
              const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
              const form = new FormData();
              appendSendTarget(env, form);
              form.append("caption", captionForMedia);
              form.append("parse_mode", "HTML");
              if (fitsCaption && replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
              form.append("photo", new Blob([buf], { type: mime }), `photo.${ext}`);
              const r = await fetch(`${apiBase}/sendPhoto`, { method: "POST", body: form });
              if (r.ok) {
                await captureMessageIds(r);
                logEvent("telegram_photo_upload_ok", { bytes: buf.byteLength, platform: target.platform });
                if (!fitsCaption) {
                  return await sendLongTelegramText(env, extraText, replyMarkup);
                }
                return true;
              }
              const description = await readTelegramError(r);
              logEvent("telegram_photo_upload_failed", { status: r.status, description });
            }
          }
        }
      } catch (err) {
        logEvent("telegram_photo_upload_error", { error: String(err) });
      }
    }

    // 影片完全失敗時，若 RSSHub 有縮圖就補送縮圖
    if (isVideo && rssImages.length) {
      try {
        const payload = withSendTarget(env, {
          photo: rssImages[0],
          caption: captionForMedia,
          parse_mode: "HTML",
        });
        if (fitsCaption && replyMarkup) payload.reply_markup = replyMarkup;
        const r = await fetch(`${apiBase}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (r.ok) {
          await captureMessageIds(r);
          if (!fitsCaption) return await sendLongTelegramText(env, extraText, replyMarkup);
          return true;
        }
      } catch (err) {
        logEvent("telegram_video_thumb_fallback_error", { error: String(err) });
      }
    }
  }

  return await sendLongTelegramText(env, fullText, replyMarkup);
}

async function runCheck(env, runAll = false) {
  const bases = getRssHubBases(env);
  const enableIg = env.ENABLE_INSTAGRAM === "true";
  const allTargets = TARGETS.filter((t) => t.platform !== "instagram" || enableIg);

  let activeTargets = allTargets;
  let startIdx = 0;
  let nextCursor = 0;
  let retryQueue = [];
  let retriedCount = 0;
  const targetByKey = new Map(allTargets.map((t) => [`${t.platform}:${t.handle}`, t]));

  if (!runAll && allTargets.length > BATCH_SIZE) {
    if (env.STATE_KV) {
      let prevStatus = null;
      const rawStatus = await env.STATE_KV.get(STATUS_KV_KEY);
      if (rawStatus) {
        try {
          prevStatus = JSON.parse(rawStatus);
        } catch {
          prevStatus = null;
        }
      }
      if (prevStatus && Number.isFinite(Number(prevStatus.nextCursor))) {
        startIdx = Number(prevStatus.nextCursor);
      } else {
        const rawCursor = await env.STATE_KV.get(CURSOR_KV_KEY);
        startIdx = Number.parseInt(rawCursor || "0", 10);
      }
      if (!Number.isFinite(startIdx) || startIdx < 0 || startIdx >= allTargets.length) {
        startIdx = 0;
      }
      if (prevStatus && Array.isArray(prevStatus.retryQueue)) {
        retryQueue = prevStatus.retryQueue.filter((k) => typeof k === "string" && targetByKey.has(k));
      } else {
        const rawRetry = await env.STATE_KV.get(RETRY_QUEUE_KV_KEY);
        if (rawRetry) {
          try {
            const parsed = JSON.parse(rawRetry);
            if (Array.isArray(parsed)) retryQueue = parsed.filter((k) => typeof k === "string" && targetByKey.has(k));
          } catch {
            retryQueue = [];
          }
        }
      }
    }

    // 每批最多優先補試 2 個上一批失敗嘅 feed，總數嚴格維持 BATCH_SIZE = 5
    const retryBatch = [];
    const seenBatchKeys = new Set();
    while (retryQueue.length && retryBatch.length < Math.min(2, BATCH_SIZE)) {
      const k = retryQueue.shift();
      if (!k || seenBatchKeys.has(k)) continue;
      const t = targetByKey.get(k);
      if (t) {
        retryBatch.push({ ...t, _retried: true });
        seenBatchKeys.add(k);
      }
    }
    retriedCount = retryBatch.length;

    const normalSlots = Math.max(0, BATCH_SIZE - retryBatch.length);
    const normalBatch = [];
    let cursor = startIdx;
    let scanned = 0;
    while (normalBatch.length < normalSlots && scanned < allTargets.length) {
      const candidate = allTargets[cursor];
      const ck = `${candidate.platform}:${candidate.handle}`;
      cursor = (cursor + 1) % allTargets.length;
      scanned += 1;
      if (!seenBatchKeys.has(ck)) {
        normalBatch.push(candidate);
        seenBatchKeys.add(ck);
      }
    }
    activeTargets = [...retryBatch, ...normalBatch];
    nextCursor = cursor;
  }

  const results = [];
  let sentCount = 0;
  const newlyFailedKeys = [];
  let consecutive429 = 0;

  for (let idx = 0; idx < activeTargets.length; idx++) {
    const target = activeTargets[idx];
    if (idx > 0) await sleep(3500);
    const meta = PLATFORM_META[target.platform];
    const route = meta.route(target.handle);
    const feedRes = await fetchFeedFromRssHub(bases, route, target);

    if (!feedRes.ok) {
      const tk = `${target.platform}:${target.handle}`;
      if (!runAll && !target._retried && !retryQueue.includes(tk) && !newlyFailedKeys.includes(tk)) {
        newlyFailedKeys.push(tk);
      }
      logEvent("feed_fetch_failed", {
        target: `${target.name}/${target.platform}`,
        retried: Boolean(target._retried),
        errors: feedRes.errors,
      });
      results.push({
        name: target.name,
        platform: target.platform,
        handle: target.handle,
        ok: false,
        retried: Boolean(target._retried),
        errors: feedRes.errors,
      });
      if (feedRes.rateLimited) {
        consecutive429 += 1;
        if (!runAll && consecutive429 >= 2 && idx + 1 < activeTargets.length) {
          for (let restIdx = idx + 1; restIdx < activeTargets.length; restIdx++) {
            const rt = activeTargets[restIdx];
            const rk = `${rt.platform}:${rt.handle}`;
            if (!retryQueue.includes(rk) && !newlyFailedKeys.includes(rk)) {
              newlyFailedKeys.push(rk);
            }
          }
          logEvent("feed_batch_429_cooldown", { skipped: activeTargets.length - idx - 1 });
          break;
        }
      } else {
        consecutive429 = 0;
      }
      continue;
    }
    consecutive429 = 0;

    const items = feedRes.items;
    if (!items.length) {
      results.push({ name: target.name, platform: target.platform, handle: target.handle, ok: true, items: 0 });
      continue;
    }

    const key = feedKey(target);
    let seen = [];
    if (env.STATE_KV) {
      const raw = await env.STATE_KV.get(key);
      if (raw) {
        try {
          seen = JSON.parse(raw);
        } catch {
          seen = [];
        }
      }
    }

    // 首次追蹤該帳號時，先記錄目前既有貼文 ID，避免第一次跑洗版
    if (!seen.length) {
      const initialIds = items.slice(0, MAX_SAVED_IDS).map((i) => i.id);
      if (env.STATE_KV) {
        await env.STATE_KV.put(key, JSON.stringify(initialIds));
      }
      results.push({
        name: target.name,
        platform: target.platform,
        handle: target.handle,
        ok: true,
        source: feedRes.base,
        seeded: initialIds.length,
        pushed: 0,
      });
      continue;
    }

    const newItems = [];
    for (const item of items) {
      if (isItemAlreadySeen(seen, item, target.platform)) break;
      newItems.push(item);
    }
    newItems.reverse();

    let pushed = 0;
    const topicsCfg = newItems.length ? await loadTopicsConfig(env) : null;
    for (const item of newItems) {
      const routeInfo = await prepareSendTarget(env, target.tag, topicsCfg);
      const ok = await sendTelegram(env, item, target);
      if (ok) {
        seen.unshift(item.id);
        pushed += 1;
        sentCount += 1;
        if (routeInfo.mirrorToGeneral) {
          await mirrorToGeneralTopic(env, routeInfo.chatId, currentSendMessageIds, item.link);
        }
        await syncPostToIdolsBot(env, lastPreparedSyncPayload);
        logEvent("tg_pushed", {
          name: target.name,
          platform: target.platform,
          handle: target.handle,
          id: item.id,
        });
        if (env.STATE_KV) {
          await env.STATE_KV.put(key, JSON.stringify(seen.slice(0, MAX_SAVED_IDS)));
          await recordMemberArchive(env, {
            tag: target.tag,
            platform: target.platform,
            hkTime: formatHkTime(item.pubDate),
            preview: item.desc || item.title || "",
            messageIds: [...currentSendMessageIds],
            link: item.link || "",
          });
        }
      }
    }

    results.push({
      name: target.name,
      platform: target.platform,
      handle: target.handle,
      ok: true,
      source: feedRes.base,
      retried: Boolean(target._retried),
      pushed,
    });
  }

  const nextRetryQueue = [...retryQueue, ...newlyFailedKeys].slice(0, 10);

  const summary = {
    checkedAt: new Date().toISOString(),
    batchStart: startIdx,
    nextCursor,
    retriedCount,
    retryQueueSize: nextRetryQueue.length,
    retryQueue: nextRetryQueue,
    allFeedsCount: allTargets.length,
    totalFeeds: activeTargets.length,
    okFeeds: results.filter((r) => r.ok).length,
    instagramEnabled: enableIg,
    sentCount,
    results,
  };

  if (!runAll && env.STATE_KV) {
    await env.STATE_KV.put(STATUS_KV_KEY, JSON.stringify(summary));
  }
  return summary;
}

async function sendTelegramStory(env, story) {
  resetSendMessageIds();
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    logEvent("telegram_missing_env");
    return false;
  }

  const username = String(story.creator_username || story.user?.username || "").toLowerCase();
  const info = IG_STORY_USERS[username] || { group: "IG", name: username, tag: username };
  const takenTs = story.taken_at_ts || story.taken_at;
  const hkTime = takenTs ? formatHkTime(Number(takenTs) > 1e12 ? Number(takenTs) : Number(takenTs) * 1000) : "";
  const isVideo = Boolean(story.is_video || story.media_type === 2 || story.video_url);
  const mediaUrl = isVideo
    ? (story.video_url || story.video_versions?.[0]?.url || story.media_url)
    : (story.media_url || story.image_versions?.items?.[0]?.url || story.thumbnail_url);

  const storyCaption = String(story.caption_text || "").trim();
  const storyZh = storyCaption ? await translateToZhTW(env, storyCaption) : "";
  const lines = [
    escapeHtml(`⏳ #${info.tag} | Instagram Story ${isVideo ? "影片" : "相片"}`),
    `${escapeHtml(`團體：${info.group}（`)}<code>${escapeHtml(`@${username}`)}</code>）`,
  ];
  if (hkTime) lines.push(escapeHtml(`📅 ${hkTime}（香港時間）`));
  if (storyCaption) {
    lines.push("---------------------------");
    lines.push("💌 [原文]\n" + escapeHtml(storyCaption.slice(0, 350)));
  }
  if (storyZh) {
    lines.push("---------------------------");
    lines.push("✨ [繁中翻譯]\n" + escapeHtml(storyZh.slice(0, 350)));
  }
  const caption = lines.join("\n");
  const replyMarkup = buildSourceReplyMarkup(story.story_permalink);
  const apiBase = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}`;

  if (mediaUrl) {
    // 優先下載影片/圖片二進位檔再上傳給 Telegram（避免 IG CDN 防盜鏈或短效連結失效）
    try {
      const mRes = await fetch(mediaUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(25000),
      });
      if (mRes.ok) {
        const buf = await mRes.arrayBuffer();
        const form = new FormData();
        appendSendTarget(env, form);
        form.append("caption", caption);
        form.append("parse_mode", "HTML");
        if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
        if (isVideo) {
          form.append("video", new Blob([buf], { type: "video/mp4" }), `story_${story.id}.mp4`);
          const r = await fetch(`${apiBase}/sendVideo`, { method: "POST", body: form });
          if (r.ok) {
            await captureMessageIds(r);
            return true;
          }
          const description = await readTelegramError(r);
          logEvent("tg_story_video_upload_failed", { status: r.status, description });
        } else {
          form.append("photo", new Blob([buf], { type: "image/jpeg" }), `story_${story.id}.jpg`);
          const r = await fetch(`${apiBase}/sendPhoto`, { method: "POST", body: form });
          if (r.ok) {
            await captureMessageIds(r);
            return true;
          }
          const description = await readTelegramError(r);
          logEvent("tg_story_photo_upload_failed", { status: r.status, description });
        }
      }
    } catch (err) {
      logEvent("tg_story_download_error", { error: String(err) });
    }

    // Fallback: 直接傳 URL
    try {
      const endpoint = isVideo ? "sendVideo" : "sendPhoto";
      const payload = withSendTarget(
        env,
        isVideo
          ? { video: mediaUrl, caption, parse_mode: "HTML" }
          : { photo: mediaUrl, caption, parse_mode: "HTML" },
      );
      if (replyMarkup) payload.reply_markup = replyMarkup;
      const r = await fetch(`${apiBase}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (r.ok) {
        await captureMessageIds(r);
        return true;
      }
      const description = await readTelegramError(r);
      logEvent("tg_story_url_fallback_failed", { status: r.status, type: isVideo ? "video" : "photo", description });
    } catch (err) {
      logEvent("tg_story_url_error", { error: String(err) });
    }
  }

  // 最後保底只送文字通知
  try {
    const payload = withSendTarget(env, { text: caption, parse_mode: "HTML", disable_web_page_preview: true });
    if (replyMarkup) payload.reply_markup = replyMarkup;
    const r = await fetch(`${apiBase}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (r.ok) {
      await captureMessageIds(r);
    } else {
      const description = await readTelegramError(r);
      logEvent("tg_story_text_failed", { status: r.status, description });
    }
    return r.ok;
  } catch (err) {
    logEvent("tg_story_text_error", { error: String(err) });
    return false;
  }
}

async function runStoriesCheck(env, seedOnly = false) {
  if (!env.APIFY_TOKEN) {
    logEvent("apify_stories_missing_token");
    return { ok: false, error: "缺少 APIFY_TOKEN Secret" };
  }

  const usernames = Object.keys(IG_STORY_USERS);
  let stories = [];
  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/${APIFY_STORY_ACTOR}/run-sync-get-dataset-items?token=${encodeURIComponent(env.APIFY_TOKEN)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames }),
        signal: AbortSignal.timeout(90000),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      const summary = { checkedAt: new Date().toISOString(), ok: false, status: res.status, error: errText.slice(0, 300) };
      logEvent("apify_stories_failed", { status: res.status, error: summary.error });
      if (env.STATE_KV) {
        await env.STATE_KV.put(STORIES_STATUS_KV_KEY, JSON.stringify(summary));
        await env.STATE_KV.put(STORIES_LAST_RUN_KV_KEY, String(Date.now()));
      }
      return summary;
    }
    stories = await res.json();
    if (!Array.isArray(stories)) stories = [];
  } catch (err) {
    const summary = { checkedAt: new Date().toISOString(), ok: false, error: String(err) };
    logEvent("apify_stories_error", { error: summary.error });
    if (env.STATE_KV) {
      await env.STATE_KV.put(STORIES_STATUS_KV_KEY, JSON.stringify(summary));
      await env.STATE_KV.put(STORIES_LAST_RUN_KV_KEY, String(Date.now()));
    }
    return summary;
  }

  let seen = [];
  if (env.STATE_KV) {
    const raw = await env.STATE_KV.get(STORIES_SEEN_KV_KEY);
    if (raw) {
      try {
        seen = JSON.parse(raw);
      } catch {
        seen = [];
      }
    }
  }

  // 依發佈時間由舊到新排序
  stories.sort((a, b) => Number(a.taken_at_ts || a.taken_at || 0) - Number(b.taken_at_ts || b.taken_at || 0));

  let pushed = 0;
  let seeded = 0;
  if (seedOnly || !seen.length) {
    for (const s of stories) {
      const sid = String(s.id || s.code || "");
      if (sid && !seen.includes(sid)) {
        seen.push(sid);
        seeded += 1;
      }
    }
  } else {
    const topicsCfg = await loadTopicsConfig(env);
    for (const s of stories) {
      const sid = String(s.id || s.code || "");
      if (!sid || seen.includes(sid)) continue;
      const username = String(s.creator_username || s.user?.username || s.username || "").toLowerCase();
      const info = IG_STORY_USERS[username] || { name: username, tag: username };
      const routeInfo = await prepareSendTarget(env, info.tag, topicsCfg);
      const ok = await sendTelegramStory(env, s);
      if (ok) {
        seen.push(sid);
        pushed += 1;
        if (routeInfo.mirrorToGeneral) {
          await mirrorToGeneralTopic(env, routeInfo.chatId, currentSendMessageIds, s.story_permalink || "");
        }
        const takenTs = s.taken_at_ts || s.taken_at;
        const hkTime = takenTs ? formatHkTime(Number(takenTs) > 1e12 ? Number(takenTs) : Number(takenTs) * 1000) : "";
        logEvent("tg_pushed", {
          name: info.name,
          platform: "ig_story",
          handle: username,
          id: sid,
        });
        await recordMemberArchive(env, {
          tag: info.tag,
          platform: "ig_story",
          hkTime,
          preview: String(s.caption_text || "").trim() || (s.is_video || s.media_type === 2 ? "Story 影片" : "Story 相片"),
          messageIds: [...currentSendMessageIds],
          link: s.story_permalink || "",
        });
      }
    }
  }

  if (env.STATE_KV) {
    await env.STATE_KV.put(STORIES_SEEN_KV_KEY, JSON.stringify(seen.slice(-MAX_SAVED_STORY_IDS)));
  }

  const summary = {
    checkedAt: new Date().toISOString(),
    ok: true,
    totalActiveStories: stories.length,
    seeded,
    pushed,
    usernames,
  };
  if (env.STATE_KV) {
    await env.STATE_KV.put(STORIES_STATUS_KV_KEY, JSON.stringify(summary));
    await env.STATE_KV.put(STORIES_LAST_RUN_KV_KEY, String(Date.now()));
  }
  return summary;
}

const TRANSLATION_ATTEMPTS = [
  { model: "gemini-3.5-flash-lite", generationConfig: null, retrySleepMs: 0, label: "gemini-3.5-flash-lite" },
  { model: "gemini-3.1-flash-lite", generationConfig: null, retrySleepMs: 0, label: "gemini-3.1-flash-lite" },
  { model: "gemini-4-hydrogen", generationConfig: { thinking_level: "low" }, retrySleepMs: 0, label: "gemini-4-hydrogen (fallback)" },
];

function extractInteractionText(data) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.steps)) {
    const texts = [];
    for (const step of data.steps) {
      if (step?.type !== "model_output") continue;
      for (const item of step.content || []) {
        if (item?.type === "text" && typeof item.text === "string" && item.text.trim()) {
          texts.push(item.text);
        }
      }
    }
    if (texts.length) return texts.join("\n").trim();
  }
  if (Array.isArray(data?.outputs)) {
    const out = data.outputs
      .filter((o) => o && (o.type === "text" || typeof o.text === "string"))
      .map((o) => o.text || "")
      .join("\n")
      .trim();
    if (out) return out;
  }
  return "";
}

function isUntranslatedJapanese(src, out) {
  const s = String(src || "").replace(/\s+/g, "");
  const o = String(out || "").replace(/\s+/g, "");
  if (!s || !o) return false;
  if (o === s) return true;
  const kanaRe = /[\u3040-\u30ff]/g;
  const srcKana = (s.match(kanaRe) || []).length;
  if (srcKana < 12) return false;
  const outKana = (o.match(kanaRe) || []).length;
  return outKana / srcKana >= 0.7;
}

async function translateToZhTW(env, jpText) {
  const clean = String(jpText || "").trim();
  if (!clean || !env.GEMINI_API_KEY) return "";

  const sysInst =
    "你是專業的日本偶像 SNS 翻譯員。" +
    "請將以下日文貼文（包括任何引用推文內容）自然流暢地翻譯成繁體中文，保留原本的可愛語氣、表情符號、換行與 #hashtag。" +
    "務必把日文翻譯成繁體中文，絕對不要原樣輸出日文。" +
    "只輸出翻譯後的繁體中文內容，不要附加任何額外解釋。";

  for (const attempt of TRANSLATION_ATTEMPTS) {
    try {
      const payload = {
        model: attempt.model,
        system_instruction: sysInst,
        input: clean,
        store: false,
      };
      if (attempt.generationConfig) payload.generation_config = attempt.generationConfig;

      const res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        logEvent("gemini_translate_err", {
          label: attempt.label,
          status: res.status,
          error: errBody.slice(0, 180).replace(/\s+/g, " "),
        });
        if (res.status === 402) {
          logEvent("gemini_credits_depleted", { status: 402 });
          return "";
        }
        if (res.status === 429) {
          continue;
        }
        if (attempt.retrySleepMs > 0) await sleep(attempt.retrySleepMs);
        continue;
      }
      const data = await res.json();
      const out = extractInteractionText(data);
      if (out) {
        if (isUntranslatedJapanese(clean, out)) {
          logEvent("gemini_translate_fallback_untranslated", { label: attempt.label });
          continue;
        }
        logEvent("gemini_translate_ok", { label: attempt.label });
        return out;
      }
      logEvent("gemini_translate_empty", { label: attempt.label });
    } catch (err) {
      logEvent("gemini_translate_err", { label: attempt.label, error: String(err) });
      if (attempt.retrySleepMs > 0) await sleep(attempt.retrySleepMs);
    }
  }
  return "";
}

async function sendLongTelegramText(env, text, replyMarkup, replyToMessageId) {
  const url = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`;
  const chunks = [];
  let current = "";
  for (const line of text.split(/(?<=\n)/)) {
    if (current.length + line.length > 3900) {
      if (current) {
        chunks.push(current.trimEnd());
        current = "";
      }
      let rest = line;
      while (rest.length > 3900) {
        chunks.push(rest.slice(0, 3900));
        rest = rest.slice(3900);
      }
      current = rest;
    } else {
      current += line;
    }
  }
  if (current.trim()) chunks.push(current.trimEnd());

  let allOk = true;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const isFirst = i === 0;
    const isLast = i === chunks.length - 1;
    try {
      const htmlPayload = withSendTarget(env, {
        text: chunk,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      });
      if (isFirst && replyToMessageId) htmlPayload.reply_parameters = { message_id: replyToMessageId };
      if (isLast && replyMarkup) htmlPayload.reply_markup = replyMarkup;

      let r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(htmlPayload),
      });
      if (!r.ok && r.status === 400) {
        const plainPayload = withSendTarget(env, { text: chunk, disable_web_page_preview: true });
        if (isFirst && replyToMessageId) plainPayload.reply_parameters = { message_id: replyToMessageId };
        if (isLast && replyMarkup) plainPayload.reply_markup = replyMarkup;
        r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(plainPayload),
        });
      }
      if (r.ok) {
        await captureMessageIds(r);
      } else {
        const description = await readTelegramError(r);
        logEvent("telegram_long_text_failed", { status: r.status, description });
        allOk = false;
      }
    } catch (err) {
      logEvent("telegram_long_text_error", { error: String(err) });
      allOk = false;
    }
  }
  return allOk;
}

async function sendTelegramIgPost(env, post) {
  resetSendMessageIds();
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) return false;

  const username = String(post.scraped_username || post.user?.username || "").toLowerCase();
  const info = IG_STORY_USERS[username] || { group: "IG", name: username, tag: username };
  const takenTs = post.taken_at;
  const hkTime = takenTs ? formatHkTime(Number(takenTs) > 1e12 ? Number(takenTs) : Number(takenTs) * 1000) : "";
  const captionText = typeof post.caption === "string" ? post.caption.trim() : (post.caption?.text || "").trim();
  const zhText = captionText ? await translateToZhTW(env, captionText) : "";
  const postUrl = post.post_url || (post.code ? `https://www.instagram.com/p/${post.code}/` : "");

  // 支援 IG 多圖輪播 (carousel_media)
  const imgUrls = [];
  if (Array.isArray(post.carousel_media)) {
    for (const c of post.carousel_media) {
      const u = c?.image_versions2?.candidates?.[0]?.url;
      if (u && !imgUrls.includes(u)) imgUrls.push(u);
      if (imgUrls.length >= 10) break;
    }
  }
  if (!imgUrls.length && post.image_url) {
    imgUrls.push(post.image_url);
  }

  lastPreparedSyncPayload = {
    tag: info.tag,
    group: info.group,
    handle: username,
    platform: "ig_post",
    hkTime,
    rawBody: captionText,
    zhBody: zhText,
    mediaItems: imgUrls.map((url) => ({ type: "photo", url })),
    link: postUrl,
  };

  const headerLines = [
    escapeHtml(`📸 #${info.tag} | Instagram 新貼文`),
    `${escapeHtml(`團體：${info.group}（`)}<code>${escapeHtml(`@${username}`)}</code>）`,
  ];
  if (hkTime) headerLines.push(escapeHtml(`📅 ${hkTime}（香港時間）`));

  const parts = [headerLines.join("\n")];
  if (captionText) {
    parts.push("---------------------------\n💌 [原文]\n" + escapeHtml(captionText));
  }
  if (zhText) {
    parts.push("---------------------------\n✨ [繁中翻譯]\n" + escapeHtml(zhText));
  }

  const fullText = parts.join("\n\n");
  const sourceHtmlLinkAlways = buildSourceHtmlLink(postUrl);
  const extraBody = parts.slice(1).join("\n\n");
  const extraText = sourceHtmlLinkAlways ? (extraBody ? `${extraBody}\n\n${sourceHtmlLinkAlways}` : sourceHtmlLinkAlways) : extraBody;
  const replyMarkup = buildSourceReplyMarkup(postUrl);
  const visibleLen =
    headerLines.join("\n").length +
    (captionText ? captionText.length + 45 : 0) +
    (zhText ? zhText.length + 45 : 0);
  const fitsCaption = visibleLen <= 980;
  const apiBase = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}`;
  let photoSent = false;

  if (imgUrls.length >= 2) {
    const mediaItems = imgUrls.map((url) => ({ type: "photo", url }));
    const sourceHtmlLink = fitsCaption ? buildSourceHtmlLink(postUrl) : "";
    const groupCaption = fitsCaption
      ? (sourceHtmlLink ? `${fullText}\n\n${sourceHtmlLink}` : fullText)
      : headerLines.join("\n");
    const groupExtra = fitsCaption ? "" : extraText;
    const groupReplyMarkup = sourceHtmlLink ? undefined : replyMarkup;
    const mg = await sendTelegramMediaGroup(env, mediaItems, groupCaption, groupExtra, groupReplyMarkup);
    if (mg.ok) return true;
  }

  const imgUrl = imgUrls[0] || "";
  if (imgUrl) {
    const captionForPhoto = fitsCaption ? fullText : headerLines.join("\n");
    try {
      const mRes = await fetch(imgUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" },
        signal: AbortSignal.timeout(20000),
      });
      if (mRes.ok) {
        const buf = await mRes.arrayBuffer();
        const form = new FormData();
        appendSendTarget(env, form);
        form.append("caption", captionForPhoto);
        form.append("parse_mode", "HTML");
        if (fitsCaption && replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
        form.append("photo", new Blob([buf], { type: "image/jpeg" }), `post_${post.code || "ig"}.jpg`);
        const r = await fetch(`${apiBase}/sendPhoto`, { method: "POST", body: form });
        if (r.ok) {
          await captureMessageIds(r);
          photoSent = true;
        } else {
          const description = await readTelegramError(r);
          logEvent("tg_ig_post_upload_failed", { status: r.status, description });
        }
      }
    } catch (err) {
      logEvent("tg_ig_post_download_error", { error: String(err) });
    }

    if (!photoSent) {
      try {
        const payload = withSendTarget(env, {
          photo: imgUrl,
          caption: captionForPhoto,
          parse_mode: "HTML",
        });
        if (fitsCaption && replyMarkup) payload.reply_markup = replyMarkup;
        const r = await fetch(`${apiBase}/sendPhoto`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (r.ok) {
          await captureMessageIds(r);
          photoSent = true;
        } else {
          const description = await readTelegramError(r);
          logEvent("tg_ig_post_url_failed", { status: r.status, description });
        }
      } catch (err) {
        logEvent("tg_ig_post_url_error", { error: String(err) });
      }
    }
  }

  if (photoSent && fitsCaption) return true;
  if (photoSent && !fitsCaption) {
    return await sendLongTelegramText(env, extraText, replyMarkup);
  }
  return await sendLongTelegramText(env, fullText, replyMarkup);
}

async function runIgPostsCheck(env, seedOnly = false) {
  if (!env.APIFY_TOKEN) {
    logEvent("apify_ig_posts_missing_token");
    return { ok: false, error: "缺少 APIFY_TOKEN Secret" };
  }

  const usernames = Object.keys(IG_STORY_USERS);
  let posts = [];
  try {
    const res = await fetch(
      `https://api.apify.com/v2/acts/${APIFY_POST_ACTOR}/run-sync-get-dataset-items?token=${encodeURIComponent(env.APIFY_TOKEN)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames, resultsLimit: 1 }),
        signal: AbortSignal.timeout(90000),
      },
    );
    if (!res.ok) {
      const errText = await res.text();
      const summary = { checkedAt: new Date().toISOString(), ok: false, status: res.status, error: errText.slice(0, 300) };
      logEvent("apify_ig_posts_failed", { status: res.status, error: summary.error });
      if (env.STATE_KV) {
        await env.STATE_KV.put(IG_POSTS_STATUS_KV_KEY, JSON.stringify(summary));
        await env.STATE_KV.put(IG_POSTS_LAST_RUN_KV_KEY, String(Date.now()));
      }
      return summary;
    }
    posts = await res.json();
    if (!Array.isArray(posts)) posts = [];
  } catch (err) {
    const summary = { checkedAt: new Date().toISOString(), ok: false, error: String(err) };
    logEvent("apify_ig_posts_error", { error: summary.error });
    if (env.STATE_KV) {
      await env.STATE_KV.put(IG_POSTS_STATUS_KV_KEY, JSON.stringify(summary));
      await env.STATE_KV.put(IG_POSTS_LAST_RUN_KV_KEY, String(Date.now()));
    }
    return summary;
  }

  let seen = [];
  if (env.STATE_KV) {
    const raw = await env.STATE_KV.get(IG_POSTS_SEEN_KV_KEY);
    if (raw) {
      try {
        seen = JSON.parse(raw);
      } catch {
        seen = [];
      }
    }
  }

  posts.sort((a, b) => Number(a.taken_at || 0) - Number(b.taken_at || 0));

  let pushed = 0;
  let seeded = 0;
  if (seedOnly || !seen.length) {
    for (const p of posts) {
      const pid = String(p.id || p.code || "");
      if (pid && !seen.includes(pid)) {
        seen.push(pid);
        seeded += 1;
      }
    }
  } else {
    const topicsCfg = await loadTopicsConfig(env);
    for (const p of posts) {
      const pid = String(p.id || p.code || "");
      if (!pid || seen.includes(pid)) continue;
      const username = String(p.scraped_username || p.user?.username || "").toLowerCase();
      const info = IG_STORY_USERS[username] || { name: username, tag: username };
      const routeInfo = await prepareSendTarget(env, info.tag, topicsCfg);
      const ok = await sendTelegramIgPost(env, p);
      if (ok) {
        seen.push(pid);
        pushed += 1;
        const postUrl = p.post_url || (p.code ? `https://www.instagram.com/p/${p.code}/` : "");
        if (routeInfo.mirrorToGeneral) {
          await mirrorToGeneralTopic(env, routeInfo.chatId, currentSendMessageIds, postUrl);
        }
        await syncPostToIdolsBot(env, lastPreparedSyncPayload);
        const takenTs = p.taken_at;
        const hkTime = takenTs ? formatHkTime(Number(takenTs) > 1e12 ? Number(takenTs) : Number(takenTs) * 1000) : "";
        const cap = typeof p.caption === "string" ? p.caption.trim() : (p.caption?.text || "").trim();
        logEvent("tg_pushed", {
          name: info.name,
          platform: "ig_post",
          handle: username,
          id: pid,
        });
        await recordMemberArchive(env, {
          tag: info.tag,
          platform: "ig_post",
          hkTime,
          preview: cap || "Instagram 新貼文",
          messageIds: [...currentSendMessageIds],
          link: postUrl,
        });
      }
    }
  }

  if (env.STATE_KV) {
    await env.STATE_KV.put(IG_POSTS_SEEN_KV_KEY, JSON.stringify(seen.slice(-MAX_SAVED_IG_POST_IDS)));
  }

  const summary = {
    checkedAt: new Date().toISOString(),
    ok: true,
    totalFetched: posts.length,
    seeded,
    pushed,
    usernames,
  };
  if (env.STATE_KV) {
    await env.STATE_KV.put(IG_POSTS_STATUS_KV_KEY, JSON.stringify(summary));
    await env.STATE_KV.put(IG_POSTS_LAST_RUN_KV_KEY, String(Date.now()));
  }
  return summary;
}

async function tgApi(env, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok && Boolean(data?.ok), status: res.status, data };
}

function platformShortIcon(p) {
  if (p === "x") return "𝕏";
  if (p === "tiktok") return "🎵";
  if (p === "ig_story") return "⏳";
  if (p === "ig_post" || p === "instagram") return "📸";
  return "📌";
}

function renderMemberMenu() {
  const keyboard = [];
  if (MEMBER_LIST.length > 0) {
    // 第一行獨立顯示 Rain Tree（公式），其餘 16 位成員每行 2 人一次過列晒
    keyboard.push([{ text: MEMBER_LIST[0].name, callback_data: "p:0:0" }]);
    for (let i = 1; i < MEMBER_LIST.length; i += 2) {
      const row = [];
      for (let j = i; j < Math.min(i + 2, MEMBER_LIST.length); j++) {
        row.push({ text: MEMBER_LIST[j].name, callback_data: `p:${j}:0` });
      }
      keyboard.push(row);
    }
  }

  const text =
    "📚 <b>Rain Tree 成員推送目錄</b>\n" +
    "請選擇成員查看最近推送紀錄（點擊貼文即可重溫完整圖文／影片）：";
  return { text, reply_markup: { inline_keyboard: keyboard } };
}

async function loadMemberArchive(env, tag) {
  if (!env.STATE_KV || !tag) return [];
  const raw = await env.STATE_KV.get(archiveKvKey(tag));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function replayAllMemberPosts(env, targetChatId, memberIdx) {
  const member = MEMBER_LIST[memberIdx];
  if (!member) return { ok: false, count: 0 };
  const list = await loadMemberArchive(env, member.tag);

  if (!list.length) {
    await tgApi(env, "sendMessage", {
      chat_id: targetChatId,
      text:
        `📂 <b>#${escapeHtml(member.tag)}</b>（${escapeHtml(member.name)}）\n\n` +
        "暫未有新收錄的歷史推送紀錄。\n之後有新動態發出時會自動收錄於此！",
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [[{ text: "📚 選擇其他成員", callback_data: "m:0" }]],
      },
    });
    return { ok: true, count: 0 };
  }

  // 收集全部已收錄的 Channel message_id，依舊到新嚴格遞增排序，用 copyMessages 一次過送晒
  const allMsgIds = [];
  const seenIds = new Set();
  for (const entry of list) {
    if (!Array.isArray(entry.m)) continue;
    for (const id of entry.m) {
      const n = Number(id);
      if (Number.isInteger(n) && n > 0 && !seenIds.has(n)) {
        seenIds.add(n);
        allMsgIds.push(n);
      }
    }
  }
  allMsgIds.sort((a, b) => a - b);

  const topicsCfg = await loadTopicsConfig(env);
  const fromChatId = topicsCfg?.chatId || env.TG_CHAT_ID;

  let copiedOk = false;
  if (allMsgIds.length) {
    copiedOk = true;
    for (let i = 0; i < allMsgIds.length; i += 50) {
      const chunk = allMsgIds.slice(i, i + 50);
      const r = await tgApi(env, "copyMessages", {
        chat_id: targetChatId,
        from_chat_id: fromChatId,
        message_ids: chunk,
      });
      if (!r.ok) {
        copiedOk = false;
        break;
      }
    }
  }

  // 後備：若整批 copyMessages 遇到已被刪除的訊息，逐條由舊到新補送
  if (!copiedOk) {
    const oldestFirst = [...list].reverse();
    for (const entry of oldestFirst) {
      const ids = Array.isArray(entry.m) ? entry.m.map(Number).filter((n) => Number.isInteger(n) && n > 0).sort((a, b) => a - b) : [];
      if (ids.length > 1) {
        const r = await tgApi(env, "copyMessages", {
          chat_id: targetChatId,
          from_chat_id: fromChatId,
          message_ids: ids,
        });
        if (r.ok) continue;
      } else if (ids.length === 1) {
        const r = await tgApi(env, "copyMessage", {
          chat_id: targetChatId,
          from_chat_id: fromChatId,
          message_id: ids[0],
        });
        if (r.ok) continue;
      }
      if (entry.u) {
        await tgApi(env, "sendMessage", {
          chat_id: targetChatId,
          text: `${platformShortIcon(entry.p)} <b>#${escapeHtml(member.tag)}</b> ${escapeHtml(entry.t)}\n${escapeHtml(entry.s)}`,
          parse_mode: "HTML",
          reply_markup: buildSourceReplyMarkup(entry.u),
        });
      }
    }
  }

  await tgApi(env, "sendMessage", {
    chat_id: targetChatId,
    text: `✅ 已傳送 <b>#${escapeHtml(member.tag)}</b> 全部 <b>${list.length}</b> 條收錄推送`,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [[{ text: "📚 選擇其他成員", callback_data: "m:0" }]],
    },
  });
  return { ok: true, count: list.length };
}

const MEMBER_TOPIC_STYLE = {
  RainTree: { prefix: "🌳", iconColor: 0x8eee98, emojis: ["📢", "📣", "🌳", "⭐", "💎", "🔥"] },
  朝宮日向: { prefix: "💚", iconColor: 0x8eee98, emojis: ["💚", "🍀", "🌿", "🌲", "🌱", "⭐"] },
  綾瀬ことり: { prefix: "💜", iconColor: 0xcb86db, emojis: ["💜", "🔮", "🦄", "🎵", "🎶", "⭐"] },
  市原紬希: { prefix: "💛🤍", iconColor: 0xffd67e, emojis: ["💛", "⭐", "🌟", "✨", "⚡", "🏆"] },
  遠藤莉乃: { prefix: "🩷🩵", iconColor: 0xff93b2, emojis: ["💗", "💖", "🌸", "🍓", "🎀", "❤"] },
  片瀬真花: { prefix: "🩷🧡", iconColor: 0xff93b2, emojis: ["🧡", "🌺", "🌷", "🔥", "💖", "⭐"] },
  加藤柊: { prefix: "❤️", iconColor: 0xfb6f5f, emojis: ["❤", "❤️", "🔥", "🌹", "🍎", "🎈"] },
  佐藤莉華: { prefix: "🤍", iconColor: 0x6fb9f0, emojis: ["🤍", "❄", "❄️", "💎", "☁", "✨"] },
  鈴野みお: { prefix: "🩷🤍", iconColor: 0xff93b2, emojis: ["🌸", "🎀", "🐰", "💗", "✨", "💖"] },
  永瀬真梨: { prefix: "🩷❤️", iconColor: 0xfb6f5f, emojis: ["🌷", "🍓", "🌹", "❤", "❤️", "🔥"] },
  仲俣美希: { prefix: "💛🧡", iconColor: 0xffd67e, emojis: ["🌻", "🍋", "⚡", "💛", "🧡", "🌟"] },
  新野楓果: { prefix: "❤️🩵", iconColor: 0xfb6f5f, emojis: ["🍁", "🎈", "🎯", "🔥", "❤", "💎"] },
  橋本真希: { prefix: "🩵", iconColor: 0x6fb9f0, emojis: ["💎", "💧", "❄", "💙", "🌊", "⭐"] },
  葉山莉瑚: { prefix: "💚🤍", iconColor: 0x8eee98, emojis: ["🍀", "🌱", "🌿", "💚", "🌲", "✨"] },
  水野乃愛: { prefix: "🩷🩷", iconColor: 0xff93b2, emojis: ["💖", "💞", "💕", "💗", "🎀", "🌸"] },
  百瀬紗菜: { prefix: "🌸", iconColor: 0xff93b2, emojis: ["🍑", "🌸", "🌷", "🌺", "💗", "🎀"] },
  吉川海未: { prefix: "💙💜", iconColor: 0x6fb9f0, emojis: ["🌊", "💙", "🐳", "🔮", "💜", "💎"] },
};

function normalizeEmojiKey(e) {
  return String(e || "").replace(/\uFE0F/g, "");
}

async function resolveTopicIconMap(env, members) {
  const res = await tgApi(env, "getForumTopicIconStickers", {});
  const stickers = Array.isArray(res.data?.result) ? res.data.result : [];
  const byEmoji = new Map();
  for (const s of stickers) {
    if (!s?.custom_emoji_id) continue;
    const key = normalizeEmojiKey(s.emoji);
    if (key && !byEmoji.has(key)) byEmoji.set(key, s);
  }

  const usedIds = new Set();
  const result = {};
  let fallbackIdx = 0;

  for (const m of members) {
    const style = MEMBER_TOPIC_STYLE[m.tag] || { prefix: "✨", iconColor: 0x6fb9f0, emojis: ["⭐"] };
    let chosen = null;
    for (const em of style.emojis) {
      const candidate = byEmoji.get(normalizeEmojiKey(em));
      if (candidate && !usedIds.has(candidate.custom_emoji_id)) {
        chosen = candidate;
        break;
      }
    }
    if (!chosen) {
      for (const em of style.emojis) {
        const candidate = byEmoji.get(normalizeEmojiKey(em));
        if (candidate) {
          chosen = candidate;
          break;
        }
      }
    }
    if (!chosen && stickers.length) {
      while (fallbackIdx < stickers.length && usedIds.has(stickers[fallbackIdx].custom_emoji_id)) {
        fallbackIdx += 1;
      }
      chosen = stickers[fallbackIdx % stickers.length];
      fallbackIdx += 1;
    }
    if (chosen) usedIds.add(chosen.custom_emoji_id);
    result[m.tag] = {
      name: `${style.prefix} ${m.name}`,
      iconColor: style.iconColor,
      iconCustomEmojiId: chosen?.custom_emoji_id || null,
      iconEmoji: chosen?.emoji || null,
    };
  }
  return { stickersCount: stickers.length, map: result };
}

async function styleExistingTopics(env) {
  const cfg = await loadTopicsConfig(env);
  if (!cfg || !cfg.chatId || !cfg.threads) {
    return { ok: false, error: "尚未設定話題群組，請先在群組執行 /setup_topics" };
  }
  const members = MEMBER_LIST.slice(1);
  const { stickersCount, map } = await resolveTopicIconMap(env, members);
  const results = [];
  let updated = 0;

  for (const m of members) {
    const threadId = cfg.threads[m.tag];
    if (!threadId) {
      results.push({ member: m.name, ok: false, error: "missing threadId" });
      continue;
    }
    const st = map[m.tag];
    const payload = {
      chat_id: cfg.chatId,
      message_thread_id: threadId,
      name: st.name,
    };
    if (st.iconCustomEmojiId) {
      payload.icon_custom_emoji_id = st.iconCustomEmojiId;
    }
    const r = await tgApi(env, "editForumTopic", payload);
    const ok = r.ok || String(r.data?.description || "").includes("TOPIC_NOT_MODIFIED");
    if (ok) updated += 1;
    results.push({
      member: m.name,
      topicName: st.name,
      iconEmoji: st.iconEmoji,
      ok,
      description: r.ok ? "updated" : r.data?.description || String(r.status),
    });
    await sleep(350);
  }
  return { ok: updated === members.length, chatId: cfg.chatId, stickersCount, updated, total: members.length, results };
}

async function setupForumTopics(env, msg) {
  const chat = msg.chat;
  const chatId = chat.id;
  const replyThreadId = msg.message_thread_id || undefined;
  const reply = (text) => {
    const payload = { chat_id: chatId, text, parse_mode: "HTML" };
    if (replyThreadId) payload.message_thread_id = replyThreadId;
    return tgApi(env, "sendMessage", payload);
  };

  // 驗證管理員權限（支援匿名管理員）
  const isAnonAdmin = msg.sender_chat?.id === chatId || msg.from?.id === 1087968824;
  if (!isAnonAdmin) {
    const userId = msg.from?.id;
    if (!userId) return;
    const cm = await tgApi(env, "getChatMember", { chat_id: chatId, user_id: userId });
    const status = cm.data?.result?.status;
    if (status !== "creator" && status !== "administrator") {
      await reply("❌ 只有群組管理員可以執行 /setup_topics。");
      return;
    }
  }

  if (!chat.is_forum) {
    await reply(
      "⚠️ 此群組尚未開啟「話題（Topics）」功能。\n" +
      "請先在群組設定開啟「話題（Topics）」，確認已把本 Bot 設為管理員並勾選「管理話題（Manage Topics）」，然後再輸入 /setup_topics。",
    );
    return;
  }

  await reply("⚙️ 正在設定「📋 全部動態」及建立官方＋16 位成員專屬話題（共 18 個分區），請稍候約 10 秒…");

  const renameRes = await tgApi(env, "editGeneralForumTopic", {
    chat_id: chatId,
    name: "📋 全部動態",
  });

  const existing = await loadTopicsConfig(env);
  const threads = existing && String(existing.chatId) === String(chatId) ? { ...(existing.threads || {}) } : {};

  let created = 0;
  let reused = 0;
  const failed = [];
  const members = MEMBER_LIST; // 官方 + 16 位成員（共 17 個專屬話題 + 1 個全部動態）
  const { map: styleMap } = await resolveTopicIconMap(env, members);

  for (const m of members) {
    const st = styleMap[m.tag];
    if (threads[m.tag]) {
      reused += 1;
      continue;
    }
    const payload = {
      chat_id: chatId,
      name: st?.name || m.name,
      icon_color: st?.iconColor || 0x6fb9f0,
    };
    if (st?.iconCustomEmojiId) payload.icon_custom_emoji_id = st.iconCustomEmojiId;
    const res = await tgApi(env, "createForumTopic", payload);
    const tid = res.data?.result?.message_thread_id;
    if (res.ok && tid) {
      threads[m.tag] = tid;
      created += 1;
    } else {
      failed.push(`${m.name} (${res.data?.description || res.status})`);
    }
    await sleep(350);
  }

  const config = {
    chatId,
    title: chat.title || "",
    threads,
    updatedAt: new Date().toISOString(),
  };
  if (env.STATE_KV) {
    await env.STATE_KV.put(TOPICS_CONFIG_KV_KEY, JSON.stringify(config));
  }

  const lines = [
    "✅ <b>Rain Tree 話題群組設定完成！</b>",
    "",
    `• 一般話題改名「📋 全部動態」：${renameRes.ok ? "成功" : `略過（${escapeHtml(renameRes.data?.description || "已設定或權限不足")}）`}`,
    `• 成員專屬話題：新建 ${created} 個、沿用 ${reused} 個（共 ${Object.keys(threads).length} / ${members.length} 位）`,
    "",
    "📌 <b>之後推送規則：</b>",
    "• 16 位成員的新動態 → 自動發到<b>該成員專屬話題</b>，並同步複製一份到「<b>📋 全部動態</b>」",
    "• Rain Tree（公式）新動態 → 直接發到「<b>📋 全部動態</b>」",
  ];
  if (failed.length) {
    lines.push("", `⚠️ 以下話題建立失敗（可再執行 /setup_topics 補建）：\n${escapeHtml(failed.join("\n"))}`);
  }

  // 總結直接發到「📋 全部動態」（General 話題）
  await tgApi(env, "sendMessage", {
    chat_id: chatId,
    text: lines.join("\n"),
    parse_mode: "HTML",
  });
}

async function handleTelegramWebhook(env, update) {
  if (!env.TG_BOT_TOKEN || !update || typeof update !== "object") return;

  if (update.message) {
    const chatType = update.message.chat?.type;
    const text = String(update.message.text || "").trim();

    if ((chatType === "supergroup" || chatType === "group") && /^\/setup_topics(?:@\w+)?\b/i.test(text)) {
      await setupForumTopics(env, update.message);
      return;
    }

    if (chatType === "private") {
      const chatId = update.message.chat.id;
      if (/^\/(start|menu|members)\b/i.test(text)) {
        const view = renderMemberMenu();
        await tgApi(env, "sendMessage", {
          chat_id: chatId,
          text: view.text,
          parse_mode: "HTML",
          reply_markup: view.reply_markup,
        });
      }
      return;
    }
    return;
  }

  if (update.callback_query) {
    const cq = update.callback_query;
    const data = String(cq.data || "");
    const chatId = cq.message?.chat?.id;

    if (data === "noop") {
      await tgApi(env, "answerCallbackQuery", { callback_query_id: cq.id });
      return;
    }

    if (data.startsWith("m:") && chatId) {
      const view = renderMemberMenu();
      await tgApi(env, "sendMessage", {
        chat_id: chatId,
        text: view.text,
        parse_mode: "HTML",
        reply_markup: view.reply_markup,
      });
      await tgApi(env, "answerCallbackQuery", { callback_query_id: cq.id });
      return;
    }

    if (data.startsWith("p:") && chatId) {
      const [, idxStr] = data.split(":");
      const memberIdx = Number.parseInt(idxStr, 10) || 0;
      const member = MEMBER_LIST[memberIdx];
      await tgApi(env, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: member ? `正在傳送 ${member.name} 全部推送…` : "載入中…",
      });
      await replayAllMemberPosts(env, chatId, memberIdx);
      return;
    }

    await tgApi(env, "answerCallbackQuery", { callback_query_id: cq.id });
  }
}

async function setupTelegramWebhook(env, origin) {
  if (!env.TG_BOT_TOKEN) return { ok: false, error: "missing TG_BOT_TOKEN" };
  const webhookUrl = `${origin}/webhook`;
  const wh = await tgApi(env, "setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message", "callback_query"],
  });
  const cmds = await tgApi(env, "setMyCommands", {
    commands: [
      { command: "menu", description: "📚 開啟 Rain Tree 成員推送目錄" },
      { command: "start", description: "📚 開始使用成員導覽" },
    ],
  });
  return { ok: wh.ok, webhookUrl, setWebhook: wh.data, setMyCommands: cmds.data };
}

function buildPinnedChannelMenuText() {
  const officialTag = `#${MEMBER_LIST[0].tag}`;
  const memberTags = MEMBER_LIST.slice(1).map((m) => `#${m.tag}`);
  const lines = [];
  for (let i = 0; i < memberTags.length; i += 4) {
    lines.push(memberTags.slice(i, i + 4).join("  "));
  }
  return (
    "📚 <b>Rain Tree 成員推送目錄</b>\n\n" +
    "🔎 <b>Channel 內一鍵篩選全部舊 Post</b>（點擊成員名）：\n" +
    `${escapeHtml(officialTag)}\n` +
    `${escapeHtml(lines.join("\n"))}\n\n` +
    "👇 或點擊下方按鈕由機器人一次過發送該成員全部新收錄推送："
  );
}

async function pinChannelMenu(env, force = false) {
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    return { ok: false, error: "missing TG_BOT_TOKEN or TG_CHAT_ID" };
  }
  const me = await tgApi(env, "getMe", {});
  const botUsername = me.data?.result?.username;
  if (!botUsername) return { ok: false, error: "failed to resolve bot username", me: me.data };

  const deepLink = `https://t.me/${botUsername}?start=menu`;
  const text = buildPinnedChannelMenuText();
  const replyMarkup = {
    inline_keyboard: [[{ text: "📚 成員目錄", url: deepLink }]],
  };

  if (!force && env.STATE_KV) {
    const existingId = await env.STATE_KV.get(PINNED_MENU_KV_KEY);
    if (existingId) {
      const edited = await tgApi(env, "editMessageText", {
        chat_id: env.TG_CHAT_ID,
        message_id: Number(existingId),
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: replyMarkup,
      });
      return { ok: edited.ok, updatedInPlace: true, messageId: Number(existingId), deepLink, edited: edited.data };
    }
  }

  const sent = await tgApi(env, "sendMessage", {
    chat_id: env.TG_CHAT_ID,
    text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: replyMarkup,
  });
  if (!sent.ok) return { ok: false, step: "sendMessage", data: sent.data };

  const messageId = sent.data.result.message_id;
  const pinned = await tgApi(env, "pinChatMessage", {
    chat_id: env.TG_CHAT_ID,
    message_id: messageId,
    disable_notification: true,
  });
  if (env.STATE_KV) {
    await env.STATE_KV.put(PINNED_MENU_KV_KEY, String(messageId));
  }
  return { ok: pinned.ok, messageId, deepLink, pinned: pinned.data };
}

async function getOldChannelInfo(env) {
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    return { ok: false, error: "missing TG_BOT_TOKEN or TG_CHAT_ID" };
  }
  const r = await tgApi(env, "getChat", { chat_id: env.TG_CHAT_ID });
  if (!r.ok) return { ok: false, status: r.status, error: r.data?.description || "getChat failed" };
  const c = r.data?.result || {};
  return {
    ok: true,
    type: c.type || "",
    title: c.title || "",
    username: c.username || null,
    isPublic: Boolean(c.username),
  };
}

async function copyIdsToTopic(env, fromChatId, toChatId, threadId, ids) {
  const clean = (Array.isArray(ids) ? ids : [])
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .sort((a, b) => a - b);
  if (!clean.length) return { ok: false, error: "empty ids" };

  const base = {
    chat_id: toChatId,
    from_chat_id: fromChatId,
    disable_notification: true,
  };
  if (threadId) base.message_thread_id = threadId;

  const callCopy = async () => {
    if (clean.length > 1) {
      return tgApi(env, "copyMessages", { ...base, message_ids: clean.slice(0, 100) });
    }
    return tgApi(env, "copyMessage", { ...base, message_id: clean[0] });
  };

  let r = await callCopy();
  if (!r.ok && r.status === 429) {
    const retryAfter = Math.min(Number(r.data?.parameters?.retry_after || 5), 25);
    await sleep((retryAfter + 1) * 1000);
    r = await callCopy();
  }
  return r;
}

async function migrateOldPostsBatch(env, items) {
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    return { ok: false, error: "missing TG_BOT_TOKEN or TG_CHAT_ID" };
  }
  const cfg = await loadTopicsConfig(env);
  if (!cfg || !cfg.chatId || !cfg.threads) {
    return { ok: false, error: "topics_config not configured" };
  }
  if (!Array.isArray(items) || !items.length) {
    return { ok: false, error: "items must be a non-empty array" };
  }

  const results = [];
  let copied = 0;
  for (const item of items.slice(0, 20)) {
    const tag = String(item?.tag || "").trim();
    const ids = Array.isArray(item?.messageIds) ? item.messageIds : [];
    const threadId = tag && cfg.threads[tag] ? cfg.threads[tag] : null;
    const mirror = Boolean(threadId) && item?.mirror !== false;

    const r1 = await copyIdsToTopic(env, env.TG_CHAT_ID, cfg.chatId, threadId, ids);
    let r2 = null;
    if (r1.ok && mirror) {
      await sleep(800);
      r2 = await copyIdsToTopic(env, env.TG_CHAT_ID, cfg.chatId, null, ids);
    }
    if (r1.ok) copied += 1;
    results.push({
      tag: tag || "RainTree",
      ids,
      threadId,
      ok: r1.ok,
      mirrorOk: r2 ? r2.ok : null,
      error: r1.ok ? null : r1.data?.description || String(r1.status),
      mirrorError: r2 && !r2.ok ? r2.data?.description || String(r2.status) : null,
    });
    await sleep(1200);
  }
  return { ok: copied === Math.min(items.length, 20), copied, total: Math.min(items.length, 20), results };
}

const MIGRATE_QUEUE_KV_KEY = "migrate_queue";

async function ensureOfficialTopic(env) {
  const cfg = await loadTopicsConfig(env);
  if (!cfg || !cfg.chatId || !cfg.threads) {
    return { ok: false, error: "topics_config not configured" };
  }
  const official = MEMBER_LIST[0]; // { name: "Rain Tree（公式）", tag: "RainTree" }
  if (cfg.threads[official.tag]) {
    return { ok: true, alreadyExists: true, threadId: cfg.threads[official.tag] };
  }
  const { map } = await resolveTopicIconMap(env, [official]);
  const st = map[official.tag];
  const payload = {
    chat_id: cfg.chatId,
    name: st?.name || `🌳 ${official.name}`,
    icon_color: st?.iconColor || 0x8eee98,
  };
  if (st?.iconCustomEmojiId) payload.icon_custom_emoji_id = st.iconCustomEmojiId;
  const res = await tgApi(env, "createForumTopic", payload);
  const tid = res.data?.result?.message_thread_id;
  if (!res.ok || !tid) {
    return { ok: false, status: res.status, error: res.data?.description || "createForumTopic failed" };
  }
  cfg.threads[official.tag] = tid;
  cfg.updatedAt = new Date().toISOString();
  if (env.STATE_KV) {
    await env.STATE_KV.put(TOPICS_CONFIG_KV_KEY, JSON.stringify(cfg));
  }
  return { ok: true, created: true, threadId: tid, topicName: payload.name, iconEmoji: st?.iconEmoji || null };
}

async function drainMigrateQueue(env, batchSize = 8) {
  if (!env.STATE_KV) return null;
  const raw = await env.STATE_KV.get(MIGRATE_QUEUE_KV_KEY);
  if (!raw) return null;
  let queue = [];
  try {
    queue = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(queue) || !queue.length) {
    await env.STATE_KV.delete(MIGRATE_QUEUE_KV_KEY);
    return null;
  }

  const batch = queue.slice(0, batchSize);
  const rest = queue.slice(batchSize);
  const res = await migrateOldPostsBatch(env, batch);

  if (rest.length > 0) {
    await env.STATE_KV.put(MIGRATE_QUEUE_KV_KEY, JSON.stringify(rest));
  } else {
    await env.STATE_KV.delete(MIGRATE_QUEUE_KV_KEY);
    const cfg = await loadTopicsConfig(env);
    if (cfg?.chatId) {
      await tgApi(env, "sendMessage", {
        chat_id: cfg.chatId,
        text: "✅ <b>舊 Channel 全部舊 Post（包括「🌳 Rain Tree（公式）」）已 100% 搬運完成！</b>\n現在可以安全刪除舊 Channel 啦 🎉",
        parse_mode: "HTML",
      });
    }
  }
  logEvent("migrate_queue_batch", { copied: res.copied, batch: batch.length, remaining: rest.length });
  return { copied: res.copied, batch: batch.length, remaining: rest.length };
}

function isAuthorizedAdmin(request, env) {
  const secret = String(env.ADMIN_SECRET || "").trim();
  if (!secret) return false;
  const auth = request.headers.get("authorization") || "";
  if (auth === `Bearer ${secret}`) return true;
  const url = new URL(request.url);
  return url.searchParams.get("key") === secret;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/webhook" && request.method === "POST") {
      const update = await request.json().catch(() => null);
      if (update) await handleTelegramWebhook(env, update);
      return Response.json({ ok: true });
    }
    if (url.pathname === "/") {
      return Response.json({ service: "raintree-sns-bot", ok: true });
    }
    if (!isAuthorizedAdmin(request, env)) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    if (url.pathname === "/setup-webhook" && url.searchParams.get("confirm") === "1") {
      return Response.json(await setupTelegramWebhook(env, url.origin));
    }
    if (url.pathname === "/pin-menu" && url.searchParams.get("confirm") === "1") {
      const force = url.searchParams.get("force") === "1";
      return Response.json(await pinChannelMenu(env, force));
    }
    if (url.pathname === "/style-topics" && url.searchParams.get("confirm") === "1") {
      return Response.json(await styleExistingTopics(env));
    }
    if (url.pathname === "/ensure-official-topic" && url.searchParams.get("confirm") === "1") {
      return Response.json(await ensureOfficialTopic(env));
    }
    if (url.pathname === "/migrate-old") {
      if (url.searchParams.get("mode") === "info") {
        return Response.json(await getOldChannelInfo(env));
      }
      if (request.method === "POST" && url.searchParams.get("confirm") === "1") {
        const body = await request.json().catch(() => null);
        return Response.json(await migrateOldPostsBatch(env, body?.items || []));
      }
      return Response.json({ ok: false, error: "use ?mode=info or POST ?confirm=1" }, { status: 400 });
    }
    if (url.pathname === "/status") {
      const raw = env.STATE_KV ? await env.STATE_KV.get(STATUS_KV_KEY) : null;
      const storiesRaw = env.STATE_KV ? await env.STATE_KV.get(STORIES_STATUS_KV_KEY) : null;
      const igPostsRaw = env.STATE_KV ? await env.STATE_KV.get(IG_POSTS_STATUS_KV_KEY) : null;
      const topicsCfg = await loadTopicsConfig(env);
      const mqRaw = env.STATE_KV ? await env.STATE_KV.get(MIGRATE_QUEUE_KV_KEY) : null;
      let migrateRemaining = 0;
      if (mqRaw) {
        try {
          const parsed = JSON.parse(mqRaw);
          if (Array.isArray(parsed)) migrateRemaining = parsed.length;
        } catch {
          migrateRemaining = 0;
        }
      }
      return Response.json({
        feeds: raw ? JSON.parse(raw) : { message: "尚未執行過檢查" },
        stories: storiesRaw ? JSON.parse(storiesRaw) : { message: "尚未執行過 Story 檢查" },
        igPosts: igPostsRaw ? JSON.parse(igPostsRaw) : { message: "尚未執行過 IG 貼文檢查" },
        topics: topicsCfg
          ? {
              chatId: topicsCfg.chatId,
              title: topicsCfg.title || "",
              memberTopicsCount: Object.keys(topicsCfg.threads || {}).length,
              updatedAt: topicsCfg.updatedAt,
            }
          : null,
        migrateQueueRemaining: migrateRemaining,
      });
    }
    if (url.pathname === "/logs") {
      if (url.searchParams.get("clear") === "1" && env.STATE_KV) {
        await env.STATE_KV.delete(EVENT_LOGS_KV_KEY);
        return Response.json({ ok: true, cleared: true });
      }
      const raw = env.STATE_KV ? await env.STATE_KV.get(EVENT_LOGS_KV_KEY) : null;
      let logs = [];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) logs = parsed;
        } catch {
          logs = [];
        }
      }
      const level = (url.searchParams.get("level") || "").toLowerCase();
      if (level) logs = logs.filter((l) => l.level === level);
      const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || 50, 1), MAX_EVENT_LOGS);
      const recent = logs.slice(-limit).reverse();
      return Response.json({ totalStored: logs.length, returned: recent.length, logs: recent });
    }
    if (url.pathname === "/run") {
      const runAll = url.searchParams.get("all") === "1";
      const summary = await runCheck(env, runAll);
      await flushLogs(env);
      return Response.json(summary);
    }
    if (url.pathname === "/stories") {
      const seedOnly = url.searchParams.get("seed") === "1";
      const summary = await runStoriesCheck(env, seedOnly);
      await flushLogs(env);
      return Response.json(summary);
    }
    if (url.pathname === "/ig-posts") {
      const seedOnly = url.searchParams.get("seed") === "1";
      const summary = await runIgPostsCheck(env, seedOnly);
      await flushLogs(env);
      return Response.json(summary);
    }
    return Response.json({
      service: "raintree-sns-bot",
      targetsCount: TARGETS.length,
      batchSize: BATCH_SIZE,
      membersCount: MEMBER_LIST.length,
      igStoryUsers: Object.keys(IG_STORY_USERS),
      endpoints: ["/status", "/logs", "/logs?level=error", "/run", "/run?all=1", "/stories", "/ig-posts", "/webhook"],
    });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      (async () => {
        try {
          const summary = await runCheck(env);
          logEvent("scheduled_done", {
            cron: controller.cron,
            okFeeds: summary.okFeeds,
            totalFeeds: summary.totalFeeds,
            retriedCount: summary.retriedCount,
            retryQueueSize: summary.retryQueueSize,
            sentCount: summary.sentCount,
          });

          // 若尚有舊 Channel 搬運佇列，每次排程自動靜音搬運 8 條（雲端自動完成，不依賴外部機器）
          await drainMigrateQueue(env, 8);

          // IG Stories（每 12 小時）與 IG 貼文（每 4.5 小時）各自獨立計時
          let lastStoriesMs = 0;
          let lastPostsMs = 0;
          if (env.STATE_KV) {
            const [rawStoriesTs, rawPostsTs] = await Promise.all([
              env.STATE_KV.get(STORIES_LAST_RUN_KV_KEY),
              env.STATE_KV.get(IG_POSTS_LAST_RUN_KV_KEY),
            ]);
            if (rawStoriesTs) lastStoriesMs = Number(rawStoriesTs) || 0;
            if (rawPostsTs) lastPostsMs = Number(rawPostsTs) || 0;
          }
          if (Date.now() - lastStoriesMs >= STORIES_INTERVAL_MS) {
            const { usernames: _u1, ...storySummary } = await runStoriesCheck(env, false);
            logEvent("scheduled_stories_done", { cron: controller.cron, ...storySummary });
          }
          if (Date.now() - lastPostsMs >= IG_POSTS_INTERVAL_MS) {
            const { usernames: _u2, ...postSummary } = await runIgPostsCheck(env, false);
            logEvent("scheduled_ig_posts_done", { cron: controller.cron, ...postSummary });
          }
        } catch (err) {
          logEvent("scheduled_fatal_error", { cron: controller.cron, error: String(err) });
        } finally {
          await flushLogs(env);
        }
      })(),
    );
  },
};
