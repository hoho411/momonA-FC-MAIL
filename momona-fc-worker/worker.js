const REFRESH_URL = "https://api.takanekofc.com/auth/refresh";
const SIGNIN_URL = "https://api.takanekofc.com/auth/signin";
const OFFICIAL_USERS_URL = "https://api.takanekofc.com/auth/officialUsers";
const LIST_API_URL =
  "https://api.takanekofc.com/auth/notifications?notificationType=message&offset=0&limit=50&orderType=2&readType=all";
const MAX_SAVED_IDS = 50;
const KV_SENT_IDS_KEY = "sent_ids";
const KV_REFRESH_TOKEN_KEY = "fc_refresh_token";

const TRANSLATION_ATTEMPTS = [
  { model: "gemini-3.5-flash-lite", generationConfig: null, retrySleepMs: 0, label: "gemini-3.5-flash-lite" },
  { model: "gemini-3.1-flash-lite", generationConfig: null, retrySleepMs: 0, label: "gemini-3.1-flash-lite" },
  { model: "gemini-4-hydrogen", generationConfig: { thinking_level: "low" }, retrySleepMs: 0, label: "gemini-4-hydrogen (fallback)" },
];

const AUTH_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  "Content-Type": "application/json",
  Accept: "application/json",
  Origin: "https://takanekofc.com",
  Referer: "https://takanekofc.com/",
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function logEvent(event, data = {}) {
  console.log(JSON.stringify({ event, ...data }));
}

function formatHkTime(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === "") return "";
  try {
    let dt;
    if (typeof rawVal === "number" || (typeof rawVal === "string" && /^\d+$/.test(rawVal.trim()))) {
      let ts = Number(rawVal);
      if (ts > 1e12) ts /= 1000;
      dt = new Date(ts * 1000);
    } else {
      dt = new Date(String(rawVal).trim());
    }
    if (Number.isNaN(dt.getTime())) return String(rawVal);

    const hkMs = dt.getTime() + 8 * 60 * 60 * 1000;
    const d = new Date(hkMs);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  } catch (err) {
    logEvent("date_parse_error", { rawVal, error: String(err) });
    return String(rawVal);
  }
}

function safeFromCodePoint(code) {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => safeFromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => safeFromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/gi, "&");
}

