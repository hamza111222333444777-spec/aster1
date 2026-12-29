// server.ts
import "dotenv/config";
import express from "express";
import fs2 from "fs";
import path2 from "path";
import { GoogleGenAI } from "@google/genai";
import { getApp, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// server-prayer-push.ts
import crypto from "crypto";
import fs from "fs";
import path from "path";
import * as webpushNs from "web-push";
var webpush = webpushNs.default ?? webpushNs;
var REMINDER_PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
var PRAYER_NAMES = {
  Fajr: { ar: "\u0627\u0644\u0641\u062C\u0631", en: "Fajr" },
  Dhuhr: { ar: "\u0627\u0644\u0638\u0647\u0631", en: "Dhuhr" },
  Asr: { ar: "\u0627\u0644\u0639\u0635\u0631", en: "Asr" },
  Maghrib: { ar: "\u0627\u0644\u0645\u063A\u0631\u0628", en: "Maghrib" },
  Isha: { ar: "\u0627\u0644\u0639\u0634\u0627\u0621", en: "Isha" }
};
var DATA_DIR = path.resolve(process.cwd(), "data");
var VAPID_FILE = path.join(DATA_DIR, "vapid-keys.json");
var SUBS_FILE = path.join(DATA_DIR, "push-subscriptions.json");
var MAX_SUBSCRIPTIONS = 2e3;
var SCHEDULER_INTERVAL_MS = 2e4;
var PUSH_RATE_WINDOW_MS = 6e4;
var ALLOWED_PUSH_HOST_SUFFIXES = [
  ".googleapis.com",
  ".push.services.mozilla.com",
  ".push.apple.com",
  ".notify.windows.com",
  ".push.samsung.com",
  ".webpush.opera.com"
];
var timingsCache = /* @__PURE__ */ new Map();
var firedMap = /* @__PURE__ */ new Map();
var knockJobs = /* @__PURE__ */ new Map();
var pushRateBuckets = /* @__PURE__ */ new Map();
var records = [];
var schedulerTimer = null;
var schedulerRunning = false;
var vapidPublicKey = "";
var MAX_KNOCKS = 5;
var KNOCK_INTERVAL_MS = 45e3;
function cancelKnockJobs(subId) {
  const timers = knockJobs.get(subId);
  if (!timers) return;
  for (const t of timers) {
    clearTimeout(t);
  }
  knockJobs.delete(subId);
}
function scheduleKnockBurst(record, options) {
  cancelKnockJobs(record.id);
  const timers = [];
  for (let idx = 2; idx <= options.totalKnocks; idx += 1) {
    const delayMs = (idx - 1) * options.intervalMs;
    const timer = setTimeout(() => {
      const currentRecord = records.find((r) => r.id === record.id) || (options.isTest ? record : null);
      if (!currentRecord) return;
      const title = options.isTest ? options.isAr ? `\u{1F514}\u{1F514} \u062E\u0628\u0637\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629 (${idx}/${options.totalKnocks}) \u2014 \u0627\u0635\u062D\u064E!` : `\u{1F514}\u{1F514} Test Knock (${idx}/${options.totalKnocks}) \u2014 Wake Up!` : options.isAr ? `\u{1F514}\u{1F514} \u062E\u0628\u0637\u0629 (${idx}/${options.totalKnocks}) \u2014 \u0627\u0635\u062D\u064E \u0644\u0635\u0644\u0627\u0629 ${options.prayerName}!` : `\u{1F514}\u{1F514} Knock (${idx}/${options.totalKnocks}) \u2014 Wake up for ${options.prayerName}!`;
      const body = options.isTest ? options.isAr ? "\u0634\u0627\u064A\u0641\u061F \u0628\u064A\u0641\u0636\u0644 \u064A\u062E\u0628\u0637 \u0648\u064A\u0631\u0646 \u0644\u062D\u062F \u0645\u0627 \u062A\u062F\u0648\u0633 \xAB\u0635\u062D\u064A\u062A / \u0623\u0648\u0642\u0641 \u0627\u0644\u0631\u0646\u0651\xBB!" : `Keeps knocking until you tap "I'm awake / Stop"!` : options.isAr ? `\u0644\u0633\u0647 \u0645\u0623\u0630\u0651\u0646 ${options.prayerName} (${format12h(options.hhmm, "ar")}) \u2014 \u062F\u0648\u0633 \xAB\u0635\u062D\u064A\u062A / \u0623\u0648\u0642\u0641 \u0627\u0644\u0631\u0646\u0651\xBB \u0639\u0634\u0627\u0646 \u064A\u0648\u0642\u0641.` : `It's ${options.prayerName} (${format12h(options.hhmm, "en")}) \u2014 tap "I'm awake / Stop" to silence.`;
      void sendStrongPush(currentRecord, {
        title,
        body,
        prayerKey: options.prayerKey,
        offsetMinutes: 0,
        knockIndex: idx,
        isTest: options.isTest
      });
      if (idx === options.totalKnocks) {
        knockJobs.delete(record.id);
      }
    }, delayMs);
    timers.push(timer);
  }
  if (timers.length > 0) {
    knockJobs.set(record.id, timers);
  }
}
function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
  }
}
function initVapid() {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || (process.env.APP_URL?.trim()?.startsWith("https://") ? process.env.APP_URL.trim() : "mailto:support@aster-study.app");
  let publicKey = envPublic || "";
  let privateKey = envPrivate || "";
  if (!publicKey || !privateKey) {
    ensureDataDir();
    try {
      if (fs.existsSync(VAPID_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, "utf-8"));
        if (parsed.publicKey && parsed.privateKey) {
          publicKey = parsed.publicKey;
          privateKey = parsed.privateKey;
        }
      }
    } catch {
    }
  }
  if (!publicKey || !privateKey) {
    const generated = webpush.generateVAPIDKeys();
    publicKey = generated.publicKey;
    privateKey = generated.privateKey;
    try {
      ensureDataDir();
      fs.writeFileSync(VAPID_FILE, JSON.stringify({ publicKey, privateKey }, null, 2), "utf-8");
    } catch {
    }
  }
  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidPublicKey = publicKey;
    return true;
  } catch (err) {
    console.warn("Failed to initialize VAPID keys:", err instanceof Error ? err.message : String(err));
    return false;
  }
}
function loadSubscriptions() {
  try {
    if (!fs.existsSync(SUBS_FILE)) {
      records = [];
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(SUBS_FILE, "utf-8"));
    if (Array.isArray(parsed)) {
      records = parsed.filter(
        (item) => Boolean(
          item && typeof item === "object" && typeof item.id === "string" && item.subscription?.endpoint && item.subscription?.keys?.p256dh && item.subscription?.keys?.auth
        )
      );
    }
  } catch {
    records = [];
  }
}
function saveSubscriptions() {
  try {
    ensureDataDir();
    const tmp = `${SUBS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(records, null, 2), "utf-8");
    fs.renameSync(tmp, SUBS_FILE);
  } catch {
  }
}
function hashEndpoint(endpoint) {
  return crypto.createHash("sha256").update(endpoint).digest("hex").slice(0, 24);
}
function isAllowedPushEndpoint(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return false;
  let parsed;
  try {
    parsed = new URL(endpoint);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || /^[0-9.]+$/.test(host) || host.includes(":")) {
    return false;
  }
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}
function validateSubscription(raw) {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw;
  if (!isAllowedPushEndpoint(candidate.endpoint)) return null;
  const p256dh = typeof candidate.keys?.p256dh === "string" ? candidate.keys.p256dh.trim() : "";
  const auth = typeof candidate.keys?.auth === "string" ? candidate.keys.auth.trim() : "";
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 128) return null;
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(p256dh) || !/^[A-Za-z0-9_-]+={0,2}$/.test(auth)) {
    return null;
  }
  return {
    endpoint: candidate.endpoint,
    expirationTime: typeof candidate.expirationTime === "number" ? candidate.expirationTime : null,
    keys: { p256dh, auth }
  };
}
function sanitizeSettings(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const minutesRaw = Number(src.minutesBefore);
  const minutesBefore = minutesRaw === 0 || minutesRaw === 5 || minutesRaw === 10 || minutesRaw === 15 ? minutesRaw : 5;
  const rawMethod = Number(src.method);
  const method = [2, 3, 4, 5].includes(rawMethod) ? rawMethod : 5;
  const city = typeof src.city === "string" && src.city.trim() ? src.city.trim().slice(0, 80) : "Cairo";
  const country = typeof src.country === "string" && src.country.trim() ? src.country.trim().slice(0, 80) : "Egypt";
  const lat = typeof src.lat === "number" && Number.isFinite(src.lat) && Math.abs(src.lat) <= 90 ? src.lat : null;
  const lng = typeof src.lng === "number" && Number.isFinite(src.lng) && Math.abs(src.lng) <= 180 ? src.lng : null;
  const useCoords = Boolean(src.useCoords && lat !== null && lng !== null);
  const ep = src.enabledPrayers && typeof src.enabledPrayers === "object" ? src.enabledPrayers : {};
  return {
    enabled: typeof src.enabled === "boolean" ? src.enabled : true,
    city,
    country,
    method,
    useCoords,
    lat,
    lng,
    minutesBefore,
    atTimeAlert: typeof src.atTimeAlert === "boolean" ? src.atTimeAlert : true,
    strongKnock: typeof src.strongKnock === "boolean" ? src.strongKnock : true,
    enabledPrayers: {
      Fajr: typeof ep.Fajr === "boolean" ? ep.Fajr : true,
      Dhuhr: typeof ep.Dhuhr === "boolean" ? ep.Dhuhr : true,
      Asr: typeof ep.Asr === "boolean" ? ep.Asr : true,
      Maghrib: typeof ep.Maghrib === "boolean" ? ep.Maghrib : true,
      Isha: typeof ep.Isha === "boolean" ? ep.Isha : true
    },
    lang: src.lang === "en" ? "en" : "ar"
  };
}
function checkPushRateLimit(req, res, bucketName, maxReq) {
  const ip = req.ip || "unknown";
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  if (pushRateBuckets.size > 1e3) {
    for (const [k, v] of pushRateBuckets.entries()) {
      if (now > v.resetAt) pushRateBuckets.delete(k);
    }
  }
  const bucket = pushRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    pushRateBuckets.set(key, { count: 1, resetAt: now + PUSH_RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= maxReq) {
    res.status(429).json({ error: "Too many requests. Please wait a moment." });
    return false;
  }
  bucket.count += 1;
  return true;
}
function getLocalClock(timezone, now) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).formatToParts(now);
    const map = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const hourNum = Number(map.hour) === 24 ? 0 : Number(map.hour) || 0;
    const minNum = Number(map.minute) || 0;
    return {
      dateKey: `${map.year}-${map.month}-${map.day}`,
      minutesOfDay: hourNum * 60 + minNum
    };
  } catch {
    return {
      dateKey: now.toISOString().slice(0, 10),
      minutesOfDay: now.getUTCHours() * 60 + now.getUTCMinutes()
    };
  }
}
function cleanHHMM(val) {
  if (typeof val !== "string") return "00:00";
  const m = val.trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : "00:00";
}
function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":");
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}
function format12h(hhmm, lang) {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const period = h >= 12 ? lang === "ar" ? "\u0645" : "PM" : lang === "ar" ? "\u0635" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}
function buildLocationCacheKey(settings, utcDate) {
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    return `${utcDate}_geo_${settings.lat.toFixed(2)}_${settings.lng.toFixed(2)}_m${settings.method}`;
  }
  return `${utcDate}_${settings.city.toLowerCase().replace(/\s+/g, "-")}_${settings.country.toLowerCase().replace(/\s+/g, "-")}_m${settings.method}`;
}
async function fetchTimingsForSubscriber(settings) {
  const now = /* @__PURE__ */ new Date();
  const utcDate = now.toISOString().slice(0, 10);
  const key = buildLocationCacheKey(settings, utcDate);
  const existing = timingsCache.get(key);
  if (existing && Date.now() - existing.fetchedAt < 6 * 60 * 60 * 1e3) {
    return existing;
  }
  let url;
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    const ts = Math.floor(now.getTime() / 1e3);
    url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${encodeURIComponent(String(settings.lat))}&longitude=${encodeURIComponent(String(settings.lng))}&method=${encodeURIComponent(String(settings.method))}`;
  } else {
    url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(settings.city)}&country=${encodeURIComponent(settings.country)}&method=${encodeURIComponent(String(settings.method))}`;
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8e3);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return existing || null;
    const json = await res.json();
    const raw = json?.data?.timings;
    if (!raw?.Fajr || !raw?.Dhuhr || !raw?.Asr || !raw?.Maghrib || !raw?.Isha) {
      return existing || null;
    }
    const timezone = json?.data?.meta?.timezone || "Africa/Cairo";
    const localClock = getLocalClock(timezone, now);
    const cached = {
      dateKey: localClock.dateKey,
      timezone,
      timings: {
        Fajr: cleanHHMM(raw.Fajr),
        Dhuhr: cleanHHMM(raw.Dhuhr),
        Asr: cleanHHMM(raw.Asr),
        Maghrib: cleanHHMM(raw.Maghrib),
        Isha: cleanHHMM(raw.Isha)
      },
      fetchedAt: Date.now()
    };
    timingsCache.set(key, cached);
    return cached;
  } catch {
    return existing || null;
  }
}
async function sendStrongPush(record, payload) {
  try {
    await webpush.sendNotification(
      record.subscription,
      JSON.stringify({
        type: "ASTER_PRAYER_PUSH",
        title: payload.title,
        body: payload.body,
        prayerKey: payload.prayerKey,
        offsetMinutes: payload.offsetMinutes,
        knockIndex: payload.knockIndex ?? 1,
        isTest: Boolean(payload.isTest),
        ts: Date.now()
      }),
      {
        TTL: 600,
        urgency: "high"
      }
    );
    return "ok";
  } catch (err) {
    const statusCode = err && typeof err === "object" && "statusCode" in err ? Number(err.statusCode) : 0;
    if (statusCode === 404 || statusCode === 410) {
      return "expired";
    }
    return "failed";
  }
}
function cleanupOldFired() {
  const cutoff = Date.now() - 36 * 60 * 60 * 1e3;
  for (const [k, ts] of firedMap.entries()) {
    if (ts < cutoff) firedMap.delete(k);
  }
}
async function runSchedulerTick() {
  if (schedulerRunning || records.length === 0) return;
  schedulerRunning = true;
  try {
    cleanupOldFired();
    const now = /* @__PURE__ */ new Date();
    const expiredIds = /* @__PURE__ */ new Set();
    for (const record of records) {
      const s = record.settings;
      if (!s.enabled) continue;
      const data = await fetchTimingsForSubscriber(s);
      if (!data) continue;
      const clock = getLocalClock(data.timezone, now);
      const isAr = s.lang !== "en";
      for (const prayerKey of REMINDER_PRAYERS) {
        if (!s.enabledPrayers[prayerKey]) continue;
        const hhmm = data.timings[prayerKey];
        const prayerMin = toMinutes(hhmm);
        const prayerName = isAr ? PRAYER_NAMES[prayerKey].ar : PRAYER_NAMES[prayerKey].en;
        if (s.minutesBefore > 0) {
          const preTargetMin = prayerMin - s.minutesBefore;
          if (clock.minutesOfDay === preTargetMin) {
            const fireKey = `${record.id}_${clock.dateKey}_${prayerKey}_${s.minutesBefore}`;
            if (!firedMap.has(fireKey)) {
              firedMap.set(fireKey, Date.now());
              const status = await sendStrongPush(record, {
                title: isAr ? `\u23F0 \u0627\u0642\u062A\u0631\u0628\u062A \u0635\u0644\u0627\u0629 ${prayerName}` : `\u23F0 ${prayerName} Prayer Soon`,
                body: isAr ? `\u0628\u0627\u0642\u064A ${s.minutesBefore} \u062F\u0642\u0627\u0626\u0642 \u0639\u0644\u0649 \u0635\u0644\u0627\u0629 ${prayerName} (${format12h(hhmm, "ar")}). \u0627\u0633\u062A\u0639\u062F \u0644\u0644\u0635\u0644\u0627\u0629!` : `${s.minutesBefore} minutes until ${prayerName} (${format12h(hhmm, "en")}). Get ready for prayer!`,
                prayerKey,
                offsetMinutes: s.minutesBefore
              });
              if (status === "expired") expiredIds.add(record.id);
            }
          }
        }
        if (s.atTimeAlert && clock.minutesOfDay === prayerMin) {
          const fireKey = `${record.id}_${clock.dateKey}_${prayerKey}_0`;
          if (!firedMap.has(fireKey)) {
            firedMap.set(fireKey, Date.now());
            const status = await sendStrongPush(record, {
              title: isAr ? s.strongKnock ? `\u{1F514}\u{1F514} \u0627\u0635\u062D\u064E! \u062D\u0627\u0646 \u0648\u0642\u062A \u0635\u0644\u0627\u0629 ${prayerName}` : `\u{1F54C} \u062D\u0627\u0646 \u0627\u0644\u0622\u0646 \u0648\u0642\u062A \u0635\u0644\u0627\u0629 ${prayerName}` : s.strongKnock ? `\u{1F514}\u{1F514} Wake Up! Time for ${prayerName}` : `\u{1F54C} Time for ${prayerName} Prayer`,
              body: isAr ? `\u0645\u0648\u0639\u062F \u0623\u0630\u0627\u0646 ${prayerName} (${format12h(hhmm, "ar")}). \u0642\u0645 \u0644\u0644\u0635\u0644\u0627\u0629 \u0627\u0644\u0622\u0646!${s.strongKnock ? " (\u0647\u064A\u0641\u0636\u0644 \u064A\u062E\u0628\u0637 \u0643\u0644 45 \u062B\u0627\u0646\u064A\u0629 \u0644\u062D\u062F \u0645\u0627 \u062A\u062F\u0648\u0633 \u0635\u062D\u064A\u062A)" : ""}` : `It is now ${prayerName} (${format12h(hhmm, "en")}).${s.strongKnock ? " (Repeats every 45s until you tap stop)" : ""}`,
              prayerKey,
              offsetMinutes: 0,
              knockIndex: 1
            });
            if (status === "expired") {
              expiredIds.add(record.id);
            } else if (s.strongKnock) {
              scheduleKnockBurst(record, {
                prayerKey,
                prayerName,
                hhmm,
                isAr,
                totalKnocks: MAX_KNOCKS,
                intervalMs: KNOCK_INTERVAL_MS
              });
            }
          }
        }
      }
    }
    if (expiredIds.size > 0) {
      records = records.filter((r) => !expiredIds.has(r.id));
      saveSubscriptions();
    }
  } finally {
    schedulerRunning = false;
  }
}
function registerPrayerPushRoutes(app2) {
  const ready = initVapid();
  if (!ready) {
    console.warn("Prayer Web Push disabled because VAPID initialization failed.");
    return;
  }
  loadSubscriptions();
  app2.get("/api/prayer-push/vapid-key", (_req, res) => {
    res.json({ publicKey: vapidPublicKey });
  });
  app2.post("/api/prayer-push/subscribe", (req, res) => {
    if (!checkPushRateLimit(req, res, "subscribe", 20)) return;
    const subscription = validateSubscription(req.body?.subscription);
    if (!subscription) {
      res.status(400).json({ error: "Invalid push subscription endpoint or keys." });
      return;
    }
    const settings = sanitizeSettings(req.body?.settings);
    const id = hashEndpoint(subscription.endpoint);
    const existingIdx = records.findIndex((r) => r.id === id);
    const record = {
      id,
      subscription,
      settings,
      updatedAt: Date.now()
    };
    if (existingIdx >= 0) {
      records[existingIdx] = record;
    } else {
      if (records.length >= MAX_SUBSCRIPTIONS) {
        records.sort((a, b) => a.updatedAt - b.updatedAt);
        records.shift();
      }
      records.push(record);
    }
    saveSubscriptions();
    void fetchTimingsForSubscriber(settings);
    res.json({ ok: true, id });
  });
  app2.post("/api/prayer-push/unsubscribe", (req, res) => {
    if (!checkPushRateLimit(req, res, "unsubscribe", 20)) return;
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== "string" || !endpoint) {
      res.status(400).json({ error: "Missing endpoint." });
      return;
    }
    const id = hashEndpoint(endpoint);
    cancelKnockJobs(id);
    const before = records.length;
    records = records.filter((r) => r.id !== id);
    if (records.length !== before) {
      saveSubscriptions();
    }
    res.json({ ok: true });
  });
  app2.post("/api/prayer-push/ack", (req, res) => {
    if (!checkPushRateLimit(req, res, "ack", 40)) return;
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== "string" || !endpoint) {
      res.status(400).json({ error: "Missing endpoint." });
      return;
    }
    const id = hashEndpoint(endpoint);
    cancelKnockJobs(id);
    res.json({ ok: true });
  });
  app2.post("/api/prayer-push/test", async (req, res) => {
    if (!checkPushRateLimit(req, res, "test", 6)) return;
    const subscription = validateSubscription(req.body?.subscription);
    if (!subscription) {
      res.status(400).json({ error: "Invalid push subscription." });
      return;
    }
    const isAr = req.body?.lang !== "en";
    const knockBurst = Boolean(req.body?.knockBurst);
    const id = hashEndpoint(subscription.endpoint);
    const tempRecord = {
      id,
      subscription,
      settings: sanitizeSettings(req.body?.settings),
      updatedAt: Date.now()
    };
    const status = await sendStrongPush(tempRecord, {
      title: isAr ? knockBurst ? "\u{1F514}\u{1F514} \u062E\u0628\u0637\u0629 \u062A\u062C\u0631\u064A\u0628\u064A\u0629 (1/2) \u2014 \u0627\u0635\u062D\u064E \u0644\u0644\u0635\u0644\u0627\u0629!" : "\u{1F54C} \u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u0642\u0648\u064A \u0644\u0644\u0635\u0644\u0627\u0629 \u2014 \u0623\u0633\u062A\u0631" : knockBurst ? "\u{1F514}\u{1F514} Test Knock (1/2) \u2014 Wake Up!" : "\u{1F54C} Strong Prayer Alert Test \u2014 Aster",
      body: isAr ? knockBurst ? "\u0627\u0644\u062E\u0628\u0637\u0629 \u0627\u0644\u062A\u0627\u0646\u064A\u0629 \u062C\u0627\u064A\u0629 \u0628\u0639\u062F 6 \u062B\u0648\u0627\u0646\u064A! \u062F\u0648\u0633 \xAB\u0635\u062D\u064A\u062A / \u0623\u0648\u0642\u0641 \u0627\u0644\u0631\u0646\u0651\xBB \u0639\u0634\u0627\u0646 \u062A\u0648\u0642\u0641\u0647\u0627 \u0641\u0648\u0631\u064B\u0627." : "\u062A\u0645\u0627\u0645! \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0634\u063A\u0627\u0644 \u062D\u062A\u0649 \u0644\u0648 \u0642\u0641\u0644\u062A \u0627\u0644\u0645\u0648\u0642\u0639 \u062A\u0645\u0627\u0645\u064B\u0627. \u0647\u062A\u0648\u0635\u0644\u0643 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0644\u0635\u0644\u0627\u0629 \u0641\u064A \u0648\u0642\u062A\u0647\u0627." : knockBurst ? `Knock #2 arrives in 6 seconds! Tap "I'm awake / Stop" to cancel it immediately.` : "All set! Strong alerts will arrive even when Aster is completely closed.",
      prayerKey: "Test",
      offsetMinutes: 0,
      knockIndex: 1,
      isTest: true
    });
    if (status === "ok") {
      if (knockBurst) {
        scheduleKnockBurst(tempRecord, {
          prayerKey: "Test",
          prayerName: isAr ? "\u062A\u062C\u0631\u0628\u0629" : "Test",
          hhmm: "00:00",
          isAr,
          totalKnocks: 2,
          intervalMs: 6e3,
          isTest: true
        });
      }
      res.json({ ok: true });
    } else if (status === "expired") {
      res.status(410).json({ error: "Subscription expired. Please re-enable alerts." });
    } else {
      res.status(502).json({ error: "Could not deliver test notification." });
    }
  });
  if (!schedulerTimer) {
    schedulerTimer = setInterval(() => {
      void runSchedulerTick();
    }, SCHEDULER_INTERVAL_MS);
  }
}

