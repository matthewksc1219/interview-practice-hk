// Pure logic shared by the app and Node tests: parent custom prompts + English sentence splitting.
// No DOM, no network, no storage here. Custom prompt text is only ever rendered via textContent
// in app.js, and angle brackets are rejected on save/import so imported files cannot smuggle markup.
(function (root) {
"use strict";
var CUSTOM_MAX = 100;          // max parent custom prompts stored on device
var CUSTOM_TEXT_MAX = 500;     // max characters per question/hint field
var CUSTOM_IMPORT_MAX_BYTES = 200000; // max import file size (characters)

function cleanText(v) {
  if (typeof v !== "string") return null;
  var s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (s.length > CUSTOM_TEXT_MAX) return null;
  if (/[<>]/.test(s)) return null; // no markup / script smuggling
  return s;
}

// Validate one custom prompt. Traditional Chinese question + hint are required;
// Simplified / English are optional (missing translations are labelled in the UI, never faked).
// Returns a normalized prompt object, or null when invalid.
function validateCustomPrompt(raw, categories) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (raw.track !== "p1" && raw.track !== "s1") return null;
  if (!categories || categories.indexOf(raw.cat) < 0) return null;
  if (!raw.q || typeof raw.q !== "object" || Array.isArray(raw.q)) return null;
  if (!raw.hint || typeof raw.hint !== "object" || Array.isArray(raw.hint)) return null;
  var out = { custom: true, track: raw.track, cat: raw.cat, q: {}, hint: {} };
  var langs = ["zh-Hant", "zh-Hans", "en"];
  for (var i = 0; i < langs.length; i++) {
    var l = langs[i];
    var q = raw.q[l] === undefined || raw.q[l] === null || raw.q[l] === "" ? "" : cleanText(raw.q[l]);
    var h = raw.hint[l] === undefined || raw.hint[l] === null || raw.hint[l] === "" ? "" : cleanText(raw.hint[l]);
    if (q === null || h === null) return null;
    if (q) out.q[l] = q;
    if (h) out.hint[l] = h;
  }
  if (!out.q["zh-Hant"] || !out.hint["zh-Hant"]) return null; // at least Traditional Chinese
  if (typeof raw.id === "string" && /^custom-[A-Za-z0-9-]{1,60}$/.test(raw.id)) out.id = raw.id;
  return out;
}

// Parse an imported custom-prompts JSON text. Accepts {customPrompts:[...]} or a bare array.
// Never evaluates code: JSON.parse only, every item validated, count and size capped.
// Returns {ok:true,prompts:[...]} or {ok:false,error:"format"|"tooMany"|"invalid"|"tooLarge"}.
function parseCustomImport(text, existingCount, categories) {
  if (typeof text !== "string") return { ok: false, error: "format" };
  if (text.length > CUSTOM_IMPORT_MAX_BYTES) return { ok: false, error: "tooLarge" };
  var data;
  try { data = JSON.parse(text); } catch (e) { return { ok: false, error: "format" }; }
  var list = Array.isArray(data) ? data
    : (data && Array.isArray(data.customPrompts) ? data.customPrompts : null);
  if (!list) return { ok: false, error: "format" };
  if (list.length > CUSTOM_MAX || (existingCount || 0) + list.length > CUSTOM_MAX) {
    return { ok: false, error: "tooMany" };
  }
  var prompts = [];
  for (var i = 0; i < list.length; i++) {
    var p = validateCustomPrompt(list[i], categories);
    if (!p) return { ok: false, error: "invalid" };
    prompts.push(p);
  }
  return { ok: true, prompts: prompts };
}

// Split English text into sentences for slow read-aloud + repeat-after-me practice.
// Common abbreviations (Mr., Dr., e.g. ...) do not split a sentence.
function splitSentences(text) {
  if (typeof text !== "string") return [];
  var s = text.replace(/\s+/g, " ").trim();
  if (!s) return [];
  var DOT = "\u0001";
  s = s.replace(/\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|e\.g|i\.e|etc)\./gi, function (m) {
    return m.replace(/\./g, DOT);
  });
  var parts = s.match(/[^.!?]+(?:[.!?]+["'”’)]*)?/g) || [];
  return parts
    .map(function (p) { return p.split(DOT).join(".").trim(); })
    .filter(function (p) { return /[A-Za-z0-9]/.test(p); });
}

// Gentle daily prompt: stable for a given date + track, offset lets parents swap.
// Deliberately no streak / missed-day tracking anywhere.
function dailyIndex(dateStr, track, count, offset) {
  if (!count || count < 1) return -1;
  var s = String(dateStr || "") + "|" + String(track || "");
  var h = 0;
  for (var i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
  var off = Math.abs(parseInt(offset, 10) || 0);
  return (h + off) % count;
}

// Parent one-minute weekly summary from local records (last 7 days incl. today).
// Future / invalid dates are ignored. No ranking, no comparison, no diagnosis.
function weeklySummary(records, today) {
  var out = { days: 0, sessions: 0, mocks: 0, topCat: null, topCount: 0, langs: {} };
  if (!Array.isArray(records)) return out;
  var t = Date.parse(String(today || "") + "T00:00:00Z");
  if (isNaN(t)) return out;
  var seenDays = {}, byCat = {};
  records.forEach(function (r) {
    if (!r || typeof r.date !== "string") return;
    var d = Date.parse(r.date + "T00:00:00Z");
    if (isNaN(d)) return;
    var age = Math.round((t - d) / 86400000);
    if (age < 0 || age > 6) return;
    out.sessions++;
    if (!seenDays[r.date]) { seenDays[r.date] = true; out.days++; }
    if (r.cat === "mock" || r.mock) out.mocks++;
    else if (typeof r.cat === "string" && r.cat) byCat[r.cat] = (byCat[r.cat] || 0) + 1;
    if (typeof r.practiceLang === "string" && r.practiceLang) {
      out.langs[r.practiceLang] = (out.langs[r.practiceLang] || 0) + 1;
    }
  });
  Object.keys(byCat).forEach(function (c) {
    if (byCat[c] > out.topCount) { out.topCount = byCat[c]; out.topCat = c; }
  });
  return out;
}

var api = {
  CUSTOM_MAX: CUSTOM_MAX,
  CUSTOM_TEXT_MAX: CUSTOM_TEXT_MAX,
  CUSTOM_IMPORT_MAX_BYTES: CUSTOM_IMPORT_MAX_BYTES,
  validateCustomPrompt: validateCustomPrompt,
  parseCustomImport: parseCustomImport,
  splitSentences: splitSentences,
  dailyIndex: dailyIndex,
  weeklySummary: weeklySummary
};
if (typeof module !== "undefined" && module.exports) module.exports = api;
root.PracticeLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