function cleanHtml(rawHtml) {
  if (!rawHtml) return "";
  const formatted = String(rawHtml)
    .replace(/<\/p>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, "");
  return decodeHtmlEntities(formatted)
    .replace(/\{\{nickname\}\}/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function extractInlineImages(rawHtml) {
  if (!rawHtml) return [];
  const imgs = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match;
  while ((match = regex.exec(String(rawHtml))) !== null) {
    const src = match[1].trim();
    if (src && !imgs.includes(src)) {
      imgs.push(src);
    }
  }
  return imgs;
}

function extractEmbeddedVideos(rawHtml) {
  if (!rawHtml) return [];
  const videos = [];
  const regex = /<(?:iframe|video|source)[^>]+src=["']([^"']+)["']/gi;
  let match;
  while ((match = regex.exec(String(rawHtml))) !== null) {
    const src = decodeHtmlEntities(match[1].trim());
    if (src && !videos.includes(src)) {
      videos.push(src);
    }
  }
  return videos;
}

async function sendTelegramMessage(env, message) {
  if (!env.TG_BOT_TOKEN || !env.TG_CHAT_ID) {
    logEvent("telegram_missing_env");
    return false;
  }

  const url = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendMessage`;
  const chunks = [];
  let current = "";
  for (const line of message.split(/(?<=\n)/)) {
    if (current.length + line.length > 4000) {
      if (current) {
        chunks.push(current.trimEnd());
        current = "";
      }
      let rest = line;
      while (rest.length > 4000) {
        chunks.push(rest.slice(0, 4000));
        rest = rest.slice(4000);
      }
      current = rest;
    } else {
      current += line;
    }
  }
  if (current.trim()) chunks.push(current.trimEnd());

  let allOk = true;
  for (let i = 0; i < chunks.length; i++) {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TG_CHAT_ID, text: chunks[i] }),
      });
      logEvent("telegram_text_sent", { chunk: i + 1, total: chunks.length, status: r.status });
      if (!r.ok) allOk = false;
    } catch (err) {
      logEvent("telegram_text_error", { error: String(err) });
      allOk = false;
    }
  }
  return allOk;
}

async function notifyError(env, reason) {
  logEvent("momona_error", { reason });
  await sendTelegramMessage(env, `⚠️ Momona FC Mail 執行異常\n\n${reason}`);
}

function classifyHttpError(status, bodyText) {
  const snippet = (bodyText || "").slice(0, 300);
  if (status === 403 && /^\s*\{\s*"message"\s*:\s*"Forbidden"\s*\}\s*$/.test(snippet)) {
    return `取得清單失敗 (HTTP 403 - API Gateway/WAF 封鎖機房 IP)，請勿只更新 Secret。\n${snippet}`;
  }
  if (status === 401 || status === 403) {
    return `取得清單失敗 (HTTP ${status})，可能 Token/權限異常。\n${snippet}`;
  }
  return `取得清單失敗 (HTTP ${status})。\n${snippet}`;
}

async function getValidAccessToken(env) {
  const storedRefresh = env.STATE_KV ? await env.STATE_KV.get(KV_REFRESH_TOKEN_KEY) : null;
  const refreshCandidate = (storedRefresh || env.FC_REFRESH_TOKEN || "").trim();

  if (refreshCandidate) {
    logEvent("refresh_token_attempt", { source: storedRefresh ? "kv" : "secret" });
    try {
      const res = await fetch(REFRESH_URL, {
        method: "POST",
        headers: AUTH_HEADERS,
        body: JSON.stringify({ refreshToken: refreshCandidate }),
      });
      const bodyText = await res.text();
      if (res.ok) {
        const data = JSON.parse(bodyText);
        if (data.accessToken) {
          if (env.STATE_KV && data.refreshToken) {
            await env.STATE_KV.put(KV_REFRESH_TOKEN_KEY, data.refreshToken);
          }
          logEvent("refresh_token_success");
          return data.accessToken;
        }
      }
      logEvent("refresh_token_failed", { status: res.status, body: bodyText.slice(0, 200) });
    } catch (err) {
      logEvent("refresh_token_error", { error: String(err) });
    }
  }

  if (env.FC_USER && env.FC_PASS) {
    logEvent("signin_attempt");
    try {
      const res = await fetch(SIGNIN_URL, {
        method: "POST",
        headers: AUTH_HEADERS,
        body: JSON.stringify({
          email: env.FC_USER.trim(),
          password: env.FC_PASS.trim(),
          isKeepSession: true,
        }),
      });
      const bodyText = await res.text();
      if (res.ok) {
        const data = JSON.parse(bodyText);
        if (data.accessToken) {
          if (env.STATE_KV && data.refreshToken) {
            await env.STATE_KV.put(KV_REFRESH_TOKEN_KEY, data.refreshToken);
          }
          logEvent("signin_success");
          return data.accessToken;
        }
      }
      logEvent("signin_failed", { status: res.status, body: bodyText.slice(0, 200) });
    } catch (err) {
      logEvent("signin_error", { error: String(err) });
    }
  }

  let fallback = (env.FC_AUTH_TOKEN || "").trim();
  if (fallback.startsWith("Bearer ")) fallback = fallback.slice(7).trim();
  return fallback;
}

async function getOfficialUsersMap(headers) {
  try {
    const res = await fetch(OFFICIAL_USERS_URL, { headers });
    if (res.ok) {
      const users = await res.json();
      if (Array.isArray(users)) {
        const map = {};
        for (const u of users) {
          if (u?.officialUserId) map[u.officialUserId] = u.name || "";
        }
        return map;
      }
    }
  } catch (err) {
    logEvent("official_users_error", { error: String(err) });
  }
  return {};
}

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

async function translateMailWithGemini(env, title, body) {
  if (!env.GEMINI_API_KEY) {
    logEvent("gemini_missing_key");
    return ["(未設定 GEMINI_API_KEY)", "(未設定 GEMINI_API_KEY)"];
  }

  const prompt = `${title}\n<<<SPLIT>>>\n${body}`;
  const sysInst =
    "你是專業的日本偶像 Fan Club Mail 翻譯員。" +
    "使用者會提供一段以 <<<SPLIT>>> 分隔的「日文標題」與「日文內文」。" +
    "請將兩者自然流暢地翻譯成繁體中文，保留原本的可愛語氣、表情符號與情感。" +
    "請嚴格依照以下格式輸出（必須保留 <<<SPLIT>>> 分隔線，不要附加任何額外解釋或標籤）：\n" +
    "翻譯後的繁體中文標題\n<<<SPLIT>>>\n翻譯後的繁體中文內文";

  for (const attempt of TRANSLATION_ATTEMPTS) {
    try {
      logEvent("gemini_attempt", { label: attempt.label });
      const payload = {
        model: attempt.model,
        system_instruction: sysInst,
        input: prompt,
        store: false,
      };
      if (attempt.generationConfig) {
        payload.generation_config = attempt.generationConfig;
      }

      const res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000),
      });

      if (!res.ok) {
        const errText = await res.text();
        if (res.status === 402) {
          logEvent("gemini_credits_depleted", { status: 402, label: attempt.label });
          return ["(翻譯額度已用盡)", "(翻譯額度已用盡)"];
        }
        throw new Error(`HTTP ${res.status}: ${errText.slice(0, 200)}`);
      }

      const data = await res.json();
      const out = extractInteractionText(data);

      if (!out) {
        logEvent("gemini_empty", { label: attempt.label });
        if (attempt.retrySleepMs > 0) await sleep(attempt.retrySleepMs);
        continue;
      }

      logEvent("gemini_success", { label: attempt.label });
      if (out.includes("<<<SPLIT>>>")) {
        const [tTitle, tBody] = out.split("<<<SPLIT>>>", 2);
        return [tTitle.trim(), tBody.trim()];
      }
      const lines = out.split("\n");
      return [lines[0]?.trim() || "", lines.slice(1).join("\n").trim() || out];
    } catch (err) {
      logEvent("gemini_error", { label: attempt.label, error: String(err) });
      if (attempt.retrySleepMs > 0) await sleep(attempt.retrySleepMs);
    }
  }

  return ["(翻譯失敗)", "(翻譯失敗)"];
}

async function downloadImage(imageRel, bearerToken) {
  const candidates = imageRel.startsWith("http://") || imageRel.startsWith("https://")
    ? [imageRel]
    : [
        `https://api.takanekofc.com/${imageRel.replace(/^\/+/, "")}`,
        `https://takanekofc.com/${imageRel.replace(/^\/+/, "")}`,
        `https://takanekofc.com/api/${imageRel.replace(/^\/+/, "")}`,
      ];

  const profiles = [
    {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Authorization: `Bearer ${bearerToken}`,
      Referer: "https://takanekofc.com/",
      Origin: "https://takanekofc.com",
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
    },
    {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Referer: "https://takanekofc.com/",
      Accept: "*/*",
    },
    {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  ];

  for (const targetUrl of candidates) {
    for (const headers of profiles) {
      try {
        const res = await fetch(targetUrl, { headers, signal: AbortSignal.timeout(15000) });
        if (res.ok) {
          const buf = await res.arrayBuffer();
          if (buf.byteLength > 500) return buf;
        }
      } catch {
        // try next header profile / URL
      }
    }
  }
  return null;
}

async function sendTelegramPhoto(env, imgBuffer, fallbackUrl) {
  const photoUrl = `https://api.telegram.org/bot${env.TG_BOT_TOKEN}/sendPhoto`;
  if (imgBuffer) {
    try {
      const form = new FormData();
      form.append("chat_id", env.TG_CHAT_ID);
      form.append("photo", new Blob([imgBuffer], { type: "image/jpeg" }), "momona.jpg");
      const r = await fetch(photoUrl, { method: "POST", body: form });
      logEvent("telegram_photo_sent", { status: r.status });
      if (r.ok) return true;
    } catch (err) {
      logEvent("telegram_photo_error", { error: String(err) });
    }
  }

  if (fallbackUrl) {
    try {
      const r = await fetch(photoUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TG_CHAT_ID, photo: fallbackUrl }),
      });
      logEvent("telegram_photo_url_sent", { status: r.status });
      return r.ok;
    } catch (err) {
      logEvent("telegram_photo_url_error", { error: String(err) });
    }
  }
  return false;
}