// server.ts
var app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  next();
});
var smallJsonParser = express.json({ limit: "120kb" });
var coachJsonParser = express.json({ limit: "5mb" });
app.use((req, res, next) => {
  if (req.path === "/api/coach" && req.method === "POST") {
    coachJsonParser(req, res, next);
    return;
  }
  smallJsonParser(req, res, next);
});
function readFirebaseProjectId() {
  const fromEnv = process.env.GOOGLE_CLOUD_PROJECT?.trim() || process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path2.resolve(process.cwd(), "firebase-applet-config.json");
    const raw = fs2.readFileSync(configPath, "utf-8");
    const parsed = JSON.parse(raw);
    return typeof parsed.projectId === "string" ? parsed.projectId.trim() : "";
  } catch {
    return "";
  }
}
var FIREBASE_PROJECT_ID = readFirebaseProjectId();
var adminApp = FIREBASE_PROJECT_ID ? getApps().length ? getApp() : initializeApp({ projectId: FIREBASE_PROJECT_ID }) : null;
var PORT = Number(process.env.PORT) || 3e3;
var PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";
var FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite";
var googleSearchCooldownUntil = 0;
var primaryModelCooldownUntil = 0;
var clip = (v, n) => typeof v === "string" ? v.trim().slice(0, n) : "";
var RATE_WINDOW_MS = 6e4;
var RATE_MAX_REQUESTS = 30;
var rateBuckets = /* @__PURE__ */ new Map();
function checkRateLimit(key, res) {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [bucketKey, entry] of rateBuckets.entries()) {
      if (now > entry.resetAt) rateBuckets.delete(bucketKey);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    res.status(429).json({ error: "Too many requests. Please try again shortly." });
    return false;
  }
  bucket.count += 1;
  return true;
}
async function verifyFirebaseUser(req, res) {
  if (!adminApp) {
    res.status(503).json({ error: "Authentication verification is unavailable." });
    return null;
  }
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sign in required to use the AI Study Coach." });
    return null;
  }
  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Sign in required to use the AI Study Coach." });
    return null;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    return decoded.uid;
  } catch {
    res.status(401).json({ error: "Invalid or expired session. Please sign in again." });
    return null;
  }
}
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { "User-Agent": "aistudio-build" }
    }
  });
}
var AUDIO_API_KEY = process.env.GEMINI_API_KEY?.trim();
var audioAi = AUDIO_API_KEY ? new GoogleGenAI({
  apiKey: AUDIO_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" }
  }
}) : null;
function getAudioClient() {
  if (audioAi) return audioAi;
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    apiVersion: "v1beta",
    httpOptions: {
      headers: { "User-Agent": "aistudio-build" }
    }
  });
}
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function sanitizeHttpUrl(raw) {
  if (typeof raw !== "string") return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}
