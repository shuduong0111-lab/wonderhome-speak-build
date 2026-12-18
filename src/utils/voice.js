/* Giọng đọc mẫu dùng chung (TTS) – chuẩn Anh-Mỹ, có nhấn nhá.
   a) Ưu tiên file MP3 studio nếu có: public/audio/<unit>/<key>.mp3 (key = câu viết thường, nối bằng "_").
   b) Không có MP3 → speechSynthesis với giọng en-US tự nhiên nhất trên máy (Neural/Online trước, giọng máy cũ xếp cuối).
   c) Giữ dấu câu, tách câu dài thành vế ngắn, nghỉ ~250 ms giữa các vế.
   Chạy trên Chrome/Edge (Windows, macOS) và Safari (macOS, iOS/iPadOS). */

const PREFERRED = [
  /Aria Online \(Natural\)/i, /Jenny Online \(Natural\)/i, /Guy Online \(Natural\)/i, /Ava Online \(Natural\)/i, /Andrew Online \(Natural\)/i, /Emma Online \(Natural\)/i,
  /Online \(Natural\).*United States/i, /Natural.*en-US/i,
  /Google US English/i,
  /Samantha \(Enhanced\)|Samantha \(Premium\)/i, /Ava \(Enhanced\)|Ava \(Premium\)/i, /Allison \(Enhanced\)|Allison/i, /Zoe \(Enhanced\)|Zoe/i, /Samantha/i, /^Ava\b/i,
];
const ROBOTIC = /David|Zira|Mark|eSpeak|Fred|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Hysterical|Junior|Ralph|Trinoids|Whisper|Zarvox|Organ/i;

let voices = [];
let best = null;
function loadVoices() {
  const ss = typeof window !== "undefined" && window.speechSynthesis;
  if (!ss) return;
  voices = ss.getVoices() || [];
  best = rankVoices(voices)[0] || null;
}
export function rankVoices(list) {
  const en = list.filter((v) => /^en[-_]US/i.test(v.lang) || /United States/i.test(v.name));
  const pool = en.length ? en : list.filter((v) => /^en/i.test(v.lang));
  const score = (v) => {
    const i = PREFERRED.findIndex((re) => re.test(v.name));
    let s = i === -1 ? 50 : i;
    if (ROBOTIC.test(v.name)) s += 100;
    if (v.localService === false && i === -1) s -= 5; // giọng online thường tự nhiên hơn
    return s;
  };
  return [...pool].sort((a, b) => score(a) - score(b));
}
if (typeof window !== "undefined" && window.speechSynthesis) {
  loadVoices(); // Safari iOS thường không bắn onvoiceschanged → đọc ngay
  try {
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
  } catch {
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }
  setTimeout(loadVoices, 600);
}
export const currentVoiceName = () => (best ? best.name : "");

/* ---- MP3 studio ---- */
/* Danh sách MP3 có sẵn: public/audio/manifest.json = { "unit5": ["people_meet_and_sit_in_the_square", ...] } */
let manifest = null;
const loadManifest = () =>
  manifest ||
  (manifest = fetch("/audio/manifest.json")
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({})));
export const audioKey = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
let manifestData = null;
if (typeof window !== "undefined") loadManifest().then((m) => (manifestData = m || {}));
// đồng bộ (giữ nguyên "thao tác chạm" để iOS Safari cho phép phát tiếng)
const hasMp3 = (unit, key) => !!manifestData && Array.isArray(manifestData[unit]) && manifestData[unit].includes(key);

/* ---- tách câu thành vế ngắn, giữ dấu câu để có ngữ điệu (câu hỏi đi lên) ---- */
export function chunkText(text) {
  const sentences = String(text).match(/[^.!?]+[.!?]*["”’)]*\s*/g) || [String(text)];
  const out = [];
  for (const s0 of sentences) {
    const s = s0.trim();
    if (!s) continue;
    if (s.split(/\s+/).length <= 14) out.push(s);
    else for (const part of s.split(/(?<=[,;:])\s+/)) part.trim() && out.push(part.trim());
  }
  return out;
}

let token = 0;
let audioEl = null;
export function stopVoice() {
  token++;
  if (audioEl) {
    try {
      audioEl.pause();
    } catch {}
    audioEl = null;
  }
  const ss = typeof window !== "undefined" && window.speechSynthesis;
  if (ss && (ss.speaking || ss.pending)) ss.cancel();
}

/**
 * Đọc mẫu. slow = true → tốc độ chậm 0.7x.
 * opts.unit: thư mục MP3 (mặc định "unit5"); opts.onend: gọi khi đọc xong.
 */
export function speakVoice(text, { slow = false, onend, unit = "unit5", mul = 1 } = {}) {
  const my = ++token;
  const done = () => my === token && onend && onend();
  if (!text) return done();
  if (audioEl) {
    try {
      audioEl.pause();
    } catch {}
    audioEl = null;
  }
  const ss = typeof window !== "undefined" && window.speechSynthesis;
  // a) MP3 studio
  const key = audioKey(text);
  const url = `/audio/${unit}/${key}.mp3`;
  if (hasMp3(unit, key)) {
    if (ss && (ss.speaking || ss.pending)) ss.cancel();
    const a = new Audio(url);
    audioEl = a;
    a.playbackRate = slow ? 0.7 : 1;
    a.onended = done;
    a.onerror = done;
    a.play().catch(done);
    return;
  }
  if (!ss) return done();
  if (!best) loadVoices();
  const parts = chunkText(text);
  const rate = (slow ? 0.68 : 0.92) * mul;
  const pitch = slow ? 1.0 : 1.03;
  const sayPart = (i) => {
    if (my !== token) return;
    if (i >= parts.length) return done();
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.lang = "en-US";
    u.rate = rate;
    u.pitch = pitch;
    if (best) u.voice = best;
    u.onend = () => setTimeout(() => sayPart(i + 1), i + 1 < parts.length ? 250 : 0);
    u.onerror = () => sayPart(i + 1);
    ss.speak(u);
    if (ss.paused) ss.resume(); // Chrome đôi khi kẹt ở trạng thái paused
  };
  // tránh "nuốt câu đầu" trên Safari: chỉ cancel khi đang đọc, rồi chờ ~60 ms
  if (ss.speaking || ss.pending) {
    ss.cancel();
    setTimeout(() => sayPart(0), 60);
  } else sayPart(0);
}