async function loadSentIds(env) {
  if (!env.STATE_KV) return [];
  const raw = await env.STATE_KV.get(KV_SENT_IDS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return raw.split("\n").map((s) => s.trim()).filter(Boolean);
  }
}

async function saveSentIds(env, sentIds) {
  if (!env.STATE_KV) return;
  const trimmed = sentIds.slice(-MAX_SAVED_IDS);
  await env.STATE_KV.put(KV_SENT_IDS_KEY, JSON.stringify(trimmed));
}

async function checkMomonaMail(env) {
  const token = await getValidAccessToken(env);
  if (!token) {
    await notifyError(env, "無法取得任何有效的 FC Token，請檢查 FC_REFRESH_TOKEN 或 FC_USER/FC_PASS。");
    return { ok: false, step: "auth" };
  }

  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    Accept: "*/*",
    "Accept-Language": "ja,zh-HK;q=0.9,en;q=0.8",
    Authorization: `Bearer ${token}`,
    Origin: "https://takanekofc.com",
    Referer: "https://takanekofc.com/",
  };

  let res;
  try {
    res = await fetch(LIST_API_URL, { headers });
  } catch (err) {
    await notifyError(env, `拉取清單 API 連線失敗: ${err}`);
    return { ok: false, step: "list_fetch", error: String(err) };
  }

  logEvent("list_api_response", { status: res.status });
  if (!res.ok) {
    const text = await res.text();
    await notifyError(env, classifyHttpError(res.status, text));
    return { ok: false, step: "list_status", status: res.status, body: text.slice(0, 300) };
  }

  const listData = await res.json();
  const items = Array.isArray(listData)
    ? listData
    : listData?.notifications || listData?.items || listData?.data || [];

  if (!items.length) {
    logEvent("no_items");
    return { ok: true, count: 0 };
  }

  const sentIds = await loadSentIds(env);
  let pendingItems = [];
  if (!sentIds.length) {
    pendingItems = [items[0]];
  } else {
    for (const item of items) {
      const nid = item.notificationId || item.notificationReservationId;
      if (sentIds.includes(nid)) break;
      pendingItems.push(item);
    }
    pendingItems.reverse();
  }

  if (!pendingItems.length) {
    const latestId = items[0].notificationId || items[0].notificationReservationId;
    logEvent("no_new_mail", { latestId });
    return { ok: true, count: 0, latestId };
  }

  const officialUsers = await getOfficialUsersMap(headers);
  const processed = [];

  for (const item of pendingItems) {
    const reservationId = item.notificationReservationId || item.notificationId;
    const itemTitle = item.title || "無標題";

    let mailData = item;
    try {
      const detailRes = await fetch(`https://api.takanekofc.com/auth/notifications/${reservationId}`, { headers });
      logEvent("detail_api_response", { reservationId, status: detailRes.status });
      if (detailRes.ok) mailData = await detailRes.json();
    } catch (err) {
      logEvent("detail_api_error", { reservationId, error: String(err) });
    }

    const notificationId = mailData.notificationId || reservationId;
    if (sentIds.includes(notificationId)) continue;

    const rawTitle = String(mailData.title || item.title || "").trim();
    const title = rawTitle || "無標題";
    const rawBody01 = mailData.body01 || "";
    const rawBody02 = mailData.body02 || "";
    const body = [cleanHtml(rawBody01), cleanHtml(rawBody02)].filter(Boolean).join("\n\n");

    const imageRels = [];
    for (const key of ["image01", "image02", "image03", "image04"]) {
      const val = mailData[key];
      if (val && !imageRels.includes(val)) imageRels.push(val);
    }
    for (const inlineImg of [...extractInlineImages(rawBody01), ...extractInlineImages(rawBody02)]) {
      if (!imageRels.includes(inlineImg)) imageRels.push(inlineImg);
    }
    const embeddedVideos = [...extractEmbeddedVideos(rawBody01), ...extractEmbeddedVideos(rawBody02)];
    if (mailData.videoId) {
      const vimeoUrl = `https://player.vimeo.com/video/${mailData.videoId}`;
      if (!embeddedVideos.includes(vimeoUrl)) embeddedVideos.unshift(vimeoUrl);
    }

    const senderId = mailData.sendingOfficialUserId || item.sendingOfficialUserId;
    const senderName = officialUsers[senderId] || "松本ももな";
    const rawDate = mailData.releaseDate || item.releaseDate || mailData.createDate || item.createDate;
    const hkTimeStr = formatHkTime(rawDate);

    if (!rawTitle && !body && !imageRels.length && !embeddedVideos.length) {
      logEvent("empty_mail_tos_suspected", { notificationId, hkTimeStr });
      const alertKey = "empty_mail_alerted_at";
      const lastAlertRaw = env.STATE_KV ? await env.STATE_KV.get(alertKey) : null;
      const lastAlertAt = lastAlertRaw ? Number(lastAlertRaw) : 0;
      const sixHoursMs = 6 * 60 * 60 * 1000;
      if (!lastAlertAt || Date.now() - lastAlertAt > sixHoursMs) {
        await notifyError(
          env,
          `偵測到新 FC Mail 內容為空（${hkTimeStr || notificationId}）。\n` +
            "可能係 FaveConnect 需要重新同意「共通特約」條款。\n" +
            "請登入 https://takanekofc.com 按「利用する」同意後，下次執行會自動補發。\n" +
            `（ID: ${notificationId}，已保留未標記已讀）`,
        );
        if (env.STATE_KV) {
          await env.STATE_KV.put(alertKey, String(Date.now()));
        }
      }
      return { ok: false, step: "empty_content_tos_required", notificationId };
    }

    const [transTitle, transBody] = await translateMailWithGemini(env, title, body);

    const headerLines = [`#${senderName}`];
    if (hkTimeStr) headerLines.push(`📅 ${hkTimeStr}（香港時間）`);
    headerLines.push(`標題：${title}${transTitle ? ` (${transTitle})` : ""}`);

    const msgParts = [
      headerLines.join("\n"),
      "---------------------------",
      "💌 [原文]",
      body,
      "---------------------------",
      "✨ [繁中翻譯]",
      transBody,
    ];
    for (const vUrl of embeddedVideos) {
      msgParts.push(`🎬 影片：${vUrl}`);
    }

    const sentOk = await sendTelegramMessage(env, msgParts.join("\n\n"));
    if (!sentOk) {
      logEvent("telegram_abort_retry_later", { notificationId });
      return { ok: false, step: "telegram_send", notificationId };
    }

    for (const imageRel of imageRels) {
      const imgBuffer = await downloadImage(imageRel, token);
      const directUrl = imageRel.startsWith("http://") || imageRel.startsWith("https://")
        ? imageRel
        : `https://takanekofc.com/${imageRel.replace(/^\/+/, "")}`;
      await sendTelegramPhoto(env, imgBuffer, directUrl);
    }

    if (env.STATE_KV) {
      await env.STATE_KV.delete("empty_mail_alerted_at");
    }

    sentIds.push(notificationId);
    await saveSentIds(env, sentIds);
    processed.push(notificationId);
  }

  return { ok: true, count: processed.length, processed };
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
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/") {
      return new Response("Momona FC Mail Worker is active.", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    }
    if (!isAuthorizedAdmin(request, env)) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    // 唯讀連通性測試：檢查 Cloudflare Worker IP 是否會被 api.takanekofc.com 擋走
    if (url.pathname === "/probe") {
      const res = await fetch(SIGNIN_URL, {
        method: "POST",
        headers: AUTH_HEADERS,
        body: JSON.stringify({}),
      });
      const text = await res.text();
      return Response.json({
        reachableBackend: res.status === 401,
        status: res.status,
        body: text.slice(0, 300),
      });
    }

    if (url.pathname === "/test-translate") {
      const [tTitle, tBody] = await translateMailWithGemini(env, "ぽや✨", "今日もありがとう！");
      return Response.json({
        colo: request.cf?.colo || "unknown",
        country: request.cf?.country || "unknown",
        tTitle,
        tBody,
      });
    }

    if (url.pathname === "/run") {
      const result = await checkMomonaMail(env);
      return Response.json(result, { status: result.ok ? 200 : 500 });
    }

    return new Response("Momona FC Mail Worker is active. Use /probe to test API connectivity.", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(
      checkMomonaMail(env).then((result) => {
        logEvent("scheduled_done", { cron: controller.cron, result });
      }),
    );
  },
};