function normalizeProvider(raw) {
  if (raw === "gemini" || raw === "google") {
    return raw;
  }
  return "auto";
}
function normalizeDifficulty(raw) {
  if (raw === "hard" || raw === "exam") return raw;
  return "medium";
}
function getErrorStatus(err) {
  if (err && typeof err === "object") {
    const rec = err;
    if (typeof rec.status === "number" && rec.status >= 400 && rec.status <= 599) {
      return rec.status;
    }
    if (typeof rec.code === "number" && rec.code >= 400 && rec.code <= 599) {
      return rec.code;
    }
  }
  return 500;
}
function isRetryableUpstreamError(err) {
  const status = getErrorStatus(err);
  if (status === 429 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return msg.includes("timeout") || msg.includes("timed out") || msg.includes("aborted") || msg.includes("high demand") || msg.includes("overloaded") || msg.includes("unavailable") || msg.includes("fetch failed");
}
function summarizeUpstreamError(err) {
  const rawStatus = getErrorStatus(err);
  const rawMsg = (err instanceof Error ? err.message : String(err)).replace(/\s+/g, " ").slice(0, 220);
  if (rawMsg.includes("is not configured")) {
    return {
      status: 503,
      clientMessage: rawMsg,
      singleLineLog: `status=503 msg=${rawMsg}`
    };
  }
  if (rawStatus === 400 || rawStatus === 401 || rawStatus === 403 || rawMsg.includes("API_KEY_INVALID")) {
    return {
      status: rawStatus === 401 || rawStatus === 403 ? rawStatus : 400,
      clientMessage: "Please check your GEMINI_API_KEY in Settings > Secrets.",
      singleLineLog: `status=${rawStatus} msg=${rawMsg}`
    };
  }
  if (rawStatus === 429) {
    return {
      status: 429,
      clientMessage: "AI quota or rate limit reached. Please try again shortly.",
      singleLineLog: `status=429 msg=${rawMsg}`
    };
  }
  if (rawStatus === 503 || isRetryableUpstreamError(err)) {
    return {
      status: 503,
      clientMessage: "AI service is temporarily busy. Please try again in a moment.",
      singleLineLog: `status=${rawStatus} msg=${rawMsg}`
    };
  }
  return {
    status: 500,
    clientMessage: "AI request failed. Please try again.",
    singleLineLog: `status=${rawStatus} msg=${rawMsg}`
  };
}
async function withTimeout(promise, ms) {
  promise.catch(() => {
  });
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error("Request timeout");
          timeoutErr.status = 504;
          reject(timeoutErr);
        }, ms);
      })
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
async function createInteractionWithResilience(runWithModel, primaryTimeoutMs = 7500, preferFastModel = false) {
  const skipPrimary = PRIMARY_MODEL !== FALLBACK_MODEL && (preferFastModel || Date.now() < primaryModelCooldownUntil);
  const modelsToTry = skipPrimary ? [FALLBACK_MODEL] : PRIMARY_MODEL === FALLBACK_MODEL ? [PRIMARY_MODEL, PRIMARY_MODEL] : [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError;
  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const isLast = i === modelsToTry.length - 1;
    const wallBudgetMs = isLast ? 3e4 : primaryTimeoutMs;
    const perHopTimeoutMs = isLast ? 16e3 : primaryTimeoutMs;
    try {
      return await withTimeout(
        runWithModel(model, perHopTimeoutMs, isLast),
        wallBudgetMs + 500
      );
    } catch (err) {
      lastError = err;
      if (!isLast && getErrorStatus(err) === 429) {
        primaryModelCooldownUntil = Date.now() + 60 * 6e4;
      }
      if (isLast || !isRetryableUpstreamError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}
function getRetryOption(isLast) {
  return isLast ? void 0 : { strategy: "none" };
}
function extractGroundedSources(steps) {
  if (!Array.isArray(steps)) return [];
  const byUrl = /* @__PURE__ */ new Map();
  for (const step of steps) {
    if (!isPlainObject(step) || step.type !== "model_output" || !Array.isArray(step.content)) {
      continue;
    }
    for (const block of step.content) {
      if (!isPlainObject(block) || block.type !== "text" || !Array.isArray(block.annotations)) {
        continue;
      }
      for (const ann of block.annotations) {
        if (!isPlainObject(ann) || ann.type !== "url_citation") continue;
        const safeUrl = sanitizeHttpUrl(ann.url);
        if (!safeUrl || byUrl.has(safeUrl)) continue;
        const title = typeof ann.title === "string" && ann.title.trim() ? ann.title.trim().slice(0, 120) : new URL(safeUrl).hostname;
        byUrl.set(safeUrl, { url: safeUrl, title });
        if (byUrl.size >= 6) return Array.from(byUrl.values());
      }
    }
  }
  return Array.from(byUrl.values());
}
function splitCoachFollowUps(rawText) {
  const marker = "---QUESTIONS---";
  const idx = rawText.indexOf(marker);
  if (idx === -1) {
    return { text: rawText.trim(), suggestedQuestions: [] };
  }
  const mainText = rawText.slice(0, idx).trim();
  const tail = rawText.slice(idx + marker.length).trim();
  const suggestedQuestions = tail.split("\n").map((line) => line.replace(/^[-*\d.)\s]+/, "").trim()).filter((line) => line.length >= 6 && line.length <= 160).slice(0, 4);
  return { text: mainText, suggestedQuestions };
}
function sanitizeQuizItems(raw, maxCount) {
  const arr = Array.isArray(raw) ? raw : isPlainObject(raw) && Array.isArray(raw.quiz) ? raw.quiz : isPlainObject(raw) && Array.isArray(raw.questions) ? raw.questions : [];
  return arr.filter(
    (item) => isPlainObject(item) && typeof item.q === "string" && item.q.trim().length > 0 && Array.isArray(item.options) && item.options.length === 4 && item.options.every((opt) => typeof opt === "string" && opt.trim().length > 0) && typeof item.answer === "number" && Number.isInteger(item.answer) && item.answer >= 0 && item.answer <= 3 && typeof item.explain === "string"
  ).slice(0, maxCount);
}
function parseJsonSafe(rawText) {
  const cleaned = rawText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  return JSON.parse(cleaned || "[]");
}
app.get("/api/coach/providers", (_req, res) => {
  const hasGemini = Boolean(getAiClient());
  res.json({
    gemini: hasGemini,
    googleSearch: hasGemini
  });
});
app.post("/api/coach", async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`uid:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets."
    });
    return;
  }
  const rawImageBase64 = typeof req.body.imageBase64 === "string" ? req.body.imageBase64.trim() : "";
  const rawImageMime = typeof req.body.imageMimeType === "string" ? req.body.imageMimeType.trim().toLowerCase() : "";
  let imagePayload = null;
  if (rawImageBase64) {
    const allowedMimes = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp"]);
    const dataUrlMatch = rawImageBase64.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i);
    const candidateMime = dataUrlMatch ? dataUrlMatch[1].toLowerCase() : rawImageMime || "image/jpeg";
    const candidateData = (dataUrlMatch ? dataUrlMatch[2] : rawImageBase64).replace(/\s+/g, "");
    if (!allowedMimes.has(candidateMime)) {
      res.status(400).json({ error: "Unsupported image format. Please use JPEG, PNG, or WebP." });
      return;
    }
    if (candidateData.length > 4e6 || !/^[A-Za-z0-9+/=]+$/.test(candidateData)) {
      res.status(400).json({ error: "Image is invalid or too large. Please capture a smaller photo." });
      return;
    }
    imagePayload = {
      mimeType: candidateMime,
      data: candidateData
    };
  }
  const rawMessage = clip(req.body.message, 2e3);
  const message = rawMessage || (imagePayload ? req.body.lang === "ar" ? "\u0627\u0634\u0631\u062D \u0644\u064A \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u0628\u0627\u0644\u062A\u0641\u0635\u064A\u0644 \u0648\u0628\u0623\u0633\u0644\u0648\u0628 \u0628\u0633\u064A\u0637." : "Please explain this lesson page clearly step by step." : "");
  if (!message) {
    res.status(400).json({ error: "Message or image is required" });
    return;
  }
  const wantsSolve = Boolean(imagePayload) && /(^|\s)(حل|حلي|حلها|جاوب|إجابة|اجابة|حلل|solve|answer|solution|calculate)(\s|$|[.!؟?,])/i.test(
    message
  );
  const liveMode = Boolean(req.body.liveMode);
  const provider = normalizeProvider(req.body.provider);
  const lang = req.body.lang === "ar" ? "Arabic" : "English";
  const rawSubjects = Array.isArray(req.body.subjects) ? req.body.subjects : [];
  const subjects = rawSubjects.slice(0, 20).filter(isPlainObject).map(
    (s) => `${clip(s.name, 60) || "Subject"} (${Math.max(0, Number(s.topicsDone) || 0)}/${Math.max(0, Number(s.topicsTotal) || 0)} topics)`
  ).join("; ");
  const rawHistory = Array.isArray(req.body.history) ? req.body.history : [];
  const historyItems = rawHistory.slice(liveMode ? -6 : -10).filter(isPlainObject).map((m) => ({
    role: m.role === "model" ? "assistant" : "user",
    text: clip(m.text, liveMode ? 600 : 1400)
  })).filter((m) => Boolean(m.text));
  const historyText = historyItems.map((m) => `${m.role === "assistant" ? "Coach" : "Student"}: ${m.text}`).join("\n");
  const combinedText = historyText ? `Previous conversation:
${historyText}

Student's latest message:
${message}` : message;
  const input = imagePayload ? [
    {
      type: "image",
      mime_type: imagePayload.mimeType,
      data: imagePayload.data
    },
    {
      type: "text",
      text: combinedText
    }
  ] : combinedText;
  const imageGuidance = imagePayload ? wantsSolve ? `
The student uploaded a photo of a textbook or worksheet page and asked you to SOLVE it. Read every question, equation, and exercise visible in the image carefully and solve each one step-by-step with clear final answers.` : `
The student uploaded a photo of a textbook or lesson page. Read the visible content carefully and explain the lesson/concepts clearly step-by-step with simple examples. At the end, briefly let them know they can say "\u062D\u0644" / "solve" if they want full worked answers to the exercises.` : "";
  const liveGuidance = liveMode ? `
This is a live spoken conversation. Keep your answer calm, natural, and concise (around 3\u20136 short sentences unless solving a full page) so it sounds like a real person talking.` : "";
  const toneGuidance = req.body.lang === "ar" ? `Speak in natural, calm, everyday Egyptian Arabic (\u0639\u0627\u0645\u064A\u0629 \u0645\u0635\u0631\u064A\u0629 \u0637\u0628\u064A\u0639\u064A\u0629 \u0648\u0628\u0633\u064A\u0637\u0629) like a real human tutor talking to a student face to face. Do NOT use cheesy or overly enthusiastic greetings or pet names like "\u064A\u0627 \u0628\u0637\u0644", "\u064A\u0627 \u0628\u0637\u0644\u0629", "\u064A\u0627 \u0623\u0633\u0637\u0648\u0631\u0629", "\u064A\u0627 \u0646\u062C\u0645", "\u064A\u0627 \u0639\u0628\u0642\u0631\u064A", "\u064A\u0627 \u0634\u0627\u0637\u0631", or "\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u064A\u0627...". Avoid excessive emojis and exclamation marks. Just talk normally, clearly, and politely (keep scientific/textbook terms accurate when needed).` : `Speak calmly, clearly, and naturally like a real human tutor. Do NOT use cheesy pet names like "champ", "hero", or "superstar", and avoid over-the-top exclamation marks.`;
  const followUpInstruction = liveMode ? "" : `
At the very end of your reply, append exactly the marker:
---QUESTIONS---
followed by 4 short follow-up practice or next-step questions in ${lang} (natural everyday Egyptian Arabic if Arabic, one question per line, without extra commentary after them) so the student can keep practicing.`;
  const systemInstruction = `You are a calm, helpful human tutor inside a study app. Reply in ${lang}. ${toneGuidance} Explain clearly step by step and check their understanding naturally without sounding robotic. Student's subjects: ${subjects || "none yet"}.` + imageGuidance + liveGuidance + followUpInstruction;
  const buildDirectGoogleSource = (q) => ({
    url: `https://www.google.com/search?q=${encodeURIComponent(q.slice(0, 140))}`,
    title: req.body.lang === "ar" ? "\u0646\u062A\u0627\u0626\u062C \u0628\u062D\u062B Google \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629" : "Search directly on Google"
  });
  try {
    const withGoogleSearch = provider !== "gemini" && !imagePayload;
    const explicitGoogleRequest = provider === "google" && !imagePayload;
    if (explicitGoogleRequest && Date.now() >= googleSearchCooldownUntil) {
      try {
        const searchInteraction = await withTimeout(
          ai.interactions.create(
            {
              model: FALLBACK_MODEL,
              input: combinedText,
              system_instruction: systemInstruction,
              tools: [{ type: "google_search" }],
              store: false
            },
            {
              timeout_ms: 4500,
              retries: { strategy: "none" }
            }
          ),
          5e3
        );
        const parsed2 = splitCoachFollowUps(searchInteraction.output_text || "");
        const sources = extractGroundedSources(searchInteraction.steps);
        res.json({
          providerLabel: "Gemini + Google",
          text: parsed2.text,
          suggestedQuestions: parsed2.suggestedQuestions,
          sources: sources.length > 0 ? sources : [buildDirectGoogleSource(message)]
        });
        return;
      } catch (searchErr) {
        const status = getErrorStatus(searchErr);
        if (status === 429 || status === 403 || status === 400) {
          googleSearchCooldownUntil = Date.now() + 15 * 6e4;
        }
      }
    }
    const preferFastModel = !imagePayload;
    const interaction = await createInteractionWithResilience(
      (model, timeoutMs, isLast) => ai.interactions.create(
        {
          model,
          input,
          system_instruction: systemInstruction,
          ...model.startsWith("gemini-3.5-flash-lite") ? { generation_config: { thinking_level: "minimal" } } : model.startsWith("gemini-4-") ? { generation_config: { thinking_level: "low" } } : {},
          store: false
        },
        { timeout_ms: timeoutMs, retries: getRetryOption(isLast) }
      ),
      imagePayload ? 12e3 : 5e3,
      preferFastModel
    );
    const parsed = splitCoachFollowUps(interaction.output_text || "");
    res.json({
      providerLabel: imagePayload ? "Gemini Vision" : withGoogleSearch ? "Gemini + Google" : "Gemini",
      text: parsed.text,
      suggestedQuestions: parsed.suggestedQuestions,
      sources: withGoogleSearch ? [buildDirectGoogleSource(message)] : []
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    if (info.status >= 500 && info.status !== 503 && info.status !== 504) {
      console.error("AI coach error:", info.singleLineLog);
    } else {
      console.warn("AI coach notice:", info.singleLineLog);
    }
    res.status(info.status).json({ error: info.clientMessage });
  }
});
app.post("/api/quiz", async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`uid:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets."
    });
    return;
  }
  const topic = clip(req.body.topic, 200);
  if (!topic) {
    res.status(400).json({ error: "Topic is required" });
    return;
  }
  const provider = normalizeProvider(req.body.provider);
  const difficulty = normalizeDifficulty(req.body.difficulty);
  const lang = req.body.lang === "ar" ? "Arabic" : "English";
  const count = Math.min(20, Math.max(1, Math.round(Number(req.body.count) || 10)));
  const excludeQuestions = (Array.isArray(req.body.excludeQuestions) ? req.body.excludeQuestions : []).slice(-30).map((q) => clip(q, 180)).filter(Boolean);
  const difficultyHint = difficulty === "exam" ? "challenging exam-style application & reasoning questions" : difficulty === "hard" ? "advanced conceptual and problem-solving questions" : "clear, varied practice questions mixing concepts and applications";
  try {
    const withGoogleContext = provider === "google";
    let contextNotes = "";
    let sources = [];
    if (withGoogleContext && Date.now() >= googleSearchCooldownUntil) {
      try {
        const searchRes = await withTimeout(
          ai.interactions.create(
            {
              model: FALLBACK_MODEL,
              input: `Gather key facts, definitions, formulas, and recent exam-relevant points in ${lang} about: ${topic}. Keep it concise (max 8 bullet points).`,
              system_instruction: `Use Google Search to gather accurate study facts in ${lang}.`,
              tools: [{ type: "google_search" }],
              store: false
            },
            {
              timeout_ms: 4500,
              retries: { strategy: "none" }
            }
          ),
          5e3
        );
        contextNotes = (searchRes.output_text || "").trim().slice(0, 2500);
        sources = extractGroundedSources(searchRes.steps);
      } catch (searchErr) {
        const status = getErrorStatus(searchErr);
        if (status === 429 || status === 403 || status === 400) {
          googleSearchCooldownUntil = Date.now() + 15 * 6e4;
        }
      }
    }
    if (provider !== "gemini" && sources.length === 0) {
      sources = [
        {
          url: `https://www.google.com/search?q=${encodeURIComponent(topic)}`,
          title: req.body.lang === "ar" ? "\u0646\u062A\u0627\u0626\u062C \u0628\u062D\u062B Google \u0627\u0644\u0645\u0628\u0627\u0634\u0631\u0629" : "Search directly on Google"
        }
      ];
    }
    const generateBatch = async (batchCount, focusHint) => {
      const localAvoidBlock = excludeQuestions.length > 0 ? `
Do NOT repeat or closely paraphrase any of these existing questions:
- ${excludeQuestions.join("\n- ")}` : "";
      const promptInput = `Write ${batchCount} ${difficultyHint} (${focusHint}) as multiple-choice questions in ${lang} about: ${topic}. Each question must have 4 concise options, an answer index (0-3), and a brief explanation (max 12 words).` + (contextNotes ? `

Verified reference notes:
${contextNotes}` : "") + localAvoidBlock;
      const interaction = await createInteractionWithResilience(
        (model, timeoutMs, isLast) => ai.interactions.create(
          {
            model,
            input: promptInput,
            system_instruction: `You are an educational quiz generator. Write accurate, non-repetitive questions in ${lang} and return only valid JSON matching the requested schema.`,
            ...model.startsWith("gemini-4-") ? { generation_config: { thinking_level: "low" } } : {},
            store: false,
            response_format: {
              type: "text",
              mime_type: "application/json",
              schema: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    q: { type: "string" },
                    options: { type: "array", items: { type: "string" } },
                    answer: { type: "integer" },
                    explain: { type: "string" }
                  },
                  required: ["q", "options", "answer", "explain"]
                }
              }
            }
          },
          { timeout_ms: timeoutMs, retries: getRetryOption(isLast) }
        ),
        7500,
        true
      );
      return sanitizeQuizItems(parseJsonSafe(interaction.output_text || "[]"), batchCount);
    };
    const focusAngles = [
      "core concepts, laws, and definitions",
      "problem solving and applied examples",
      "cause-effect reasoning and tricky comparisons",
      "synthesis, edge cases, and exam scenarios"
    ];
    const chunkSizes = [];
    let remaining = count;
    while (remaining > 0) {
      const size = Math.min(5, remaining);
      chunkSizes.push(size);
      remaining -= size;
    }
    const quizItems = [];
    const seen = /* @__PURE__ */ new Set();
    let firstFailure = null;
    const waveResults = await Promise.allSettled(
      chunkSizes.map((sz, idx) => generateBatch(sz, focusAngles[idx % focusAngles.length]))
    );
    for (const r of waveResults) {
      if (r.status === "fulfilled") {
        for (const item of r.value) {
          const norm = item.q.trim().toLowerCase();
          if (!seen.has(norm)) {
            seen.add(norm);
            quizItems.push(item);
          }
        }
      } else if (!firstFailure) {
        firstFailure = r.reason;
      }
    }
    if (quizItems.length === 0) {
      throw firstFailure ?? new Error("Quiz generation failed");
    }
    res.json({
      quiz: quizItems.slice(0, count),
      sources,
      providerLabel: provider !== "gemini" ? "Gemini + Google" : "Gemini"
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    if (info.status >= 500 && info.status !== 503 && info.status !== 504) {
      console.error("AI quiz error:", info.singleLineLog);
    } else {
      console.warn("AI quiz notice:", info.singleLineLog);
    }
    res.status(info.status).json({ error: info.clientMessage });
  }
});
app.post("/api/tts", async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`tts:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const client = getAudioClient();
  if (!client) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets."
    });
    return;
  }
  const rawText = clip(req.body.text, 550).replace(/[*_`#>~]+/g, " ").replace(/\s+/g, " ").trim();
  if (!rawText) {
    res.status(400).json({ error: "Text is required for speech generation" });
    return;
  }
  const isAr = req.body.lang === "ar";
  const allowedVoices = /* @__PURE__ */ new Set(["Puck", "Kore", "Charon", "Fenrir", "Zephyr"]);
  const requestedVoice = typeof req.body.voice === "string" ? req.body.voice.trim() : "";
  const voice = allowedVoices.has(requestedVoice) ? requestedVoice : "Puck";
  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: rawText,
            annotations: [
              {
                type: "speech_metadata",
                style: isAr ? "Natural, calm everyday Egyptian Arabic human voice, relaxed and clear like a real person chatting" : "Natural, calm, conversational human tutor voice, relaxed and clear"
              }
            ]
          }
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: isAr ? "ar-EG" : "en-US",
              voice
            }
          ]
        },
        store: false
      }),
      2e4
    );
    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: "Voice generation returned no audio." });
      return;
    }
    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || "audio/wav",
      voice
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    console.warn("Gemini TTS notice:", info.singleLineLog);
    res.status(info.status).json({ error: info.clientMessage });
  }
});
function resolvePublicOrigin(req) {
  const configured = sanitizeHttpUrl(process.env.APP_URL);
  if (configured) {
    return new URL(configured).origin;
  }
  const proto = req.protocol === "https" ? "https" : "http";
  const rawHost = req.get("host") || `localhost:${PORT}`;
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : `localhost:${PORT}`;
  return `${proto}://${safeHost}`;
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
async function start() {
  app.get("/robots.txt", (req, res) => {
    const origin = resolvePublicOrigin(req);
    res.type("text/plain; charset=utf-8").send(`User-agent: *
Allow: /
Sitemap: ${origin}/sitemap.xml
`);
  });
  app.get("/sitemap.xml", (req, res) => {
    const origin = escapeXml(resolvePublicOrigin(req));
    const lastmod = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.type("application/xml; charset=utf-8").send(xml);
  });
  registerPrayerPushRoutes(app);
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
  });
  if (process.env.NODE_ENV === "production") {
    const dist = path2.resolve(process.cwd(), "dist");
    app.use(express.static(dist));
    app.get("*", (_req, res) => res.sendFile(path2.join(dist, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
start();
