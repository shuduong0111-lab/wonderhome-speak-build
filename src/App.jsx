/* ============================================================================
   WonderHome – Speak & Build  ·  App.jsx
   Phong cách Cozy Hand-drawn Indie: nền kem #FFFDF7, khung gỗ #F5E6D3, viền nâu #4A3525
   Mỗi phòng = 1 Unit. Đang mở: Phòng Thám Hiểm (Unit 5 – Natural Wonders of Viet Nam)
   ============================================================================ */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import Unit4Preview from "./Unit4Preview.jsx";
import SpotlightTour from "./SpotlightTour.jsx";
import {
  UNIT5_META,
  TEACHERS,
  UNIT5_ROUNDS,
  round1,
  round2,
  round3,
  round4,
  round5,
  round6,
  unit4Warmup,
  LANDMARKS,
  HANDBOOK,
  HANDBOOK_EN,
  FINAL_SOUND_TIPS,
  ROUND_QUESTION_COUNT,
  REVIEW_BANK,
  WALK_SCENES,
  PLACE_QUESTS,
  STAGE_ROUTE,
  STAGE_SCENES,
  SKILL_TEACHER,
  SKILLS,
} from "./data/unit5Data.js";
import { UI_STRINGS, fmtStr } from "./data/uiStrings.js";
import { PREV_UNIT, UNIT_TITLES, UNIT_REVIEW } from "./data/handbookReview.js";
import { L3_PROMPTS, L4_PROMPTS, L5_PROMPTS, OPEN_EXAMPLES, checkSpeech } from "./data/openSpeaking.js";
import { LEVEL_TEACHER, SCREEN_TEACHER, TEACHER_INTRO } from "./data/teachers.js";
import { REGION_MAP_IMG, REGION_PLACES, REGION_TRAIL, LEVELS, LEVEL_OF_PLACE } from "./data/levels.js";
import { speakVoice, stopVoice } from "./utils/voice.js";
import { ROOM_DEFS, ROOM_ITEMS, ROOM_FILTERS, STARTER_LAYOUT, GARDEN_LIGHTS, resolveWalk, blocksWalk, footprint } from "./data/rooms.js";

/* ---------------------------------------------------------------------------
   1. SUPABASE
   --------------------------------------------------------------------------- */
const SUPABASE_URL = "https://ovfcvngkabpjwzqmdqpl.supabase.co";
const SUPABASE_KEY = "sb_publishable_D1XfKNzMaCJhuPI9QFisAQ_jtbhVIhC";
export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
const PROGRESS_TABLE = "wh_progress";
const RECORDINGS_BUCKET = "wh-recordings";
const TEACHER_PIN = "2026";
const PROFILES_TABLE = "profiles"; // nhân vật, xu, kho đồ, bố cục phòng
const STARTING_COINS = 0; // học sinh bắt đầu 0 xu (chỉ nhận xu điểm danh ngày đầu)
const DEMO_COINS = 10000; // Chế độ Demo/Giáo viên: 10.000 xu để trình diễn
const HISTORY_MAX = 60; // số lượt làm bài gần nhất lưu cho giáo viên xem

/* Quyền hiển thị nút "Giả lập nói chuẩn (Demo)":
   CHỈ giáo viên: tài khoản Google có trong wh_teachers, hoặc đã nhập đúng PIN giáo viên trong phiên này.
   Học sinh (kể cả Chế độ Demo không tài khoản): không bao giờ thấy nút này. */
const TEACHER_SESSION_KEY = "wh5:teacherUnlocked";
const DemoAccess = createContext({ canUseDemoButton: false, isStudent: false });
const useDemoAccess = () => useContext(DemoAccess);
/* Nút Demo "Skip câu": các ô luyện nói đang hiện đăng ký hàm giả lập nói chuẩn vào đây */
const DemoSkip = { speakers: new Set() };
/* Giả lập có lỗi: đổi 2 từ dài nhất thành dạng đọc thiếu âm cuối (~70%) */
function mockErrorText(text) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const idx = words
    .map((w, i) => [w.replace(/[^A-Za-z]/g, "").length, i])
    .filter(([n]) => n >= 3)
    .sort((a, b) => b[0] - a[0])
    .slice(0, 2)
    .map(([, i]) => i);
  return words.map((w, i) => (idx.includes(i) ? w.replace(/[^A-Za-z]/g, "").slice(0, -2) || "uh" : w)).join(" ");
}
/* Ngôn ngữ giao diện: vi = Song ngữ Việt – Anh · en = 100% tiếng Anh (nút 🇬🇧 EN / 🇻🇳 VI trên thanh trên) */
const LangCtx = createContext({ vi: true });
function makeLang(vi) {
  return {
    vi,
    en: !vi,
    t: (k, vars) => {
      const e = UI_STRINGS[k];
      return e ? fmtStr(vi ? e.vi : e.en, vars) : k;
    },
    L: (viText, enText) => (vi || enText == null ? viText : enText),
  };
}
function useLang() {
  const { vi } = useContext(LangCtx);
  return useMemo(() => makeLang(vi), [vi]);
}
/* Cô giáo phụ trách bước hiện tại + sổ ghi lỗi của lượt chơi (để giáo viên xem lịch sử) */
const CoachCtx = createContext({ teacher: null, skill: null, log: null });
const SPEECH_SUPPORTED = typeof window !== "undefined" && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
const MIC_ERR_EN = {
  "Trên iPhone/iPad hãy mở bằng Safari, và kiểm tra đã bật Đọc chính tả (Dictation) trong Cài đặt > Bàn phím nếu máy không nghe. Bạn vẫn được ghi âm để bấm Nghe lại.": "On iPhone/iPad please open in Safari, and turn on Dictation in Settings > Keyboard if it can't hear you. You are still recorded, so Play my voice works.",
  "Trình duyệt chặn nhận dạng giọng nói. Trên Windows/Mac hãy mở bằng Chrome hoặc Edge và cho phép Micro. Bạn vẫn được ghi âm để bấm Nghe lại.": "The browser blocked speech recognition. On Windows/Mac open in Chrome or Edge and allow the Microphone. You are still recorded, so Play my voice works.",
  "Trình duyệt này chưa hỗ trợ nhận dạng giọng nói. Trên Windows/Mac hãy mở bằng Chrome hoặc Edge. Bạn vẫn được ghi âm – bấm micro lần nữa để dừng.": "This browser can't recognise speech. On Windows/Mac open in Chrome or Edge. You are still recorded – tap the mic again to stop.",
  "Trình duyệt chưa được phép dùng micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ và cho phép Micro.": "The browser may not use the microphone yet. Tap the lock icon in the address bar and allow the Microphone.",
  "Không mở được micro trên thiết bị này.": "Couldn't open the microphone on this device.",
  "Trình duyệt chặn nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge và cho phép Micro.": "The browser blocked speech recognition. Use Chrome or Edge and allow the Microphone.",
  "Trình duyệt này chưa hỗ trợ nhận dạng giọng nói (hãy dùng Chrome / Edge). Bạn vẫn được ghi âm – bấm micro lần nữa để dừng.": "This browser can't recognise speech (use Chrome / Edge). You are still being recorded – tap the mic again to stop.",
  "Trình duyệt này không chấm được giọng nói (Cốc Cốc, Zalo, Facebook, cửa sổ trong app…). Hãy mở link bằng Google Chrome hoặc Microsoft Edge.": "This browser can't score speech (Coc Coc, Zalo, Facebook, in-app windows…). Please open the link in Google Chrome or Microsoft Edge.",
  "Mất kết nối tới dịch vụ nhận dạng giọng nói. Hãy kiểm tra Internet và dùng Chrome hoặc Edge.": "Lost connection to the speech service. Check the Internet and use Chrome or Edge.",
  "Không tìm thấy micro. Hãy cắm/bật micro rồi thử lại.": "No microphone found. Plug in or turn on the mic and try again.",
  "Micro không thu được tiếng nào. Có thể Chrome đang chọn sai micro: bấm biểu tượng micro/ổ khóa trên thanh địa chỉ → chọn đúng micro của máy, hoặc vào chrome://settings/content/microphone.": "The microphone picks up no sound. Chrome may be using the wrong mic: click the mic/lock icon in the address bar and pick the right one, or open chrome://settings/content/microphone.",
  "Chưa nghe thấy giọng bạn. Hãy bấm micro, chờ 1 giây rồi đọc to, rõ và gần micro hơn nhé.": "I couldn't hear you. Tap the mic, wait 1 second, then read loudly and clearly, closer to the mic.",
};
const BROWSER_HINT = "Bạn hãy mở đường link này bằng trình duyệt Google Chrome hoặc Safari để bật Micro luyện nói nhé!";
function BrowserNotice() {
  const { isStudent } = useDemoAccess();
  if (SPEECH_SUPPORTED || !isStudent) return null;
  return (
    <div className="mt-3 rounded-xl border-2 border-[#C0392B] bg-[#FCE1E0] px-3 py-2 font-extrabold text-[#A33A35]">
      ⚠️ {useContext(LangCtx).vi ? BROWSER_HINT : "Please open this link in Google Chrome or Safari to use the microphone."}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   2. MÀU SẮC & TIỆN ÍCH
   --------------------------------------------------------------------------- */
const C = { cream: "#FFFDF7", wood: "#F5E6D3", brown: "#4A3525", green: "#3E9E6B", red: "#D9534F", gold: "#F2B134" };

const LS = {
  get(k, fb) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fb;
    } catch {
      return fb;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* bỏ qua */
    }
  },
};

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const scoreToStars = (s) => (s >= 0.85 ? 3 : s >= 0.6 ? 2 : s >= 0.35 ? 1 : 0);
const fmtTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()} ${d
    .getHours()
    .toString()
    .padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
};

/* ---------------------------------------------------------------------------
   3. ÂM THANH (Web Audio API – không dùng file .mp3):
      - sfx(): hiệu ứng (chạm, đúng, sai, bước chân, chuông ting, chuông mở khóa…)
      - Ambient: nhạc nền êm + tiếng chim hót + tiếng sóng biển (brown noise lọc thấp)
      - speak(): giọng đọc mẫu speechSynthesis en-US
   --------------------------------------------------------------------------- */
const AUDIO = { enabled: LS.get("wh5:sound", true), volume: LS.get("wh5:volume", 0.6) };
let audioCtx = null;
let sfxBus = null;
function getCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = audioCtx || new AC();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function getBus() {
  const c = getCtx();
  if (!c) return null;
  if (!sfxBus) {
    sfxBus = c.createGain();
    sfxBus.connect(c.destination);
  }
  sfxBus.gain.value = AUDIO.enabled ? AUDIO.volume : 0;
  return sfxBus;
}
let noiseBuf = null;
function getNoise(c) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
function tone(c, out, { f, type = "sine", t, len, vol = 0.15, slideTo }) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len * 0.8);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.03);
}
function sfx(kind = "tap") {
  if (!AUDIO.enabled) return;
  try {
    const c = getCtx();
    const out = getBus();
    if (!c || !out) return;
    const now = c.currentTime;
    if (kind === "step") {
      // tiếng bước chân: tiếng ồn ngắn lọc thấp
      const src = c.createBufferSource();
      src.buffer = getNoise(c);
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 420 + Math.random() * 160;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.35, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(f).connect(g).connect(out);
      src.start(now);
      src.stop(now + 0.12);
      return;
    }
    if (kind === "ting") {
      // chuông "ting" khi đi qua mốc
      tone(c, out, { f: 1760, t: now, len: 0.9, vol: 0.12 });
      tone(c, out, { f: 2637, t: now, len: 0.6, vol: 0.05 });
      tone(c, out, { f: 3520, t: now + 0.01, len: 0.35, vol: 0.03 });
      return;
    }
    if (kind === "bell") {
      // chuông mở khóa trang phục / vật phẩm
      [1047, 1319, 1568, 2093].forEach((f, i) => {
        tone(c, out, { f, t: now + i * 0.11, len: 1.1, vol: 0.1 });
        tone(c, out, { f: f * 2.01, t: now + i * 0.11, len: 0.5, vol: 0.03 });
      });
      return;
    }
    const presets = {
      tap: { notes: [620], type: "triangle", step: 0.06, len: 0.12 },
      good: { notes: [660, 880, 1175], type: "triangle", step: 0.08, len: 0.18 },
      bad: { notes: [300, 220], type: "sawtooth", step: 0.12, len: 0.2, vol: 0.06 },
      star: { notes: [988, 1319, 1568], type: "sine", step: 0.07, len: 0.25 },
      unlock: { notes: [523, 784, 1047, 1568], type: "triangle", step: 0.09, len: 0.3 },
      win: { notes: [523, 659, 784, 1047, 1319], type: "triangle", step: 0.1, len: 0.35 },
      mic: { notes: [880, 1175], type: "sine", step: 0.05, len: 0.1 },
      page: { notes: [400, 520], type: "triangle", step: 0.05, len: 0.1, vol: 0.08 },
      roar: { notes: [180, 140, 110], type: "sawtooth", step: 0.12, len: 0.3, vol: 0.08 },
      coin: { notes: [988, 1319], type: "square", step: 0.07, len: 0.12, vol: 0.05 },
    };
    const p = presets[kind] || presets.tap;
    p.notes.forEach((f, i) => tone(c, out, { f, type: p.type, t: now + i * p.step, len: p.len, vol: p.vol || 0.15 }));
  } catch {
    /* trình duyệt không hỗ trợ */
  }
}

/* Âm thanh nền: nhạc êm + chim hót + sóng biển; mức âm theo "cảnh" (room/street/forest/desert/sea) */
const AMBIENT_LEVELS = {
  room: { music: 0.55, bird: 0.3, wave: 0.25 },
  street: { music: 0.5, bird: 0.45, wave: 0.1 },
  forest: { music: 0.45, bird: 0.8, wave: 0.0 },
  desert: { music: 0.5, bird: 0.15, wave: 0.18 },
  sea: { music: 0.4, bird: 0.3, wave: 0.95 },
};
const Ambient = {
  started: false,
  scene: "room",
  ducked: false,
  bar: 0,
  master: null,
  music: null,
  birds: null,
  waves: null,
  ensure() {
    if (this.started || !AUDIO.enabled) return;
    const c = getCtx();
    if (!c) return;
    this.started = true;
    this.master = c.createGain();
    this.master.gain.value = 0;
    this.master.connect(c.destination);
    this.music = c.createGain();
    this.birds = c.createGain();
    this.waves = c.createGain();
    [this.music, this.birds, this.waves].forEach((g) => {
      g.gain.value = 0;
      g.connect(this.master);
    });
    // Sóng biển rì rào: PINK NOISE (thuật toán Paul Kellet) 8 giây lặp → lọc thấp;
    // một LFO rất chậm (≈ 1 con sóng / 8 giây) điều khiển cả âm lượng lẫn tần số cắt của bộ lọc
    const len = c.sampleRate * 8;
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 700;
    lp.Q.value = 0.4;
    const swell = c.createGain();
    swell.gain.value = 0.5;
    src.connect(lp).connect(swell).connect(this.waves);
    src.start();
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.125;
    const lfoAmp = c.createGain();
    lfoAmp.gain.value = 0.42;
    lfo.connect(lfoAmp).connect(swell.gain);
    const lfoF = c.createGain();
    lfoF.gain.value = 520;
    lfo.connect(lfoF).connect(lp.frequency);
    lfo.start();
    // lớp sóng nhỏ thứ hai lệch pha cho tự nhiên
    const lfo2 = c.createOscillator();
    lfo2.frequency.value = 0.31;
    const lfo2Amp = c.createGain();
    lfo2Amp.gain.value = 0.12;
    lfo2.connect(lfo2Amp).connect(swell.gain);
    lfo2.start();
    // Nhạc nền + chim hót
    this.playBar();
    setInterval(() => this.playBar(), 3600);
    const birdLoop = () => {
      this.chirp();
      setTimeout(birdLoop, 1600 + Math.random() * 4200);
    };
    setTimeout(birdLoop, 1200);
    this.apply();
  },
  /* Một nốt Rhodes piano: sóng sine + "tine" bội âm cao tắt nhanh + rung tremolo nhẹ */
  rhodes(f, t, len = 3.2, vol = 0.05) {
    const c = audioCtx;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const trem = c.createGain();
    trem.gain.value = 1;
    const tl = c.createOscillator();
    tl.frequency.value = 4.5;
    const td = c.createGain();
    td.gain.value = 0.12;
    tl.connect(td).connect(trem.gain);
    const o1 = c.createOscillator();
    o1.type = "sine";
    o1.frequency.value = f;
    const o2 = c.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 7.02;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(vol * 0.35, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o1.connect(g);
    o2.connect(g2).connect(g);
    g.connect(trem).connect(this.music);
    [o1, o2, tl].forEach((o) => {
      o.start(t);
      o.stop(t + len + 0.05);
    });
  },
  /* Một nốt hộp nhạc: sine cao + bội âm, tắt nhanh như tiếng kim loại gảy */
  musicBox(f, t, vol = 0.035) {
    const c = audioCtx;
    [1, 2.76, 5.4].forEach((h, k) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      o.frequency.value = f * h;
      const v = vol / (k + 1) ** 1.6;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (k ? 0.4 : 1.6));
      o.connect(g).connect(this.music);
      o.start(t);
      o.stop(t + 1.7);
    });
  },
  playBar() {
    const c = audioCtx;
    if (!c || !this.music) return;
    // Tiến trình hợp âm chữa lành: Cmaj7 – Am7 – Fmaj7 – G6
    const chords = [
      [130.81, 164.81, 196.0, 246.94],
      [110.0, 130.81, 164.81, 196.0],
      [87.31, 130.81, 164.81, 220.0],
      [98.0, 123.47, 146.83, 164.81],
    ];
    const ch = chords[this.bar % chords.length];
    this.bar += 1;
    const t = c.currentTime + 0.05;
    ch.forEach((f, k) => this.rhodes(f * 2, t + k * 0.06, 3.5, 0.028));
    const penta = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    let prev = Math.floor(Math.random() * penta.length);
    for (let k = 0; k < 4; k++) {
      if (Math.random() < 0.3) continue;
      prev = Math.max(0, Math.min(penta.length - 1, prev + (Math.floor(Math.random() * 3) - 1)));
      this.musicBox(penta[prev], t + k * 0.9 + Math.random() * 0.08);
    }
  },
  chirp() {
    const c = audioCtx;
    if (!c || !this.birds || (AMBIENT_LEVELS[this.scene]?.bird || 0) < 0.05) return;
    const n = 2 + Math.floor(Math.random() * 4);
    const base = 2300 + Math.random() * 1800;
    let t = c.currentTime + 0.02;
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sine";
      const f0 = base * (0.9 + Math.random() * 0.25);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.35), t + 0.05);
      o.frequency.exponentialRampToValueAtTime(f0 * 0.85, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g).connect(this.birds);
      o.start(t);
      o.stop(t + 0.14);
      t += 0.09 + Math.random() * 0.08;
    }
  },
  apply() {
    if (!this.started || !audioCtx) return;
    const t = audioCtx.currentTime;
    const L = AMBIENT_LEVELS[this.scene] || AMBIENT_LEVELS.room;
    const on = AUDIO.enabled && !this.ducked;
    this.master.gain.setTargetAtTime(on ? AUDIO.volume * 0.6 : 0, t, this.ducked ? 0.05 : 0.4);
    this.music.gain.setTargetAtTime(L.music, t, 0.8);
    this.birds.gain.setTargetAtTime(L.bird, t, 0.8);
    this.waves.gain.setTargetAtTime(L.wave * 0.7, t, 1.2);
  },
  setScene(s) {
    this.scene = s;
    this.apply();
  },
  setDuck(b) {
    this.ducked = b;
    this.apply();
  },
  setEnabled(b) {
    AUDIO.enabled = b;
    LS.set("wh5:sound", b);
    if (b) this.ensure();
    if (sfxBus) sfxBus.gain.value = b ? AUDIO.volume : 0;
    this.apply();
  },
  setVolume(v) {
    AUDIO.volume = v;
    LS.set("wh5:volume", v);
    if (sfxBus) sfxBus.gain.value = AUDIO.enabled ? v : 0;
    this.apply();
  },
};

function pickVoice() {
  const ss = window.speechSynthesis;
  if (!ss) return null;
  const vs = ss.getVoices() || [];
  return (
    vs.find((v) => v.lang === "en-US" && /samantha|aria|jenny|zira|google us english/i.test(v.name)) ||
    vs.find((v) => v.lang === "en-US") ||
    vs.find((v) => (v.lang || "").toLowerCase().startsWith("en")) ||
    null
  );
}
if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}
/* Mọi nút nghe mẫu dùng chung module src/utils/voice.js (MP3 studio → giọng en-US tự nhiên).
   rate < 0.75 được hiểu là "Nghe chậm 0.7x". */
function speak(text, { rate = 0.92, onend } = {}) {
  speakVoice(text, { slow: rate < 0.75, onend });
}
const stopSpeak = () => stopVoice();

/* ---------------------------------------------------------------------------
   4. CHẤM PHÁT ÂM: chuẩn hóa từ + so khớp LCS có độ mờ (fuzzy)
   --------------------------------------------------------------------------- */
const ALIASES = { vietnam: "viet nam", halong: "ha long", muine: "mui ne", sondoong: "son doong", phuquoc: "phu quoc", catba: "cat ba", suncreams: "suncream", "sun-cream": "suncream" };
function normTokens(text) {
  let t = (text || "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/–|—/g, " ");
  t = t
    .replace(/\bcan't\b/g, "can not")
    .replace(/\bwon't\b/g, "will not")
    .replace(/\blet's\b/g, "let us")
    .replace(/n't\b/g, " not")
    .replace(/'s\b/g, " is")
    .replace(/'re\b/g, " are")
    .replace(/'m\b/g, " am")
    .replace(/'ll\b/g, " will")
    .replace(/'d\b/g, " would")
    .replace(/'ve\b/g, " have")
    .replace(/\bcannot\b/g, "can not");
  t = t.replace(/[^a-z0-9'\s-]/g, " ").replace(/-/g, " ");
  return t
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => (ALIASES[w] ? ALIASES[w].split(" ") : [w.replace(/'/g, "")]))
    .filter(Boolean);
}
function lev(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
function similar(a, b) {
  // CHẤM KHẮT KHE: chỉ tính đúng khi máy nghe ra ĐÚNG từ đó (không tha thứ tent/10, sand/send, desert/dessert…)
  return a === b;
}
/* Khoảng tin cậy: Xanh lá ≥ 0.85, Vàng cam < 0.85, Đỏ = sai / nuốt âm */
const CONF_GOOD = 0.85;
function confOf(seg) {
  if (!seg) return 0.6; // chữ tạm (interim) chưa được máy xác nhận → coi là chưa chắc chắn
  const c = seg.conf;
  if (c == null) return 0.6;
  if (c <= 0) return 0.9; // Safari/iOS luôn trả về 0 = không có dữ liệu độ tin cậy
  return c;
}
/** So sánh câu mẫu và câu học sinh nói (chỉ dùng transcript chính – results[i][0]).
 *  segs: [{text, conf}] từng đoạn final của SpeechRecognition (để tô màu theo confidence).
 *  Trả về {score, words:[{text, ok, level:"good"|"weak"|"bad", conf}]} */
function gradeSpeech(target, said, segs) {
  const display = target.split(/\s+/).filter(Boolean);
  const keyed = display.map((w) => ({ text: w, keys: normTokens(w) }));
  const tKeys = [];
  keyed.forEach((k, di) => k.keys.forEach((key) => tKeys.push({ key, di })));
  const segList = segs && segs.length ? segs : [{ text: said, conf: null }];
  const sKeys = [];
  const sConf = [];
  segList.forEach((sg) => normTokens(sg.text).forEach((k) => { sKeys.push(k); sConf.push(confOf(sg)); }));
  const n = tKeys.length;
  const m = sKeys.length;
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = similar(tKeys[i].key, sKeys[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const okKey = new Array(n).fill(false);
  const keyConf = new Array(n).fill(0);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (similar(tKeys[i].key, sKeys[j]) && dp[i][j] === dp[i + 1][j + 1] + 1) {
      okKey[i] = true;
      keyConf[i] = sConf[j];
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  let pts = 0;
  const words = keyed.map((k, di) => {
    if (!k.keys.length) return { text: k.text, ok: null, level: null };
    const idx = tKeys.map((t, ti) => (t.di === di ? ti : -1)).filter((x) => x >= 0);
    const ok = idx.every((x) => okKey[x]);
    const conf = ok ? Math.min(...idx.map((x) => keyConf[x])) : 0;
    const level = !ok ? "bad" : conf >= CONF_GOOD ? "good" : "weak";
    return { text: k.text, ok, level, conf };
  });
  idx_loop: for (let t = 0; t < n; t++) {
    if (!okKey[t]) continue idx_loop;
    pts += keyConf[t] >= CONF_GOOD ? 1 : 0.6;
  }
  const score = n ? pts / n : 0;
  return { score, words };
}
/* ---- Phân tích lỗi phát âm chi tiết (âm cuối /t/ /d/ /s/ /z/ /k/, từ thiếu, từ nghe nhầm) ---- */
const LEXICON = (() => {
  const m = {};
  const add = (w, ipa, tip) => {
    if (!w) return;
    const k = w.toLowerCase();
    if (!m[k]) m[k] = { ipa, tip };
    else {
      m[k].ipa = m[k].ipa || ipa;
      m[k].tip = m[k].tip || tip;
    }
  };
  round1.words.forEach((w) => add(w.word, w.ipa, w.pronunciationTip));
  [...round2.wonders, ...round2.travelItems].forEach((w) => add(w.word, w.ipa, w.pronunciationTip));
  HANDBOOK.vocab.forEach((w) => add(w.word, w.ipa, ""));
  return m;
})();
function finalSoundOf(word) {
  const w = (word || "").toLowerCase().replace(/[^a-z]/g, "");
  if (w.length < 2) return null;
  if (w.endsWith("ss") || w.endsWith("us")) return "s";
  if (w.endsWith("s")) return "ptkf".includes(w[w.length - 2]) ? "s" : "z";
  if (w.endsWith("t")) return "t";
  if (w.endsWith("d")) return "d";
  if (w.endsWith("k") || w.endsWith("ck")) return "k";
  return null;
}
const FINAL_SOUND_TIPS_EN = {
  t: "touch the ridge behind your top teeth with your tongue tip and release a small puff of air – no voice",
  d: "touch the ridge behind your top teeth with your tongue tip and release gently – your throat buzzes",
  s: "keep your teeth close together and hiss softly like a snake: /s/",
  z: "same mouth as /s/ but let your throat buzz like a bee: “zzz”",
  k: "lift the back of your tongue to the soft palate and pop out /k/ clearly",
};
function stressHint(word, en = false) {
  const lex = LEXICON[(word || "").toLowerCase()];
  if (!lex?.ipa || !lex.ipa.includes("ˈ")) return "";
  const first = lex.ipa.replace(/[/\s]/g, "").startsWith("ˈ");
  if (en) return ` Stress ${lex.ipa}: make the ${first ? "FIRST" : "SECOND"} syllable (after ˈ) strong and long, the others light.`;
  return ` Trọng âm ${lex.ipa}: nhấn mạnh và kéo dài âm tiết ${first ? "ĐẦU" : "THỨ HAI"} (chỗ có dấu ˈ), các âm tiết còn lại đọc nhẹ.`;
}
function analyzeSpeech(target, said, sentenceTip, segs, en = false) {
  const M = (vi, e) => (en ? e : vi);
  const TIP = en ? FINAL_SOUND_TIPS_EN : FINAL_SOUND_TIPS;
  const g = gradeSpeech(target, said, segs);
  // chỉ để CHẨN ĐOÁN (không cộng điểm): máy hay viết số thay chữ, vd tent → “10” = ten
  const NUM_WORD = { 10: "ten", 2: "two", 4: "four", 8: "eight", 1: "one" };
  const saidToks = normTokens(said).map((t) => NUM_WORD[t] || t);
  const scored = g.words.filter((w) => w.ok !== null);
  const okCount = scored.filter((w) => w.ok).length;
  const total = scored.length;
  const clean = (t) => t.replace(/[^A-Za-z'’ -]/g, "").replace(/’/g, "'");
  if (!said || !said.trim()) {
    return {
      ...g,
      lead: M("Cô chưa nghe thấy tiếng bạn.", "I couldn't hear you yet."),
      issues: [
        M("Kiểm tra micro đã được cho phép chưa (biểu tượng ổ khóa trên thanh địa chỉ → Micro → Cho phép).", "Check that the microphone is allowed (lock icon in the address bar → Microphone → Allow)."),
        M("Đưa micro cách miệng khoảng một gang tay, bấm 🎤 rồi mới bắt đầu nói, nói to và chậm.", "Hold the mic about a hand away, tap 🎤 first, then speak loudly and slowly."),
      ],
      praise: null,
    };
  }
  if (g.words.every((w) => w.ok === null || w.level === "good")) {
    const finals = [];
    scored.forEach((w) => {
      const s = finalSoundOf(clean(w.text));
      if (s && clean(w.text).length >= 4 && finals.length < 2 && !finals.some((f) => f.s === s)) finals.push({ s, w: clean(w.text) });
    });
    const stressWord = scored
      .map((w) => clean(w.text).toLowerCase())
      .filter((w) => LEXICON[w]?.ipa && LEXICON[w].ipa.includes("ˈ") && w.length >= 5)
      .sort((a, b) => b.length - a.length)[0];
    const parts = [];
    if (finals.length) parts.push(M(`Bạn bật rất rõ âm cuối ${finals.map((f) => `/${f.s}/ ở “${f.w}”`).join(" và ")}`, `Your final ${finals.map((f) => `/${f.s}/ in “${f.w}”`).join(" and ")} ${finals.length > 1 ? "are" : "is"} very clear`));
    if (stressWord) parts.push(M(`nhấn đúng trọng âm từ “${stressWord}” ${LEXICON[stressWord].ipa}`, `great stress on “${stressWord}” ${LEXICON[stressWord].ipa}`));
    if (!parts.length) parts.push(M("Bạn đọc đủ và rõ từng từ, giọng rất tự nhiên", "Every word is clear and your voice sounds natural"));
    return { ...g, lead: M("Chuẩn 100%! 🌟", "100% perfect! 🌟"), praise: `${parts.join(", ")}!`, issues: [] };
  }
  const issues = [];
  scored.forEach((w) => {
    if (w.ok || issues.length >= 3) return;
    const word = clean(w.text);
    const key = normTokens(word).sort((a, b) => b.length - a.length)[0] || word.toLowerCase();
    const fs = finalSoundOf(key);
    const lex = LEXICON[word.toLowerCase()] || LEXICON[key];
    let msg = null;
    if (fs) {
      const stripped = key.replace(fs === "s" || fs === "z" ? /s$/ : fs === "k" ? /c?k$/ : /[td]$/, "");
      const heard = saidToks.find((t) => t !== key && (t === stripped || (stripped.length >= 3 && similar(t, stripped) && !similar(t, key))));
      if (heard) {
        msg = M(`Từ “${word}” bị thiếu âm bật đuôi /${fs}/ nên máy nghe nhầm thành “${heard}”. Bạn ${TIP[fs]} nhé!`, `“${word}” is missing its final /${fs}/, so I heard “${heard}”. Tip: ${TIP[fs]}!`);
      }
    }
    if (!msg) {
      const near = saidToks
        .map((t) => ({ t, r: 1 - lev(t, key) / Math.max(t.length, key.length) }))
        .filter((x) => key.length >= 4 && x.r >= 0.5 && x.t !== key)
        .sort((a, b) => b.r - a.r)[0];
      const tip = en
        ? fs
          ? `Make the final /${fs}/ clear: ${TIP[fs]}.`
          : "Listen to the slow model and copy each sound."
        : lex?.tip || (fs ? `Nhớ đọc rõ âm cuối /${fs}/: ${TIP[fs]}.` : "Bạn nghe máy đọc chậm rồi bắt chước khẩu hình từng âm nhé.");
      msg =
        (near ? M(`Từ “${word}” máy nghe thành “${near.t}”. ${tip}`, `I heard “${near.t}” instead of “${word}”. ${tip}`) : M(`Máy chưa nghe thấy từ “${word}”. ${tip}`, `I didn't hear “${word}”. ${tip}`)) +
        stressHint(word, en);
    }
    issues.push(msg);
  });
  const weak = scored.filter((w) => w.level === "weak");
  if (weak.length >= 3) {
    const keyW = weak.map((w) => clean(w.text)).filter((w) => w.length >= 3);
    const finals = keyW.map((w) => ({ w, f: finalSoundOf(w) })).filter((x) => x.f);
    const pct = Math.round(Math.min(...weak.map((w) => w.conf || 0)) * 100);
    let msg = M(`Máy nghe ra đúng các từ nhưng chưa chắc chắn (độ rõ khoảng ${pct}%). Bạn nói to hơn, chậm hơn và rõ từng từ nhé.`, `I heard the right words but I'm not sure (about ${pct}% clear). Speak louder, slower and make every word clear.`);
    if (finals.length) msg += M(` Chú ý bật rõ âm cuối: ${finals.slice(0, 3).map((x) => `/${x.f}/ ở “${x.w}”`).join(", ")}.`, ` Watch the final sounds: ${finals.slice(0, 3).map((x) => `/${x.f}/ in “${x.w}”`).join(", ")}.`);
    issues.push(msg);
  } else
    weak.forEach((w) => {
      if (issues.length >= 4) return;
      const word = clean(w.text);
      const fs = finalSoundOf(word);
      const lex = LEXICON[word.toLowerCase()];
      const pct = Math.round((w.conf || 0) * 100);
      let msg = M(`Từ “${word}” máy nghe ra nhưng chưa chắc chắn (độ rõ ${pct}%).`, `I heard “${word}” but I'm not sure (${pct}% clear).`);
      if (fs === "t" || fs === "d") msg += M(` Âm cuối /${fs}/ còn mờ: ${TIP[fs]}.`, ` The final /${fs}/ is soft: ${TIP[fs]}.`);
      else if (fs) msg += M(` Nhớ bật rõ âm cuối /${fs}/: ${TIP[fs]}.`, ` Make the final /${fs}/ clear: ${TIP[fs]}.`);
      msg += stressHint(word, en) || (en ? " Say it a little slower and clearer." : lex?.tip ? ` ${lex.tip}` : " Bạn đọc chậm, rõ từng âm hơn một chút nhé.");
      issues.push(msg);
    });
  const half = Math.ceil(total / 2);
  const firstOk = scored.slice(0, half).every((w) => w.level === "good");
  const secondOk = scored.slice(half).every((w) => w.level === "good");
  const nGood = scored.filter((w) => w.level === "good").length;
  let lead;
  if (firstOk && !secondOk) lead = M("Bạn đọc tốt phần đầu câu, nhưng phần cuối còn lỗi:", "The start of the sentence is great, but the end needs work:");
  else if (!firstOk && secondOk) lead = M("Bạn đọc tốt phần cuối câu, nhưng phần đầu còn lỗi:", "The end of the sentence is great, but the start needs work:");
  else lead = M(`Bạn đọc rõ ${nGood}/${total} từ (đúng ${okCount}/${total}). Cần sửa:`, `${nGood}/${total} words clear (${okCount}/${total} correct). Let's fix:`);
  if (sentenceTip && !en) issues.push(`Mẹo cho câu này: ${sentenceTip}`);
  return { ...g, lead, issues, praise: null };
}

/* ---------------------------------------------------------------------------
   5. HOOK MICRO: SpeechRecognition (chữ trực tiếp) + MediaRecorder (ghi âm thật)
   --------------------------------------------------------------------------- */
const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
/* Điện thoại (Android/iPhone): micro chỉ phục vụ 1 nơi một lúc. Nếu vừa ghi âm (MediaRecorder) vừa nhận dạng
   (SpeechRecognition) thì bộ nhận dạng thường không nghe được gì → trên điện thoại chỉ bật nhận dạng. */
const IS_ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent || "");
const IS_IOS = typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
/* Trình duyệt có SpeechRecognition nhưng không có dịch vụ nhận dạng của Google → luôn trả về rỗng */
const NO_SR_SERVICE = typeof navigator !== "undefined" && /coc_coc|CocCoc|Electron|Claude\/|Zalo|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent || "");
const MIC_ERR = {
  browser: "Trình duyệt này không chấm được giọng nói (Cốc Cốc, Zalo, Facebook, cửa sổ trong app…). Hãy mở link bằng Google Chrome hoặc Microsoft Edge.",
  network: "Mất kết nối tới dịch vụ nhận dạng giọng nói. Hãy kiểm tra Internet và dùng Chrome hoặc Edge.",
  capture: "Không tìm thấy micro. Hãy cắm/bật micro rồi thử lại.",
  silent: "Micro không thu được tiếng nào. Có thể Chrome đang chọn sai micro: bấm biểu tượng micro/ổ khóa trên thanh địa chỉ → chọn đúng micro của máy, hoặc vào chrome://settings/content/microphone.",
  ios: "Trên iPhone/iPad hãy mở bằng Safari, và kiểm tra đã bật Đọc chính tả (Dictation) trong Cài đặt > Bàn phím nếu máy không nghe. Bạn vẫn được ghi âm để bấm Nghe lại.",
  notext: "Máy đã ghi được giọng bạn nhưng chưa nhận ra chữ. Bấm “Nghe lại giọng bạn” để kiểm tra, rồi nói chậm, rõ và gần micro hơn nhé.",
  nospeech: "Chưa nghe thấy giọng bạn. Hãy bấm micro, chờ 1 giây rồi đọc to, rõ và gần micro hơn nhé.",
};
/* Gộp từ lặp liền nhau do bộ nhận dạng trả về ("you you must" → "you must"), giữ nguyên chữ hoa/dấu câu */
function dedupeSpoken(t) {
  const out = [];
  for (const w of String(t || "").trim().split(/\s+/).filter(Boolean)) {
    const k = w.toLowerCase().replace(/[^a-z0-9']/g, "");
    const prev = out.length ? out[out.length - 1].toLowerCase().replace(/[^a-z0-9']/g, "") : null;
    if (k && k === prev) continue;
    out.push(w);
  }
  return out.join(" ");
}

function useSpeechRecorder() {
  const [listening, setListening] = useState(false);
  const [live, setLive] = useState("");
  const [audioUrl, setAudioUrl] = useState(null);
  const [error, setError] = useState("");
  const [errCode, setErrCode] = useState(""); // mã lỗi kỹ thuật thật (not-allowed, network, audio-capture, no-speech, NotReadableError…)
  const [diag, setDiag] = useState(""); // các mốc: gum · live · rec · start · audio · sound · speech · result · end · err:…
  const [level, setLevel] = useState(0); // mức âm lượng micro 0..1
  const [info, setInfo] = useState(""); // label · peak · ctx · size (chẩn đoán)
  const [ready, setReady] = useState(false); // true khi bộ nhận dạng đã thật sự bắt đầu nghe (onstart)
  const s = useRef({ active: false });
  const urlRef = useRef(null);

  const note = (k) => {
    const st = s.current;
    if (!st.diag) st.diag = [];
    if (!st.diag.includes(k)) st.diag.push(k);
    setDiag(st.diag.join(" · "));
  };
  const fail = (code, msg) => {
    console.error("[WonderHome mic]", code, msg || "");
    setErrCode((c) => c || code);
    if (msg) setError((e) => e || msg);
  };

  const finish = useCallback(async () => {
    const st = s.current;
    if (!st.active) return;
    st.active = false;
    st.keep = false;
    clearTimeout(st.silenceT);
    clearTimeout(st.capT);
    // 1) dừng nhận dạng và chờ nó kết thúc hẳn (tối đa 1,2 s) để gom nốt kết quả tạm
    const srDone = new Promise((resolve) => {
      if (!st.rec || st.srEnded) return resolve();
      st.onSrEnd = resolve;
      try {
        st.rec.stop();
      } catch {
        resolve();
      }
      setTimeout(resolve, 1200);
    });
    // 2) dừng ghi âm: Blob chỉ được tạo trong onstop, từ toàn bộ chunks
    const recDone = new Promise((resolve) => {
      const m = st.media;
      if (!m || m.state === "inactive") return resolve(st.chunks.length ? new Blob(st.chunks, { type: (m && m.mimeType) || "audio/webm" }) : null);
      m.onstop = () => resolve(st.chunks.length ? new Blob(st.chunks, { type: m.mimeType || "audio/webm" }) : null);
      try {
        m.requestData && m.requestData();
        m.stop();
      } catch {
        resolve(null);
      }
    });
    const [blob] = await Promise.all([recDone, srDone]);
    const ctxState = st.ac ? st.ac.state : "none";
    // 3) chỉ tắt micro SAU khi cả MediaRecorder và SpeechRecognition đã dừng
    if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
    if (st.ac) st.ac.close().catch(() => {});
    // 4) luôn giữ bản ghi cho nút "Nghe lại giọng bạn", kể cả khi chấm chữ thất bại
    let url = null;
    if (blob && blob.size > 0) {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      url = URL.createObjectURL(blob);
      urlRef.current = url;
      note("blob");
    }
    setAudioUrl(url);
    setInfo(`label: ${st.label || "?"} · peak: ${(st.peak || 0).toFixed(3)} · ctx: ${ctxState} · size: ${blob ? blob.size : 0} · srErr: ${st.srErr || "none"} · mediaErr: ${st.mediaErr || (st.media ? "none" : "no-recorder")}`);
    setListening(false);
    setReady(false);
    setLevel(0);
    Ambient.setDuck(false);
    // nếu chưa có kết quả "final" thì dùng luôn phần chữ tạm (interim) cuối cùng
    const text = dedupeSpoken(`${st.final || ""} ${st.interim || ""}`);
    if (!text) {
      if (NO_SR_SERVICE) fail("browser", MIC_ERR.browser);
      else if (blob && blob.size > 0 && st.peak >= 0.04) fail("no-transcript", MIC_ERR.notext);
      else if (st.stream && ctxState === "running" && st.peak < 0.04) fail("silent", MIC_ERR.silent);
      else if (st.rec) fail("no-speech", MIC_ERR.nospeech);
    }
    const segs = [...(st.segs || [])];
    if (st.interim && st.interim.trim()) segs.push({ text: st.interim, conf: null });
    // các phương án thay thế của cả câu (phương án j của từng đoạn ghép lại)
    const altList = st.alts || [];
    const maxJ = altList.reduce((m, a) => Math.max(m, a.length), 0);
    const alts = [];
    for (let j = 1; j < maxJ; j++) alts.push(altList.map((a) => a[Math.min(j, a.length - 1)]).join(" ").trim());
    st.onDone && st.onDone({ text, segs, blob, url, alts });
  }, []);

  const start = useCallback(
    async ({ continuous = false, onDone, onText } = {}) => {
      const st = s.current;
      if (st.active) return;
      stopSpeak();
      Object.assign(st, { paused: false, active: true, keep: true, wantContinuous: continuous, final: "", interim: "", segs: [], chunks: [], onDone, onText, rec: null, media: null, stream: null, ac: null, diag: [], alts: [], peak: 0, srErr: "", mediaErr: "", srEnded: false, onSrEnd: null, heard: false });
      setLive("");
      setError("");
      setErrCode("");
      setDiag("");
      setInfo("");
      setLevel(0);
      setReady(false);
      setListening(true);
      Ambient.setDuck(true);
      // tiếng "bíp" + chữ "Đang nghe…" chỉ bật khi bộ nhận dạng đã thật sự nghe (onstart), để không mất chữ đầu
      const markReady = () => {
        if (st.readyOn || !st.active) return;
        st.readyOn = true;
        setReady(true);
        sfx("mic");
      };
      st.readyOn = false;
      st.markReady = markReady;
      setTimeout(markReady, 1500); // trình duyệt không báo onstart: vẫn báo sau 1,5 s

      // Android: Chrome không cho mở micro song song với nhận dạng (bộ nhận dạng sẽ không nghe thấy gì) → chỉ nhận dạng
      const androidSR = IS_ANDROID && SR;
      // a) Xin micro trước, kiểm tra track đang "live"
      let track = null;
      if (!androidSR) try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error("getUserMedia unavailable"), { name: "NoMediaDevices" });
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        st.stream = stream;
        note("gum");
        track = stream.getAudioTracks()[0] || null;
        st.label = track ? `${track.label || "(no label)"}${track.muted ? " [muted]" : ""}${track.enabled ? "" : " [disabled]"}` : "none";
        if (track && track.readyState === "live") note("live");
        else fail(`track-${track ? track.readyState : "none"}`, MIC_ERR.capture);
        if (!st.active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
      } catch (e) {
        const name = (e && e.name) || "Error";
        st.mediaErr = `${name}${e && e.message ? ":" + e.message : ""}`;
        fail(name, name === "NotAllowedError" || name === "SecurityError" ? "Trình duyệt chưa được phép dùng micro. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ và cho phép Micro." : name === "NotFoundError" ? MIC_ERR.capture : "Không mở được micro trên thiết bị này.");
        console.error("[WonderHome mic] getUserMedia:", e && e.message);
      }

      // b) Ghi âm bằng MediaRecorder trên chính stream đó (độc lập với nhận dạng)
      if (st.stream && window.MediaRecorder) {
        try {
          const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4;codecs=mp4a.40.2", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
          const m = new MediaRecorder(st.stream, mime ? { mimeType: mime } : undefined);
          m.ondataavailable = (e) => e.data && e.data.size && st.chunks.push(e.data);
          m.onerror = (e) => {
            st.mediaErr = `recorder:${(e && e.error && e.error.name) || "error"}`;
            fail(`recorder-${(e && e.error && e.error.name) || "error"}`);
          };
          m.start(250);
          st.media = m;
          note("rec");
        } catch (e) {
          fail(`recorder-${(e && e.name) || "error"}`);
        }
        // thanh mức âm lượng thật
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          const ac = new AC();
          st.ac = ac;
          try {
            await ac.resume();
          } catch {
            /* bỏ qua */
          }
          const an = ac.createAnalyser();
          an.fftSize = 512;
          ac.createMediaStreamSource(st.stream).connect(an);
          const buf = new Uint8Array(an.fftSize);
          const tick = () => {
            if (!st.active) return;
            an.getByteTimeDomainData(buf);
            let peak = 0;
            for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] - 128));
            const lv = Math.min(1, peak / 64);
            st.peak = Math.max(st.peak, lv);
            setLevel(lv);
            requestAnimationFrame(tick);
          };
          tick();
        } catch {
          /* không có AudioContext */
        }
      }

      // c) Nhận dạng giọng nói: lỗi ở đây KHÔNG dừng việc ghi âm
      if (SR) {
        const rec = new SR();
        rec.lang = "en-US";
        rec.interimResults = true;
        // Android Chrome: chế độ continuous hay lặp lại cả câu → nghe từng câu rồi tự bật lại; máy khác: nghe liên tục
        rec.continuous = !IS_ANDROID;
        try {
          rec.maxAlternatives = 5; // giữ phương án chính results[i][0]; các phương án khác chỉ dùng khi chấm tiêu chí
        } catch {}
        const armSilence = () => {
          clearTimeout(st.silenceT);
          if (!st.wantContinuous) st.silenceT = setTimeout(() => st.active && finish(), 2500); // cho học sinh ngập ngừng lâu hơn
        };
        rec.onstart = () => {
          note("start");
          markReady();
        };
        rec.onaudiostart = () => note("audio");
        rec.onsoundstart = () => note("sound");
        rec.onspeechstart = () => note("speech");
        rec.onresult = (e) => {
          note("result");
          st.heard = true;
          let fin = "";
          let inter = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            // CHỈ lấy phương án chính results[i][0] – không duyệt alternatives
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal) {
              // bỏ đoạn final trùng hệt đoạn trước (Chrome mobile hay trả lặp)
              const last = st.segs.length ? st.segs[st.segs.length - 1].text : "";
              if (last && last.trim().toLowerCase() === t.trim().toLowerCase()) continue;
              fin += `${t} `;
              st.segs.push({ text: t, conf: e.results[i][0].confidence });
              const alts = [];
              for (let j = 0; j < (e.results[i].length || 1); j++) if (e.results[i][j]) alts.push(e.results[i][j].transcript);
              (st.alts = st.alts || []).push(alts);
            } else inter += t;
          }
          if (fin) st.final = `${st.final} ${fin}`.trim();
          st.interim = inter;
          const txt = dedupeSpoken(`${st.final} ${inter}`);
          setLive(txt);
          st.onText && st.onText(txt);
          armSilence();
        };
        rec.onerror = (e) => {
          const code = (e && e.error) || "error";
          note(`err:${code}`);
          st.srErr = code;
          if (code === "not-allowed" || code === "service-not-allowed") {
            st.keep = false;
            fail(code, IS_IOS ? MIC_ERR.ios : "Trình duyệt chặn nhận dạng giọng nói. Trên Windows/Mac hãy mở bằng Chrome hoặc Edge và cho phép Micro. Bạn vẫn được ghi âm để bấm Nghe lại.");
          } else if (code === "network") {
            st.keep = false;
            fail(code, MIC_ERR.network);
          } else if (code === "audio-capture") {
            st.keep = false;
            fail(code, MIC_ERR.capture);
          } else if (code !== "aborted") fail(code);
        };
        rec.onend = () => {
          note("end");
          st.srEnded = true;
          if (st.onSrEnd) {
            st.onSrEnd();
            return;
          }
          // Chrome hay tự ngắt sớm: nếu vẫn đang nghe thì bật lại
          if (st.active && st.keep && !st.paused) {
            try {
              st.srEnded = false;
              rec.start();
              return;
            } catch {
              /* bỏ qua */
            }
          }
          if (st.paused) return; // đang Tạm dừng nghe: giữ nguyên, chờ Tiếp tục
          if (st.active && !st.media) finish();
        };
        st.rec = rec;
        try {
          rec.start();
        } catch (e) {
          st.rec = null;
          fail(`start-${(e && e.name) || "error"}`);
        }
      }
      if (!SR) fail("no-sr", IS_IOS ? MIC_ERR.ios : "Trình duyệt này chưa hỗ trợ nhận dạng giọng nói. Trên Windows/Mac hãy mở bằng Chrome hoặc Edge. Bạn vẫn được ghi âm – bấm micro lần nữa để dừng.");
      if (!st.rec && !st.media) {
        finish();
        return;
      }
      // giới hạn thời gian: chưa nói gì sau 10 s → dừng; tối đa 20 s (Level 6 nói dài: 75 s)
      st.capT = setTimeout(() => st.active && finish(), continuous ? 75000 : 20000);
      setTimeout(() => {
        if (st.active && !st.heard && !continuous) finish();
      }, 10000);
    },
    [finish]
  );

  useEffect(
    () => () => {
      const st = s.current;
      st.active = false;
      st.keep = false;
      clearTimeout(st.silenceT);
      clearTimeout(st.capT);
      try {
        st.rec && st.rec.abort();
      } catch {
        /* bỏ qua */
      }
      try {
        st.media && st.media.state !== "inactive" && st.media.stop();
      } catch {
        /* bỏ qua */
      }
      if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
      if (st.ac) st.ac.close().catch(() => {});
      Ambient.setDuck(false);
    },
    []
  );

  /* Tạm dừng nghe / Tiếp tục nghe (Level 6): cộng dồn chữ đã nói, không tự nộp bài */
  const [paused, setPaused] = useState(false);
  const pause = useCallback(() => {
    const st = s.current;
    if (!st.active || st.paused) return;
    st.paused = true;
    st.keep = false;
    if (st.interim && st.interim.trim()) {
      st.final = `${st.final} ${st.interim}`.trim();
      st.segs.push({ text: st.interim, conf: null });
      st.interim = "";
    }
    clearTimeout(st.silenceT);
    clearTimeout(st.capT);
    try {
      st.rec && st.rec.stop();
    } catch {
      /* bỏ qua */
    }
    const m = st.media;
    try {
      if (m && m.state === "recording" && typeof m.pause === "function") m.pause();
    } catch {
      /* Safari cũ: không pause được → vẫn ghi tiếp (khoảng lặng), không mất dữ liệu */
    }
    setPaused(true);
  }, []);
  const resume = useCallback(() => {
    const st = s.current;
    if (!st.active || !st.paused) return;
    st.paused = false;
    st.keep = true;
    const m = st.media;
    try {
      if (m && m.state === "paused") m.resume();
    } catch {
      /* bỏ qua */
    }
    if (st.rec) {
      try {
        st.srEnded = false;
        st.rec.start();
      } catch {
        /* đã chạy */
      }
    }
    st.capT = setTimeout(() => st.active && finish(), 60000);
    setPaused(false);
  }, [finish]);
  useEffect(() => {
    if (!listening) setPaused(false);
  }, [listening]);

  return { listening, ready, live, audioUrl, error, errCode, diag, info, level, start, stop: finish, setAudioUrl, paused, pause, resume };
}

/* Phát lại bản ghi: báo lỗi phát rõ ràng thay vì im lặng */
function playRecording(url, ref) {
  if (!url) return;
  stopSpeak();
  const el = (ref && ref.current) || new Audio(url);
  try {
    el.currentTime = 0;
  } catch {
    /* bỏ qua */
  }
  const p = el.play();
  if (p && p.catch) p.catch((e) => console.error("[WonderHome mic] play:", e && e.name, e && e.message));
}

const blobToDataUrl = (blob) =>
  new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => resolve(null);
    r.readAsDataURL(blob);
  });

/* ---------------------------------------------------------------------------
   6. THÀNH PHẦN GIAO DIỆN CHUNG
   --------------------------------------------------------------------------- */
/** Bỏ emoji trang trí khỏi chữ trên nút phụ (giữ nguyên số, chữ, dấu) */
const EMOJI_RE = /(\p{Extended_Pictographic}|\p{Regional_Indicator})\uFE0F?(\u200D(\p{Extended_Pictographic})\uFE0F?)*/gu;
function stripEmoji(node) {
  if (typeof node === "string") return node.replace(EMOJI_RE, "").replace(/^[\s←]+/, (m) => (m.includes("←") ? "← " : "")).replace(/\s{2,}/g, " ");
  if (Array.isArray(node)) return node.map(stripEmoji);
  return node;
}
/* Quy tắc nút: tone "brown" (hoặc "primary") = nút chính tô đậm, duy nhất trên mỗi màn hình.
   Mọi tone khác = nút phụ: viền mảnh 1px nâu nhạt, nền sáng, không emoji. "blue" = trạng thái đang chọn (tab). */
function Btn({ children, onClick, tone = "wood", className = "", disabled, title, small, keepIcon, tour }) {
  const primary = tone === "brown" || tone === "primary";
  const tones = {
    primary: "border-[#4A3525] bg-[#4A3525] hover:bg-[#5D4431] text-[#FFFDF7] shadow-[0_2px_0_rgba(74,53,37,.25)]",
    selected: "border-[#B99572] bg-[#F3E4CF] text-[#4A3525]",
    outline: "border-[#D9C4A8] bg-white/60 hover:bg-[#FBF3E6] text-[#4A3525]",
  };
  const look = primary ? tones.primary : tone === "selected" ? tones.selected : tones.outline;
  return (
    <button
      type="button"
      title={title}
      data-tour={tour}
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        Ambient.ensure();
        sfx("tap");
        onClick && onClick(e);
      }}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-bold transition active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-45 ${
        small ? "min-h-[36px] px-3 text-sm" : "min-h-[46px] px-5 text-base"
      } ${look} ${className}`}
    >
      {primary || keepIcon ? children : stripEmoji(children)}
    </button>
  );
}

/* Icon nét mảnh tối giản (24×24, stroke 1.75) */
const ICON_PATHS = {
  settings: ["M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z", "circle:12,12,3"],
  volume: ["M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z", "M16 9a5 5 0 0 1 0 6", "M19.4 18.4a9 9 0 0 0 0-12.8"],
  mute: ["M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z", "M22 9l-6 6", "M16 9l6 6"],
  lock: ["rect:3,11,18,11,2", "M7 11V7a5 5 0 0 1 10 0v4"],
  living: ["M20 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v3", "M2 16a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z", "M4 18v2", "M20 18v2"],
  study: ["M12 7v14", "M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"],
  kitchen: ["M17 21a1 1 0 0 0 1-1v-5.35c0-.46.32-.85.75-1.02a4 4 0 0 0-2.13-7.6 5 5 0 0 0-9.24 0 4 4 0 0 0-2.13 7.6c.43.17.75.56.75 1.02V20a1 1 0 0 0 1 1z", "M6 17h12"],
  explore: ["circle:12,12,10", "M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36z"],
  garden: ["M10 10v.2A3 3 0 0 1 8.9 16H5a3 3 0 0 1-1-5.8V10a3 3 0 0 1 6 0Z", "M7 16v6", "M13 19v3", "M12 19h8.3a1 1 0 0 0 .7-1.7L18 14h.3a1 1 0 0 0 .7-1.7L16 9h.2a1 1 0 0 0 .8-1.7L13 3l-1.4 1.5"],
  back: ["M15 18l-6-6 6-6"],
  map: ["M14.1 4.4l-4.2-2.1a2 2 0 0 0-1.8 0L3.6 4.6A1 1 0 0 0 3 5.5v14.7a1 1 0 0 0 1.4.9l4.7-2.4a2 2 0 0 1 1.8 0l4.2 2.1a2 2 0 0 0 1.8 0l4.5-2.3a1 1 0 0 0 .6-.9V3.8a1 1 0 0 0-1.4-.9l-4.7 2.4a2 2 0 0 1-1.8 0z", "M15 5.8v15", "M9 3.2v15"],
};
function Icon({ name, size = 20, className = "", strokeWidth = 1.75 }) {
  const parts = ICON_PATHS[name] || [];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {parts.map((d, i) => {
        if (d.startsWith("circle:")) {
          const [cx, cy, r] = d.slice(7).split(",");
          return <circle key={i} cx={cx} cy={cy} r={r} />;
        }
        if (d.startsWith("rect:")) {
          const [x, y, w, h, rx] = d.slice(5).split(",");
          return <rect key={i} x={x} y={y} width={w} height={h} rx={rx} />;
        }
        return <path key={i} d={d} />;
      })}
    </svg>
  );
}

function Panel({ children, className = "", tone = "cream" }) {
  return (
    <div className={`sketch rounded-[22px] border border-[#DCC8AE] ${tone === "wood" ? "bg-[#F8EEDF]" : "bg-[#FFFDF7]"} ${className}`}>{children}</div>
  );
}

function Stars({ n = 0, size = 22, total = 3 }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} sao`}>
      {Array.from({ length: total }).map((_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24">
          <path
            d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8z"
            fill={i < n ? C.gold : "#EADBC6"}
            stroke={C.brown}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

function LockIcon({ size = 22, color = C.brown }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill="#FBE3A8" stroke={color} strokeWidth="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="15.5" r="1.6" fill={color} />
    </svg>
  );
}

function TeacherSay({ teacher = "susu", children, small, alt }) {
  const t = TEACHERS[teacher] || TEACHERS.susu;
  const { L } = useLang();
  return (
    <div className="flex items-end gap-3">
      <img src={alt && t.img2 ? t.img2 : t.img} alt={L(t.name, t.nameEn)} className={`${small ? "h-20" : "h-28"} w-auto shrink-0 object-contain drop-shadow-[0_3px_0_rgba(74,53,37,.25)]`} />
      <div className="relative mb-2 flex-1 rounded-2xl border border-[#D9C4A8] p-3 text-[15px] font-bold leading-snug" style={{ background: t.soft }}>
        <div className="mb-0.5 text-xs font-black uppercase tracking-wide" style={{ color: t.color }}>
          {L(t.name, t.nameEn)}
        </div>
        {children}
      </div>
    </div>
  );
}

/* Dòng nhận xét ngắn của cô phụ trách (khen / sửa lỗi) */
function CoachLine({ teacher, good, text }) {
  const { t: tr, L } = useLang();
  const t = TEACHERS[teacher];
  if (!t) return null;
  const msg = text || (teacher === "susu" ? tr(good ? "praise_pron" : "fix_pron") : teacher === "bobo" ? tr(good ? "praise_bobo" : "fix_bobo") : tr(good ? "praise_khanh" : "fix_khanh"));
  return (
    <div className="wh-pop mb-2 flex items-center gap-2 rounded-2xl border-2 px-2 py-1" style={{ borderColor: t.color, background: t.soft }}>
      <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 bg-white" style={{ borderColor: t.color }}>
        <img src={t.img} alt="" className="h-[220%] w-full object-cover object-top" />
      </span>
      <div className="text-sm font-bold leading-snug">
        <b style={{ color: t.color }}>{L(t.name, t.nameEn)}: </b>
        {msg}
      </div>
    </div>
  );
}

/** Hiện chuỗi có [x] → tô màu âm cần chú ý */
function Marked({ text, color = "#E86A92" }) {
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  return (
    <span>
      {parts.map((p, i) =>
        p.startsWith("[") ? (
          <b key={i} className="rounded px-0.5 underline decoration-[3px] underline-offset-4" style={{ color }}>
            {p.slice(1, -1)}
          </b>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </span>
  );
}

function Modal({ children, onClose, wide, title }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3525]/45 p-3" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className={`wh-pop max-h-[90dvh] w-full max-w-[calc(100vw-24px)] overflow-y-auto ${wide ? "sm:max-w-6xl" : "sm:max-w-xl"}`}>
        <Panel className="p-5">
          {title && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-title text-2xl font-extrabold">{title}</h2>
              {onClose && (
                <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full border border-[#D9C4A8] bg-[#F5E6D3] text-lg font-black" aria-label="Close">
                  ✕
                </button>
              )}
            </div>
          )}
          {children}
        </Panel>
      </div>
    </div>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-4 left-3 z-[60] max-w-[min(92vw,420px)]" role="status" aria-live="polite">
      <div className="wh-pop rounded-xl border border-[#D9C4A8] bg-[#FFFDF7]/95 px-4 py-2.5 text-sm font-bold shadow-lg">{toast}</div>
    </div>
  );
}

function ProgressDots({ total, current, results }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => {
        const r = results[i];
        const bg = r == null ? (i === current ? "#FBE3A8" : "#EADBC6") : r >= 0.6 ? "#9ED5AE" : r >= 0.35 ? "#FBE3A8" : "#F4B6B4";
        return <span key={i} className={`h-3.5 rounded-full border border-[#D9C4A8] ${i === current ? "w-7" : "w-3.5"}`} style={{ background: bg }} />;
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   7. CSS HOẠT ẢNH (chớp mắt, nhún thở, bước đi, mây trôi, chim bay, sóng, thác)
   --------------------------------------------------------------------------- */
const GLOBAL_CSS = `
@keyframes chibi-breathe { 0%,100% { transform: scale(1,1); } 50% { transform: scale(1.012,1.03); } }
@keyframes chibi-blink { 0%,90%,100% { transform: scaleY(1); } 94% { transform: scaleY(0.08); } }
@keyframes chibi-leg { from { transform: rotate(-20deg); } to { transform: rotate(20deg); } }
@keyframes chibi-arm { from { transform: rotate(16deg); } to { transform: rotate(-16deg); } }
@keyframes chibi-bob { from { transform: translateY(0); } to { transform: translateY(-3px); } }
.chibi-body { transform-box: view-box; transform-origin: 60px 160px; animation: chibi-breathe 2.8s ease-in-out infinite; }
.chibi-eyes { transform-box: fill-box; transform-origin: center; animation: chibi-blink 4.6s infinite; }
.chibi-leg, .chibi-arm { transform-box: fill-box; transform-origin: 50% 8%; }
.chibi-walk .chibi-body { animation: chibi-bob .22s ease-in-out infinite alternate; }
.chibi-walk .chibi-leg-l { animation: chibi-leg .44s ease-in-out infinite alternate; }
.chibi-walk .chibi-leg-r { animation: chibi-leg .44s ease-in-out infinite alternate-reverse; }
.chibi-walk .chibi-arm-l { animation: chibi-arm .44s ease-in-out infinite alternate; }
.chibi-walk .chibi-arm-r { animation: chibi-arm .44s ease-in-out infinite alternate-reverse; }
@keyframes wh-cloud { from { transform: translateX(-160px); } to { transform: translateX(1160px); } }
@keyframes wh-bird { 0% { transform: translate(-80px, 40px); } 100% { transform: translate(1100px, -10px); } }
@keyframes wh-flap { 0%,100% { transform: scaleY(1); } 50% { transform: scaleY(-0.6); } }
@keyframes wh-wave { 0%,100% { transform: translateX(0); } 50% { transform: translateX(-24px); } }
@keyframes wh-fall { to { stroke-dashoffset: -40; } }
@keyframes wh-sway { 0%,100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
@keyframes wh-glow { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
@keyframes wh-snow { from { transform: translateY(-30px); } to { transform: translateY(120px); } }
.wh-cloud { animation: wh-cloud linear infinite; }
.wh-bird { animation: wh-bird linear infinite; }
.wh-flap { transform-box: fill-box; transform-origin: center; animation: wh-flap .5s ease-in-out infinite; }
.wh-wave { animation: wh-wave 3.2s ease-in-out infinite; }
.wh-fall { animation: wh-fall .6s linear infinite; }
.wh-sway { transform-box: fill-box; transform-origin: 50% 100%; animation: wh-sway 3.4s ease-in-out infinite; }
.wh-glow { animation: wh-glow 1.6s ease-in-out infinite; }
.wh-snowflake { animation: wh-snow linear infinite; }
.wh-idle { animation: chibi-breathe 2.8s ease-in-out infinite; }
@keyframes wh-hop { 0%,100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-4%) rotate(1.5deg); } }
.wh-hop { animation: wh-hop .3s ease-in-out infinite; }
@keyframes wh-bounce { 0% { transform: scale(1,1); } 30% { transform: translateY(2%) scale(1.06,.92); } 55% { transform: translateY(-7%) scale(.96,1.06); } 80% { transform: scale(1.02,.98); } 100% { transform: scale(1,1); } }
.wh-bounce { animation: wh-bounce .6s ease-out 1; }
@keyframes wh-sparkle { 0% { opacity: 0; transform: scale(.2) rotate(0); } 40% { opacity: 1; transform: scale(1.25) rotate(40deg); } 100% { opacity: 0; transform: translateY(-22px) scale(.4) rotate(90deg); } }
.wh-sparkle { opacity: 0; animation: wh-sparkle .9s ease-out forwards; }
@keyframes wh-wow { 0% { transform: translate(-50%,10px) scale(.5); opacity: 0; } 60% { transform: translate(-50%,-4px) scale(1.1); opacity: 1; } 100% { transform: translate(-50%,0) scale(1); opacity: 1; } }
.wh-wow { animation: wh-wow .45s ease-out forwards; }
@keyframes wh-fade { from { opacity: 0; transform: scale(1.03); } to { opacity: 1; transform: scale(1); } }
.wh-fade { animation: wh-fade .55s ease-out both; }
`;
function GlobalStyle() {
  return <style>{GLOBAL_CSS}</style>;
}

/* ---------------------------------------------------------------------------
   8. NHÂN VẬT CHIBI (Nam & Nữ) – vẽ vector, chớp mắt, nhún thở, bước đi
   --------------------------------------------------------------------------- */
const SKINS = ["#FFE6D3", "#F8D2B2", "#E9B68E", "#C98E63", "#94613D"];
const HAIR_COLORS = ["#2E211A", "#5A3A24", "#8B5A2B", "#D4A35A", "#B5533C", "#7A5FA8"];
const HAIR_STYLES = [
  { id: "short", name: "Tóc ngắn" },
  { id: "spiky", name: "Tóc dựng" },
  { id: "curly", name: "Tóc xoăn" },
  { id: "bob", name: "Tóc bob" },
  { id: "ponytail", name: "Đuôi ngựa" },
  { id: "braids", name: "Hai bím" },
  { id: "long", name: "Tóc dài" },
  { id: "bun", name: "Búi tó" },
];
const EYE_STYLES = ["Mắt tròn", "Mắt long lanh", "Mắt cười", "Mắt mi cong", "Mắt lim dim"];
const NOSE_STYLES = ["Mũi chấm", "Mũi cong", "Mũi nhỏ"];
const MOUTH_STYLES = ["Cười mỉm", "Cười tươi", "Ngạc nhiên", "Miệng mèo", "Cười toe"];
const TOPS = [
  { id: "tee", name: "Áo thun cơ bản" },
  { id: "shirt", name: "Sơ mi học sinh" },
  { id: "hoodie", name: "Áo khoác hoodie" },
  { id: "vest", name: "Áo gile thám hiểm" },
  { id: "stripe", name: "Áo kẻ sọc" },
];
const BOTTOMS = [
  { id: "shorts", name: "Quần short kaki" },
  { id: "jeans", name: "Quần jean" },
  { id: "pleated", name: "Chân váy xếp ly" },
  { id: "overall", name: "Váy yếm" },
];
const COSTUMES = [
  { id: "halong", name: "Bộ Thám hiểm Hạ Long", price: 120, stars: 6 },
  { id: "sapa", name: "Trang phục dân tộc Sa Pa", price: 150, stars: 8 },
  { id: "diver", name: "Đồ lặn biển Phú Quốc", price: 160, stars: 10 },
  { id: "aodai", name: "Áo dài truyền thống", price: 180, stars: 12 },
  { id: "astronaut", name: "Bộ Phi hành gia", price: 250, stars: 16 },
];
const ACCESSORIES = [
  { id: "buckethat", name: "Mũ tai bèo", price: 0 },
  { id: "backpack", name: "Ba lô thám hiểm", price: 0 },
  { id: "sunglasses", name: "Kính râm", price: 40 },
  { id: "binoculars", name: "Ống nhòm", price: 60 },
  { id: "crown", name: "Vương miện sao", price: 200, stars: 15 },
];
const DEFAULT_AVATAR = { gender: "girl", skin: 1, eyes: 1, nose: 0, mouth: 0, hair: "ponytail", hairColor: 1, top: "tee", bottom: "pleated", costume: null, acc: [] };
const BOY_PRESET = { gender: "boy", hair: "short", bottom: "shorts", top: "tee" };
const AvatarCtx = createContext(null);

/* ---------------------------------------------------------------------------
   8b. NHÂN VẬT BẰNG ẢNH VẼ TAY (public/avatars + public/accessories)
       – Trang phục theo giới tính, mũ/kính gắn lên đầu, ba lô sau lưng, thú cưng cạnh chân.
       – Ảnh nào chưa có trên máy thì tự lùi về nhân vật vẽ SVG để game không vỡ.
   --------------------------------------------------------------------------- */
const OUTFITS = [
  // 👦 Nam – 9 bộ: Basic miễn phí, các bộ đặc biệt 60–150 xu
  { id: "boy_default", gender: "boy", name: "Đồ thường ngày (Basic)", en: "Everyday basic", price: 0 },
  { id: "boy_outfit_1", gender: "boy", name: "Áo khoác jean & quần kaki", en: "Denim jacket & khakis", price: 60 },
  { id: "boy_outfit_2", gender: "boy", name: "Hoodie vàng & ba lô", en: "Yellow hoodie", price: 70 },
  { id: "boy_outfit_3", gender: "boy", name: "Bộ thể thao đỏ & mũ lưỡi trai", en: "Red tracksuit & cap", price: 80 },
  { id: "boy_outfit_4", gender: "boy", name: "Đồng phục học sinh", en: "School uniform & tie", price: 90 },
  { id: "boy_outfit_5", gender: "boy", name: "Áo sơ mi hoa & quần short", en: "Tropical shirt & shorts", price: 100 },
  { id: "boy_outfit_6", gender: "boy", name: "Mũ nồi & áo len nâu", en: "Beret & brown sweater", price: 110 },
  { id: "boy_explorer", gender: "boy", name: "Nhà thám hiểm", en: "Explorer", price: 120 },
  { id: "boy_aodai", gender: "boy", name: "Áo dài xanh", en: "Blue ao dai", price: 150 },
  // 👧 Nữ – 9 bộ
  { id: "girl_default", gender: "girl", name: "Đồ thường ngày (Basic)", en: "Everyday basic", price: 0 },
  { id: "girl_outfit_1", gender: "girl", name: "Váy tím nơ xinh", en: "Lilac dress with bow", price: 60 },
  { id: "girl_outfit_2", gender: "girl", name: "Cardigan, kính & váy xếp ly", en: "Cardigan & pleated skirt", price: 70 },
  { id: "girl_outfit_3", gender: "girl", name: "Áo khoác thể thao bạc hà", en: "Mint sports jacket", price: 80 },
  { id: "girl_outfit_4", gender: "girl", name: "Yếm jean & tóc tết", en: "Denim overalls & braids", price: 90 },
  { id: "girl_outfit_5", gender: "girl", name: "Áo dài hồng & búi tóc", en: "Pink ao dai & hair buns", price: 100 },
  { id: "girl_outfit_6", gender: "girl", name: "Vòng hoa & váy kem", en: "Flower crown & cream dress", price: 110 },
  { id: "girl_explorer", gender: "girl", name: "Nhà thám hiểm", en: "Explorer", price: 120 },
  { id: "girl_aodai", gender: "girl", name: "Áo dài", en: "Ao dai", price: 150 },
  // bộ cũ (bản trước) – ẩn khỏi danh sách, chỉ hiện với học sinh đã mua
  { id: "boy_sweater", gender: "boy", name: "Áo len xanh & quần jean", en: "Blue sweater & jeans", price: 60, hidden: true },
  { id: "boy_hoodie", gender: "boy", name: "Hoodie hồng vàng", en: "Pink-yellow hoodie", price: 80, hidden: true },
  { id: "boy_beret", gender: "boy", name: "Mũ nồi & áo gile", en: "Beret & green vest", price: 100, hidden: true },
  { id: "girl_pinafore", gender: "girl", name: "Váy yếm hồng", en: "Pink pinafore dress", price: 60, hidden: true },
  { id: "girl_cardigan", gender: "girl", name: "Cardigan vàng & váy kẻ", en: "Yellow cardigan & plaid skirt", price: 80, hidden: true },
  { id: "girl_sporty", gender: "girl", name: "Áo gió pastel", en: "Pastel windbreaker", price: 100, hidden: true },
];
/* top / w / left: vị trí theo % khung nhân vật (rộng 1 : cao 2). slot = lớp đeo (mỗi lớp 1 món, các lớp đeo cùng lúc).
   front: vật cầm tay / túi đeo chéo nằm TRƯỚC người; ba lô nằm sau lưng. Giá 30–150 xu. */
const ACC_ITEMS = [
  // 🎩 Mũ & băng đô (lớp head)
  { id: "acc_1", name: "Mũ tai bèo", en: "Bucket hat", slot: "head", tab: "head", price: 0, top: -6, w: 78, left: 50, ax: 0, ay: -3.1, aw: 4.0 },
  { id: "acc2_1", name: "Nơ hồng", en: "Pink bow", slot: "head", tab: "head", price: 30, top: -1, w: 38, left: 64, ax: 1.0, ay: -2.6, aw: 1.5 },
  { id: "acc_2", name: "Mũ lưỡi trai", en: "Cap", slot: "head", tab: "head", price: 40, top: -4, w: 72, left: 50, ax: 0.15, ay: -2.3, aw: 3.2 },
  { id: "acc2_2", name: "Mũ nồi be", en: "Beige beret", slot: "head", tab: "head", price: 50, top: -4, w: 70, left: 50, ax: 0, ay: -2.5, aw: 3.0 },
  { id: "acc2_6", name: "Băng đô tai thỏ", en: "Bunny ears headband", slot: "head", tab: "head", price: 60, top: -13, w: 60, left: 50, ax: 0, ay: -3.5, aw: 2.6 },
  { id: "acc2_4", name: "Tai nghe pastel", en: "Pastel headphones", slot: "head", tab: "head", price: 70, top: -8, w: 64, left: 50, ax: 0, ay: -2.6, aw: 4.6 },
  { id: "acc_6", name: "Vương miện ngôi sao", en: "Star crown", slot: "head", tab: "head", price: 150, stars: 15, top: -7, w: 50, left: 50, ax: 0, ay: -2.7, aw: 2.4 },
  // 👓 Kính (lớp eyes) & đeo cổ (lớp neck)
  { id: "acc_3", name: "Kính râm", en: "Sunglasses", slot: "eyes", tab: "head", price: 40, top: 23, w: 50, left: 50, ax: 0, ay: -0.5, aw: 2.3 },
  { id: "acc2_3", name: "Kính tròn gọng vàng", en: "Round gold glasses", slot: "eyes", tab: "head", price: 40, top: 21, w: 52, left: 50, ax: 0.14, ay: -0.5, aw: 2.3 },
  { id: "acc2_5", name: "Khăn len sọc", en: "Striped knit scarf", slot: "neck", tab: "head", price: 50, top: 27, w: 50, left: 50, ax: 0, ay: 0.95, aw: 2.4 },
  { id: "acc_4", name: "Ống nhòm", en: "Binoculars", slot: "neck", tab: "head", price: 60, top: 44, w: 34, left: 50, ax: 0, ay: 2.0, aw: 1.5 },
  // 🎒 Ba lô & vật cầm tay (lớp back)
  { id: "acc_5", name: "Ba lô thám hiểm", en: "Explorer backpack", slot: "back", tab: "back", price: 0, top: 33, w: 76, left: 50, ax: 0, ay: 1.3, aw: 3.4 },
  { id: "acc2_8", name: "Túi đeo chéo vàng", en: "Yellow satchel", slot: "back", tab: "back", price: 80, top: 36, w: 56, left: 44, ax: -0.4, ay: 1.6, aw: 2.6 },
  { id: "acc2_7", name: "Máy ảnh cổ", en: "Vintage camera", slot: "back", tab: "back", price: 90, top: 40, w: 40, left: 50, front: true, ax: 0.3, ay: 2.1, aw: 1.6 },
  { id: "acc2_9", name: "Đàn ukulele", en: "Mint ukulele", slot: "back", tab: "back", price: 110, top: 38, w: 54, left: 62, rot: -25, front: true, ax: 0.9, ay: 1.4, aw: 2.4 },
  // 🐾 Thú cưng (lớp pet)
  { id: "acc_7", name: "Mèo cam", en: "Orange cat", slot: "pet", tab: "pet", price: 100, w: 52 },
  { id: "acc_8", name: "Cún Corgi", en: "Corgi", slot: "pet", tab: "pet", price: 110, w: 58 },
  { id: "acc_9", name: "Rồng con", en: "Baby dragon", slot: "pet", tab: "pet", price: 150, stars: 12, w: 58 },
];
/* Đã bỏ hẳn ba lô và mọi loại mũ (mũ tai bèo, mũ lưỡi trai, mũ nồi) khỏi Cửa hàng, Tủ đồ và lớp vẽ */
const REMOVED_ACC = new Set(["acc_1", "acc_2", "acc2_2", "acc_5", "backpack", "buckethat"]);
for (let i = ACC_ITEMS.length - 1; i >= 0; i--) if (REMOVED_ACC.has(ACC_ITEMS[i].id)) ACC_ITEMS.splice(i, 1);
const ACC_BY_ID = Object.fromEntries(ACC_ITEMS.map((a) => [a.id, a]));
const OUTFIT_BY_ID = Object.fromEntries(OUTFITS.map((o) => [o.id, o]));
const avatarImg = (id) => `/avatars/${id}.png`;
const accImg = (id) => `/accessories/${id}.png`;
const DEFAULT_AVATAR2 = { v: 3, gender: "boy", outfit: "boy_default", head: null, eyes: null, neck: null, back: null, pet: null, offs: {} };

/** Chuyển nhân vật cũ (SVG) sang dạng ảnh mới mà không mất lựa chọn của học sinh */
function normAvatar(a) {
  const out = normAvatarRaw(a);
  // dữ liệu cũ còn lưu mũ/ba lô → tự bỏ qua để không lỗi ảnh
  for (const k of WEAR_SLOTS_ALL) if (out[k] && (REMOVED_ACC.has(out[k]) || !ACC_BY_ID[out[k]])) out[k] = null;
  return out;
}
const WEAR_SLOTS_ALL = ["head", "eyes", "neck", "back", "pet"];
function normAvatarRaw(a) {
  if (!a) return { ...DEFAULT_AVATAR2 };
  if (a.v === 3) return { ...DEFAULT_AVATAR2, ...a, offs: { ...(a.offs || {}) } };
  // v2: ba lô từng bị đeo sẵn mặc định → tháo ra, bạn tự chọn lại trong tủ đồ
  if (a.v === 2) return { ...DEFAULT_AVATAR2, ...a, v: 3, back: null, offs: { ...(a.offs || {}) } };
  const gender = a.gender === "girl" ? "girl" : "boy";
  const outfit = a.costume === "aodai" ? `${gender}_aodai` : `${gender}_default`;
  return { ...DEFAULT_AVATAR2, gender, outfit, head: null };
}

/* Kiểm tra ảnh có tồn tại không (cache toàn cục) */
const IMG_STATE = {};
const IMG_WAIT = {};
function probeImg(src) {
  if (IMG_STATE[src] != null) return Promise.resolve(IMG_STATE[src]);
  if (!IMG_WAIT[src])
    IMG_WAIT[src] = new Promise((res) => {
      const im = new Image();
      im.onload = () => res((IMG_STATE[src] = true));
      im.onerror = () => res((IMG_STATE[src] = false));
      im.src = src;
    });
  return IMG_WAIT[src];
}
function useImgOk(src) {
  const [ok, setOk] = useState(src ? IMG_STATE[src] ?? null : false);
  useEffect(() => {
    let live = true;
    if (!src) return setOk(false);
    setOk(IMG_STATE[src] ?? null);
    probeImg(src).then((v) => live && setOk(v));
    return () => {
      live = false;
    };
  }, [src]);
  return ok;
}
if (typeof window !== "undefined") OUTFITS.forEach((o) => probeImg(avatarImg(o.id)));

/** Lùi về nhân vật SVG khi chưa có ảnh trang phục */
function legacyOf(a) {
  const girl = a.gender === "girl";
  return {
    ...DEFAULT_AVATAR,
    ...(girl ? {} : BOY_PRESET),
    costume: a.outfit?.endsWith("aodai") ? "aodai" : null,
    acc: [a.back === "acc_5" && "backpack", a.head === "acc_1" && "buckethat", a.eyes === "acc_3" && "sunglasses", a.neck === "acc_4" && "binoculars", a.head === "acc_6" && "crown"].filter(Boolean),
  };
}

/* Độ lệch tinh chỉnh của từng phụ kiện: { x: trái/phải, y: lên/xuống, s: to/nhỏ } (bản cũ chỉ lưu số = y) */
const offOf = (a, id) => {
  const o = a.offs?.[id];
  if (typeof o === "number") return { x: 0, y: o, s: 1 };
  return { x: o?.x || 0, y: o?.y || 0, s: o?.s || 1 };
};
/* Mỗi bộ trang phục có đầu ở độ cao khác nhau → tự canh phụ kiện theo đỉnh đầu (đo từ ảnh) và chiều cao dáng người */
/* Vị trí 2 mắt của mỗi bộ trang phục (đo tự động từ ảnh, % khung 1:2): ey = độ cao đường mắt, x = tâm 2 mắt, d = khoảng cách 2 mắt.
   Phụ kiện neo theo mắt: left = x + ax·d, top = ey + ay·d/2, width = aw·d → kính luôn nằm đúng mắt, mũ/tai nghe đúng đầu ở mọi bộ đồ. */
const EYES = { boy_aodai: { ey: 21.73, x: 42.25, d: 24.19 }, boy_beret: { ey: 25.46, x: 59.3, d: 24.7 }, boy_default: { ey: 30.17, x: 52.86, d: 31.13 }, boy_explorer: { ey: 32.7, x: 50.0, d: 26.34 }, boy_hoodie: { ey: 25.53, x: 56.76, d: 22.02 }, boy_outfit_1: { ey: 26.59, x: 57.47, d: 25.53 }, boy_outfit_2: { ey: 26.69, x: 57.61, d: 25.53 }, boy_outfit_3: { ey: 26.39, x: 52.71, d: 25.53 }, boy_outfit_4: { ey: 24.57, x: 58.76, d: 25.5 }, boy_outfit_5: { ey: 24.77, x: 58.75, d: 24.93 }, boy_outfit_6: { ey: 26.25, x: 53.08, d: 25.29 }, boy_sweater: { ey: 24.7, x: 50.34, d: 22.39 }, girl_aodai: { ey: 21.59, x: 51.5, d: 23.09 }, girl_cardigan: { ey: 25.46, x: 59.75, d: 25.26 }, girl_default: { ey: 22.92, x: 56.77, d: 27.2 }, girl_explorer: { ey: 38.08, x: 54.76, d: 19.54 }, girl_outfit_1: { ey: 23.36, x: 55.59, d: 25.66 }, girl_outfit_2: { ey: 22.83, x: 61.76, d: 25.36 }, girl_outfit_3: { ey: 25.38, x: 67.88, d: 25.03 }, girl_outfit_4: { ey: 22.89, x: 59.16, d: 25.84 }, girl_outfit_5: { ey: 24.36, x: 57.63, d: 25.51 }, girl_outfit_6: { ey: 23.19, x: 57.83, d: 25.23 }, girl_pinafore: { ey: 23.82, x: 57.06, d: 22.72 }, girl_sporty: { ey: 34.61, x: 58.43, d: 19.4 } };
function AccLayer({ id, a, z }) {
  const it0 = ACC_BY_ID[id];
  if (!it0) return null;
  const e = EYES[a.outfit];
  const it = e && it0.aw ? { ...it0, left: e.x + it0.ax * e.d, top: e.ey + (it0.ay * e.d) / 2, w: it0.aw * e.d } : it0;
  const off = offOf(a, id);
  return (
    <img
      src={accImg(id)}
      alt=""
      draggable={false}
      className="pointer-events-none absolute h-auto max-w-none select-none"
      style={{ left: `${it.left + off.x}%`, top: `${it.top + off.y}%`, width: `${it.w * off.s}%`, transform: `translateX(-50%) rotate(${it.rot || 0}deg)`, zIndex: it.front ? 6 : z }}
    />
  );
}

/** Nhân vật ảnh: khung rộng 1 : cao 2, chân chạm đáy khung */
function AvatarFigure({ a: aIn, walking = false, facing = 1, className = "", bounceKey, sparkle = false, showPet = true }) {
  const a = normAvatar(aIn);
  const ok = useImgOk(avatarImg(a.outfit));
  const fallbackOk = useImgOk(avatarImg(`${a.gender}_default`));
  const src = ok ? avatarImg(a.outfit) : fallbackOk ? avatarImg(`${a.gender}_default`) : null;
  const pet = showPet && a.pet ? ACC_BY_ID[a.pet] : null;
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: "1 / 2" }}>
      <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `scaleX(${facing < 0 ? -1 : 1})` }}>
        <div key={bounceKey} className={`absolute inset-0 ${walking ? "wh-hop" : bounceKey ? "wh-bounce" : "wh-idle"}`} style={{ transformOrigin: "50% 100%" }}>
          {src && a.back && <AccLayer id={a.back} a={a} z={1} />}
          {src ? (
            <img src={src} alt="avatar" draggable={false} className="pointer-events-none absolute inset-0 z-[2] h-full w-full select-none object-contain object-bottom" />
          ) : (
            <div className="absolute inset-x-0 bottom-0 z-[2]">
              <Chibi a={legacyOf(a)} walking={walking} size={200} className="h-auto w-full" />
            </div>
          )}
          {src && a.neck && <AccLayer id={a.neck} a={a} z={3} />}
          {src && a.eyes && <AccLayer id={a.eyes} a={a} z={4} />}
          {src && a.head && <AccLayer id={a.head} a={a} z={5} />}
        </div>
        {pet && (
          <img
            src={accImg(pet.id)}
            alt=""
            draggable={false}
            className={`pointer-events-none absolute bottom-0 h-auto max-w-none select-none ${walking ? "wh-hop" : "wh-idle"}`}
            style={{ left: `${78 + offOf(a, pet.id).x}%`, bottom: `${-offOf(a, pet.id).y}%`, width: `${pet.w * offOf(a, pet.id).s}%`, zIndex: 7, animationDelay: "0.15s" }}
          />
        )}
      </div>
      {sparkle && (
        <div key={`sp-${bounceKey}`} className="pointer-events-none absolute inset-0 z-10">
          {[[12, 18], [80, 10], [88, 52], [8, 60], [50, -4], [30, 84], [70, 78]].map(([x, y], i) => (
            <span key={i} className="wh-sparkle absolute text-xl" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.06}s` }}>
              ✨
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* Bước đi: nhân vật đi tới điểm bấm, quay mặt theo hướng đi, có tiếng bước chân */
function useWalker(start = { x: 50, y: 10 }) {
  const [pos, setPos] = useState(start);
  const [facing, setFacing] = useState(1);
  const [walking, setWalking] = useState(false);
  const [dur, setDur] = useState(0);
  const posRef = useRef(start);
  const t = useRef({});
  useEffect(
    () => () => {
      clearInterval(t.current.step);
      clearTimeout(t.current.end);
    },
    []
  );
  const walkTo = useCallback((x, y, onArrive) => {
    const p = posRef.current;
    const dist = Math.hypot(x - p.x, (y - p.y) * 1.4);
    if (dist < 0.8) {
      onArrive && onArrive();
      return;
    }
    const ms = Math.max(350, Math.min(2600, dist * 42));
    if (Math.abs(x - p.x) > 0.5) setFacing(x < p.x ? -1 : 1);
    clearInterval(t.current.step);
    clearTimeout(t.current.end);
    setDur(ms);
    setWalking(true);
    posRef.current = { x, y };
    setPos({ x, y });
    sfx("step");
    t.current.step = setInterval(() => sfx("step"), 300);
    t.current.end = setTimeout(() => {
      clearInterval(t.current.step);
      setWalking(false);
      onArrive && onArrive();
    }, ms);
  }, []);
  const jumpTo = useCallback((x, y) => {
    clearInterval(t.current.step);
    clearTimeout(t.current.end);
    posRef.current = { x, y };
    setDur(0);
    setWalking(false);
    setPos({ x, y });
  }, []);
  return { pos, facing, walking, dur, walkTo, jumpTo };
}


function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function Chibi({ a: aIn, walking = false, size = 120, headOnly = false, className = "", title }) {
  const a = { ...DEFAULT_AVATAR, ...(aIn || {}) };
  const skin = SKINS[a.skin] || SKINS[1];
  const skinD = shade(skin, -28);
  const hc = HAIR_COLORS[a.hairColor] || HAIR_COLORS[1];
  const hcD = shade(hc, -25);
  const S = { stroke: C.brown, strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" };
  const acc = a.acc || [];
  const cos = a.costume;
  const girl = a.gender === "girl";

  // màu áo / quần theo lựa chọn hoặc trang phục đặc biệt
  const topFill =
    cos === "halong" ? "#C9A86A" : cos === "sapa" ? "#2F3A6B" : cos === "diver" ? "#1E3A5F" : cos === "aodai" ? "#C8323C" : cos === "astronaut" ? "#F4F6F8" :
    { tee: girl ? "#F4A7B9" : "#8CC0E8", shirt: "#FFFFFF", hoodie: "#F2B134", vest: "#7FB7A4", stripe: "#FFFFFF" }[a.top] || "#F4A7B9";
  const legCover =
    cos === "diver" ? { fill: "#1E3A5F", full: true } : cos === "astronaut" ? { fill: "#F4F6F8", full: true } : cos === "aodai" ? { fill: "#FFFFFF", full: true } :
    cos === "sapa" ? { fill: "#2B2B3A", full: true } : cos === "halong" ? { fill: "#B08F55", full: false } :
    a.bottom === "jeans" ? { fill: "#4F74B8", full: true } : a.bottom === "shorts" ? { fill: "#C9A86A", full: false } : null;
  const shoe = cos === "astronaut" ? "#9AA3AD" : cos === "diver" ? "#F2B134" : cos === "halong" ? "#6B4A2E" : girl ? "#B5533C" : "#4A3525";

  const Leg = ({ x, cls }) => (
    <g className={`chibi-leg ${cls}`}>
      <rect x={x} y={116} width={11} height={36} rx={5} fill={skin} {...S} />
      {legCover && <rect x={x - 0.5} y={116} width={12} height={legCover.full ? 34 : 14} rx={5} fill={legCover.fill} {...S} />}
      <ellipse cx={x + 5.5} cy={154} rx={8.5} ry={5} fill={shoe} {...S} />
    </g>
  );
  const Arm = ({ x, cls }) => (
    <g className={`chibi-arm ${cls}`}>
      <rect x={x} y={88} width={10} height={26} rx={5} fill={cos === "diver" || cos === "astronaut" || a.top === "hoodie" || a.top === "shirt" || cos ? topFill : skin} {...S} />
      {!cos && a.top !== "hoodie" && a.top !== "shirt" && <rect x={x} y={88} width={10} height={10} rx={4} fill={topFill} {...S} />}
      <circle cx={x + 5} cy={116} r={5.5} fill={cos === "astronaut" ? "#D9DEE4" : cos === "diver" ? "#1E3A5F" : skin} {...S} />
    </g>
  );

  const backHair = () => {
    switch (a.hair) {
      case "long":
        return <path d="M24 52 Q22 12 60 12 Q98 12 96 52 L100 110 Q80 118 60 114 Q40 118 20 110 Z" fill={hc} {...S} />;
      case "bob":
        return <path d="M22 54 Q20 14 60 14 Q100 14 98 54 L98 82 Q88 90 78 84 L42 84 Q32 90 22 82 Z" fill={hc} {...S} />;
      case "ponytail":
        return (
          <g>
            <path d="M88 40 Q118 46 108 92 Q104 104 96 98 Q104 70 86 52 Z" fill={hc} {...S} />
            <circle cx="90" cy="44" r="5" fill="#E86A92" {...S} />
          </g>
        );
      case "braids":
        return (
          <g fill={hc} {...S}>
            {[74, 84, 94, 104].map((y) => (
              <g key={y}>
                <ellipse cx="24" cy={y} rx="7" ry="6" />
                <ellipse cx="96" cy={y} rx="7" ry="6" />
              </g>
            ))}
            <circle cx="24" cy="112" r="4" fill="#E86A92" />
            <circle cx="96" cy="112" r="4" fill="#E86A92" />
          </g>
        );
      case "bun":
        return <circle cx="60" cy="14" r="13" fill={hc} {...S} />;
      case "curly":
        return (
          <g fill={hc} {...S}>
            {[[24, 62], [26, 76], [96, 62], [94, 76]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="9" />
            ))}
          </g>
        );
      default:
        return null;
    }
  };
  const frontHair = () => {
    switch (a.hair) {
      case "short":
        return <path d="M25 54 Q23 16 60 16 Q97 16 95 54 Q90 38 79 34 Q69 42 56 36 Q44 42 34 38 Q28 44 25 54 Z" fill={hc} {...S} />;
      case "spiky":
        return <path d="M25 54 L23 32 L33 34 L35 14 L47 25 L56 8 L64 23 L76 10 L80 27 L93 20 L90 36 L97 40 L95 54 Q86 38 74 36 Q60 42 46 36 Q34 40 25 54 Z" fill={hc} {...S} />;
      case "curly":
        return (
          <g fill={hc} {...S}>
            <path d="M26 56 Q24 20 60 18 Q96 20 94 56 Q84 40 60 40 Q36 40 26 56 Z" />
            {[[30, 42, 10], [40, 28, 11], [54, 20, 12], [68, 20, 12], [81, 28, 11], [90, 42, 10]].map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y} r={r} />
            ))}
          </g>
        );
      case "bob":
        return <path d="M24 56 Q21 16 60 16 Q99 16 96 56 L90 56 Q90 40 84 40 L36 40 Q30 40 30 56 Z" fill={hc} {...S} />;
      case "ponytail":
      case "bun":
        return <path d="M25 54 Q23 16 60 16 Q97 16 95 50 Q84 31 64 33 Q48 35 40 44 Q32 46 25 54 Z" fill={hc} {...S} />;
      default:
        return <path d="M25 56 Q23 16 60 16 Q97 16 95 56 Q90 34 63 30 L60 23 L57 30 Q30 34 25 56 Z" fill={hc} {...S} />;
    }
  };
  const eyes = () => {
    const ex = [47, 73];
    switch (a.eyes) {
      case 0:
        return ex.map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={58} rx={3.8} ry={4.8} fill="#2B1E17" />
            <circle cx={x + 1.2} cy={56.5} r={1.3} fill="#fff" />
          </g>
        ));
      case 2:
        return ex.map((x) => <path key={x} d={`M${x - 6} 60 Q${x} 52 ${x + 6} 60`} fill="none" stroke="#2B1E17" strokeWidth="2.8" strokeLinecap="round" />);
      case 3:
        return ex.map((x, i) => (
          <g key={x}>
            <ellipse cx={x} cy={58} rx={4.4} ry={5.4} fill="#2B1E17" />
            <circle cx={x + 1.4} cy={56} r={1.6} fill="#fff" />
            <path d={i === 0 ? `M${x - 5} 54 L${x - 8} 51 M${x - 3} 53 L${x - 4} 49` : `M${x + 5} 54 L${x + 8} 51 M${x + 3} 53 L${x + 4} 49`} stroke="#2B1E17" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ));
      case 4:
        return ex.map((x) => (
          <g key={x}>
            <path d={`M${x - 5.5} 57 Q${x} 62 ${x + 5.5} 57 Z`} fill="#2B1E17" />
            <path d={`M${x - 6} 57 L${x + 6} 57`} stroke="#2B1E17" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ));
      default:
        return ex.map((x) => (
          <g key={x}>
            <circle cx={x} cy={58} r={6.2} fill="#3A2418" />
            <circle cx={x} cy={59.5} r={3.6} fill="#6B4226" />
            <circle cx={x + 2} cy={55.8} r={2} fill="#fff" />
            <circle cx={x - 2} cy={61} r={1} fill="#fff" />
          </g>
        ));
    }
  };
  const nose = () =>
    a.nose === 1 ? (
      <path d="M58 64 Q60 67 62 64" fill="none" stroke={skinD} strokeWidth="2" strokeLinecap="round" />
    ) : a.nose === 2 ? (
      <path d="M60.5 61 L58.5 66 L61.5 66" fill="none" stroke={skinD} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <ellipse cx="60" cy="65" rx="1.8" ry="1.3" fill={skinD} />
    );
  const mouth = () => {
    switch (a.mouth) {
      case 1:
        return (
          <g>
            <path d="M53 70 Q60 80 67 70 Z" fill="#B3473D" {...S} strokeWidth="1.8" />
            <path d="M56.5 74.5 Q60 77.5 63.5 74.5" fill="#F28C8C" />
          </g>
        );
      case 2:
        return <ellipse cx="60" cy="72" rx="2.8" ry="3.4" fill="#B3473D" {...S} strokeWidth="1.6" />;
      case 3:
        return <path d="M54 71 Q57 74 60 71 Q63 74 66 71" fill="none" stroke="#5A3A2A" strokeWidth="2" strokeLinecap="round" />;
      case 4:
        return (
          <g>
            <path d="M52 69.5 Q60 78 68 69.5 Z" fill="#fff" {...S} strokeWidth="1.8" />
            <path d="M53.5 71 L66.5 71" stroke="#E5D3BC" strokeWidth="1" />
          </g>
        );
      default:
        return <path d="M54.5 70 Q60 75 65.5 70" fill="none" stroke="#5A3A2A" strokeWidth="2.2" strokeLinecap="round" />;
    }
  };

  const torso = () => {
    if (cos === "aodai")
      return (
        <g>
          <path d="M42 84 Q60 79 78 84 L82 146 L60 142 L38 146 Z" fill={topFill} {...S} />
          <path d="M54 82 Q60 92 66 82" fill="#F2C46B" {...S} strokeWidth="1.6" />
          {[[50, 100], [70, 106], [56, 120], [68, 128], [48, 134]].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill="#F2C46B" />
          ))}
        </g>
      );
    const base = <path d="M41 86 Q60 79 79 86 L81 122 Q60 127 39 122 Z" fill={topFill} {...S} />;
    if (cos === "halong")
      return (
        <g>
          {base}
          <rect x="45" y="96" width="10" height="9" rx="2" fill="#B08F55" {...S} strokeWidth="1.6" />
          <rect x="65" y="96" width="10" height="9" rx="2" fill="#B08F55" {...S} strokeWidth="1.6" />
          <path d="M50 83 L70 83 L60 98 Z" fill="#D9534F" {...S} strokeWidth="1.8" />
          <rect x="39" y="114" width="42" height="12" rx="4" fill="#B08F55" {...S} />
        </g>
      );
    if (cos === "sapa")
      return (
        <g>
          {base}
          <rect x="40" y="100" width="41" height="5" fill="#D9534F" />
          <rect x="40" y="105" width="41" height="3" fill="#F2C46B" />
          <path d="M56 84 L60 96 L64 84" fill="none" stroke="#F2C46B" strokeWidth="2.4" />
          <path d="M36 118 L84 118 L90 142 L30 142 Z" fill="#3A3F7A" {...S} />
          {[34, 40, 46, 52].map((x, i) => (
            <rect key={x} x="31" y={124 + i * 4.5} width="58" height="2.4" fill={["#D9534F", "#F2C46B", "#3E9E6B", "#E86A92"][i]} />
          ))}
        </g>
      );
    if (cos === "diver")
      return (
        <g>
          {base}
          <rect x="40" y="102" width="41" height="4" fill="#F2B134" />
          <path d="M58 86 L58 120" stroke="#F2B134" strokeWidth="2.5" />
          <rect x="39" y="114" width="42" height="12" rx="4" fill="#1E3A5F" {...S} />
        </g>
      );
    if (cos === "astronaut")
      return (
        <g>
          {base}
          <rect x="50" y="94" width="20" height="14" rx="3" fill="#D9DEE4" {...S} strokeWidth="1.6" />
          <circle cx="55" cy="99" r="2" fill="#D9534F" />
          <circle cx="62" cy="99" r="2" fill="#3E9E6B" />
          <rect x="53" y="103" width="14" height="2.2" fill="#4F7CC9" />
          <rect x="40" y="88" width="41" height="4" fill="#F28C3A" />
          <rect x="39" y="114" width="42" height="12" rx="4" fill="#F4F6F8" {...S} />
        </g>
      );
    // trang phục thường
    const top = (() => {
      if (a.top === "shirt")
        return (
          <g>
            {base}
            <path d="M52 82 L60 90 L68 82 L64 80 L60 85 L56 80 Z" fill="#fff" {...S} strokeWidth="1.6" />
            <path d="M58 88 L62 88 L63 104 L60 108 L57 104 Z" fill="#4F7CC9" {...S} strokeWidth="1.4" />
          </g>
        );
      if (a.top === "hoodie")
        return (
          <g>
            <path d="M44 82 Q60 72 76 82 L72 90 Q60 84 48 90 Z" fill={shade(topFill, -20)} {...S} />
            {base}
            <rect x="48" y="104" width="24" height="10" rx="4" fill={shade(topFill, -15)} {...S} strokeWidth="1.6" />
            <path d="M56 86 L55 96 M64 86 L65 96" stroke="#FFFDF7" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      if (a.top === "vest")
        return (
          <g>
            <path d="M41 86 Q60 79 79 86 L81 122 Q60 127 39 122 Z" fill="#F7F1E5" {...S} />
            <path d="M41 86 Q50 82 54 84 L56 123 Q46 124 39 122 Z" fill={topFill} {...S} />
            <path d="M79 86 Q70 82 66 84 L64 123 Q74 124 81 122 Z" fill={topFill} {...S} />
            <rect x="43" y="104" width="9" height="8" rx="2" fill={shade(topFill, -18)} {...S} strokeWidth="1.4" />
            <rect x="68" y="104" width="9" height="8" rx="2" fill={shade(topFill, -18)} {...S} strokeWidth="1.4" />
          </g>
        );
      if (a.top === "stripe")
        return (
          <g>
            {base}
            {[92, 100, 108, 116].map((y) => (
              <path key={y} d={`M40.5 ${y} L80.5 ${y}`} stroke="#4F7CC9" strokeWidth="3" />
            ))}
            <path d="M41 86 Q60 79 79 86 L81 122 Q60 127 39 122 Z" fill="none" {...S} />
          </g>
        );
      return (
        <g>
          {base}
          <path d="M53 82 Q60 89 67 82" fill="none" {...S} strokeWidth="1.8" />
          <circle cx="68" cy="102" r="4" fill="#FFFDF7" {...S} strokeWidth="1.4" />
        </g>
      );
    })();
    const bottom = (() => {
      if (a.bottom === "pleated")
        return (
          <g>
            <path d="M38 114 L82 114 L88 134 L32 134 Z" fill={girl ? "#8A6D9E" : "#6E7FA3"} {...S} />
            {[44, 52, 60, 68, 76].map((x) => (
              <path key={x} d={`M${x} 115 L${x + (x - 60) * 0.18} 133`} stroke={C.brown} strokeWidth="1.2" />
            ))}
          </g>
        );
      if (a.bottom === "overall")
        return (
          <g>
            <path d="M36 112 L84 112 L88 136 L32 136 Z" fill="#E7A35B" {...S} />
            <rect x="48" y="96" width="24" height="18" rx="3" fill="#E7A35B" {...S} />
            <path d="M48 98 L44 84 M72 98 L76 84" stroke="#E7A35B" strokeWidth="4" />
            <circle cx="50" cy="99" r="1.8" fill={C.brown} />
            <circle cx="70" cy="99" r="1.8" fill={C.brown} />
          </g>
        );
      if (a.bottom === "jeans") return <rect x="39" y="114" width="42" height="12" rx="4" fill="#4F74B8" {...S} />;
      return <rect x="39" y="114" width="42" height="14" rx="4" fill="#C9A86A" {...S} />;
    })();
    return (
      <g>
        {top}
        {bottom}
      </g>
    );
  };

  const vb = headOnly ? "18 4 84 84" : "0 0 120 170";
  const h = headOnly ? size : (size * 170) / 120;
  return (
    <svg viewBox={vb} width={size} height={h} className={`${walking ? "chibi-walk" : ""} ${className}`} role="img" aria-label={title || "Nhân vật của bạn"}>
      <g className="chibi-body">
        {backHair()}
        {false && acc.includes("backpack") && !headOnly && (
          <g>
            <rect x="30" y="86" width="60" height="40" rx="10" fill="#7A5A3A" {...S} />
            <rect x="34" y="112" width="52" height="10" rx="4" fill="#5E4329" {...S} strokeWidth="1.6" />
          </g>
        )}
        {!headOnly && (
          <>
            <Leg x={46} cls="chibi-leg-l" />
            <Leg x={63} cls="chibi-leg-r" />
            <Arm x={31} cls="chibi-arm-l" />
            <Arm x={79} cls="chibi-arm-r" />
            {torso()}
            {false && acc.includes("backpack") && <path d="M47 84 L45 118 M73 84 L75 118" stroke="#5E4329" strokeWidth="4" strokeLinecap="round" />}
            {acc.includes("binoculars") && (
              <g>
                <path d="M50 84 L58 102 M70 84 L62 102" stroke="#4A3525" strokeWidth="1.6" />
                <rect x="51" y="100" width="8" height="11" rx="3" fill="#3A3A44" {...S} strokeWidth="1.6" />
                <rect x="61" y="100" width="8" height="11" rx="3" fill="#3A3A44" {...S} strokeWidth="1.6" />
              </g>
            )}
          </>
        )}
        <rect x="54" y="78" width="12" height="10" fill={skin} {...S} strokeWidth="1.8" />
        <circle cx="27" cy="58" r="6" fill={skin} {...S} />
        <circle cx="93" cy="58" r="6" fill={skin} {...S} />
        <ellipse cx="60" cy="52" rx="34" ry="32" fill={skin} {...S} />
        <ellipse cx="41" cy="67" rx="5.5" ry="3.2" fill="#F28C8C" opacity=".45" />
        <ellipse cx="79" cy="67" rx="5.5" ry="3.2" fill="#F28C8C" opacity=".45" />
        <g className="chibi-eyes">{eyes()}</g>
        <path d="M41 47 Q47 44 52 47 M68 47 Q73 44 79 47" fill="none" stroke={hcD} strokeWidth="2" strokeLinecap="round" />
        {nose()}
        {mouth()}
        {frontHair()}
        {cos === "sapa" && <path d="M26 30 Q60 10 94 30 L92 38 Q60 22 28 38 Z" fill="#D9534F" {...S} />}
        {cos === "diver" && (
          <g>
            <rect x="34" y="22" width="52" height="16" rx="8" fill="#9FD3EE" {...S} opacity=".95" />
            <path d="M34 30 L26 34 M86 30 L94 34" stroke="#1E3A5F" strokeWidth="3" />
          </g>
        )}
        {acc.includes("sunglasses") && (
          <g>
            <rect x="38" y="52" width="18" height="11" rx="4" fill="#2B2B33" {...S} />
            <rect x="64" y="52" width="18" height="11" rx="4" fill="#2B2B33" {...S} />
            <path d="M56 56 L64 56" stroke={C.brown} strokeWidth="2" />
            <path d="M41 55 L46 55" stroke="#fff" strokeWidth="1.5" opacity=".6" />
          </g>
        )}
        {acc.includes("buckethat") && cos !== "astronaut" && (
          <g>
            <ellipse cx="60" cy="27" rx="42" ry="9" fill="#C9A86A" {...S} />
            <path d="M32 26 Q34 4 60 4 Q86 4 88 26 Z" fill="#D9BC82" {...S} />
            <path d="M33 21 Q60 15 87 21" fill="none" stroke="#8B6B3E" strokeWidth="3" />
          </g>
        )}
        {acc.includes("crown") && cos !== "astronaut" && (
          <g>
            <path d="M40 22 L44 4 L52 15 L60 0 L68 15 L76 4 L80 22 Z" fill="#F2C94C" {...S} />
            <path d="M60 9 L61.6 13 L66 13.2 L62.5 15.8 L63.8 20 L60 17.6 L56.2 20 L57.5 15.8 L54 13.2 L58.4 13 Z" fill="#fff" />
          </g>
        )}
        {cos === "astronaut" && <circle cx="60" cy="50" r="44" fill="#CFE8F2" fillOpacity=".28" stroke="#9AA3AD" strokeWidth="3" />}
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------------------
   9. BẢN ĐỒ PHIÊU LƯU CHUYỂN ĐỘNG (Animated Scene Map)
      Phố Unit 4 (Square, Art Gallery, Cathedral, Railway Station) → cầu gỗ treo →
      đồi cát Mũi Né, thác Bản Giốc, Fansipan, hang Sơn Đoòng, Vịnh Hạ Long…
   --------------------------------------------------------------------------- */
const SCENE_W = 1000;
const SCENE_H = 320;
const pathY = (x) => 262 + 7 * Math.sin(x / 85);
const ZONE_GROUND = { street: "#DCD3C3", forest: "#BFE3A5", desert: "#F1D29A", sea: "#F3E2B8" };

function Landmark({ type, x, lit, sc = 1 }) {
  const S = { stroke: C.brown, strokeWidth: 2.4, strokeLinejoin: "round" };
  const lm = LANDMARKS[type] || { name: type, vi: "" };
  const art = (() => {
    switch (type) {
      case "square":
        return (
          <g>
            <ellipse cx="0" cy="236" rx="70" ry="12" fill="#EADBC6" {...S} />
            <ellipse cx="0" cy="226" rx="34" ry="9" fill="#9FD3EE" {...S} />
            <rect x="-6" y="190" width="12" height="36" fill="#D8C3A8" {...S} />
            <ellipse cx="0" cy="190" rx="18" ry="5" fill="#9FD3EE" {...S} />
            <path d="M0 186 Q-14 168 -24 186 M0 186 Q14 168 24 186 M0 186 L0 170" fill="none" stroke="#7FBFE0" strokeWidth="3" strokeLinecap="round" className="wh-glow" />
            <rect x="-66" y="214" width="24" height="6" rx="2" fill="#B08F55" {...S} strokeWidth="1.8" />
            <rect x="42" y="214" width="24" height="6" rx="2" fill="#B08F55" {...S} strokeWidth="1.8" />
            <circle cx="-30" cy="236" r="4" fill="#9AA3AD" />
            <circle cx="34" cy="238" r="4" fill="#9AA3AD" />
          </g>
        );
      case "gallery":
        return (
          <g>
            <rect x="-62" y="160" width="124" height="80" fill="#FFF3E1" {...S} />
            <path d="M-70 160 L0 124 L70 160 Z" fill="#F2D6B0" {...S} />
            {[-46, -18, 18, 46].map((cx) => (
              <rect key={cx} x={cx - 5} y="166" width="10" height="72" fill="#FFFDF7" {...S} strokeWidth="1.8" />
            ))}
            <rect x="-30" y="176" width="22" height="18" fill="#F7C6D4" {...S} strokeWidth="1.8" />
            <rect x="8" y="176" width="22" height="18" fill="#BFE0C8" {...S} strokeWidth="1.8" />
            <rect x="-12" y="208" width="24" height="32" rx="10" fill="#B08F55" {...S} />
            <text x="0" y="152" textAnchor="middle" fontSize="13" fontWeight="900" fill={C.brown}>ART</text>
          </g>
        );
      case "cathedral":
        return (
          <g>
            <rect x="-40" y="160" width="80" height="80" fill="#F4E0D2" {...S} />
            <rect x="-64" y="132" width="26" height="108" fill="#EFD3C0" {...S} />
            <rect x="38" y="132" width="26" height="108" fill="#EFD3C0" {...S} />
            <path d="M-68 132 L-51 96 L-34 132 Z M34 132 L51 96 L68 132 Z" fill="#B5533C" {...S} />
            <path d="M-51 96 L-51 84 M-56 90 L-46 90 M51 96 L51 84 M46 90 L56 90" stroke={C.brown} strokeWidth="2.4" />
            <path d="M-40 160 L0 136 L40 160 Z" fill="#B5533C" {...S} />
            <circle cx="0" cy="182" r="11" fill="#9FD3EE" {...S} />
            <path d="M-13 240 L-13 216 Q0 200 13 216 L13 240 Z" fill="#7A5A3A" {...S} />
          </g>
        );
      case "station":
        return (
          <g>
            <rect x="-78" y="176" width="156" height="64" fill="#F6E3CF" {...S} />
            <path d="M-86 178 L-70 156 L70 156 L86 178 Z" fill="#8FB8A4" {...S} />
            <circle cx="0" cy="160" r="15" fill="#FFFDF7" {...S} />
            <path d="M0 160 L0 151 M0 160 L7 163" stroke={C.brown} strokeWidth="2.4" strokeLinecap="round" />
            {[-56, -30, 30, 56].map((cx) => (
              <rect key={cx} x={cx - 9} y="192" width="18" height="18" fill="#CFE8F2" {...S} strokeWidth="1.8" />
            ))}
            <rect x="-12" y="204" width="24" height="36" fill="#B08F55" {...S} />
            <text x="0" y="230" textAnchor="middle" fontSize="8" fontWeight="900" fill="#FFFDF7">🚆</text>
          </g>
        );
      case "bridge":
        return (
          <g>
            <path d="M-80 230 Q0 252 80 230" fill="none" stroke="#7A5A3A" strokeWidth="3" />
            <path d="M-80 206 Q0 232 80 206" fill="none" stroke="#7A5A3A" strokeWidth="3" />
            {Array.from({ length: 13 }).map((_, i) => {
              const px = -72 + i * 12;
              const py = 230 + 22 * (1 - Math.pow(px / 80, 2)) * 0.5;
              return <rect key={i} x={px - 5} y={py - 2} width="10" height="7" fill="#C49A6C" {...S} strokeWidth="1.4" />;
            })}
            {[-80, 80].map((px) => (
              <rect key={px} x={px - 4} y="196" width="8" height="44" fill="#8B5A2B" {...S} />
            ))}
          </g>
        );
      case "desert":
      case "camp":
        return (
          <g>
            <path d="M-95 240 Q-50 170 10 214 Q50 180 95 240 Z" fill="#E9A15B" {...S} />
            <path d="M-60 240 Q-10 200 40 240 Z" fill="#F4C27A" {...S} />
            <path d="M-50 222 Q-30 216 -12 222 M10 228 Q30 222 50 228" fill="none" stroke="#C9803E" strokeWidth="1.8" />
            {type === "camp" ? (
              <g>
                <path d="M-6 240 L22 196 L50 240 Z" fill="#E86A92" {...S} />
                <path d="M22 196 L22 240 M12 240 L22 214 L32 240" fill="none" stroke={C.brown} strokeWidth="2" />
                <path d="M-40 238 L-28 238 M-34 232 L-34 240" stroke="#8B5A2B" strokeWidth="4" />
                <path d="M-34 232 Q-40 220 -34 212 Q-28 222 -34 232" fill="#F28C3A" className="wh-glow" />
              </g>
            ) : (
              <g>
                <rect x="58" y="206" width="5" height="34" fill="#8B5A2B" />
                <rect x="44" y="200" width="34" height="14" rx="3" fill="#FFFDF7" {...S} strokeWidth="1.8" />
                <text x="61" y="211" textAnchor="middle" fontSize="8" fontWeight="900" fill={C.brown}>MUI NE</text>
              </g>
            )}
          </g>
        );
      case "waterfall":
        return (
          <g>
            <path d="M-90 240 L-80 130 L-30 110 L30 110 L80 130 L90 240 Z" fill="#8FA89A" {...S} />
            <path d="M-80 134 L-30 112 L30 112 L80 134 L70 140 L-70 140 Z" fill="#7FBF63" {...S} />
            <rect x="-26" y="120" width="52" height="112" fill="#BFE6F5" {...S} />
            {[-18, -6, 6, 18].map((wx) => (
              <path key={wx} d={`M${wx} 120 L${wx} 232`} stroke="#FFFFFF" strokeWidth="3" strokeDasharray="12 8" className="wh-fall" />
            ))}
            <ellipse cx="0" cy="236" rx="56" ry="10" fill="#9FD3EE" {...S} />
            <path d="M-30 232 Q-20 226 -10 232 Q0 226 10 232 Q20 226 30 232" fill="none" stroke="#fff" strokeWidth="2" />
          </g>
        );
      case "mountain":
      case "snow":
        return (
          <g>
            <path d="M-100 240 L-30 112 L10 170 L40 128 L100 240 Z" fill={type === "snow" ? "#DDE6EE" : "#8FA89A"} {...S} />
            <path d="M-30 112 L-46 142 L-36 138 L-28 148 L-18 136 L-12 140 Z" fill="#fff" {...S} strokeWidth="1.8" />
            <path d="M40 128 L28 150 L38 146 L46 154 L54 144 Z" fill="#fff" {...S} strokeWidth="1.8" />
            <path d="M-30 112 L-30 92 L-12 98 L-30 104" fill="#D9534F" {...S} strokeWidth="1.8" />
            {type === "snow" &&
              [-70, -40, -10, 20, 50, 80].map((sx, i) => (
                <circle key={sx} cx={sx} cy={100 + (i % 3) * 20} r="2.6" fill="#fff" className="wh-snowflake" style={{ animationDuration: `${3 + (i % 3)}s`, animationDelay: `${i * 0.4}s` }} />
              ))}
          </g>
        );
      case "cave":
        return (
          <g>
            <path d="M-95 240 Q-90 140 0 130 Q90 140 95 240 Z" fill="#8C8A7E" {...S} />
            <path d="M-80 160 Q-60 140 -40 150 M40 146 Q64 140 80 162" fill="none" stroke="#7FBF63" strokeWidth="6" strokeLinecap="round" />
            <path d="M-40 240 Q-42 180 0 172 Q42 180 40 240 Z" fill="#2E2A26" {...S} />
            {[-24, -8, 10, 24].map((sx, i) => (
              <path key={sx} d={`M${sx - 4} ${180 + (i % 2) * 2} L${sx} ${194 + (i % 2) * 6} L${sx + 4} ${180 + (i % 2) * 2} Z`} fill="#BFB9A8" />
            ))}
            <circle cx="0" cy="214" r="6" fill="#F2C94C" className="wh-glow" />
          </g>
        );
      case "bay":
        return (
          <g>
            <rect x="-110" y="200" width="220" height="40" fill="#7FC4E0" {...S} />
            <path d="M-80 210 Q-82 140 -60 132 Q-40 140 -44 210 Z" fill="#6FA37A" {...S} />
            <path d="M-34 212 Q-40 160 -16 150 Q6 160 0 212 Z" fill="#5E9470" {...S} />
            <path d="M40 210 Q36 120 64 112 Q90 122 84 210 Z" fill="#6FA37A" {...S} />
            <g className="wh-wave">
              <path d="M-110 222 Q-95 214 -80 222 T-50 222 T-20 222 T10 222 T40 222 T70 222 T100 222 T130 222" fill="none" stroke="#fff" strokeWidth="2.4" />
              <path d="M-100 234 Q-85 226 -70 234 T-40 234 T-10 234 T20 234 T50 234 T80 234 T110 234" fill="none" stroke="#E6F5FB" strokeWidth="2" />
            </g>
            <g className="wh-sway">
              <path d="M2 214 L34 214 L28 224 L8 224 Z" fill="#8B5A2B" {...S} strokeWidth="1.8" />
              <path d="M12 213 L12 186 L28 196 L12 200" fill="#D9534F" {...S} strokeWidth="1.6" />
            </g>
          </g>
        );
      default:
        return null;
    }
  })();
  return (
    <g transform={`translate(${x},0)`}>
      <g transform={`translate(0,240) scale(${sc}) translate(0,-240)`}>{art}</g>
      <g transform={`translate(${44 * sc},0)`}>
        <rect x="-2.5" y="198" width="5" height="46" fill="#5E4329" />
        {lit && <circle cx="0" cy="196" r="13" fill="#FBE3A8" opacity=".75" className="wh-glow" />}
        <rect x="-7" y="188" width="14" height="14" rx="3" fill={lit ? "#F2C94C" : "#EADBC6"} stroke={C.brown} strokeWidth="2" />
      </g>
      <g transform={`translate(0,300) scale(${Math.max(sc, 0.72)})`}>
        <rect x={-Math.max(lm.name.length * 3.6, 40)} y="-11" width={Math.max(lm.name.length * 7.2, 80)} height="20" rx="10" fill={lit ? "#FBE3A8" : "#FFFDF7"} stroke={C.brown} strokeWidth="2" />
        <text x="0" y="3.5" textAnchor="middle" fontSize="11.5" fontWeight="900" fill={C.brown}>
          {lm.name}
        </text>
      </g>
    </g>
  );
}

function SceneBackdrop({ stops, xs }) {
  // vùng đất theo trạm
  const bands = stops.map((s, i) => {
    const zone = (LANDMARKS[s.type] || {}).zone || "forest";
    const left = i === 0 ? 0 : (xs[i - 1] + xs[i]) / 2;
    const right = i === stops.length - 1 ? SCENE_W : (xs[i] + xs[i + 1]) / 2;
    return { zone, left, right, type: s.type };
  });
  const roadPts = Array.from({ length: 41 }, (_, k) => {
    const x = (k / 40) * SCENE_W;
    return `${x},${pathY(x)}`;
  }).join(" ");
  return (
    <g>
      <defs>
        <linearGradient id="wh-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CFE8F2" />
          <stop offset="1" stopColor="#FFF6E5" />
        </linearGradient>
      </defs>
      <rect width={SCENE_W} height={SCENE_H} fill="url(#wh-sky)" />
      <circle cx="900" cy="56" r="26" fill="#FBE3A8" stroke="#F2C94C" strokeWidth="3" />
      {[
        { y: 40, d: 46, delay: -8, s: 1 },
        { y: 78, d: 62, delay: -30, s: 0.8 },
        { y: 26, d: 54, delay: -44, s: 0.65 },
      ].map((c, i) => (
        <g key={i} className="wh-cloud" style={{ animationDuration: `${c.d}s`, animationDelay: `${c.delay}s` }}>
          <g transform={`translate(0,${c.y}) scale(${c.s})`}>
            <path d="M0 20 Q4 4 22 8 Q30 -6 48 4 Q66 0 66 16 Q76 20 68 28 L4 28 Q-6 26 0 20 Z" fill="#FFFFFF" stroke="#E5D3BC" strokeWidth="2" />
          </g>
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <g key={i} className="wh-bird" style={{ animationDuration: `${16 + i * 5}s`, animationDelay: `${-i * 6}s` }}>
          <g transform={`translate(0,${70 + i * 18})`}>
            <path d="M0 0 Q5 -6 10 0 Q15 -6 20 0" fill="none" stroke={C.brown} strokeWidth="2" strokeLinecap="round" className="wh-flap" />
          </g>
        </g>
      ))}
      <path d="M0 210 Q120 150 260 190 Q400 140 540 186 Q700 136 840 182 Q930 160 1000 176 L1000 320 L0 320 Z" fill="#D8E8C8" opacity=".8" />
      {bands.map((b, i) => (
        <rect key={i} x={b.left} y="238" width={b.right - b.left + 1} height={SCENE_H - 238} fill={ZONE_GROUND[b.zone]} />
      ))}
      {bands.map(
        (b, i) =>
          b.zone === "street" && (
            <g key={`t${i}`}>
              {[b.left + 20, b.right - 30].map((tx) => (
                <g key={tx} className="wh-sway">
                  <rect x={tx - 3} y="208" width="6" height="32" fill="#8B5A2B" />
                  <circle cx={tx} cy="200" r="16" fill="#7FBF63" stroke={C.brown} strokeWidth="2" />
                </g>
              ))}
            </g>
          )
      )}
      {bands.map(
        (b, i) =>
          b.type === "bridge" && <rect key={`r${i}`} x={b.left + 10} y="246" width={b.right - b.left - 20} height="40" fill="#9FD3EE" stroke={C.brown} strokeWidth="2" />
      )}
      <polyline points={roadPts} fill="none" stroke="#C49A6C" strokeWidth="16" strokeLinecap="round" opacity=".55" />
      <polyline points={roadPts} fill="none" stroke="#FFFDF7" strokeWidth="2" strokeDasharray="10 12" opacity=".8" />
    </g>
  );
}

/** Sân khấu cảnh quan có nhân vật Chibi đi qua các trạm. pos = vị trí x (0–1000) của nhân vật */
function reviewStep(rv) {
  return {
    section: "Ôn tập 23 từ vựng",
    sectionEn: "Vocabulary review",
    skill: "vocab",
    label: rv.q,
    render: (done) => (
      <McqSpeak prompt={rv.q} promptVi={rv.qVi} listen={rv.q} options={rv.options} answer={rv.answer} explanation={rv.explanation} sentence={rv.sentence} onDone={done} />
    ),
  };
}
/* ---------------------------------------------------------------------------
   9. SÂN KHẤU THẾ GIỚI FULL-BLEED (ảnh public/scenes) cho 6 vòng Unit 5
      Phố Unit 4 (4 trạm) → Đường mòn kỳ quan Unit 5 (4 trạm); “✨ Wow!” → [🚪 Come in] → [🚶 Go outside]
   --------------------------------------------------------------------------- */
/** Dòng tiếng Việt riêng (chỉ hiện ở chế độ VI) */
function SubLine({ text }) {
  const { vi } = useContext(LangCtx);
  return vi && text ? <div className="mt-1 text-sm font-bold text-[#8A6D52]">{text}</div> : null;
}
/** Phụ đề tiếng Việt chỉ hiện ở chế độ VI */
function SubVi({ text }) {
  const { vi } = useContext(LangCtx);
  return vi && text ? <span className="text-[#8A6D52]">({text})</span> : null;
}
/** Chữ tiếng Anh + phụ đề tiếng Việt nhỏ (bật/tắt bằng nút 🇬🇧 EN / 🇻🇳 VI) */
function T({ en, vi }) {
  const { vi: showVi } = useContext(LangCtx);
  return (
    <>
      {en}
      {showVi && vi ? <span className="ml-1 text-[0.78em] font-bold opacity-75">({vi})</span> : null}
    </>
  );
}

/** Chữ giao diện: VI → tiếng Việt, EN → tiếng Anh (không kèm phụ đề) */
function TU({ en, vi }) {
  const { vi: showVi } = useContext(LangCtx);
  return <>{showVi && vi ? vi : en}</>;
}

/** Khung cảnh vẽ tay: nhãn địa điểm góc trái, bong bóng thoại góc phải, nhân vật đứng trên mặt đường */
function SceneStage({ image, fallback, zoom, label, labelVi, bubble, children, onFloor, boxRef, fadeKey, thin }) {
  const ok = useImgOk(image);
  const src = ok === false ? fallback : image;
  const { vi } = useContext(LangCtx);
  return (
    <div
      ref={boxRef}
      onPointerDown={onFloor}
      className={`relative w-full select-none overflow-hidden border-[1.5px] border-[#CDB59A] bg-[#F5E6D3] ${thin ? "h-[clamp(84px,12vw,140px)] rounded-2xl" : "h-[clamp(300px,52vw,400px)] rounded-[26px]"} ${onFloor ? "cursor-pointer" : ""}`}
    >
      <div key={fadeKey} className="wh-fade absolute inset-0">
        {src && (
          <img
            src={src}
            alt={label}
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={zoom ? { transform: `scale(${zoom.s})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/15 to-transparent" />
      </div>
      {label && (
        <div className="absolute left-3 top-3 z-30 max-w-[55%] rounded-full border border-[#D9C4A8] bg-[#FFFDF7]/95 px-3 py-1 text-sm font-black shadow md:text-base">
          📍 {label}
          {vi && labelVi ? <span className="text-[#8A6D52]"> · {labelVi}</span> : null}
        </div>
      )}
      {bubble && !thin && (
        <div className="wh-pop absolute right-3 top-3 z-30 max-w-[42%] rounded-2xl border border-[#D9C4A8] bg-white/95 px-3 py-1.5 text-sm font-bold leading-snug shadow">
          💬 {bubble}
        </div>
      )}
      {children}
    </div>
  );
}

/* Địa điểm chưa có ảnh cảnh riêng: tạm phóng to đúng vùng đó trên Bản đồ khu vực Unit 5 */
{
  const m = STAGE_ROUTE.find((x) => x.id === "mountain");
  if (m) Object.assign(m, { scene: "region", rp: "fansipan", interior: null });
}
[
  { id: "bridge", name: "Wooden Bridge", vi: "Cây cầu gỗ", rp: "bridge", zone: "forest" },
  { id: "trail", name: "Forest Trail", vi: "Đường mòn", rp: "trail", zone: "forest" },
  { id: "campsite", name: "Campsite", vi: "Khu cắm trại", rp: "campsite", zone: "forest" },
  { id: "cave", name: "Cave", vi: "Hang động", rp: "cave", zone: "forest" },
].forEach((st) => {
  if (!STAGE_ROUTE.some((x) => x.id === st.id)) STAGE_ROUTE.push({ ...st, scene: "region", interior: null, greet: "" });
});
const STAGE_IDX = (id) => STAGE_ROUTE.findIndex((st) => st.id === id);
/* Mỗi Level đi đúng các địa điểm của Level đó trên Bản đồ khu vực */
const LEVEL_STAGES = { 1: ["station", "square"], 2: ["cathedral", "gallery"], 3: ["bridge", "trail"], 4: ["campsite"], 5: ["mountain", "waterfall", "desert", "cave"], 6: ["bay"] };
/* Level 5: đổi cảnh theo đúng kỳ quan câu hỏi đang nhắc tới */
const STAGE_KEYWORDS = [
  ["mountain", /fansipan|phan xi|highest mountain/i],
  ["waterfall", /ban gioc|bản giốc|waterfall|thác/i],
  ["desert", /mui ne|mũi né|sand dune|đồi cát|desert/i],
  ["cave", /\bcaves?\b|phong nha|son doong|hang động/i],
  ["bay", /ha long|hạ long|\bbay\b/i],
];
function stopsForLevel(level, steps) {
  const ids = LEVEL_STAGES[level];
  if (!ids) return null;
  const per = Math.max(1, Math.ceil(steps.length / ids.length));
  return steps.map((st, k) => {
    if (level === 5) {
      const txt = JSON.stringify(st);
      const hit = STAGE_KEYWORDS.find(([id, re]) => ids.includes(id) && re.test(txt));
      if (hit) return STAGE_IDX(hit[0]);
    }
    return STAGE_IDX(ids[Math.min(ids.length - 1, Math.floor(k / per))]);
  });
}

/** Mỗi lượt 15 câu đi qua 5 địa điểm: 2 trạm phố Unit 4 + 3 kỳ quan Unit 5 (bốc ngẫu nhiên, giữ thứ tự đường đi), 3 câu / địa điểm */
const PER_PLACE = 3;
/* Địa điểm học sinh vừa bấm trên Bản đồ khu vực → làm địa điểm đầu tiên của lượt chơi */
const PLACE_TO_STAGE = { square: "square", station: "station", gallery: "gallery", cathedral: "cathedral", muine: "desert", bangioc: "waterfall", fansipan: "mountain", halong: "bay" };
let pendingStartPlace = null;
function pickPlaces(n) {
  const startId = PLACE_TO_STAGE[pendingStartPlace];
  pendingStartPlace = null;
  const sIdx = STAGE_ROUTE.findIndex((st) => st.id === startId);
  const base = pickPlacesRandom(n);
  if (sIdx < 0) return base;
  return [sIdx, ...base.filter((x) => x !== sIdx)].slice(0, base.length);
}
function pickPlacesRandom(n) {
  const k = Math.max(1, Math.ceil(n / PER_PLACE));
  const street = STAGE_ROUTE.map((st, i) => (st.scene === "street" ? i : -1)).filter((i) => i >= 0);
  const wonders = STAGE_ROUTE.map((st, i) => (st.scene === "wonders" ? i : -1)).filter((i) => i >= 0);
  const nS = Math.min(street.length, Math.max(1, Math.round((k * 2) / 5)));
  const nW = Math.min(wonders.length, k - nS);
  const pick = (arr, m) => shuffle(arr).slice(0, m).sort((x, y) => x - y);
  return [...pick(street, nS), ...pick(wonders, nW)];
}
function routeOf(n, places) {
  return Array.from({ length: n }, (_, q) => places[Math.min(places.length - 1, Math.floor(q / PER_PLACE))]);
}

/** Lời nhắc của cô khớp đúng câu đang làm (không hiện gợi ý danh từ đếm được ở câu từ vựng hay câu must/mustn't) */
function coachTip(step, skill, tr) {
  if (step.coach) return step.coach;
  const o = (step.opts || []).join(" ").toLowerCase();
  if (skill === "grammar") {
    if (/\bmust/.test(o)) return tr("coach_must");
    if (/\b(some|any)\b/.test(o) && !/(much|many|few|little)/.test(o)) return tr("coach_someany");
  }
  return tr(`coach_${skill}`);
}

function AdventureSequence({ steps: rawSteps, onFinish, teacher: levelTeacher, level, noFill = false }) {
  const avatar = useContext(AvatarCtx);
  const [plan] = useState(() => {
    const N = ROUND_QUESTION_COUNT;
    const idx = rawSteps.map((_, k) => k);
    if (noFill) return idx.map((k) => ({ src: k }));
    if (idx.length >= N) {
      const keep = idx.filter((k) => rawSteps[k].keep);
      const rest = shuffle(idx.filter((k) => !rawSteps[k].keep)).slice(0, Math.max(0, N - keep.length));
      return [...keep, ...rest].sort((x, y) => x - y).slice(0, N).map((k) => ({ src: k }));
    }
    const fill = shuffle(REVIEW_BANK).slice(0, N - idx.length);
    return [...idx.map((k) => ({ src: k })), ...fill.map((rv) => ({ rv }))];
  });
  const steps = plan.map((p) => (p.src != null ? rawSteps[p.src] : reviewStep(p.rv)));
  const [places] = useState(() => pickPlaces(ROUND_QUESTION_COUNT));
  const stopOf = useMemo(() => stopsForLevel(level, steps) || routeOf(steps.length, places), [steps.length, places, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const { t: tr, L, vi: showViSub } = useLang();
  const logRef = useRef([]);
  const skill = steps[i].skill || "vocab";
  const teacherId = levelTeacher || SKILL_TEACHER[skill] || "khanh"; // cô phụ trách cả Level
  const teacher = TEACHERS[teacherId];
  const coachVal = useMemo(
    () => ({
      teacher: teacherId,
      skill,
      log: (ev) => logRef.current.push({ ...ev, step: i + 1, skill, section: steps[i].sectionEn || steps[i].section, at: new Date().toISOString() }),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [i, teacherId, skill]
  );
  const [results, setResults] = useState([]);
  // Vào thẳng câu hỏi: không còn bước đi bộ + "Come in"; xong 1 địa điểm thì tự chuyển cảnh sang địa điểm kế tiếp
  const [phase, setPhase] = useState("inside"); // inside | cleared
  const [walkingNow, setWalkingNow] = useState(true);
  useEffect(() => {
    setWalkingNow(true);
    const tm = setTimeout(() => setWalkingNow(false), 1400);
    return () => clearTimeout(tm);
  }, [i]);
  const stop = STAGE_ROUTE[stopOf[i]];
  const scene = STAGE_SCENES[stop.scene];
  useEffect(() => {
    Ambient.setScene(stop.zone);
    stopSpeak(); // không tự đọc lời dẫn cảnh; chỉ đọc khi bấm Nghe mẫu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop.id]);
  useEffect(() => () => Ambient.setScene("room"), []);

  const done = (score) => {
    const next = [...results];
    next[i] = score;
    setResults(next);
    if (i + 1 >= steps.length) {
      const tw = steps.reduce((a, s) => a + (s.weight ?? 1), 0);
      const total = steps.reduce((a, s, k) => a + (next[k] ?? 0) * (s.weight ?? 1), 0) / (tw || 1);
      const detail = steps.map((s, k) => ({ skill: s.skill || "vocab", score: next[k] ?? 0, label: s.label || s.sectionEn || s.section || "" }));
      onFinish(total, { detail, log: logRef.current });
      return;
    }
    if (stopOf[i + 1] === stopOf[i]) {
      setI(i + 1);
      return;
    }
    setPhase("cleared");
    sfx("star");
  };
  const nextPlace = () => {
    stopSpeak();
    setI(i + 1);
    setPhase("inside");
    sfx("page");
  };
  useEffect(() => {
    if (phase !== "cleared") return;
    const tm = setTimeout(nextPlace, 1400);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, i]);

  const rp = stop.scene === "region" ? REGION_PLACES[stop.rp] : null;
  const zoom = rp ? null : !stop.interior ? { s: 1.9, x: stop.x, y: stop.zoomY || 55 } : null;
  const banner = rp ? REGION_MAP_IMG : stop.interior || scene?.image;
  const walkX = 8 + Math.round((((i + (phase === "cleared" ? 1 : 0)) % PER_PLACE) / PER_PLACE) * 60 + ((i * 37) % 10));
  const pct = Math.round(((i + (phase === "cleared" ? 1 : 0)) / steps.length) * 100);
  return (
    <div>
      {/* dải ảnh nền mỏng: câu hỏi, micro và đáp án hiện trọn trong 1 màn hình */}
      <div className="relative h-[125px] w-full overflow-hidden rounded-2xl border border-[#CDB59A] bg-[#F5E6D3] sm:h-[190px] md:h-[230px]">
        <img
          key={stop.id}
          src={banner}
          alt=""
          draggable={false}
          className={rp ? "wh-fade pointer-events-none absolute max-w-none" : "wh-fade pointer-events-none absolute inset-0 h-full w-full object-cover"}
          style={rp ? { width: "260%", left: "50%", top: "58%", translate: `-${rp.x}% -${rp.y}%` } : zoom ? { transform: `scale(${zoom.s})`, transformOrigin: `${zoom.x}% ${zoom.y}%` } : { objectPosition: "50% 100%" }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-transparent" />
        <div className="absolute left-2 top-2 rounded-full bg-[#FFFDF7]/95 px-2.5 py-0.5 text-xs font-bold shadow-sm md:text-sm">
          {stop.name}
          {showViSub && <span className="text-[#8A6D52]"> · {stop.vi}</span>}
        </div>
        {/* nhân vật đi bộ dọc mặt đường, bước tới mỗi khi sang câu mới */}
        <div className="absolute bottom-1 h-[70%] transition-[left] duration-[1400ms] ease-in-out" style={{ left: `${walkX}%` }}>
          <AvatarFigure a={avatar} walking={walkingNow} className="h-full w-auto drop-shadow-[0_3px_0_rgba(0,0,0,.2)]" />
        </div>
      </div>

      {/* 1 thanh tiến độ duy nhất */}
      <div className="mt-2 flex items-center gap-2 px-1">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFE3D3]">
          <div className="h-full rounded-full bg-[#C98A5A] transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs font-bold tabular-nums text-[#8A6D52]">
          {Math.min(i + 1, steps.length)}/{steps.length}
        </span>
      </div>

      <div className="relative z-10 mx-auto mt-2 max-w-4xl">
        <div className="rounded-2xl border border-[#E3D2BC] bg-[#FFFDF7] p-3 md:p-4">
          {phase === "inside" ? (
            <CoachCtx.Provider value={coachVal}>
              <div className="mb-2 flex items-center gap-2 rounded-xl border px-2 py-1" style={{ borderColor: teacher.color + "66", background: teacher.soft }}>
                <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full border bg-white" style={{ borderColor: teacher.color }}>
                  <img src={teacher.img} alt="" className="h-[220%] w-full object-cover object-top" />
                </span>
                <div className="text-sm font-bold leading-snug">
                  <b style={{ color: teacher.color }}>{L(teacher.name, teacher.nameEn)}: </b>
                  {coachTip(steps[i], skill, tr)}
                </div>
              </div>
              <div key={i} className="wh-pop">
                {steps[i].render(done)}
              </div>
            </CoachCtx.Provider>
          ) : (
            <div className="py-4 text-center font-bold text-[#3E7A55]">
              <T en="Great job! Moving on to the next place…" vi="Giỏi lắm! Sang địa điểm tiếp theo…" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   9b. ĐI DẠO PHỐ & KỲ QUAN – bấm để đi, “✨ Wow!” + [🚪 Come in] vào bên trong công trình
   --------------------------------------------------------------------------- */
function WalkScene({ sceneId, placeStars, onEnter, startX = 8 }) {
  const sc = WALK_SCENES[sceneId];
  const avatar = useContext(AvatarCtx);
  const imgOk = useImgOk(sc.image);
  const places = sc.places.map((id) => ({ id, ...PLACE_QUESTS[id] }));
  const svgMode = false; // luôn dùng ảnh vẽ tay street.png / wonders.png (đã bỏ bản đồ vector)
  const groundY = (x) => (svgMode ? ((SCENE_H - pathY(x * 10)) / SCENE_H) * 100 : 14);
  const w = useWalker({ x: startX, y: groundY(startX) });
  const boxRef = useRef(null);
  const [near, setNear] = useState(null);
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    Ambient.setScene(sc.zone);
    return () => Ambient.setScene("room");
  }, [sc.zone]);
  const arriveCheck = (x) => {
    const p = places.find((pl) => Math.abs(pl.x - x) < 8);
    if (p) {
      setNear(p.id);
      sfx("ting");
      speak("Wow!", { rate: 0.9 });
    } else setNear(null);
  };
  const go = (x, y) => {
    setNear(null);
    setMoved(true);
    const cx = Math.max(4, Math.min(96, x));
    const cy = svgMode ? groundY(cx) : Math.max(5, Math.min(32, y));
    w.walkTo(cx, cy, () => arriveCheck(cx));
  };
  const onFloor = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    go(((e.clientX - r.left) / r.width) * 100, ((r.bottom - e.clientY) / r.height) * 100);
  };
  const nearPlace = places.find((p) => p.id === near);
  return (
    <div
      ref={boxRef}
      onPointerDown={onFloor}
      className="relative w-full cursor-pointer select-none overflow-hidden rounded-[22px] border-[1.5px] border-[#CDB59A] touch-manipulation"
      style={{ aspectRatio: svgMode ? `${SCENE_W} / ${SCENE_H}` : "16 / 9" }}
    >
      {svgMode ? (
        <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <SceneBackdrop stops={places.map((p) => ({ type: p.id }))} xs={places.map((p) => p.x * 10)} />
          {places.map((p) => (
            <Landmark key={p.id} type={p.id} x={p.x * 10} lit={(placeStars[p.id] || 0) > 0 || near === p.id} />
          ))}
        </svg>
      ) : (
        <img src={sc.image} alt={sc.titleEn} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      )}
      {/* biển tên các công trình – bấm để đi tới */}
      {places.map((p) => (
        <button
          key={p.id}
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            go(p.x, svgMode ? groundY(p.x) : 12);
          }}
          className="absolute z-20 -translate-x-1/2 rounded-full border border-[#D9C4A8] bg-[#FFFDF7]/95 px-2 py-0.5 text-[11px] font-black shadow md:text-sm"
          style={{ left: `${p.x}%`, top: svgMode ? "4%" : "6%" }}
        >
          {p.emoji} {p.name} {(placeStars[p.id] || 0) > 0 ? "⭐".repeat(placeStars[p.id]) : ""}
        </button>
      ))}
      {/* nhân vật */}
      <div
        className="pointer-events-none absolute z-10"
        style={{
          left: `${w.pos.x}%`,
          bottom: `${w.pos.y}%`,
          width: svgMode ? "5.2%" : "8%",
          transform: "translateX(-50%)",
          transition: `left ${w.dur}ms linear, bottom ${w.dur}ms linear`,
        }}
      >
        <AvatarFigure walking={w.walking} facing={w.facing} className="w-full drop-shadow-[0_3px_0_rgba(74,53,37,.3)]" a={avatar} />
        {nearPlace && !w.walking && (
          <div className="wh-wow absolute bottom-[104%] left-1/2 whitespace-nowrap rounded-2xl border border-[#D9C4A8] bg-[#FFF4DE] px-3 py-1 font-title text-lg font-extrabold shadow">
            ✨ Wow!
          </div>
        )}
      </div>
      {nearPlace && !w.walking && (
        <div className="wh-pop absolute z-30 -translate-x-1/2" style={{ left: `${w.pos.x > 75 ? w.pos.x - 13 : w.pos.x + 13}%`, bottom: `${w.pos.y + (svgMode ? 8 : 10)}%` }}>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              sfx("page");
              onEnter(nearPlace.id);
            }}
            className="sketch-sm wh-pulse rounded-full border-[1.5px] border-[#CDB59A] bg-[#4A3525] px-4 py-2 font-title text-lg font-extrabold text-white"
          >
            🚪 <T en="Come in" vi="Vào trong" />
          </button>
          <div className="mt-1 text-center text-xs font-black text-[#4A3525] [text-shadow:0_1px_0_#fff]"><TU en={nearPlace.name} vi={nearPlace.vi} /></div>
        </div>
      )}
      {!moved && (
        <div className="wh-pulse pointer-events-none absolute left-1/2 top-[40%] z-20 -translate-x-1/2 rounded-full border border-[#D9C4A8] bg-[#FFFDF7]/95 px-3 py-1 text-sm font-black">
          👆 <TU en="Tap the road to walk · get close to a building to go in" vi="Chạm vào đường để đi · tới gần công trình để vào trong" />
        </div>
      )}
    </div>
  );
}

/** Bên trong công trình: 3 câu hỏi bốc ngẫu nhiên rồi [🚶 Go outside] */
function PlaceInterior({ placeId, onExit }) {
  const pl = PLACE_QUESTS[placeId];
  const avatar = useContext(AvatarCtx);
  const imgOk = useImgOk(pl.interior);
  const qs = useMemo(() => shuffle(pl.questions).slice(0, 3).map((q) => ({ ...q, opts: shuffle(q.options) })), [pl]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  const w = useWalker({ x: 18, y: 8 });
  const boxRef = useRef(null);
  useEffect(() => {
    Ambient.setScene(pl.zone === "street" ? "room" : pl.zone);
    const t = setTimeout(() => speak(pl.greet, { rate: 0.85 }), 400);
    w.walkTo(30, 8);
    return () => {
      clearTimeout(t);
      stopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);
  const q = qs[i];
  const choose = (o) => {
    if (picked) return;
    setPicked(o);
    const ok = o === q.answer;
    sfx(ok ? "good" : "bad");
    if (ok) setRight((r) => r + 1);
  };
  const next = () => {
    if (i + 1 >= qs.length) {
      setDone(true);
      sfx("win");
      return;
    }
    setI(i + 1);
    setPicked(null);
  };
  const stars = right >= 3 ? 3 : right === 2 ? 2 : right === 1 ? 1 : 0;
  return (
    <div className="space-y-2">
      <div
        ref={boxRef}
        onPointerDown={(e) => {
          const r = boxRef.current.getBoundingClientRect();
          w.walkTo(Math.max(5, Math.min(95, ((e.clientX - r.left) / r.width) * 100)), Math.max(3, Math.min(22, ((r.bottom - e.clientY) / r.height) * 100)));
        }}
        className="relative w-full cursor-pointer select-none overflow-hidden rounded-[22px] border-[1.5px] border-[#CDB59A]"
        style={{ aspectRatio: "16 / 6" }}
      >
        {imgOk ? (
          <img src={pl.interior} alt={pl.name} draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-[#FFF4DE] to-[#F5E6D3]">
            <div className="absolute inset-x-0 bottom-0 h-[28%] border-t-[3px] border-[#4A3525] bg-[#E3C9A6]" />
            <div className="absolute left-1/2 top-[10%] -translate-x-1/2 text-[min(14vw,120px)] leading-none">{pl.emoji}</div>
          </div>
        )}
        <div className="absolute left-3 top-3 z-20 rounded-full border border-[#D9C4A8] bg-[#FFFDF7]/95 px-3 py-0.5 font-black">
          🚪 Inside the {pl.name} · <span className="text-[#8A6D52]">{pl.vi}</span>
        </div>
        <div
          className="pointer-events-none absolute z-10"
          style={{ left: `${w.pos.x}%`, bottom: `${w.pos.y}%`, width: "9%", transform: "translateX(-50%)", transition: `left ${w.dur}ms linear, bottom ${w.dur}ms linear` }}
        >
          <AvatarFigure walking={w.walking} facing={w.facing} className="w-full" a={avatar} />
        </div>
        <div className="absolute right-3 top-3 z-20 max-w-[45%] rounded-2xl border border-[#D9C4A8] bg-white/95 px-3 py-1 text-sm font-bold">
          💬 {pl.greet}
        </div>
      </div>
      <div className="sketch rounded-[24px] border-[1.5px] border-[#CDB59A] bg-[#FFFDF7] p-3 md:p-4">
        {!done ? (
          <>
            <div className="mb-1 flex items-center justify-between text-sm font-black text-[#8A6D52]">
              <span>
                <T en={`Mission in the ${pl.name}`} vi={`Nhiệm vụ trong ${pl.vi}`} />
              </span>
              <span>
                <TU en="Question" vi="Câu" /> {i + 1}/3 · <TU en={`Correct ${right}`} vi={`Đúng ${right}`} />
              </span>
            </div>
            <div className="font-title text-xl font-extrabold leading-snug md:text-2xl">{picked ? q.q.replace(/_{3,}/, `【${q.answer}】`) : q.q}</div>
            <SubLine text={q.qVi} />
            <div className="mt-2">
              <Btn small tone="blue" onClick={() => speak(picked ? q.q.replace(/_{3,}/, q.answer) : q.q.replace(/_{3,}/, "blank"))}>
                🔊 <TU en="Listen" vi="Nghe câu" />
              </Btn>
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {q.opts.map((o) => (
                <button
                  key={o}
                  type="button"
                  disabled={!!picked}
                  onClick={() => choose(o)}
                  className={`min-h-[50px] rounded-2xl border-[1.5px] px-3 text-left text-lg font-extrabold ${
                    picked && o === q.answer ? "border-[#2E8A57] bg-[#DDF2E3]" : picked === o ? "border-[#C0392B] bg-[#FCE1E0]" : picked ? "border-[#D8C3A8] opacity-60" : "border-[#D9C4A8] bg-white hover:bg-[#F5E6D3]"
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
            {picked && (
              <>
                <ReviewBox picked={picked} answer={q.answer} explanation={q.explanation} />
                <div className="mt-2 flex justify-end">
                  <Btn tone="brown" onClick={next}>
                    {i + 1 >= qs.length ? <T en="See results ▶" vi="Xem kết quả" /> : <T en="Next ▶" vi="Câu tiếp" />}
                  </Btn>
                </div>
              </>
            )}
          </>
        ) : (
          <div className="text-center">
            <div className="font-title text-2xl font-extrabold"><TU en={`Mission complete in the ${pl.name}!`} vi={`Hoàn thành nhiệm vụ trong ${pl.vi}!`} /></div>
            <div className="my-2 flex justify-center">
              <Stars n={stars} size={30} />
            </div>
            <div className="font-bold">
              <TU en={`${right}/3 correct · +${right * 5} coins`} vi={`Đúng ${right}/3 câu · +${right * 5} xu`} />
            </div>
            <Btn tone="brown" className="mt-3" onClick={() => onExit({ stars, coins: right * 5 })}>
              🚶 <T en="Go outside" vi="Ra ngoài" />
            </Btn>
          </div>
        )}
        {!done && (
          <div className="mt-2 text-left">
            <button type="button" onClick={() => onExit(null)} className="text-sm font-black underline decoration-dotted">
              🚶 <T en="Go outside" vi="bỏ qua" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function WalkWorld({ placeStars, onReward, onClose, onHandbook }) {
  const { t: tr } = useLang();
  const [sceneId, setSceneId] = useState("street");
  const [inside, setInside] = useState(null);
  const [startX, setStartX] = useState(8);
  const sc = WALK_SCENES[sceneId];
  return (
    <div className="mx-auto max-w-6xl px-2 pb-8 pt-2">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Btn small tone="wood" onClick={onClose}>
          ⬅ <TU en="Back to room" vi="Về phòng" />
        </Btn>
        {!inside &&
          Object.values(WALK_SCENES).map((s) => (
            <Btn
              key={s.id}
              small
              tone={sceneId === s.id ? "selected" : "cream"}
              onClick={() => {
                setSceneId(s.id);
                setStartX(8);
              }}
            >
              {s.id === "street" ? <>🏙️ <T en="Unit 4 street" vi="Phố Unit 4" /></> : <>🏞️ <T en="Unit 5 wonders" vi="Kỳ quan Unit 5" /></>}
            </Btn>
          ))}
        <Btn small tone="gold" className="ml-auto" onClick={onHandbook}>
          {tr("handbook")}
        </Btn>
      </div>
      {inside ? (
        <PlaceInterior
          placeId={inside}
          onExit={(res) => {
            if (res) onReward(inside, res);
            setStartX(PLACE_QUESTS[inside].x);
            setInside(null);
            sfx("step");
          }}
        />
      ) : (
        <>
          <div className="mb-2 font-title text-xl font-extrabold"><TU en={sc.titleEn} vi={sc.title} /></div>
          <WalkScene key={`${sceneId}-${startX}`} sceneId={sceneId} startX={startX} placeStars={placeStars} onEnter={setInside} />
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   10. LUYỆN NÓI: SpeakPractice – nghe mẫu, micro, chữ trực tiếp, tô xanh/đỏ,
       phân tích lỗi cụ thể theo âm cuối + pronunciationTip, nghe lại giọng bạn
   --------------------------------------------------------------------------- */
function SpeakPractice({ target, speakText, onScore, label, compact = false, vi, tip, capsule }) {
  const mic = useSpeechRecorder();
  const capCtx = useContext(CapsuleCtx);
  const { canUseDemoButton } = useDemoAccess();
  const { t: tr, L, en, vi: showVi } = useLang();
  const coach = useContext(CoachCtx);
  const [result, setResult] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const audioRef = useRef(null);
  const tts = speakText || target;

  useEffect(() => {
    setResult(null);
    setAttempts(0);
    mic.setAudioUrl(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const gradeRef = useRef(null);
  useEffect(() => {
    if (!canUseDemoButton) return;
    const f = () => gradeRef.current && gradeRef.current(tts, true);
    DemoSkip.speakers.add(f);
    return () => DemoSkip.speakers.delete(f);
  }, [canUseDemoButton, tts]);

  const grade = (said, demo = false, segs = null, blob = null) => {
    if (demo && !canUseDemoButton) return;
    const heardNothing = !demo && !String(said || "").trim();
    const r = heardNothing
      ? { score: 0, words: tts.split(/\s+/).map((text) => ({ text, level: null })), said: "", demo, nohear: true }
      : { ...analyzeSpeech(tts, said, tip, demo ? [{ text: said, conf: 1 }] : segs, en), said, demo };
    // Hộp thời gian giọng nói: cất bản ghi thật (không lưu lượt Demo)
    if (capsule && !demo && blob && r.score > 0 && capCtx) capCtx.save({ label: capsule, score: r.score, blob });
    setResult(r);
    setAttempts((a) => a + 1);
    sfx(r.score >= 0.7 ? "good" : "bad");
    coach.log &&
      coach.log({
        type: "speech",
        target: tts,
        said,
        score: r.score,
        bad: r.words.filter((w) => w.level === "bad" || w.level === "weak").map((w) => w.text.replace(/[^A-Za-z'’ -]/g, "")).filter(Boolean),
        red: r.words.filter((w) => w.level === "bad").map((w) => w.text.replace(/[^A-Za-z'’ -]/g, "")).filter(Boolean),
      });
    onScore && onScore(r.score, said);
  };
  gradeRef.current = grade;
  useEffect(() => {
    if (!canUseDemoButton && result?.demo) setResult(null);
  }, [canUseDemoButton, result]);

  const toggleMic = () => {
    if (mic.listening) {
      mic.stop();
      return;
    }
    setResult(null);
    mic.start({ continuous: false, onDone: ({ text, segs, blob }) => grade(text, false, segs, blob) });
  };

  return (
    <div className={`rounded-[22px] border border-dashed border-[#D9C4A8] bg-[#FFFBF2] ${compact ? "p-3" : "p-4"}`}>
      <div className="mb-1 text-xs font-black uppercase tracking-wide text-[#9A7B5E]">{label || tr("readAloud")}</div>
      <div className={`font-title font-extrabold leading-snug ${compact ? "text-xl" : "text-2xl"}`}>
        {result
          ? result.words.map((w, i) =>
              w.level == null ? (
                <span key={i}>{w.text} </span>
              ) : w.level === "good" ? (
                <span key={i} className="text-[#2E8A57]">
                  {w.text}{" "}
                </span>
              ) : (
                <button
                  key={i}
                  type="button"
                  onClick={() => speak(w.text.replace(/[^A-Za-z'’ -]/g, ""), { rate: 0.7 })}
                  title="0.7x"
                  className={`mr-1 rounded-lg px-1 underline decoration-wavy underline-offset-4 ${w.level === "weak" ? "bg-[#FDEBD0] text-[#D9822B]" : "bg-[#FCE1E0] text-[#C0392B]"}`}
                >
                  {w.text}
                </button>
              )
            )
          : target}
      </div>
      {vi && showVi && <div className="mt-1 text-sm font-bold text-[#8A6D52]">{vi}</div>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Btn small tone="blue" onClick={() => speak(tts, { rate: 0.85 })}>
          🔊 <T en="Listen" vi="Nghe mẫu" />
        </Btn>
        <Btn small tone="blue" onClick={() => speak(tts, { rate: 0.6 })}>
          🐢 <T en="Slow" vi="Nghe chậm" />
        </Btn>
        <button
          type="button"
          data-tour="mic-btn"
          onClick={toggleMic}
          className={`sketch-sm inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#D9C4A8] px-5 text-base font-black transition active:translate-y-[2px] ${
            mic.listening ? "wh-pulse bg-[#E86A92] text-white" : "bg-[#FBD3DF] text-[#7A2A44] hover:bg-[#F8C2D3]"
          }`}
        >
          {mic.listening ? (mic.ready ? <>⏹ <T en="Listening… tap to stop" vi="Đang nghe – bấm để dừng" /></> : <>⏳ <T en="Getting ready…" vi="Chuẩn bị…" /></>) : <>🎤 <T en="Tap & speak" vi="Bấm và nói" /></>}
        </button>
        {mic.listening && (
          <span className="flex items-center gap-1.5" title="Mic level">
            <span className="h-2.5 w-24 overflow-hidden rounded-full bg-[#EFE3D3]">
              <span className="block h-full rounded-full bg-[#3E9E6B] transition-[width] duration-75" style={{ width: `${Math.round(mic.level * 100)}%` }} />
            </span>
          </span>
        )}
        <Btn small tone="green" disabled={!mic.audioUrl || mic.listening} onClick={() => playRecording(mic.audioUrl, audioRef)}>
          ▶ <T en="Play my voice" vi="Nghe lại giọng bạn" />
        </Btn>
        {canUseDemoButton && (
          <>
            <Btn small tone="gold" onClick={() => grade(tts, true)} title={L("Dùng để trình diễn khi không có micro", "For demos without a microphone")}>
              ✨ <T en="Mock Perfect" vi="Giả lập nói chuẩn" />
            </Btn>
            <Btn small tone="cream" onClick={() => grade(mockErrorText(tts), true)} title={L("Mẫu ~70% kèm 2 từ đọc sai", "About 70% with 2 mispronounced words")}>
              <T en="Mock Errors" vi="Giả lập có lỗi" />
            </Btn>
          </>
        )}
      </div>
      <BrowserNotice />
      {mic.audioUrl && <audio ref={audioRef} src={mic.audioUrl} className="hidden" />}

      {(mic.listening || mic.live) && (
        <div className="mt-3 rounded-xl border-2 border-[#E5D3BC] bg-white px-3 py-2 text-[15px] font-bold">
          <span className="text-[#9A7B5E]">{tr("youSay")}</span>
          {mic.live || <span className="italic text-[#B9A38B]">…</span>}
        </div>
      )}
      {(mic.error || mic.errCode) && (
        <div className="mt-2 rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">
          {mic.error ? (showVi ? mic.error : MIC_ERR_EN[mic.error] || "Microphone problem – please use Chrome or Edge and allow the microphone.") : null}
          {mic.errCode && <span className="ml-1 font-mono text-xs opacity-80">[{showVi ? "Lỗi" : "Error"}: {mic.errCode}]</span>}
        </div>
      )}
      <MicDiag mic={mic} />

      {result && (
        <div className="wh-pop mt-3 rounded-xl border border-[#D9C4A8] bg-white p-3">
          {result.nohear ? (
            <CoachLine teacher={coach.teacher || "susu"} text={L("Chưa nghe rõ tiếng bạn — kiểm tra micro rồi thử lại nhé!", "I couldn't hear you yet — check your mic and try again!")} />
          ) : (
            <CoachLine teacher={coach.teacher || "susu"} good={result.score >= 0.85} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-black">
              {tr("accuracy")} <span style={{ color: result.score >= 0.7 ? C.green : result.score >= 0.4 ? "#C98A10" : C.red }}>{Math.round(result.score * 100)}%</span>
              {result.demo && <span className="ml-2 rounded-full bg-[#FBE3A8] px-2 py-0.5 text-xs">Demo</span>}
            </div>
            <Stars n={scoreToStars(result.score)} size={18} />
          </div>
          {!result.demo && <div className="mt-1 text-sm font-bold text-[#8A6D52]">{tr("heard")} “{result.said || "…"}”</div>}
          <div className="mt-1 font-black">{result.lead}</div>
          {result.praise && <div className="mt-1 rounded-lg bg-[#DDF2E3] px-2 py-1 font-bold text-[#24553A]">{result.praise}</div>}
          {result.issues?.length > 0 && (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px] font-bold">
              {result.issues.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
          {result.words.some((w) => w.level === "bad" || w.level === "weak") && <div className="mt-1 text-xs font-bold text-[#9A7B5E]">{tr("legend")}</div>}
          {attempts > 0 && <div className="mt-1 text-xs font-bold text-[#9A7B5E]">{tr("attempts", { n: attempts })}</div>}
        </div>
      )}
    </div>
  );
}

/* Giải thích tiếng Anh tự động cho chế độ EN (100% tiếng Anh) */
const RULE_EN = [
  [/^mustn'?t\b|^must not\b/i, "“mustn't” + base verb means something is NOT allowed – a rule you have to obey."],
  [/^must\b/i, "“must” + base verb means something is necessary or a rule. It never takes -s or “to”."],
  [/^a few$/i, "“a few” goes with plural countable nouns in positive sentences: a small number (enough)."],
  [/^a little$/i, "“a little” goes with uncountable nouns in positive sentences: a small amount (enough)."],
  [/^many$/i, "“many” goes with plural countable nouns, mostly in negatives and questions (How many…?)."],
  [/^much$/i, "“much” goes with uncountable nouns, mostly in negatives and questions (How much…?)."],
  [/^some$/i, "“some” is used in positive sentences, offers and suggestions, with both countable and uncountable nouns."],
  [/^any$/i, "“any” is used in negative sentences and questions, with both countable and uncountable nouns."],
  [/^let'?s\b/i, "Let's + base verb is a friendly way to make a suggestion."],
  [/^how about\b/i, "How about + V-ing…? is a way to make a suggestion."],
  [/^shall we\b/i, "Shall we + base verb…? is a polite way to make a suggestion."],
  [/^why don'?t we\b/i, "Why don't we + base verb…? is a way to make a suggestion."],
  [/^(great idea|sounds good|ok|yes)/i, "This is a natural way to agree with a suggestion."],
  [/^(sorry|i don'?t think|i'?d love to)/i, "This is a polite way to say no to a suggestion."],
  [/^\/t\/$/, "/t/ is voiceless: your tongue taps behind your top teeth and your throat does NOT buzz."],
  [/^\/d\/$/, "/d/ is voiced: same tongue position as /t/, but your throat buzzes."],
  [/^more \w+$|^\w+er$/i, "Use the comparative (adjective + -er, or more + long adjective) to compare two things."],
];
function explainEn(answer, picked) {
  const a = String(answer || "").trim();
  const rule = RULE_EN.find(([re]) => re.test(a));
  const voc = HANDBOOK.vocab.find((v) => v.word.toLowerCase() === a.toLowerCase());
  const head = picked && picked !== answer ? `The correct answer is “${a}”, not “${picked}”. ` : `“${a}” is correct! `;
  if (rule) return head + rule[1];
  if (voc) return `${head}“${voc.word}” ${voc.ipa} – ${voc.def}. Example: ${voc.example}`;
  return head + "Read the full sentence aloud to remember it.";
}

/* Bảng "Xem lại nhé!": Em chọn vs Đáp án đúng + Giải thích chi tiết */
function ReviewBox({ picked, answer, explanation: explanationVi, explanationEn }) {
  const ok = picked === answer;
  const { t, vi, L } = useLang();
  const explanation = vi ? explanationVi : explanationEn || explainEn(answer, picked);
  const coach = useContext(CoachCtx);
  return (
    <div className="wh-pop mt-3 rounded-[20px] border border-[#D9C4A8] bg-[#FFFDF7] p-3">
      {coach.teacher && <CoachLine teacher={coach.teacher} good={ok} text={ok ? L("Chính xác! Bạn chọn đúng rồi.", "Correct! Good choice.") : L("Chưa đúng rồi. Bạn đọc phần giải thích bên dưới nhé.", "Not quite. Read the explanation below.")} />}
      <div className="mb-2 font-title text-lg font-extrabold">{ok ? t("reviewOk") : t("reviewBad")}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className={`rounded-xl border-2 p-2.5 ${ok ? "border-[#2E8A57] bg-[#DDF2E3]" : "border-[#C0392B] bg-[#FCE1E0]"}`}>
          <div className="text-xs font-black uppercase text-[#8A6D52]">{t("yourAnswer")}</div>
          <div className="font-title text-xl font-extrabold">{picked}</div>
        </div>
        <div className="rounded-xl border-2 border-[#2E8A57] bg-[#DDF2E3] p-2.5">
          <div className="text-xs font-black uppercase text-[#8A6D52]">{t("rightAnswer")}</div>
          <div className="font-title text-xl font-extrabold text-[#24553A]">{answer}</div>
        </div>
      </div>
      {explanation && (
        <div className="mt-2 rounded-xl border-2 border-dashed border-[#4F7CC9] bg-[#E3ECFA] p-2.5 text-[15px] font-bold">
          <span className="font-black text-[#24406E]">{t("explain")}</span>
          {explanation}
        </div>
      )}
    </div>
  );
}

/* Trắc nghiệm + luyện nói: chọn 1 lần → bảng Xem lại → đọc to cả câu đúng → Tiếp tục ▶ */
function McqSpeak({ prompt, promptVi, options, answer, explanation, sentence, tip, onDone, listen, header }) {
  const [picked, setPicked] = useState(null);
  const [best, setBest] = useState(null);
  const [tries, setTries] = useState(0);
  const opts = useMemo(() => shuffle(options), [options]);
  useEffect(() => {
    setPicked(null);
    setBest(null);
  }, [prompt]);

  const { t } = useLang();
  const coach = useContext(CoachCtx);
  const choose = (o) => {
    if (picked) return;
    setPicked(o);
    sfx(o === answer ? "good" : "bad");
    coach.log && coach.log({ type: "choice", q: prompt, picked: o, answer, ok: o === answer });
  };
  const right = picked === answer;
  const { canUseDemoButton } = useDemoAccess();
  const chooseRef = useRef(choose);
  chooseRef.current = choose;
  useEffect(() => {
    if (!canUseDemoButton) return;
    const f = () => chooseRef.current(answer);
    DemoSkip.speakers.add(f);
    return () => DemoSkip.speakers.delete(f);
  }, [canUseDemoButton, answer]);

  return (
    <div className="space-y-3">
      {header}
      <div className="rounded-[22px] border border-[#D9C4A8] bg-white p-4">
        <div className="font-title text-lg font-extrabold leading-snug sm:text-xl md:text-2xl">{picked ? prompt.replace(/_{3,}/, `【${answer}】`) : prompt}</div>
        {promptVi && <SubLine text={promptVi} />}
        {listen && (
          <div className="mt-2">
            <Btn small tone="blue" onClick={() => speak(listen)}>
              {t("listenSentence")}
            </Btn>
          </div>
        )}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {opts.map((o) => {
            const isPicked = picked === o;
            const isAnswer = picked && o === answer;
            return (
              <button
                key={o}
                type="button"
                disabled={!!picked}
                onClick={() => choose(o)}
                className={`min-h-[46px] rounded-xl border-[1.5px] px-4 text-left text-base font-extrabold transition sm:min-h-[52px] sm:text-lg ${
                  isAnswer ? "border-[#2E8A57] bg-[#DDF2E3]" : isPicked ? "border-[#C0392B] bg-[#FCE1E0]" : picked ? "border-[#D8C3A8] bg-[#FFFDF7] opacity-60" : "border-[#D9C4A8] bg-[#FFFDF7] hover:bg-[#F5E6D3]"
                }`}
              >
                {o}
              </button>
            );
          })}
        </div>
        {picked && <ReviewBox picked={picked} answer={answer} explanation={explanation} />}
      </div>
      {picked && (
        <>
          <SpeakPractice target={sentence} tip={tip} label={t("readFull")} onScore={(sc) => {
            setBest((b) => Math.max(b ?? 0, sc));
            setTries((x) => x + 1);
          }} />
          <div className="flex justify-end">
            <SpeakNext best={best} tries={tries} onClick={() => onDone((right ? 1 : 0) * 0.5 + (best ?? 0) * 0.5)} />
          </div>
        </>
      )}
    </div>
  );
}

/* Nút Tiếp tục sau phần nói: chỉ mở khi đọc đạt ≥ 50%, hoặc đã thử 3 lần (tránh kẹt bài khi micro lỗi) */
const SPEAK_PASS = 0.5;
const SPEAK_MAX_TRIES = 3;
/* Thanh mức âm lượng khi đang nghe + mã chẩn đoán nhỏ (để giáo viên chụp gửi khi micro lỗi) */
/* THẺ "TỔNG HỢP LỖI & KHẮC PHỤC NHANH" sau mỗi Level: tối đa 3 từ đỏ/cam, Nghe chậm 0.7x + Đọc lại (≥ 75% = Đã sửa!).
   Không tốn năng lượng, không gọi thêm API. */
const PRON_TIPS = [
  { vi: "Đọc rõ âm cuối /t/ trong “visit”, “must”: chạm lưỡi sau răng trên rồi bật hơi nhẹ.", en: "Finish /t/ in “visit” and “must”: touch the tongue behind your top teeth and release a little air." },
  { vi: "Âm /d/ trong “island”, “wonderful” rung cổ họng – đặt tay lên cổ để cảm nhận.", en: "/d/ in “island” and “wonderful” is voiced – feel your throat buzz." },
  { vi: "Nối âm cho mượt: “must_ eat”, “sit_ in” – đọc liền như một từ.", en: "Link sounds smoothly: “must_eat”, “sit_in” – say them like one word." },
];
function QuickFixWord({ f }) {
  const { L } = useLang();
  const { canUseDemoButton } = useDemoAccess();
  const mic = useSpeechRecorder();
  const [score, setScore] = useState(null);
  const fixed = score != null && score >= 0.75;
  const grade = (said) => setScore(analyzeSpeech(f.word, said, null, [{ text: said, conf: 1 }]).score);
  return (
    <div className={`rounded-xl border p-2 text-left ${fixed ? "border-[#9ED3B0] bg-[#E8F6EC]" : f.red ? "border-[#F0B8B4] bg-[#FDF0EF]" : "border-[#F2D2A0] bg-[#FFF6E6]"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`font-title text-lg font-extrabold ${fixed ? "text-[#2E8A57]" : f.red ? "text-[#C0392B]" : "text-[#C27A12]"}`}>{f.word}</span>
        {fixed && <span className="rounded-full bg-[#2E8A57] px-2 text-xs font-black text-white">✓ {L("Đã sửa!", "Fixed!")}</span>}
        {score != null && !fixed && <span className="text-xs font-black text-[#8A6D52]">{Math.round(score * 100)}%</span>}
        <span className="ml-auto flex flex-wrap gap-1.5">
          <Btn small tone="blue" onClick={() => speak(f.word, { rate: 0.7 })}>🐢 {L("Nghe chậm (0.7x)", "Slow (0.7x)")}</Btn>
          <Btn small tone={mic.listening ? "pink" : "cream"} onClick={() => (mic.listening ? mic.stop() : mic.start({ continuous: false, onDone: ({ text }) => grade(text) }))}>
            🎤 {mic.listening ? (mic.ready ? L("Đang nghe…", "Listening…") : L("Chuẩn bị…", "Getting ready…")) : L("Đọc lại", "Say it again")}
          </Btn>
          {canUseDemoButton && !fixed && <Btn small tone="gold" onClick={() => grade(f.word)}>✨</Btn>}
        </span>
      </div>
      {f.ctx && <div className="mt-1 text-xs font-bold text-[#6B5442]">“{f.ctx}”</div>}
    </div>
  );
}
function QuickFix({ level, fixes }) {
  const { L } = useLang();
  const teacher = LEVEL_TEACHER[level] || "susu";
  if (!fixes.length) {
    const tip = PRON_TIPS[(level || 1) % PRON_TIPS.length];
    return (
      <div className="mt-3 text-left">
        <TeacherSay small teacher={teacher}>
          {L("Tuyệt vời! Level này bạn không đọc sai từ nào.", "Brilliant! You didn't mispronounce any word in this level.")} <span className="font-bold text-[#8A6D52]">{L(`Mẹo: ${tip.vi}`, `Tip: ${tip.en}`)}</span>
        </TeacherSay>
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-2xl border border-[#E3D2BC] bg-[#FFFDF7] p-3 text-left">
      <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">{L("Tổng hợp lỗi & Khắc phục nhanh", "Mistakes & Quick fix")}</div>
      <div className="mb-2 text-xs font-bold text-[#8A6D52]">{L("Nghe chậm rồi đọc lại khoảng 30 giây. Đạt 75% là sửa xong. Không tốn năng lượng.", "Listen slowly, then say it again (about 30 seconds). 75% fixes it. Uses no energy.")}</div>
      <div className="space-y-2">
        {fixes.map((f) => (
          <QuickFixWord key={f.word} f={f} />
        ))}
      </div>
    </div>
  );
}

/* Trình phát bài nói mẫu Level 6: ưu tiên file thu sẵn (mp3 → m4a), nếu không có thì đọc từng câu bằng giọng trình duyệt.
   Tạm dừng giữ nguyên câu đang đọc; Tiếp tục đọc tiếp từ câu đó. Không tự phát khi mở màn. */
const MODEL_AUDIO = ["/audio/unit5_l6_model.mp3", "/audio/unit5_l6_model.m4a"];
function ModelTalkPlayer({ text, active = true, onClose }) {
  const { L } = useLang();
  const sentences = useMemo(() => text.split(/(?<=[.!?])\s+/).filter(Boolean), [text]);
  const words = useMemo(() => sentences.map((x) => x.split(/\s+/).length), [sentences]);
  const totalWords = words.reduce((a, b) => a + b, 0);
  const [srcIdx, setSrcIdx] = useState(0); // file đang thử; >= MODEL_AUDIO.length = dùng giọng trình duyệt
  const useFile = srcIdx < MODEL_AUDIO.length;
  const aRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const playingRef = useRef(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const fmt = (x) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  const secsPerWord = 1 / (2.5 * rate);
  const ttsTime = words.slice(0, idx).reduce((a, b) => a + b, 0) * secsPerWord;
  const ttsDur = totalWords * secsPerWord;

  const sayFrom = (k) => {
    if (k >= sentences.length) {
      playingRef.current = false;
      setPlaying(false);
      idxRef.current = 0;
      setIdx(0);
      return;
    }
    idxRef.current = k;
    setIdx(k);
    speakVoice(sentences[k], { mul: rate, onend: () => playingRef.current && sayFrom(k + 1) });
  };
  const play = (from) => {
    playingRef.current = true;
    setPlaying(true);
    if (useFile) {
      const a = aRef.current;
      if (!a) return;
      if (from != null) a.currentTime = from;
      a.playbackRate = rate;
      a.play().catch(() => setSrcIdx(MODEL_AUDIO.length));
    } else {
      stopVoice();
      setTimeout(() => sayFrom(from != null ? from : idxRef.current), 60);
    }
  };
  const pause = () => {
    playingRef.current = false;
    setPlaying(false);
    if (useFile) aRef.current && aRef.current.pause();
    else stopVoice();
  };
  const stop = () => {
    pause();
    if (useFile && aRef.current) aRef.current.currentTime = 0;
    idxRef.current = 0;
    setIdx(0);
    setT(0);
  };
  useEffect(() => {
    if (!active) pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => () => {
    playingRef.current = false;
    stopVoice();
    aRef.current && aRef.current.pause();
  }, []);
  useEffect(() => {
    if (useFile && aRef.current) aRef.current.playbackRate = rate;
  }, [rate, useFile]);

  const seek = (v) => {
    if (useFile) {
      if (aRef.current) aRef.current.currentTime = v;
      setT(v);
    } else {
      idxRef.current = v;
      setIdx(v);
      if (playingRef.current) play(v);
    }
  };
  const btn = "inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-xl border border-[#D9C4A8] bg-white px-3 text-sm font-black text-[#4A3525] hover:bg-[#FBF3E6]";
  return (
    <div className="mt-3 rounded-2xl border border-[#BFD7EA] bg-[#F3F9FE] p-3 pb-4">
      {useFile && (
        <audio
          ref={aRef}
          src={MODEL_AUDIO[srcIdx]}
          preload="metadata"
          onError={() => setSrcIdx((k) => k + 1)}
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onEnded={() => {
            playingRef.current = false;
            setPlaying(false);
          }}
          className="hidden"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto text-xs font-black uppercase tracking-wide text-[#3C6E91]">🎧 {L("Bài nói mẫu", "Model talk")}</div>
        <button type="button" className={btn} onClick={() => (playing ? pause() : play())}>
          {playing ? <>⏸ {L("Tạm dừng", "Pause")}</> : <>▶ {L(idx > 0 || t > 0 ? "Tiếp tục" : "Phát", idx > 0 || t > 0 ? "Resume" : "Play")}</>}
        </button>
        <button type="button" className={btn} onClick={() => { stop(); setTimeout(() => play(0), 80); }}>
          ↺ {L("Nghe lại từ đầu", "Replay")}
        </button>
        <button type="button" className={btn} onClick={stop}>
          ⏹ {L("Dừng", "Stop")}
        </button>
        <div className="inline-flex overflow-hidden rounded-xl border border-[#D9C4A8] bg-white text-sm font-black">
          {[0.75, 1].map((r) => (
            <button key={r} type="button" onClick={() => setRate(r)} className={`min-h-[40px] px-3 ${rate === r ? "bg-[#DCEBF7] text-[#24506F]" : "text-[#8A6D52]"}`}>
              {r === 1 ? "1.0x" : "0.75x"}
            </button>
          ))}
        </div>
        {onClose && (
          <button type="button" className={btn} onClick={() => { pause(); onClose(); }} aria-label={L("Đóng", "Close")}>
            ×
          </button>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input
          type="range"
          min={0}
          max={useFile ? Math.max(1, dur) : sentences.length - 1}
          step={useFile ? 0.1 : 1}
          value={useFile ? t : idx}
          onChange={(e) => seek(Number(e.target.value))}
          className="h-2 flex-1 accent-[#3C6E91]"
          style={{ touchAction: "manipulation" }}
        />
        <span className="w-[86px] text-right text-xs font-bold tabular-nums text-[#3C6E91]">
          {useFile ? `${fmt(t)} / ${fmt(dur)}` : `${fmt(ttsTime)} / ${fmt(ttsDur)}`}
        </span>
      </div>
      {!useFile && (
        <div className="mt-2 max-h-40 overflow-auto rounded-xl bg-white p-2 text-sm font-bold leading-relaxed">
          {sentences.map((x, k) => (
            <button
              key={k}
              type="button"
              onClick={() => play(k)}
              className={`mr-1 rounded px-0.5 text-left ${k === idx && playing ? "bg-[#FFE9A8]" : "hover:bg-[#EEF5FB]"}`}
            >
              {x}
            </button>
          ))}
          <div className="mt-1 text-[11px] font-bold text-[#8A9BAA]">{L("Bấm vào một câu để nghe lại đúng câu đó.", "Tap a sentence to hear just that part.")}</div>
        </div>
      )}
    </div>
  );
}

/* THẺ TỰ NÓI (Level 3–5): chỉ có tình huống + từ khóa; câu mẫu chỉ hiện sau khi nói. Chấm bằng checklist trên transcript. */
function OpenSpeak({ pr, onDone, example }) {
  const mic = useSpeechRecorder();
  const { canUseDemoButton } = useDemoAccess();
  const { L } = useLang();
  const coach = useContext(CoachCtx);
  const audioRef = useRef(null);
  const [said, setSaid] = useState(null);
  const [demoRun, setDemoRun] = useState(false);
  const [showFrame, setShowFrame] = useState(false);
  const [best, setBest] = useState(null);
  const [tries, setTries] = useState(0);
  const [alts, setAlts] = useState([]);
  /* chấm trên phương án chính + các phương án thay thế; chuẩn hoá dấu nháy, dạng rút gọn; biến thể nghe nhầm "mustn't" */
  const evalFull = (txt, al = []) => pr.checks.map((c) => checkSpeech(c, [txt || "", ...al], pr.model));
  const evalChecks = (txt, al = []) => evalFull(txt, al).map((r) => r.ok);
  const full = said == null ? pr.checks.map(() => ({ ok: false, fuzzy: false })) : evalFull(said, alts);
  const met = full.map((r) => r.ok);
  const fuzzyHit = full.some((r) => r.fuzzy);
  const grade = (txt, demo = false, al = []) => {
    if (demo && !canUseDemoButton) return;
    setAlts(al);
    const r = evalChecks(txt, al);
    const sc = r.filter(Boolean).length / r.length;
    setSaid(txt || "");
    setDemoRun(demo);
    setBest((b) => Math.max(b ?? 0, sc));
    setTries((x) => x + 1);
    sfx(sc >= 0.75 ? "good" : "bad");
    coach.log && coach.log({ type: "speech", target: pr.model, said: txt, score: sc, bad: [], red: [] });
  };
  const gradeRef = useRef(grade);
  gradeRef.current = grade;
  useEffect(() => {
    if (!canUseDemoButton) return;
    const f = () => gradeRef.current(pr.model, true);
    DemoSkip.speakers.add(f);
    return () => DemoSkip.speakers.delete(f);
  }, [canUseDemoButton, pr.model]);
  useEffect(() => {
    if (!canUseDemoButton && demoRun) {
      setSaid(null);
      setDemoRun(false);
    }
  }, [canUseDemoButton, demoRun]);
  const toggleMic = () => {
    if (mic.listening) {
      mic.stop();
      return;
    }
    mic.start({ continuous: !!pr.long, onDone: ({ text, alts: al }) => grade(text, false, al || []) });
  };
  const nWords = said ? said.trim().split(/\s+/).filter(Boolean).length : 0;
  return (
    <div className="space-y-3">
      <div className="rounded-[22px] border border-dashed border-[#D9C4A8] bg-[#FFFBF2] p-4">
        {example && (
          <div className="mb-3 rounded-2xl border border-[#BFD7EA] bg-[#F3F9FE] p-3">
            <div className="text-xs font-black uppercase tracking-wide text-[#3C6E91]">👀 {L("Ví dụ mẫu – xem cách làm", "Example – how it works")}</div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {example.badges.map((b) => (
                <span key={b} className="rounded-full border border-[#BFD7EA] bg-white px-2.5 py-0.5 text-sm font-black">{b}</span>
              ))}
              <span className="font-black text-[#3C6E91]">→</span>
              <span className="font-bold">“{example.answer}”</span>
              <button type="button" onClick={() => speak(example.answer)} className="rounded-full border border-[#BFD7EA] bg-white px-2 text-xs font-black">🔊</button>
            </div>
            <div className="mt-1 text-xs font-bold leading-snug text-[#5C7A92]">{L(example.note.vi, example.note.en)}</div>
          </div>
        )}
        <div className="mb-1 text-xs font-black uppercase tracking-wide text-[#9A7B5E]">{L("Tự nói · không có đáp án sẵn", "Speak on your own · no answers shown")}</div>
        <div className="font-title text-xl font-extrabold leading-snug">📍 {L(pr.place.vi, pr.place.en)}</div>
        {pr.partner && (
          <div className="mt-2 inline-flex items-center gap-2 rounded-2xl border border-[#D9C4A8] bg-white px-3 py-1.5 font-bold">
            💬 “{pr.partner}”
            <button type="button" onClick={() => speak(pr.partner)} className="rounded-full px-1 text-sm" aria-label="Listen">🔊</button>
          </div>
        )}
        {pr.task && <div className="mt-2 font-bold text-[#5C4633]">{L(pr.task.vi, pr.task.en)}</div>}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {pr.badges.map((b) => (
            <span key={b} className="rounded-full border border-[#D9C4A8] bg-[#F5E6D3] px-2.5 py-0.5 text-sm font-black">{b}</span>
          ))}
        </div>
        <div className="mt-2">
          {showFrame ? (
            <span className="rounded-xl bg-[#FFF4DE] px-2 py-1 font-mono text-sm font-bold text-[#8A6D52]">{pr.frame}</span>
          ) : (
            <Btn small tone="cream" onClick={() => setShowFrame(true)}>💡 {L("Gợi ý khung", "Sentence frame")}</Btn>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-tour="mic-btn"
            onClick={toggleMic}
            className={`sketch-sm inline-flex min-h-[52px] items-center gap-2 rounded-full border border-[#D9C4A8] px-5 text-base font-black transition active:translate-y-[2px] ${mic.listening ? "wh-pulse bg-[#E86A92] text-white" : "bg-[#FBD3DF] text-[#7A2A44] hover:bg-[#F8C2D3]"}`}
          >
            {mic.listening ? (mic.ready ? <>⏹ <T en="Listening… tap to stop" vi="Đang nghe – bấm để dừng" /></> : <>⏳ <T en="Getting ready…" vi="Chuẩn bị…" /></>) : <>🎤 <T en="Tap & speak" vi="Bấm và nói" /></>}
          </button>
          {mic.listening && (
            <span className="h-2.5 w-24 overflow-hidden rounded-full bg-[#EFE3D3]">
              <span className="block h-full rounded-full bg-[#3E9E6B] transition-[width] duration-75" style={{ width: `${Math.round(mic.level * 100)}%` }} />
            </span>
          )}
          <Btn small tone="green" disabled={!mic.audioUrl || mic.listening} onClick={() => playRecording(mic.audioUrl, audioRef)}>
            ▶ <T en="Play my voice" vi="Nghe lại giọng bạn" />
          </Btn>
          {canUseDemoButton && (
            <>
              <Btn small tone="gold" onClick={() => grade(pr.model, true)}>✨ <T en="Mock Perfect" vi="Giả lập nói chuẩn" /></Btn>
              <Btn small tone="cream" onClick={() => grade(mockErrorText(pr.model).split(" ").slice(0, -2).join(" "), true)}><T en="Mock Errors" vi="Giả lập có lỗi" /></Btn>
            </>
          )}
        </div>
        <BrowserNotice />
        {mic.audioUrl && <audio ref={audioRef} src={mic.audioUrl} className="hidden" />}
        {(mic.listening || mic.live) && (
          <div className="mt-3 rounded-xl border-2 border-[#E5D3BC] bg-white px-3 py-2 text-[15px] font-bold">
            <span className="text-[#9A7B5E]">{L("Bạn đang nói: ", "You are saying: ")}</span>
            {mic.live || <span className="italic text-[#B9A38B]">…</span>}
          </div>
        )}
        {(mic.error || mic.errCode) && (
          <div className="mt-2 rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">
            {mic.error ? L(mic.error, MIC_ERR_EN[mic.error] || "Microphone problem – please use Chrome or Edge and allow the microphone.") : null}
            {mic.errCode && <span className="ml-1 font-mono text-xs opacity-80">[{L("Lỗi", "Error")}: {mic.errCode}]</span>}
          </div>
        )}
        <MicDiag mic={mic} />

        {/* Checklist tiêu chí: sáng xanh khi đạt */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {pr.checks.map((c, k) => (
            <span key={k} className={`rounded-full border px-2.5 py-1 text-sm font-black transition ${met[k] ? "border-[#2E8A57] bg-[#DDF2E3] text-[#24553A]" : "border-[#D9C4A8] bg-white text-[#9A8B7A]"}`}>
              {met[k] ? "✓" : "○"} {L(c.vi, c.en)}
            </span>
          ))}
          {pr.long && said != null && <span className="rounded-full border border-[#D9C4A8] bg-white px-2.5 py-1 text-sm font-black text-[#8A6D52]">{nWords} {L("từ", "words")}</span>}
        </div>

        {said != null && (
          <div className="wh-pop mt-3 space-y-2 rounded-xl border border-[#D9C4A8] bg-white p-3">
            <CoachLine
              teacher={coach.teacher || "bobo"}
              good={met.every(Boolean)}
              text={!said.trim() ? L("Chưa nghe rõ tiếng bạn — kiểm tra micro rồi thử lại nhé!", "I couldn't hear you yet — check your mic and try again!") : met.every(Boolean) ? L("Tuyệt vời! Bạn đã nói đủ mọi ý.", "Excellent! You covered every point.") : L("Oops! Try again? Thêm các ý còn xám nhé.", "Oops! Try again? Add the points still in grey.")}
            />
            <div className="text-sm font-bold"><span className="text-[#9A7B5E]">{L("Máy nghe được: ", "I heard: ")}</span>“{said || "…"}”</div>
            {fuzzyHit && (
              <div className="rounded-xl bg-[#FFF6E2] px-3 py-1.5 text-sm font-bold text-[#9A6A10]">
                {L("Máy nghe gần giống “mustn't” — bạn thử đọc rõ nhẹ âm cuối /t/ hơn nhé.", "The computer heard something close to “mustn't” — try saying the final /t/ a little more clearly.")}
              </div>
            )}
            <div className="rounded-xl bg-[#F3F9FE] px-3 py-2 text-sm font-bold">
              <span className="text-[#3C6E91]">{L("Câu mẫu tham khảo: ", "Model answer: ")}</span>
              {pr.model}
              <button type="button" onClick={() => speak(pr.model)} className="ml-2 rounded-full border border-[#BFD7EA] bg-white px-2 text-xs font-black">🔊 Listen</button>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-end">
        <SpeakNext best={best} tries={tries} onClick={() => onDone(best ?? 0)} />
      </div>
    </div>
  );
}

function MicDiag({ mic }) {
  if (!mic.diag) return null;
  return (
    <div className="mt-2 flex items-center gap-2 text-[11px] font-bold text-[#9A8B7A]">
      <div className="min-w-0">
        {mic.diag && <div className="break-words">mic: {mic.diag}</div>}
        {mic.info && <div className="break-words">{mic.info}</div>}
        {mic.audioUrl && !mic.listening && <audio controls src={mic.audioUrl} className="mt-1 h-8 max-w-full" />}
      </div>
    </div>
  );
}

function SpeakNext({ best, tries, onClick }) {
  const ok = best != null && (best >= SPEAK_PASS || tries >= SPEAK_MAX_TRIES);
  const left = Math.max(0, SPEAK_MAX_TRIES - tries);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {!ok && (
        <span className="text-sm font-bold text-[#8A6D52]">
          {best == null ? (
            <T en="Read the sentence aloud to continue." vi="Đọc to câu trên để đi tiếp." />
          ) : (
            <T en={`Reach 50% to continue (or ${left} more ${left === 1 ? "try" : "tries"}).`} vi={`Cần đạt 50% để đi tiếp (hoặc thử thêm ${left} lần).`} />
          )}
        </span>
      )}
      <Btn tone="brown" disabled={!ok} onClick={onClick}>
        <T en="Next ▶" vi="Tiếp tục" />
      </Btn>
    </div>
  );
}

/* Một bước nói: luyện câu, có nút Tiếp tục sau khi đã thử ít nhất 1 lần */
function SpeakStep({ target, speakText, vi, label, tip, onDone, header }) {
  const [best, setBest] = useState(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    setBest(null);
    setTries(0);
  }, [target]);
  return (
    <div className="space-y-3">
      {header}
      <SpeakPractice target={target} speakText={speakText} vi={vi} tip={tip} label={label} capsule={typeof target === "string" ? target : undefined} onScore={(sc) => {
            setBest((b) => Math.max(b ?? 0, sc));
            setTries((x) => x + 1);
          }} />
      <div className="flex justify-end">
        <SpeakNext best={best} tries={tries} onClick={() => onDone(best ?? 0)} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   11. VÒNG 1 – Giường ngủ: Ôn Unit 4 + Phát âm /t/ & /d/
   --------------------------------------------------------------------------- */
function SortWordStep({ w, onDone }) {
  const [ans, setAns] = useState(null);
  useEffect(() => {
    setAns(null);
    const t = setTimeout(() => speak(w.word), 250);
    return () => clearTimeout(t);
  }, [w]);
  const choose = (snd) => {
    if (ans) return;
    setAns(snd);
    sfx(snd === w.sound ? "good" : "bad");
  };
  const { canUseDemoButton } = useDemoAccess();
  const chooseRef = useRef(null);
  chooseRef.current = () => choose(w.sound);
  useEffect(() => {
    if (!canUseDemoButton) return;
    const f = () => chooseRef.current && chooseRef.current();
    DemoSkip.speakers.add(f);
    return () => DemoSkip.speakers.delete(f);
  }, [canUseDemoButton]);
  return (
    <div className="space-y-3">
      <div className="rounded-[22px] border border-[#D9C4A8] bg-white p-4 text-center">
        <div className="text-xs font-black uppercase text-[#9A7B5E]"><T en="Listen, then choose the right sound" vi="Nghe từ rồi chọn cột âm đúng" /></div>
        <div className="font-title text-5xl font-extrabold">
          <Marked text={ans ? w.marked : w.word} color={w.sound === "t" ? "#4F7CC9" : "#E86A92"} />
        </div>
        <div className="mt-1 text-lg font-bold text-[#8A6D52]">
          {w.ipa} <SubVi text={w.vi} />
        </div>
        <div className="mt-3 flex justify-center gap-2">
          <Btn small tone="blue" onClick={() => speak(w.word)}>
            🔊 Nghe
          </Btn>
          <Btn small tone="blue" onClick={() => speak(w.word, { rate: 0.5 })}>
            🐢 <T en="Slow" vi="Chậm" />
          </Btn>
        </div>
        <div className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-3">
          {["t", "d"].map((snd) => (
            <button
              key={snd}
              type="button"
              onClick={() => choose(snd)}
              disabled={!!ans}
              className={`min-h-[64px] rounded-2xl border-[1.5px] text-2xl font-black transition ${
                ans && snd === w.sound ? "border-[#2E8A57] bg-[#DDF2E3]" : ans === snd ? "border-[#C0392B] bg-[#FCE1E0]" : "border-[#D9C4A8] bg-[#FFFDF7] hover:bg-[#F5E6D3]"
              }`}
            >
              /{snd}/ <span className="text-sm">{snd === "t" ? <T en="no voice" vi="không rung" /> : <T en="voiced" vi="cổ rung" />}</span>
            </button>
          ))}
        </div>
        {ans && <ReviewBox picked={`/${ans}/`} answer={`/${w.sound}/`} explanation={w.explanation} />}
      </div>
      {ans && (
        <>
          <SpeakPractice compact target={w.word} tip={w.pronunciationTip} label={<T en="Practise this word (optional)" vi="Luyện đọc từ này – không bắt buộc" />} />
          <div className="flex justify-end">
            <Btn tone="brown" onClick={() => onDone(ans === w.sound ? 1 : 0)}>
              <T en="Next ▶" vi="Tiếp tục" />
            </Btn>
          </div>
        </>
      )}
    </div>
  );
}

function Round1({ onFinish }) {
  const words = useMemo(() => shuffle(round1.words), []);
  const steps = [
    ...unit4Warmup.map((q) => ({
      section: "Ôn tập Unit 4",
      sectionEn: "Unit 4 review",
      skill: "vocab", // câu từ vựng địa điểm (square, cathedral…) → gợi ý từ vựng, không phải ngữ pháp
      label: q.q,
      keep: true,
      render: (done) => (
        <McqSpeak
          prompt={q.q}
          promptVi={q.qVi}
          listen={q.q.replace(/_{3,}/, "blank")}
          options={q.options}
          answer={q.answer}
          explanation={q.explanation}
          sentence={q.sentence}
          tip={q.pronunciationTip}
          onDone={done}
        />
      ),
    })),
    ...words.map((w) => ({ section: "Phân loại /t/ – /d/", sectionEn: "Sort /t/ – /d/", skill: "pron", label: w.word, weight: 0.5, render: (done) => <SortWordStep w={w} onDone={done} /> })),
    ...round1.sentences.map((s) => ({
      section: "Luyện ngữ điệu SGK",
      sectionEn: "Textbook sentences",
      skill: "pron",
      label: s.text,
      weight: 2,
      keep: true,
      render: (done) => (
        <SpeakStep
          target={s.text}
          speakText={s.speak}
          vi={s.vi}
          tip={s.pronunciationTip}
          label={<T en="Read the practice sentence aloud" vi="Đọc to câu thực hành" />}
          onDone={done}
          header={
            <div className="rounded-[22px] border border-[#D9C4A8] bg-white p-3">
              <div className="font-title text-xl font-extrabold">
                <Marked text={s.marked} />
              </div>
              <SubLine text={`💡 ${s.tip}`} />
            </div>
          }
        />
      ),
    })),
  ];
  return <AdventureSequence steps={steps} teacher={round1.teacher} level={1} onFinish={onFinish} />;
}

/* ---------------------------------------------------------------------------
   12. VÒNG 2 – Đèn lồng Hội An: 6 câu đố từ vựng
   --------------------------------------------------------------------------- */
/** Gợi ý Level 2: hình minh họa + chữ cái đầu của đáp án (F _ _ _ _ _ _ _) */
const VOCAB_SCENE = { "Ha Long Bay": "/scenes/bay.png", "Mui Ne": "/scenes/desert.png", "Ban Gioc Waterfall": "/scenes/waterfall.png" };
function VocabHint({ word }) {
  const v = HANDBOOK.vocab.find((x) => x.word.toLowerCase() === word.toLowerCase());
  const pattern = word
    .split(" ")
    .map((w) => w[0].toUpperCase() + " _".repeat(w.length - 1))
    .join("   ");
  const img = VOCAB_SCENE[word];
  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl border border-[#D9C4A8] bg-[#FFF4DE] p-2">
      {img ? <img src={img} alt="" className="h-16 w-24 rounded-xl border border-[#D9C4A8] object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-xl border border-[#D9C4A8] bg-white text-4xl">{v?.emoji || "❓"}</div>}
      <div>
        <div className="text-xs font-black uppercase text-[#8A6D52]">
          <TU en="Picture & first-letter hint" vi="Gợi ý hình + chữ cái đầu" />
        </div>
        <div className="whitespace-pre font-mono text-xl font-black tracking-wider">{pattern}</div>
      </div>
    </div>
  );
}

function Round2({ onFinish }) {
  const steps = round2.riddles.map((r) => ({
    section: "Câu đố từ vựng",
    sectionEn: "Vocabulary riddle",
    skill: "vocab",
    label: r.clue,
    render: (done) => (
      <McqSpeak
        prompt={r.clue}
        promptVi={r.clueVi}
        listen={r.clue}
        options={r.options}
        answer={r.answer}
        explanation={r.explanation}
        sentence={r.say}
        tip={r.pronunciationTip}
        onDone={done}
        header={<VocabHint word={r.answer} />}
      />
    ),
  }));
  return <AdventureSequence steps={steps} teacher={round2.teacher} level={2} onFinish={onFinish} />;
}

/* ---------------------------------------------------------------------------
   13. VÒNG 3 – Bàn học & Sổ tay: Grammar Lab (10 câu)
   --------------------------------------------------------------------------- */
function Round3({ onFinish }) {
  const steps = L3_PROMPTS.map((pr, k) => ({
    section: `Tự nói ${k + 1}/${L3_PROMPTS.length}`,
    sectionEn: `Speak ${k + 1}/${L3_PROMPTS.length}`,
    skill: "comm",
    label: pr.place.en,
    vi: pr.place.vi,
    en: pr.place.en,
    badges: pr.badges.join(" "),
    render: (done) => <OpenSpeak key={k} pr={pr} example={k === 0 ? OPEN_EXAMPLES[3] : null} onDone={done} />,
  }));
  return <AdventureSequence steps={steps} teacher={round3.teacher} level={3} noFill onFinish={onFinish} />;
}

/* ---------------------------------------------------------------------------
   14. VÒNG 4 – Ba lô thám hiểm: Making Suggestions
   --------------------------------------------------------------------------- */
function PackingStep({ onDone }) {
  const { L } = useLang();
  const pk = round4.packing;
  const [sel, setSel] = useState([]);
  const [checked, setChecked] = useState(null);
  const [best, setBest] = useState(null);
  const [tries, setTries] = useState(0);
  const okSet = pk.items.filter((i) => i.ok).map((i) => i.word);
  const toggle = (w) => {
    if (checked) return;
    setSel((s) => (s.includes(w) ? s.filter((x) => x !== w) : [...s, w]));
  };
  const check = () => {
    const right = sel.filter((w) => okSet.includes(w)).length;
    const wrong = sel.filter((w) => !okSet.includes(w)).length;
    const ok = right === okSet.length && wrong === 0;
    setChecked({ ok, right, wrong, score: Math.max(0, (right - wrong) / okSet.length) });
    sfx(ok ? "good" : "bad");
  };
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-[#FFF4DE] px-3 py-2 font-bold">
        <T en="Choose the 5 right things to take camping in Mui Ne (sunny, hot sand, sleeping in a tent)." vi={pk.prompt} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {pk.items.map((it) => {
          const on = sel.includes(it.word);
          const cls = checked ? (it.ok ? "border-[#2E8A57] bg-[#DDF2E3]" : on ? "border-[#C0392B] bg-[#FCE1E0]" : "border-[#D8C3A8] bg-white opacity-60") : on ? "border-[#2E8A57] bg-[#DDF2E3]" : "border-[#D9C4A8] bg-white hover:bg-[#F5E6D3]";
          return (
            <button key={it.word} type="button" onClick={() => toggle(it.word)} className={`min-h-[84px] rounded-2xl border-[1.5px] p-2 text-center font-extrabold transition ${cls}`}>
              <div className="text-3xl">{it.emoji}</div>
              <div>{it.word}</div>
            </button>
          );
        })}
      </div>
      {!checked && (
        <Btn tone="green" onClick={check} disabled={!sel.length}>
          🎒 <T en="Check my backpack" vi="Kiểm tra ba lô" />
        </Btn>
      )}
      {checked && (
        <ReviewBox
          picked={sel.length ? sel.join(", ") : L("(chưa chọn)", "(nothing chosen)")}
          answer={okSet.join(", ")}
          explanation={`${pk.explanation} Bạn chọn đúng ${checked.right}/5 món${checked.wrong ? `, thừa ${checked.wrong} món không cần thiết` : ""}.`}
          explanationEn={`Mui Ne is hot and sunny and you sleep in a tent, so you need a tent, a sleeping bag, suncream, a torch and water. A winter coat, a school bag and a TV are not needed. You chose ${checked.right}/5 right items${checked.wrong ? ` and ${checked.wrong} you don't need` : ""}.`}
        />
      )}
      {checked && (
        <>
          <SpeakPractice target={pk.say} tip={pk.pronunciationTip} label={<T en="Say your packing suggestion aloud" vi="Đọc to lời đề nghị xếp đồ" />} onScore={(sc) => {
            setBest((b) => Math.max(b ?? 0, sc));
            setTries((x) => x + 1);
          }} />
          <div className="flex justify-end">
            <SpeakNext best={best} tries={tries} onClick={() => onDone(0.5 * checked.score + 0.5 * (best ?? 0))} />
          </div>
        </>
      )}
    </div>
  );
}

function DialogueTurn({ d, onDone }) {
  useEffect(() => {
    const t = setTimeout(() => speak(d.partner, { pitch: 1.25 }), 300);
    return () => clearTimeout(t);
  }, [d]);
  return (
    <McqSpeak
      prompt="Choose the correct reply:"
      options={d.choices}
      answer={d.answer}
      explanation={d.explanation}
      sentence={d.answer}
      tip={d.pronunciationTip}
      onDone={onDone}
      header={
        <div className="flex items-start gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-[#D9C4A8] bg-[#FDE4EC] text-3xl">{round4.partner.emoji}</div>
          <div className="flex-1 rounded-2xl border border-[#D9C4A8] bg-white p-3">
            <div className="text-xs font-black uppercase text-[#E86A92]">{round4.partner.name}</div>
            <div className="font-title text-xl font-extrabold">{d.partner}</div>
            <SubLine text={d.partnerVi} />
            <button type="button" onClick={() => speak(d.partner, { pitch: 1.25 })} className="mt-1 text-sm font-black underline">
              🔊 <T en="Listen again" vi="Nghe lại" />
            </button>
          </div>
        </div>
      }
    />
  );
}

function Round4({ onFinish }) {
  const steps = L4_PROMPTS.map((pr, k) => ({
    section: `Hội thoại mở ${k + 1}/${L4_PROMPTS.length}`,
    sectionEn: `Open chat ${k + 1}/${L4_PROMPTS.length}`,
    skill: "comm",
    label: pr.place.en,
    vi: pr.place.vi,
    en: pr.place.en,
    badges: pr.badges.join(" "),
    render: (done) => <OpenSpeak key={k} pr={pr} example={k === 0 ? OPEN_EXAMPLES[4] : null} onDone={done} />,
  }));
  return <AdventureSequence steps={steps} teacher={round4.teacher} level={4} noFill onFinish={onFinish} />;
}

/* ---------------------------------------------------------------------------
   15. VÒNG 5 – Bản đồ kỳ quan: Explorer Mission
   --------------------------------------------------------------------------- */
function InfoCardHaLong() {
  return (
    <div className="rounded-[18px] border border-[#D9C4A8] bg-[#E6F3EE] p-3">
      <div className="font-title text-lg font-extrabold">🗺️ <T en="Info card" vi="Thẻ thông tin" />: Ha Long Bay</div>
      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
        {round5.mission2.infoCard.map((r) => (
          <div key={r.label} className="rounded-xl bg-white px-3 py-1.5 text-sm font-bold">
            <span className="font-black text-[#3E9E6B]">{r.label}:</span> {r.value}
          </div>
        ))}
      </div>
    </div>
  );
}
function Round5({ onFinish }) {
  const steps = L5_PROMPTS.map((pr, k) => ({
    section: `Hướng dẫn viên ${k + 1}/${L5_PROMPTS.length}`,
    sectionEn: `Tour guide ${k + 1}/${L5_PROMPTS.length}`,
    skill: "comm",
    label: pr.place.en,
    vi: pr.place.vi,
    en: pr.place.en,
    badges: pr.badges.join(" "),
    render: (done) => <OpenSpeak key={k} pr={pr} example={k === 0 ? OPEN_EXAMPLES[5] : null} onDone={done} />,
  }));
  return <AdventureSequence steps={steps} teacher={round5.teacher} level={5} noFill onFinish={onFinish} />;
}

/* ---------------------------------------------------------------------------
   16. 📖 SỔ TAY TRA CỨU & THẺ LUẬT CHƠI
   --------------------------------------------------------------------------- */
const HANDBOOK_TABS = ["vocab", "pron", "grammar", "phrases", "info"];
const HANDBOOK_DEFAULT = { 1: "pron", 2: "vocab", 3: "grammar", 4: "phrases", 5: "grammar", 6: "info" };

/* Ôn tập Unit trước (Unit 5 → Unit 4) – do Ms Bobo dẫn */
function ReviewUnit({ unit }) {
  const { L } = useLang();
  const d = UNIT_REVIEW[unit];
  if (!d) return <div className="font-bold text-[#8A6D52]">{L("Chưa có nội dung ôn tập.", "No review yet.")}</div>;
  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 font-title text-lg font-extrabold">{L("Từ vựng nơi chốn & tính từ", "Places & adjectives")}</div>
        <div className="grid gap-2 md:grid-cols-2">
          {d.vocab.map((v) => (
            <div key={v.word} className="flex items-start gap-2 rounded-2xl border border-[#E5D3BC] bg-white p-2.5">
              <div className="flex-1">
                <div className="font-title text-lg font-extrabold leading-tight">{v.word}</div>
                {L(<div className="text-sm font-black text-[#E86A92]">{v.vi}</div>, null)}
                <div className="text-sm font-bold text-[#5B4A3B]">{v.ex}</div>
              </div>
              <Btn small tone="blue" onClick={() => speak(v.ex)}>🔊</Btn>
            </div>
          ))}
        </div>
      </div>
      {d.grammar.map((g) => (
        <div key={g.ex} className="rounded-2xl border border-[#E5D3BC] bg-white p-3">
          <div className="font-title text-lg font-extrabold">{L(g.title.vi, g.title.en)}</div>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm font-bold">
            {g.rules.map((r) => (
              <li key={r.en}>{L(r.vi, r.en)}</li>
            ))}
          </ul>
          <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#FFF8EA] px-2 py-1.5 text-sm font-bold">
            <span className="flex-1">“{g.ex}”</span>
            <Btn small tone="blue" onClick={() => speak(g.ex)}>🔊</Btn>
          </div>
        </div>
      ))}
    </div>
  );
}

function Handbook(props) {
  const unitId = props.unitId || 5;
  const prev = PREV_UNIT[unitId];
  const [part, setPart] = useState("current");
  const { L } = useLang();
  const tt = (n) => L(UNIT_TITLES[n]?.vi || "", UNIT_TITLES[n]?.en || "");
  return (
    <HandbookCurrent
      {...props}
      header={
        <div className="mb-3 flex flex-wrap gap-2 border-b border-[#EFE3D3] pb-3">
          {prev && (
            <Btn small tone={part === "review" ? "selected" : "cream"} onClick={() => setPart("review")}>
              {L(`Ôn tập Unit ${prev}`, `Review Unit ${prev}`)} · {tt(prev)}
            </Btn>
          )}
          <Btn small tone={part === "current" ? "selected" : "cream"} onClick={() => setPart("current")}>
            Unit {unitId} · {tt(unitId)}
          </Btn>
        </div>
      }
      reviewing={part === "review" ? prev : null}
    />
  );
}
function HandbookCurrent({ onClose, initial = "vocab", header, reviewing }) {
  const [tab, setTab] = useState(initial);
  const [q, setQ] = useState("");
  const { t: tr, vi } = useLang();
  const th = vi ? HANDBOOK.pronunciation : HANDBOOK_EN.pronunciation;
  const gr = vi ? HANDBOOK.grammar : HANDBOOK_EN.grammar;
  const pc = vi ? HANDBOOK.phrases : HANDBOOK_EN.phrases;
  return (
    <Modal wide title={tr("handbook")} onClose={onClose}>
      <div className="mb-3">
        <TeacherSay small teacher={SCREEN_TEACHER.handbook}>
          {tr("hb_coach")}
        </TeacherSay>
      </div>
      {header}
      {reviewing ? <ReviewUnit unit={reviewing} /> : <>
      <div className="mb-3 flex flex-wrap gap-2">
        {HANDBOOK_TABS.map((id) => (
          <Btn key={id} small tone={tab === id ? "selected" : "cream"} onClick={() => setTab(id)}>
            {tr(`hb_${id}`, { n: HANDBOOK.vocab.length })}
          </Btn>
        ))}
      </div>
      {tab === "vocab" && (
        <div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("hb_search")} className="mb-3 min-h-[44px] w-full rounded-xl border border-[#D9C4A8] bg-white px-3 font-bold outline-none" />
          {["Natural wonders", "Travel items", "Landscapes"].map((g) => {
            const list = HANDBOOK.vocab.filter((v) => v.group === g && `${v.word} ${v.vi}`.toLowerCase().includes(q.toLowerCase()));
            if (!list.length) return null;
            return (
              <div key={g} className="mb-3">
                <div className="mb-1 font-title text-lg font-extrabold">{g}</div>
                <div className="grid gap-2 md:grid-cols-2">
                  {list.map((v) => (
                    <div key={v.word} className="rounded-2xl border-2 border-[#E5D3BC] bg-white p-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{v.emoji}</span>
                        <div className="flex-1">
                          <div className="font-title text-lg font-extrabold leading-tight">
                            {v.word} <span className="text-sm text-[#8A6D52]">{v.ipa}</span>
                          </div>
                          {vi && <div className="text-sm font-black text-[#E86A92]">{v.vi}</div>}
                        </div>
                        <Btn small tone="blue" onClick={() => speak(v.word)}>
                          🔊
                        </Btn>
                      </div>
                      <div className="mt-1 text-sm font-bold">
                        <i>Definition:</i> {v.def}
                      </div>
                      <button type="button" onClick={() => speak(v.example)} className="mt-0.5 text-left text-sm font-bold text-[#8A6D52] underline decoration-dotted">
                        🔊 {v.example}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "pron" && (
        <div className="space-y-3">
          <TeacherSay small teacher={SCREEN_TEACHER.handbook}>
            {th.intro}
          </TeacherSay>
          <div className="grid gap-3 md:grid-cols-2">
            {th.sounds.map((s) => (
              <div key={s.symbol} className="rounded-2xl border border-[#D9C4A8] bg-white p-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-title text-3xl font-extrabold" style={{ color: s.symbol === "/t/" ? "#4F7CC9" : "#E86A92" }}>
                    {s.symbol}
                  </span>
                  <span className="rounded-full bg-[#F5E6D3] px-3 py-1 text-sm font-black">{s.type}</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm font-bold">
                  {s.mouth.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
                <div className="mt-2 rounded-xl bg-[#FFF4DE] px-3 py-2 text-sm font-bold">💡 {s.tip}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border-2 border-dashed border-[#4A3525] bg-[#FDE4EC] px-4 py-2 font-extrabold">{th.remember}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {round1.words.map((w) => (
              <button key={w.word} type="button" onClick={() => speak(w.word)} className="rounded-xl border-2 border-[#E5D3BC] bg-white p-2 text-left font-bold">
                <span className="font-title text-lg">
                  <Marked text={w.marked} color={w.sound === "t" ? "#4F7CC9" : "#E86A92"} />
                </span>{" "}
                <span className="text-xs text-[#8A6D52]">/{w.sound}/</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {tab === "grammar" && (
        <div className="space-y-3">
          {gr.parts.map((p, pi) => (
            <div key={p.title} className="paper-dots rounded-2xl border border-[#D9C4A8] bg-white p-3">
              <h3 className="font-title text-lg font-extrabold text-[#4F7CC9]">{pi < 2 ? tr(`hb_part${pi + 1}`) : p.title}</h3>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                {p.blocks.map((b) => (
                  <div key={b.label} className="rounded-xl border border-[#D9C4A8] bg-[#FFFDF7] p-2.5">
                    <div className="font-black">{b.label}</div>
                    <div className="text-sm font-bold text-[#8A6D52]">{b.text}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {b.examples.map((e) => (
                        <button key={e} type="button" onClick={() => speak(e)} className="rounded-full border border-[#D9C4A8] bg-[#E3ECFA] px-2 py-0.5 text-sm font-extrabold">
                          🔊 {e}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              {p.table && (
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full min-w-[620px] border-collapse text-sm font-bold">
                    <thead>
                      <tr>
                        {p.table.head.map((h) => (
                          <th key={h} className="border border-[#D9C4A8] bg-[#F5E6D3] px-2 py-1.5 text-left">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {p.table.rows.map((r) => (
                        <tr key={r[0]}>
                          {r.map((c, k) => (
                            <td key={k} className={`border border-[#D9C4A8] bg-white px-2 py-1.5 ${k === 0 ? "font-black text-[#4F7CC9]" : ""}`}>
                              {c}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {p.note && <div className="mt-2 rounded-xl bg-[#FFF4DE] px-3 py-2 text-sm font-extrabold">📌 {p.note}</div>}
            </div>
          ))}
        </div>
      )}
      {tab === "phrases" && (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-[#D9C4A8] bg-white p-3">
            <div className="font-title text-lg font-extrabold text-[#4F7CC9]">{tr("hb_suggest")}</div>
            {pc.suggest.map((s) => (
              <div key={s.form} className="mt-2 rounded-xl bg-[#E3ECFA] p-2">
                <div className="font-black">{s.form}</div>
                <button type="button" onClick={() => speak(s.example)} className="text-left text-sm font-bold underline decoration-dotted">
                  🔊 {s.example}
                </button>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-[#D9C4A8] bg-white p-3">
            <div className="font-title text-lg font-extrabold text-[#2E8A57]">{tr("hb_agree")}</div>
            {pc.agree.map((s) => (
              <button key={s} type="button" onClick={() => speak(s)} className="mt-2 block w-full rounded-xl bg-[#DDF2E3] p-2 text-left font-bold">
                🔊 {s}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-[#D9C4A8] bg-white p-3">
            <div className="font-title text-lg font-extrabold text-[#C0392B]">{tr("hb_disagree")}</div>
            {pc.disagree.map((s) => (
              <button key={s} type="button" onClick={() => speak(s)} className="mt-2 block w-full rounded-xl bg-[#FCE1E0] p-2 text-left font-bold">
                🔊 {s}
              </button>
            ))}
          </div>
        </div>
      )}
      {tab === "info" && (
        <div className="space-y-3">
          <InfoCardHaLong />
          <div className="rounded-2xl border-2 border-[#E5D3BC] bg-white p-3 font-bold">
            <div className="mb-1 font-title text-lg font-extrabold">{tr("hb_boss")}</div>
            {round6.branches.map((b) => (
              <div key={b.id} className="mt-1">
                <span className="font-black" style={{ color: b.color }}>
                  {b.title}:
                </span>{" "}
                {b.prompts.join(" / ")}
              </div>
            ))}
          </div>
        </div>
      )}
      </>}
    </Modal>
  );
}

/* Thẻ Giới thiệu Vòng chơi (Mission Card) hiện trước khi vào vòng */
function MissionCard({ round, onBack, onStart, onHandbook }) {
  const t = TEACHERS[round.teacher] || TEACHERS.susu;
  const { t: tr, L, vi } = useLang();
  const ms = vi ? round.mission : round.missionEn || round.mission;
  return (
    <Modal onClose={onBack}>
      <div className="text-center">
        <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">
          {L(round.levelVi, round.level)} · {L(round.item, round.itemEn)}
        </div>
        <img src={round.sticker} alt="" className="wh-pop mx-auto mt-1 h-24 w-auto" />
        <h2 className="mt-1 font-title text-3xl font-extrabold leading-tight">{round.title}</h2>
        {vi && <div className="font-bold text-[#8A6D52]">{round.titleVi}</div>}
        {round.id !== 6 && <div className="mt-1 inline-block rounded-full border border-[#D9C4A8] bg-[#FBE3A8] px-3 py-0.5 text-sm font-black">{tr("randomN", { n: ROUND_QUESTION_COUNT })}</div>}
      </div>
      <div className="mt-3 flex items-start gap-3 rounded-2xl p-3" style={{ background: t.soft }}>
        <img src={round.id === 6 && t.img2 ? t.img2 : t.img} alt={L(t.name, t.nameEn)} className="h-24 w-auto shrink-0" />
        <div>
          <div className="text-xs font-black uppercase" style={{ color: t.color }}>
            {L(t.name, t.nameEn)} · {vi ? t.role : t.roleEn}
          </div>
          <p className="font-bold leading-snug">{ms.intro}</p>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {ms.rules.slice(0, 3).map((r, i) => (
          <li key={r} className="flex items-start gap-2 rounded-xl border-2 border-[#E5D3BC] bg-white px-3 py-2 font-extrabold">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#D9C4A8] bg-[#FBE3A8] text-xs">{i + 1}</span>
            {r}
          </li>
        ))}
      </ul>
      <div className="mt-3 text-center">
        <button type="button" onClick={onHandbook} className="text-sm font-black underline decoration-dotted">
          {tr("seeHandbook")}
        </button>
      </div>
      <div className="mt-4 flex justify-between gap-2">
        <Btn tone="wood" onClick={onBack}>
          {tr("back")}
        </Btn>
        <Btn tone="brown" onClick={onStart}>
          {tr("start")}
        </Btn>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------------------
   17. VÒNG 6 – Chú Rồng con Hạ Long: Boss Challenge 30–60s
   --------------------------------------------------------------------------- */
const normForKw = (t) => ` ${(t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'\s]/g, " ").replace(/\s+/g, " ")} `;
function detectBranches(text) {
  const t = normForKw(text);
  const hits = {};
  round6.branches.forEach((b) => {
    hits[b.id] = b.keywords.filter((k) => t.includes(` ${k} `));
  });
  return hits;
}
function bossStars(covered, seconds) {
  let st = covered >= 5 ? 3 : covered >= 3 ? 2 : covered >= 1 ? 1 : 0;
  if (seconds < round6.minSeconds) st = Math.min(st, 1);
  return st;
}

function MindMap({ hits }) {
  const pos = [
    { left: 50, top: 0 },
    { left: 86, top: 28 },
    { left: 72, top: 66 },
    { left: 28, top: 66 },
    { left: 14, top: 28 },
  ];
  const Card = ({ b }) => {
    const found = hits[b.id] || [];
    return (
      <div className={`rounded-2xl border-[1.5px] bg-white p-2.5 text-left transition ${found.length ? "shadow-[0_0_0_4px_rgba(62,158,107,.35)]" : ""}`} style={{ borderColor: b.color }}>
        <div className="flex items-center justify-between gap-1">
          <div className="font-title text-[15px] font-extrabold leading-tight" style={{ color: b.color }}>
            {b.title}
          </div>
          {found.length > 0 && <span className="rounded-full bg-[#DDF2E3] px-1.5 text-xs font-black text-[#2E8A57]">✔</span>}
        </div>
        <SubLine text={b.titleVi} />
        <div className="mt-1 text-xs font-bold italic">{b.prompts.join(" / ")}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {b.keywords.slice(0, 8).map((k) => (
            <span key={k} className={`rounded-full border px-1.5 text-[11px] font-extrabold ${found.includes(k) ? "border-[#2E8A57] bg-[#DDF2E3] text-[#24553A]" : "border-[#D8C3A8] bg-[#FFFDF7]"}`}>
              {k}
            </span>
          ))}
        </div>
      </div>
    );
  };
  return (
    <>
      <div className="grid gap-2 md:hidden">
        {round6.branches.map((b) => (
          <Card key={b.id} b={b} />
        ))}
      </div>
      <div className="relative hidden h-[560px] md:block">
        <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
          {pos.map((p, k) => (
            <line key={k} x1="50%" y1="47%" x2={`${p.left}%`} y2={`${p.top + 14}%`} stroke={round6.branches[k].color} strokeWidth="4" strokeDasharray="10 7" strokeLinecap="round" />
          ))}
        </svg>
        <div className="absolute left-1/2 top-[47%] grid h-32 w-32 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[1.5px] border-[#CDB59A] bg-[#F5E6D3] text-center">
          <div>
            <img src={round6.sticker} alt="" className="mx-auto h-14 w-auto" />
            <div className="font-title text-base font-extrabold leading-tight">{round6.center}</div>
          </div>
        </div>
        {round6.branches.map((b, k) => (
          <div key={b.id} className="absolute w-[230px] -translate-x-1/2" style={{ left: `${pos[k].left}%`, top: `${pos[k].top}%` }}>
            <Card b={b} />
          </div>
        ))}
      </div>
    </>
  );
}

function BossAvatar() {
  const avatar = useContext(AvatarCtx);
  return <AvatarFigure a={avatar} className="w-full drop-shadow-[0_4px_0_rgba(0,0,0,.25)]" />;
}
function Round6({ onFinish }) {
  const mic = useSpeechRecorder();
  const { canUseDemoButton } = useDemoAccess();
  const [phase, setPhase] = useState("brief");
  const [showModel, setShowModel] = useState(false);
  const [secs, setSecs] = useState(0);
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const timer = useRef(null);
  const secsRef = useRef(0);
  const audioRef = useRef(null);
  const hits = useMemo(() => detectBranches(text), [text]);
  const covered = Object.values(hits).filter((h) => h.length).length;

  const finishTalk = useCallback(({ text: finalText, blob, url, demo, seconds }) => {
    clearInterval(timer.current);
    const sec = seconds ?? secsRef.current;
    const h = detectBranches(finalText);
    const cov = Object.values(h).filter((x) => x.length).length;
    const stars = bossStars(cov, sec);
    setText(finalText);
    setResult({ text: finalText, blob, url, seconds: sec, covered: cov, coveredIds: Object.keys(h).filter((k) => h[k].length), stars, demo });
    setPhase("done");
    sfx(stars >= 2 ? "win" : "roar");
  }, []);

  const startTalk = () => {
    setText("");
    setSecs(0);
    secsRef.current = 0;
    setResult(null);
    setPhase("talking");
    mic.start({
      continuous: true,
      onText: (t) => setText(t),
      onDone: (r) => finishTalk(r),
    });
    timer.current = setInterval(() => {
      if (pausedRef.current) return; // đang tạm dừng: không tính giờ
      secsRef.current += 1;
      setSecs(secsRef.current);
      if (secsRef.current >= round6.maxSeconds) mic.stop();
    }, 1000);
  };
  const pausedRef = useRef(false);
  pausedRef.current = mic.paused;
  useEffect(() => {
    Ambient.setScene("sea");
    return () => {
      clearInterval(timer.current);
      Ambient.setScene("room");
    };
  }, []);

  const demo = () => {
    if (mic.listening || !canUseDemoButton) return;
    finishTalk({ text: round6.sampleTalk, blob: null, url: null, demo: true, seconds: 45 });
  };
  const demoRef = useRef(demo);
  demoRef.current = demo;
  useEffect(() => {
    if (!canUseDemoButton) return;
    const f = () => demoRef.current();
    DemoSkip.speakers.add(f);
    return () => DemoSkip.speakers.delete(f);
  }, [canUseDemoButton]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="w-full">
          <SceneStage
            image="/scenes/bay.png"
            fallback="/scenes/wonders.png"
            label="Ha Long Bay"
            labelVi="Vịnh Hạ Long"
            thin
          >
            <img
              src={round6.stickerLarge}
              alt="Ha Long baby dragon"
              className={`absolute bottom-[4%] right-[4%] z-20 h-[92%] w-auto drop-shadow-[0_4px_0_rgba(0,0,0,.2)] ${phase === "talking" ? "wh-shake" : ""}`}
              onError={(e) => (e.currentTarget.src = round6.sticker)}
            />
          </SceneStage>
        </div>
        <div className="flex-1">
          <TeacherSay teacher={LEVEL_TEACHER[6]}>
            <TU en={round6.taskEn} vi={round6.task} />
            <div className="mt-1 text-xs text-[#8A6D52]">⭐ <TU en={round6.starRuleEn} vi={round6.starRule} /></div>
          </TeacherSay>
        </div>
      </div>

      <MindMap hits={hits} />

      <Panel tone="wood" className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="font-title text-3xl font-extrabold tabular-nums">
            ⏱ {secs}s <span className="text-base text-[#8A6D52]">/ {round6.maxSeconds}s</span>
          </div>
          <div className="h-4 min-w-[160px] flex-1 overflow-hidden rounded-full border border-[#D9C4A8] bg-white">
            <div className="h-full transition-all" style={{ width: `${Math.min(100, (secs / round6.maxSeconds) * 100)}%`, background: secs >= round6.minSeconds ? C.green : C.gold }} />
          </div>
          <div className="font-black"><T en="Branches covered" vi="Nhánh đã chạm" />: {covered}/5</div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {phase !== "talking" ? (
            <button type="button" data-tour="mic-btn" onClick={startTalk} className="sketch-sm min-h-[56px] rounded-full border border-[#D9C4A8] bg-[#FBD3DF] px-6 text-lg font-black text-[#7A2A44]">
              🎤 {phase === "done" ? <T en="Try again" vi="Thử thách lại" /> : <T en="Start speaking (30–60 s)" vi="Bắt đầu nói 30–60 giây" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => mic.stop()}
              disabled={secs < round6.minSeconds}
              className="wh-pulse min-h-[56px] rounded-full border border-[#D9C4A8] bg-[#E86A92] px-6 text-lg font-black text-white disabled:opacity-60"
            >
              {secs < round6.minSeconds ? <>⏺ <T en={`Recording… ${round6.minSeconds - secs}s more`} vi={`nói thêm ${round6.minSeconds - secs}s`} /></> : <>⏹ <T en="Stop & submit" vi="Dừng & nộp bài" /></>}
            </button>
          )}
          {phase === "talking" && (
            <button
              type="button"
              onClick={() => (mic.paused ? mic.resume() : mic.pause())}
              className={`min-h-[56px] rounded-full border px-5 text-base font-black ${mic.paused ? "border-[#2E8A57] bg-[#DDF2E3] text-[#24553A]" : "border-[#D9C4A8] bg-[#FFFDF7] text-[#4A3525]"}`}
              style={{ touchAction: "manipulation" }}
            >
              {mic.paused ? <>▶ <T en="Resume listening" vi="Tiếp tục nghe" /></> : <>⏸ <T en="Pause listening" vi="Tạm dừng nghe" /></>}
            </button>
          )}
          <Btn tone="blue" onClick={() => setShowModel((v) => !v)}>
            🔊 <T en="Listen to a model talk" vi="Nghe bài nói mẫu" />
          </Btn>
          {canUseDemoButton && (
            <Btn tone="gold" onClick={demo}>
              ✨ <T en="Mock Perfect" vi="Giả lập nói chuẩn" />
            </Btn>
          )}
        </div>
        {showModel && <ModelTalkPlayer text={round6.sampleTalk} active={phase !== "talking"} onClose={() => setShowModel(false)} />}
        <BrowserNotice />
        {(phase === "talking" || text) && (
          <div className="mt-3 max-h-40 overflow-auto rounded-xl border-2 border-[#E5D3BC] bg-white p-3 font-bold">
            <span className="text-[#9A7B5E]"><T en="You are saying" vi="Bạn đang nói" />: </span>
            {text || <span className="italic text-[#B9A38B]">…</span>}
          </div>
        )}
        {(mic.error || mic.errCode) && (
        <div className="mt-2 rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">
          {mic.error ? (showVi ? mic.error : MIC_ERR_EN[mic.error] || "Microphone problem – please use Chrome or Edge and allow the microphone.") : null}
          {mic.errCode && <span className="ml-1 font-mono text-xs opacity-80">[{showVi ? "Lỗi" : "Error"}: {mic.errCode}]</span>}
        </div>
      )}
      <MicDiag mic={mic} />
      </Panel>

      {result && (
        <Panel className="wh-pop p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-title text-2xl font-extrabold">{result.stars >= 2 ? <>🐉 <T en="You made friends with the Ha Long baby dragon!" vi="Bạn đã thuần phục Rồng con Hạ Long!" /></> : <>🐉 <T en="The baby dragon is still strong!" vi="Rồng con vẫn còn khỏe lắm!" /></>}</div>
            <Stars n={result.stars} size={30} />
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-5">
            {round6.branches.map((b) => {
              const f = detectBranches(result.text)[b.id];
              return (
                <div key={b.id} className={`rounded-xl border-2 p-2 text-sm font-bold ${f.length ? "border-[#2E8A57] bg-[#DDF2E3]" : "border-[#C0392B] bg-[#FCE1E0]"}`}>
                  <div className="font-black">{b.title}</div>
                  {f.length ? `✔ ${f.join(", ")}` : `✘ Not yet – try: ${b.prompts[0]}`}
                </div>
              );
            })}
          </div>
          <div className="mt-2 font-bold">
            <T en="Speaking time" vi="Thời gian nói" />: {result.seconds}s · {result.covered}/5 <T en="branches" vi="nhánh" />.{" "}
            {result.seconds < round6.minSeconds && <T en="Next time, try to speak for 30 seconds! " vi="Lần sau cố gắng nói đủ 30 giây nhé!" />}
            {result.covered < 5 && <T en="Talk more about the red branches to get 3 stars." vi="Hãy nói thêm về các nhánh màu đỏ để đạt 3 sao." />}
            {result.covered >= 5 && result.seconds >= round6.minSeconds && <T en="Amazing! You covered all 5 branches like a real tour guide!" vi="Bạn nói đầy đủ cả 5 nhánh như một hướng dẫn viên thật thụ!" />}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {result.url && (
              <>
                <audio ref={audioRef} src={result.url} className="hidden" />
                <Btn tone="green" disabled={!result.url} onClick={() => playRecording(result.url, audioRef)}>
                  ▶ <T en="Play my voice" vi="Nghe lại giọng bạn" />
                </Btn>
              </>
            )}
            <Btn tone="brown" onClick={() => onFinish(result.stars, { blob: result.blob, seconds: result.seconds, transcript: result.text, covered: result.covered, coveredIds: result.coveredIds || [], demo: !!result.demo })}>
              <T en="Submit to the baby dragon ➜" vi="Nộp bài cho Rồng con" />
            </Btn>
          </div>
        </Panel>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   18. PHÒNG: ảnh nền thật (public/room-bg.png, public/rooms/*) hoặc SVG isometric
   --------------------------------------------------------------------------- */
/* 5 phòng: cấu hình chung ở src/data/rooms.js (ảnh nền, mặt nạ tường, giá, đồ riêng, bố cục mẫu) */
const ROOMS = ROOM_DEFS.map((r) => ({ ...r, name: r.vi, images: [r.bg] }));
/* Thứ tự hiển thị 5 icon phòng (không ghi Unit). Ảnh icon: public/icons/room_<id>.png; thiếu ảnh → icon nét mảnh */
const ROOM_ORDER = ["living", "study", "kitchen", "explore", "garden"];
function RoomIcon({ id, size = 34 }) {
  const name = id === "explore" ? "explorer" : id;
  const src0 = `/icons/rooms/${name}.png`;
  const ok0 = useImgOk(src0);
  const src1 = `/icons/room_${name}.png`;
  const ok1 = useImgOk(ok0 === false ? src1 : "");
  const src = ok0 ? src0 : src1;
  const ok = ok0 || ok1;
  if (ok) return <img src={src} alt="" draggable={false} style={{ width: size, height: size }} className="object-contain" />;
  return <Icon name={id} size={Math.round(size * 0.7)} strokeWidth={1.5} />;
}

/* Vị trí 6 vật phẩm trên ảnh phòng (phần trăm; neo ở giữa-đáy sticker) */
const ITEM_SPOTS = [
  { round: round1, left: 27, bottom: 41, width: 17 }, // Giường – nằm gọn trên sàn gác lửng bên trái
  { round: round2, left: 66, bottom: 62, width: 6.5 }, // Đèn lồng – treo cạnh cửa sổ
  { round: round3, left: 47, bottom: 41, width: 13 }, // Bàn học – dưới cửa sổ
  { round: round4, left: 33, bottom: 13, width: 9.5 }, // Ba lô – sàn trước
  { round: round5, left: 82, bottom: 28, width: 8 }, // Bản đồ / quả địa cầu – cạnh lò sưởi
  { round: round6, left: 62, bottom: 8, width: 15 }, // Rồng con – giữa sàn
];

/* --- SVG isometric cho các phòng chưa có ảnh --- */
const ISO = { k: 32, cx: 400, cy: 200 };
const P = (x, y, z = 0) => [ISO.cx + (x - y) * ISO.k * 0.866, ISO.cy + (x + y) * ISO.k * 0.5 - z * ISO.k];
const pts = (arr) => arr.map((p) => P(...p).join(",")).join(" ");
function IsoBox({ x, y, z = 0, w, d, h, top, left, right, stroke = C.brown }) {
  return (
    <g strokeLinejoin="round" strokeWidth="2.2" stroke={stroke}>
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={left} />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} fill={right} />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={top} />
    </g>
  );
}
function WallRectA({ x1, x2, z1, z2, fill, stroke = C.brown }) {
  return <polygon points={pts([[x1, 0, z1], [x2, 0, z1], [x2, 0, z2], [x1, 0, z2]])} fill={fill} stroke={stroke} strokeWidth="2.2" />;
}
function WallRectB({ y1, y2, z1, z2, fill, stroke = C.brown }) {
  return <polygon points={pts([[0, y1, z1], [0, y2, z1], [0, y2, z2], [0, y1, z2]])} fill={fill} stroke={stroke} strokeWidth="2.2" />;
}
function IsoShell({ floor, floorLine, wallA, wallB, trim = "#C9A47E", noWalls }) {
  const lines = [];
  for (let i = 1; i < 10; i++) lines.push(<polyline key={`f${i}`} points={pts([[i, 0, 0], [i, 10, 0]])} stroke={floorLine} strokeWidth="1.2" fill="none" />);
  return (
    <g>
      {!noWalls && (
        <>
          <polygon points={pts([[0, 0, 0], [10, 0, 0], [10, 0, 5], [0, 0, 5]])} fill={wallA} stroke={C.brown} strokeWidth="3" />
          <polygon points={pts([[0, 0, 0], [0, 10, 0], [0, 10, 5], [0, 0, 5]])} fill={wallB} stroke={C.brown} strokeWidth="3" />
          <polygon points={pts([[0, 0, 0], [10, 0, 0], [10, 0, 1.2], [0, 0, 1.2]])} fill={trim} stroke={C.brown} strokeWidth="2" opacity=".85" />
          <polygon points={pts([[0, 0, 0], [0, 10, 0], [0, 10, 1.2], [0, 0, 1.2]])} fill={trim} stroke={C.brown} strokeWidth="2" opacity=".85" />
        </>
      )}
      <polygon points={pts([[0, 0, 0], [10, 0, 0], [10, 10, 0], [0, 10, 0]])} fill={floor} stroke={C.brown} strokeWidth="3" />
      {lines}
    </g>
  );
}
function Window({ wall = "A", a, b, z1 = 2.2, z2 = 4.2 }) {
  const R = wall === "A" ? WallRectA : WallRectB;
  const m = (a + b) / 2;
  const props = wall === "A" ? { x1: a, x2: b } : { y1: a, y2: b };
  const half1 = wall === "A" ? { x1: a, x2: m } : { y1: a, y2: m };
  const half2 = wall === "A" ? { x1: m, x2: b } : { y1: m, y2: b };
  return (
    <g>
      <R {...props} z1={z1 - 0.15} z2={z2 + 0.15} fill="#C9A47E" />
      <R {...half1} z1={z1} z2={z2} fill="#CFE8F2" />
      <R {...half2} z1={z1} z2={z2} fill="#BFE0EE" />
    </g>
  );
}
function Tree({ x, y, s = 1 }) {
  return (
    <g>
      <IsoBox x={x + 0.35 * s} y={y + 0.35 * s} w={0.3 * s} d={0.3 * s} h={1.2 * s} top="#9C6B45" left="#8A5B38" right="#75492B" />
      <IsoBox x={x} y={y} z={1.2 * s} w={1 * s} d={1 * s} h={1 * s} top="#9ED37F" left="#7FBF63" right="#64A24C" />
      <IsoBox x={x + 0.2 * s} y={y + 0.2 * s} z={2.2 * s} w={0.6 * s} d={0.6 * s} h={0.6 * s} top="#B6E39A" left="#8FCB71" right="#74B058" />
    </g>
  );
}
function RoomSVG({ id }) {
  const W = { top: "#E9C9A0", left: "#D7B083", right: "#C49A6C" };
  return (
    <svg viewBox="0 30 800 500" className="h-full w-full" role="img" aria-label={id}>
      {id === "living" && (
        <g>
          <IsoShell floor="#E8C9A1" floorLine="#D4B086" wallA="#F6E3CF" wallB="#F1D9C1" />
          <Window wall="A" a={3} b={6} />
          <WallRectB y1={3.5} y2={5.5} z1={2.6} z2={4} fill="#F7C6D4" />
          <WallRectB y1={3.8} y2={5.2} z1={2.9} z2={3.7} fill="#BFE0C8" />
          <IsoBox x={2.5} y={3} w={4} d={3} h={0.05} top="#F7D6A8" left="#E7BE87" right="#D9AE77" />
          <IsoBox x={0.4} y={2.5} w={1.4} d={4} h={1} top="#F2A9A0" left="#E08D84" right="#C8766E" />
          <IsoBox x={0.2} y={2.5} w={0.6} d={4} h={2} top="#F2A9A0" left="#E08D84" right="#C8766E" />
          <IsoBox x={3.5} y={4} w={1.6} d={1} h={0.7} top={W.top} left={W.left} right={W.right} />
          <IsoBox x={7.5} y={0.3} w={2} d={0.8} h={1} top={W.top} left={W.left} right={W.right} />
          <IsoBox x={7.8} y={0.4} w={1.4} d={0.2} h={1.2} z={1} top="#5B5B66" left="#45454F" right="#3A3A44" />
          <IsoBox x={8.6} y={7.8} w={0.4} d={0.4} h={2.4} top="#F2D27A" left="#E0BD5F" right="#C9A54A" />
        </g>
      )}
      {id === "study" && (
        <g>
          <IsoShell floor="#E3C397" floorLine="#CFAB7F" wallA="#EAF1E4" wallB="#E1EAD9" trim="#B9C9A8" />
          <Window wall="A" a={6} b={8.6} />
          <WallRectA x1={1} x2={5} z1={2.2} z2={4.3} fill="#3F6B55" />
          <WallRectA x1={1.3} x2={4.7} z1={2.5} z2={4.0} fill="#4F8068" />
          <IsoBox x={0.2} y={1} w={0.9} d={3.2} h={3.6} top={W.top} left={W.left} right={W.right} />
          {[0.8, 1.6, 2.4, 3.2].map((z) => (
            <IsoBox key={z} x={1.1} y={1.1} z={z} w={0.02} d={3} h={0.6} top="#F28C8C" left="#7FB3E6" right="#F2C46B" />
          ))}
          <IsoBox x={3} y={3} w={2.2} d={1.2} h={1.2} top="#D9B98E" left="#C6A276" right="#B18D62" />
          <IsoBox x={6} y={3} w={2.2} d={1.2} h={1.2} top="#D9B98E" left="#C6A276" right="#B18D62" />
          <IsoBox x={3.6} y={4.6} w={0.9} d={0.9} h={0.8} top="#F2D27A" left="#E0BD5F" right="#C9A54A" />
          <IsoBox x={6.6} y={4.6} w={0.9} d={0.9} h={0.8} top="#F2D27A" left="#E0BD5F" right="#C9A54A" />
          <IsoBox x={3.3} y={3.2} z={1.2} w={0.8} d={0.6} h={0.25} top="#F7F1E5" left="#E86A92" right="#C9557A" />
        </g>
      )}
      {id === "kitchen" && (
        <g>
          <IsoShell floor="#F3E6D3" floorLine="#E0CFB6" wallA="#FFF3E1" wallB="#FBEBD5" trim="#E8CBA2" />
          {[0, 2, 4, 6, 8].map((x) =>
            [0, 2, 4, 6, 8].map((y) => ((x + y) / 2) % 2 === 0 && <polygon key={`${x}-${y}`} points={pts([[x, y, 0], [x + 2, y, 0], [x + 2, y + 2, 0], [x, y + 2, 0]])} fill="#EAD7BC" stroke="none" />)
          )}
          <Window wall="A" a={4} b={6.5} />
          <IsoBox x={1} y={0.1} w={6.5} d={1.3} h={1.5} top="#F7F1E5" left="#9FD3C7" right="#86C2B4" />
          <IsoBox x={5} y={0.3} z={1.5} w={1} d={0.8} h={0.06} top="#555" left="#444" right="#333" />
          <IsoBox x={0.1} y={1.2} w={1.3} d={1.3} h={3.2} top="#E6F4EF" left="#BFE3D6" right="#A6D3C4" />
          <IsoBox x={4} y={5} w={2.4} d={2.4} h={1.2} top="#E9C9A0" left="#D7B083" right="#C49A6C" />
          <IsoBox x={4.6} y={5.6} z={1.2} w={1.2} d={1.2} h={0.15} top="#FFFDF7" left="#F2D27A" right="#E0BD5F" />
          {[[3.2, 5.6], [6.6, 5.8], [4.8, 7.6]].map(([x, y]) => (
            <IsoBox key={`${x}${y}`} x={x} y={y} w={0.7} d={0.7} h={0.8} top="#F2A9A0" left="#E08D84" right="#C8766E" />
          ))}
          <WallRectB y1={4} y2={7} z1={2.8} z2={3.4} fill="#C9A47E" />
        </g>
      )}
      {id === "garden" && (
        <g>
          <IsoShell floor="#BFE3A5" floorLine="#A9D48D" noWalls />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <g key={i}>
              <IsoBox x={i + 0.05} y={0} w={0.18} d={0.18} h={1.3} top="#F7F1E5" left="#EADBC6" right="#D8C3A8" />
              <IsoBox x={0} y={i + 0.05} w={0.18} d={0.18} h={1.3} top="#F7F1E5" left="#EADBC6" right="#D8C3A8" />
            </g>
          ))}
          <IsoBox x={0} y={0} z={0.9} w={10} d={0.1} h={0.15} top="#F7F1E5" left="#EADBC6" right="#D8C3A8" />
          <IsoBox x={0} y={0} z={0.9} w={0.1} d={10} h={0.15} top="#F7F1E5" left="#EADBC6" right="#D8C3A8" />
          <IsoBox x={4} y={0} w={2} d={10} h={0.04} top="#E9D2A8" left="#D8BE8E" right="#C9AC79" />
          <IsoBox x={6.8} y={5.5} w={2.4} d={2} h={0.08} top="#9FD3EE" left="#7FBFE0" right="#6AAED0" />
          <Tree x={1.2} y={1.2} s={1.3} />
          <Tree x={7.5} y={1.2} s={1.1} />
          <Tree x={1.5} y={6.5} s={1} />
          {[[2.5, 4], [3, 4.6], [7.2, 3.8], [8, 4.2], [2.6, 8.6]].map(([x, y]) => (
            <IsoBox key={`${x}${y}`} x={x} y={y} w={0.4} d={0.4} h={0.4} top="#F7A8C4" left="#E88AAA" right="#D17394" />
          ))}
        </g>
      )}
    </svg>
  );
}

/** Ảnh phòng: thử lần lượt các file ảnh, nếu thiếu hết thì vẽ SVG isometric riêng của phòng */
function RoomBackdrop({ room }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [room.id]);
  const src = room.images[idx];
  if (!src) return <RoomSVG id={room.id} />;
  return <img src={src} alt={room.id} className="h-full w-full object-contain" draggable={false} onError={() => setIdx((i) => i + 1)} />;
}

/* Màu tường & nền phòng: lớp phủ pastel trong suốt nhẹ, vẫn giữ rõ nét vẽ tay */
const WALL_TINTS = [
  { id: "none", vi: "Tự nhiên", en: "Natural", color: null, page: "#FFFDF7" },
  { id: "cream", vi: "Kem ấm", en: "Warm cream", color: "#FFE3B8", page: "#FFF6E6" },
  { id: "pink", vi: "Hồng phấn", en: "Powder pink", color: "#F9C6D3", page: "#FFF1F4" },
  { id: "mint", vi: "Xanh mint", en: "Mint", color: "#BDE8D4", page: "#F0FAF5" },
  { id: "sun", vi: "Vàng nắng", en: "Sunny yellow", color: "#FBE7A1", page: "#FFFBEA" },
  { id: "sky", vi: "Xanh biển nhạt", en: "Light sea blue", color: "#C3DFF5", page: "#F0F7FD" },
  { id: "lavender", vi: "Tím lavender", en: "Lavender", color: "#D9CBF2", page: "#F6F2FD" },
];
const WALL_BY_ID = Object.fromEntries(WALL_TINTS.map((w) => [w.id, w]));
function WallTint({ id, room }) {
  const w = WALL_BY_ID[id];
  if (!w?.color || !room?.wallMask) return null;
  /* Chỉ tô phần tường bên trong phòng: mặt nạ room-wall-mask.png (cùng tỉ lệ 1700×995 với ảnh phòng)
     loại trừ sàn gỗ, cửa sổ, ván ốp và mọi thứ ngoài khung phòng. Nằm dưới đồ nội thất (z-1). */
  const mask = `url(${room.wallMask}) center / 100% 100% no-repeat`;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[1]"
      style={{ background: w.color, mixBlendMode: "multiply", opacity: 0.42, WebkitMask: mask, mask }}
    />
  );
}

/* Ánh sáng cho phòng ngoài trời (Vườn): phủ đúng hình ảnh vườn, không tràn ra nền */
const LIGHT_BY_ID = Object.fromEntries(GARDEN_LIGHTS.map((g) => [g.id, g]));
function GardenLight({ id, room }) {
  const o = LIGHT_BY_ID[id]?.overlay;
  if (!o || !room?.bg) return null;
  const mask = `url(${room.bg}) center / contain no-repeat`;
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]" style={{ ...o, WebkitMask: mask, mask }} />;
}

/** Phòng: ảnh nền + đồ trang trí + (Phòng Thám Hiểm) 6 vật phẩm Unit 5.
    Chế độ Sắp xếp: kéo thả MỌI món (6 vật phẩm đã mở + đồ mua), phóng to/thu nhỏ, lật.
    Vị trí vật phẩm cốt lõi lưu trong layout dưới dạng { uid: "core-n", core: n, x, y, s, f }. */
/* Chỗ đứng mặc định khi vào phòng (bếp: ô gạch trống giữa quầy và tủ lạnh, không khuất sau bàn ăn) */
const ROOM_SPAWN = { kitchen: { x: 58, y: 31 } };

function ExplorerRoom({ sleeping = false, gender, onWake, stars, onOpen, layout = [], arranging = false, onLayoutChange, sel, setSel, onAvatarClick, room = ROOMS[3], core = true, wall, light, allOpen = false }) {
  const { L } = useLang();
  const avatar = useContext(AvatarCtx);
  const pass = UNIT5_META.passStars;
  const unlocked = (n) => allOpen || n === 1 || (stars[n - 1] || 0) >= pass;
  const current = UNIT5_ROUNDS.find((r) => unlocked(r.id) && !(stars[r.id] >= 1))?.id;
  const boxRef = useRef(null);
  const drag = useRef(null);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const changeRef = useRef(onLayoutChange);
  changeRef.current = onLayoutChange;
  const [dragging, setDragging] = useState(null);
  const w = useWalker(ROOM_SPAWN[room.id] || { x: 47, y: 16 });

  const toPct = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((r.bottom - e.clientY) / r.height) * 100 };
  };
  /* Kéo thả: pointerdown trên món đồ + pointermove/pointerup gắn vào window */
  const onDown = (e, it) => {
    if (!arranging) return;
    e.preventDefault();
    e.stopPropagation();
    if (!layoutRef.current.some((l) => l.uid === it.uid)) {
      const nextL = [...layoutRef.current, it];
      layoutRef.current = nextL;
      changeRef.current(nextL);
    }
    setSel(it.uid);
    const p = toPct(e);
    drag.current = { uid: it.uid, dx: it.x - p.x, dy: it.y - p.y };
    setDragging(it.uid);
    const move = (ev) => {
      if (!drag.current || !boxRef.current) return;
      ev.preventDefault();
      const q = toPct(ev);
      const { uid, dx, dy } = drag.current;
      const nextL = layoutRef.current.map((l) => (l.uid === uid ? { ...l, x: Math.max(2, Math.min(98, q.x + dx)), y: Math.max(0, Math.min(92, q.y + dy)) } : l));
      layoutRef.current = nextL;
      changeRef.current(nextL);
    };
    const up = () => {
      drag.current = null;
      setDragging(null);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      sfx("tap");
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  const onFloor = (e) => {
    if (arranging) {
      setSel(null);
      return;
    }
    const p = toPct(e);
    const boxes = [];
    for (const l of layoutRef.current) {
      if (l.core) continue;
      const d = DECOR_BY_ID[l.id];
      if (d && blocksWalk(d.id, d.cat)) boxes.push(footprint(l.x, l.y, d.w * (l.s || 1)));
    }
    if (core)
      ITEM_SPOTS.forEach(({ round, left, bottom, width }, i) => {
        if (i !== 0 && i !== 2) return; // giường & bàn học cản đường
        const saved = layoutRef.current.find((l) => l.core === round.id);
        if (!unlocked(round.id)) return;
        const x = saved ? saved.x : left, y = saved ? saved.y : bottom;
        boxes.push(footprint(x, y, width * ((saved && saved.s) || 1)));
      });
    const path = resolveWalk(room.id, w.pos, p, boxes);
    const go = (k) => k < path.length && w.walkTo(path[k].x, path[k].y, () => go(k + 1));
    go(0);
  };
  const decorItems = layout.filter((l) => !l.core && DECOR_BY_ID[l.id]);
  const coreItems = core
    ? ITEM_SPOTS.map(({ round, left, bottom, width }) => {
        const saved = layout.find((l) => l.core === round.id);
        return { round, width, it: saved || { uid: `core-${round.id}`, core: round.id, x: left, y: bottom, s: 1, f: false } };
      })
    : [];
  const zOf = (y) => Math.round(100 - y);
  /* Thú cưng đặt lên giường luôn nằm lớp TRÊN giường */
  const bedIt = core && unlocked(1) ? coreItems.find((c) => c.round.id === 1) : null;
  const bedZ = bedIt ? Math.max(3, 10 + zOf(bedIt.it.y) + (bedIt.it.z || 0)) : 0;
  const petOverBed = (it, d) => {
    if (!bedIt || d.cat !== "pets") return false;
    const bw = bedIt.width * (bedIt.it.s || 1);
    return Math.abs(it.x - bedIt.it.x) < bw * 0.5 && it.y >= bedIt.it.y - 2 && it.y <= bedIt.it.y + bw * 0.9;
  };
  const selRing = (uid) => (sel === uid ? "rounded-xl outline-dashed outline-2 outline-[#E86A92]" : "");

  return (
    <div ref={boxRef} className={`relative isolate mx-auto w-full touch-none select-none ${arranging ? "cursor-move" : "cursor-pointer"}`} style={{ aspectRatio: "1700 / 995" }}>
      <RoomBackdrop room={room} />
      {room.outdoor ? <GardenLight id={light} room={room} /> : <WallTint id={wall} room={room} />}
      {/* lớp sàn: bấm để nhân vật đi tới (hoặc bỏ chọn khi đang sắp xếp) */}
      <div className="absolute inset-0 z-[2]" onPointerDown={onFloor} />
      {/* Đồ trang trí do học sinh tự sắp xếp */}
      {decorItems.map((it) => {
        const d = DECOR_BY_ID[it.id];
        return (
          <div
            key={it.uid}
            onPointerDown={(e) => onDown(e, it)}
            onDragStart={(e) => e.preventDefault()}
            className={`absolute touch-none ${arranging ? (dragging === it.uid ? "cursor-grabbing" : "cursor-grab") : "pointer-events-none"} ${selRing(it.uid)}`}
            style={{
              left: `${it.x}%`,
              bottom: `${it.y}%`,
              width: `${d.w * (it.s || 1)}%`,
              transform: `translateX(-50%) scaleX(${it.f ? -1 : 1})`,
              zIndex: arranging && dragging === it.uid ? 1000 : petOverBed(it, d) ? bedZ + 6 + Math.max(0, it.z || 0) : Math.max(3, 10 + zOf(it.y) + (it.z || 0)),
            }}
          >
            <DecorArt id={it.id} className="pointer-events-none h-auto w-full drop-shadow-[0_3px_0_rgba(74,53,37,.2)]" />
          </div>
        );
      })}
      {/* 6 vật phẩm Unit 5 – bấm để vào Level, kéo được khi Sắp xếp phòng */}
      {coreItems.filter(({ round }) => unlocked(round.id)).map(({ round, width, it }) => {
        const open = unlocked(round.id);
        const st = stars[round.id] || 0;
        const isCur = current === round.id;
        const movable = arranging && open;
        return (
          <div
            key={round.id}
            role="button"
            tabIndex={0}
            onPointerDown={(e) => movable && onDown(e, it)}
            onDragStart={(e) => e.preventDefault()}
            title={L(round.item, round.itemEn)}
            className={`group absolute touch-none ${arranging ? (movable ? (dragging === it.uid ? "cursor-grabbing" : "cursor-grab") : "pointer-events-none opacity-50") : "pointer-events-none"} ${selRing(it.uid)}`}
            style={{ left: `${it.x}%`, bottom: `${it.y}%`, width: `${width * (it.s || 1)}%`, transform: "translateX(-50%)", zIndex: arranging && dragging === it.uid ? 1000 : Math.max(3, 10 + zOf(it.y) + (it.z || 0)) }}
          >
            {sleeping && round.id === 1 ? (
              <div className="relative">
                <style>{SLEEP_CSS}</style>
                <img src={`/avatars/sleep_${gender === "girl" ? "girl" : "boy"}.png`} alt="" draggable={false} className="pointer-events-none w-full" style={{ animation: "wh-breathe 3.2s ease-in-out infinite", transformOrigin: "50% 100%", filter: "drop-shadow(0 3px 0 rgba(74,53,37,.3))" }} />
                {[0, 1.1, 2.2].map((d, k) => (
                  <span key={k} className="pointer-events-none absolute font-title font-black text-[#C9D2FF]" style={{ right: `${12 - k * 4}%`, top: `${-4 - k * 9}%`, fontSize: `clamp(${12 + k * 4}px, ${1.2 + k * 0.4}vw, ${20 + k * 6}px)`, animation: `wh-zzz 3.3s ${d}s ease-out infinite` }}>
                    Z
                  </span>
                ))}
              </div>
            ) : (
              <img
                src={round.sticker}
                alt={L(round.item, round.itemEn)}
                draggable={false}
                className="pointer-events-none w-full transition group-hover:scale-105"
                style={{
                  transform: it.f ? "scaleX(-1)" : undefined,
                  filter: "drop-shadow(0 3px 0 rgba(74,53,37,.3))",
                }}
              />
            )}
          </div>
        );
      })}
      {sleeping && (
        <>
          <div className="pointer-events-none absolute inset-0 z-[150] rounded-[inherit]" style={{ background: "radial-gradient(ellipse at 28% 55%, rgba(255,214,150,.18), rgba(40,46,110,.42) 60%, rgba(22,24,70,.55))", mixBlendMode: "multiply" }} />
          <div className="wh-pop absolute right-[3%] top-[4%] z-[160] w-[min(300px,42%)] rounded-2xl border border-[#C9C3E8] bg-[#FFFDF7]/95 p-3 text-[#3B3566] shadow-lg">
            <div className="font-title text-lg font-extrabold">🌙 {L("Chúc bạn ngủ ngon!", "Good night!")}</div>
            <div className="mt-1 text-xs font-bold leading-snug sm:text-sm">{L("Sáng mai năng lượng hồi 5/5 và bạn nhận +30 Xu Thưởng Ngủ Ngon.", "Tomorrow your energy refills to 5/5 and you get +30 Good-night coins.")}</div>
            <Btn tone="brown" className="mt-2 w-full" onClick={onWake}>
              ☀️ {L("Thức dậy", "Wake up")}
            </Btn>
          </div>
        </>
      )}
      {/* Nhân vật của học sinh: bấm sàn để đi, bấm vào nhân vật để mở Cửa hàng & Tủ đồ */}
      {!sleeping && <button
        type="button"
        onClick={() => !arranging && !w.walking && onAvatarClick && onAvatarClick()}
        title={L("Cửa hàng & Tủ đồ", "Shop & Wardrobe")}
        className={`absolute ${arranging ? "pointer-events-none opacity-70" : ""}`}
        style={{
          left: `${w.pos.x}%`,
          bottom: `${w.pos.y}%`,
          width: "7.5%",
          transform: "translateX(-50%)",
          zIndex: arranging ? 5 : 10 + zOf(w.pos.y) + 1,
          transition: `left ${w.dur}ms linear, bottom ${w.dur}ms linear`,
        }}
      >
        <AvatarFigure a={avatar} walking={w.walking} facing={w.facing} className="w-full drop-shadow-[0_3px_0_rgba(74,53,37,.3)]" />
      </button>}
    </div>
  );
}

/* Thanh công cụ của chế độ Sắp xếp phòng */
function ArrangeBar({ layout, decorOwned, sel, setSel, onChange, onSave, onCancel, otherPlaced = [] }) {
  const { L } = useLang();
  const placedCount = (id) => layout.filter((l) => l.id === id).length + otherPlaced.filter((l) => l.id === id).length;
  const available = DECOR.filter((d) => (decorOwned[d.id] || 0) - placedCount(d.id) > 0);
  const cur = layout.find((l) => l.uid === sel);
  const upd = (patch) => onChange(layout.map((l) => (l.uid === sel ? { ...l, ...patch } : l)));
  return (
    <div className="mt-3 rounded-[22px] border border-[#D9C4A8] bg-[#FFFDF7] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto font-title text-lg font-extrabold">🪄 <TU en="Arrange room" vi="Sắp xếp phòng" /></div>
        {cur && (
          <>
            <Btn small tone="cream" onClick={() => upd({ s: Math.max(0.5, (cur.s || 1) - 0.15) })}>
              － <TU en="Smaller" vi="Thu nhỏ" />
            </Btn>
            <Btn small tone="cream" onClick={() => upd({ s: Math.min(2.2, (cur.s || 1) + 0.15) })}>
              ＋ <TU en="Bigger" vi="Phóng to" />
            </Btn>
            <Btn small tone="cream" onClick={() => upd({ f: !cur.f })}>
              ⇋ <TU en="Flip" vi="Lật" />
            </Btn>
            <Btn small tone="cream" onClick={() => upd({ z: Math.min(200, (cur.z || 0) + 20) })}>
              ⬆ <TU en="Bring forward" vi="Đưa lên trước" />
            </Btn>
            <Btn small tone="cream" onClick={() => upd({ z: Math.max(-120, (cur.z || 0) - 20) })}>
              ⬇ <TU en="Send back" vi="Đẩy ra sau" />
            </Btn>
            {!cur.core && (
              <Btn
                small
                tone="pink"
                onClick={() => {
                  onChange(layout.filter((l) => l.uid !== sel));
                  setSel(null);
                }}
              >
                ↩ <TU en="Put away" vi="Cất vào kho" />
              </Btn>
            )}
          </>
        )}
        <Btn small tone="wood" onClick={onCancel}>
          <TU en="Cancel" vi="Hủy" />
        </Btn>
        <Btn small tone="brown" onClick={onSave}>
          💾 <TU en="Save layout" vi="Lưu bố cục" />
        </Btn>
      </div>
      <div className="mt-1 text-sm font-bold text-[#8A6D52]"><TU en="Drag any item, including the 6 unlocked Unit 5 items · select one to resize, flip or change its layer." vi="Kéo thả mọi món đồ, kể cả 6 vật phẩm đã mở · chọn một món để phóng to/thu nhỏ, lật hoặc đổi lớp." /></div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
        {available.length === 0 && <div className="rounded-xl bg-[#F5E6D3] px-3 py-2 text-sm font-bold"><TU en="Storage is empty – buy decor in the 🛍️ Shop or open a blind box!" vi="Kho đang trống – mua đồ ở Cửa hàng hoặc mở Túi mù nhé!" /></div>}
        {available.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => {
              const uid = `${d.id}-${Date.now()}`;
              const sp = starterSpot(d.id);
              onChange([...layout, { uid, id: d.id, x: sp ? sp.x : 50, y: sp ? sp.y : 22, s: 1, f: false, z: sp ? sp.z || 0 : 0 }]);
              setSel(uid);
              sfx("pop");
            }}
            className="w-24 shrink-0 rounded-2xl border border-[#D9C4A8] bg-white p-1.5 text-center"
          >
            <DecorArt id={d.id} className="mx-auto h-14 w-14" />
            <div className="text-[11px] font-extrabold leading-tight">{L(d.name, d.en)}</div>
            <div className="text-[11px] font-black text-[#8A6D52]">x{(decorOwned[d.id] || 0) - placedCount(d.id)}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   19. ĐỒ TRANG TRÍ NHÀ (100% ảnh vẽ tay) – Cửa hàng, Túi mù, Tủ đồ & Nhân vật
   --------------------------------------------------------------------------- */
const DECOR_CATS = [
  { id: "plants", name: "🌿 Cây cảnh & Hoa" },
  { id: "lights", name: "🏮 Đèn & Tranh kỳ quan" },
  { id: "furniture", name: "🪑 Kệ sách & Bàn ghế gỗ" },
  { id: "rugs", name: "🧶 Thảm & Gối lười" },
  { id: "pets", name: "🐾 Thú cưng" },
];
/* 100% ảnh AI vẽ tay (public/items). hidden = món cũ không bán nữa nhưng vẫn hiện đúng ảnh trong phòng đã xếp */
const DECOR = [
  // 🌿 Cây cảnh & Hoa
  { id: "decor_2", name: "Chậu trầu bà", en: "Pothos plant", cat: "plants", price: 45, w: 7, img: "/items/decor_2.png" },
  { id: "bonsai", name: "Bonsai hoa đào", en: "Cherry blossom bonsai", cat: "plants", price: 60, w: 6, img: "/items/decor2_1.png" },
  { id: "lotus", name: "Dương xỉ treo", en: "Hanging fern", cat: "plants", price: 50, w: 7, img: "/items/decor2_2.png" },
  { id: "monstera", name: "Chậu cây xanh", en: "Potted plants", cat: "plants", price: 40, w: 7, img: "/items/plants_potted.png" },
  // 🏮 Đèn & Tranh kỳ quan
  { id: "decor_3", name: "Dây đèn ngôi sao", en: "Star string lights", cat: "lights", price: 60, w: 16, img: "/items/decor_3.png" },
  { id: "decor_7", name: "Đèn bàn xanh", en: "Green desk lamp", cat: "lights", price: 40, w: 5, img: "/items/decor_7.png" },
  { id: "lantern_red", name: "Đèn lồng đỏ", en: "Red silk lantern", cat: "lights", price: 50, w: 4.5, img: "/items/decor2_3.png" },
  { id: "floor_lamp", name: "Đèn cây đứng", en: "Floor lamp", cat: "lights", price: 55, w: 5, img: "/items/decor2_4.png" },
  { id: "decor_4", name: "Tranh Vịnh Hạ Long", en: "Ha Long Bay painting", cat: "lights", price: 75, w: 8, img: "/items/decor_4.png" },
  { id: "paint_fansipan", name: "Tranh đỉnh Fansipan", en: "Fansipan painting", cat: "lights", price: 70, w: 8, img: "/items/decor2_6.png" },
  { id: "paint_bangioc", name: "Tranh thác Bản Giốc", en: "Ban Gioc Waterfall painting", cat: "lights", price: 70, w: 6.5, img: "/items/decor2_5.png" },
  // 🪑 Kệ sách & Bàn ghế gỗ
  { id: "decor_1", name: "Kệ sách gỗ lớn", en: "Big wooden bookshelf", cat: "furniture", price: 90, w: 10, img: "/items/decor_1.png" },
  { id: "decor_8", name: "Quả địa cầu cổ", en: "Antique globe", cat: "furniture", price: 65, w: 6, img: "/items/decor_8.png" },
  { id: "decor_9", name: "Đàn guitar", en: "Guitar", cat: "furniture", price: 80, w: 6, img: "/items/decor_9.png" },
  { id: "wood_chair", name: "Ghế gỗ", en: "Wooden chair", cat: "furniture", price: 45, w: 6, img: "/items/decor2_7.png" },
  { id: "side_table", name: "Bàn trà tròn", en: "Round tea table", cat: "furniture", price: 55, w: 7, img: "/items/decor2_8.png" },
  { id: "drawer", name: "Tủ ngăn kéo xanh mint", en: "Mint chest of drawers", cat: "furniture", price: 80, w: 8, img: "/items/decor2_9.png" },
  // 🧶 Thảm & Gối lười
  { id: "decor_5", name: "Thảm tròn pastel", en: "Pastel round rug", cat: "rugs", price: 55, w: 17, img: "/items/decor_5.png" },
  { id: "decor_6", name: "Gối lười vàng", en: "Yellow bean bag", cat: "rugs", price: 60, w: 9, img: "/items/decor_6.png" },
  { id: "rug_stripe", name: "Thảm sọc pastel", en: "Striped pastel rug", cat: "rugs", price: 50, w: 15, img: "/items/petrug_5.png" },
  { id: "floor_cushion", name: "Nệm ngồi xanh mint", en: "Mint floor cushion", cat: "rugs", price: 35, w: 6, img: "/items/petrug_6.png" },
  // 🐾 Thú cưng
  { id: "cat_tabby", name: "Mèo cam ngủ", en: "Sleeping orange cat", cat: "pets", price: 100, w: 6, img: "/items/petrug_1.png" },
  { id: "corgi", name: "Cún Corgi", en: "Corgi puppy", cat: "pets", price: 110, w: 7.5, img: "/items/petrug_2.png" },
  { id: "baby_dragon", name: "Rồng con", en: "Baby dragon", cat: "pets", price: 150, w: 7.5, img: "/items/petrug_3.png" },
  { id: "bunny", name: "Thỏ trắng", en: "Bunny", cat: "pets", price: 90, w: 6, img: "/items/petrug_4.png" },
  // món cũ (đã thay bằng bản vẽ tay ở trên) – chỉ để phòng cũ vẫn hiện ảnh
  { id: "cactus", name: "Chậu cây xanh", en: "Potted plants", cat: "plants", price: 30, w: 4.5, img: "/items/plants_potted.png", hidden: true },
  { id: "sunflower", name: "Chậu cây xanh", en: "Potted plants", cat: "plants", price: 45, w: 5, img: "/items/plants_potted.png", hidden: true },
  { id: "paint_halong", name: "Tranh Vịnh Hạ Long", en: "Ha Long Bay painting", cat: "lights", price: 70, w: 8, img: "/items/decor_4.png", hidden: true },
  { id: "bookshelf", name: "Kệ sách gỗ", en: "Bookshelf", cat: "furniture", price: 90, w: 9, img: "/items/bookshelf_full.png", hidden: true },
  { id: "rug_round", name: "Thảm tròn", en: "Round rug", cat: "rugs", price: 50, w: 14, img: "/items/rug_round_fluffy.png", hidden: true },
  { id: "beanbag", name: "Gối lười", en: "Bean bag", cat: "rugs", price: 60, w: 8, img: "/items/beanbag_sofa.png", hidden: true },
];
DECOR.push(...ROOM_ITEMS);
const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));
/* Vị trí đẹp sẵn của một món (lấy từ bố cục mẫu) */
const STARTER_SPOT = Object.fromEntries(Object.values(STARTER_LAYOUT).flat().map((l) => [l.id, l]));
const starterSpot = (id) => STARTER_SPOT[id] || null;
const BLIND_BOX_PRICE = 80;

function DecorArt({ id, className = "" }) {
  const it = DECOR_BY_ID[id];
  const { L } = useLang();
  if (!it) return null;
  return <ImgThumb src={it.img} alt={L(it.name, it.en)} className={className} />;
}

/* Ô thẻ vật phẩm chung cho Cửa hàng / Tủ đồ */
function ItemTile({ children, name, sub, active, locked, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex w-full flex-col items-center rounded-2xl border-[1.5px] p-2 text-center transition ${
        active ? "border-[#2E8A57] bg-[#DDF2E3] shadow-[0_0_0_3px_rgba(62,158,107,.3)]" : "border-[#D9C4A8] bg-white hover:bg-[#FBF3E6]"
      }`}
    >
      <div className={`grid h-20 w-full place-items-center ${locked ? "opacity-55 grayscale" : ""}`}>{children}</div>
      <div className="mt-1 text-[13px] font-extrabold leading-tight">{name}</div>
      {sub && <div className="text-xs font-black text-[#8A6D52]">{sub}</div>}
      {locked && (
        <span className="absolute right-1 top-1">
          <LockIcon size={20} />
        </span>
      )}
    </button>
  );
}

/* ---------------- PHÒNG THAY ĐỒ (2 cột): bục thử đồ + tủ đồ 3 tab ---------------- */
function ImgThumb({ src, alt, className = "" }) {
  const ok = useImgOk(src);
  if (ok === false)
    return (
      <div className={`grid place-items-center rounded-xl border-2 border-dashed border-[#C9B29A] bg-[#FBF3E6] px-1 text-center text-[11px] font-black text-[#9A7B5E] ${className}`}>
        No image
      </div>
    );
  return <img src={src} alt={alt} draggable={false} className={`select-none object-contain ${className}`} />;
}

/* Bảng nhỏ "Cách kiếm Xu" – hiện trong Cửa hàng & Phòng thay đồ */
function EarnCoins({ compact }) {
  const { t } = useLang();
  return (
    <div className={`rounded-2xl border-2 border-dashed border-[#C98A10] bg-[#FFF7E0] ${compact ? "p-2" : "p-3"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <div className="font-black">{stripEmoji(t("earnTitle"))}</div>
        <div className="text-xs font-black text-[#8A6D52]">{t("priceRange")}</div>
      </div>
      <div className="mt-1 grid grid-cols-2 gap-1 text-xs font-extrabold md:grid-cols-4">
        {["earn1", "earn2", "earn3", "earn4"].map((k) => (
          <div key={k} className="rounded-lg bg-white px-2 py-1">
            {t(k)}
          </div>
        ))}
      </div>
    </div>
  );
}

const WEAR_SLOTS = ["head", "eyes", "neck", "back", "pet"];
/* CỬA HÀNG & TỦ ĐỒ (1 modal): Trang phục · Phụ kiện · Thú cưng · Nội thất · Màu tường & Nền */
const WARD_TABS = [
  ["outfit", { vi: "Trang phục", en: "Outfits" }],
  ["acc", { vi: "Phụ kiện", en: "Accessories" }],
  ["pet", { vi: "Thú cưng", en: "Pets" }],
  ["decor", { vi: "Nội thất", en: "Furniture" }],
  ["wall", { vi: "Màu tường & Nền", en: "Wall & background" }],
];

function Wardrobe({ avatar, owned, coins, totalStars, onSave, onAutoSave, onBuy, onClose, decorOwned = {}, onBlindBox, wall, onWall, roomId = "explore", light, onLight }) {
  const [a, setA] = useState(() => normAvatar(avatar));
  const [tab, setTab] = useState("outfit");
  const [cat, setCat] = useState("plants");
  /* Lọc Nội thất theo phòng: mặc định là phòng học sinh đang đứng */
  const [roomF, setRoomF] = useState("current");
  const decorRoom = roomF === "current" ? roomId : roomF;
  const curRoom = ROOMS.find((r) => r.id === roomId) || ROOMS[3];
  const [reveal, setReveal] = useState(null);
  const [fx, setFx] = useState(0);
  const { t, L } = useLang();
  const isOwned = (it) => !it.price || owned.includes(it.id);
  // tự lưu nhân vật (mặc/tháo/mua xong là dùng ngay, không cần bấm Lưu)
  const autoRef = useRef(onAutoSave);
  autoRef.current = onAutoSave;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const tm = setTimeout(() => autoRef.current && autoRef.current(a), 500);
    return () => clearTimeout(tm);
  }, [a]);
  const pop = (next) => {
    setA(next);
    setFx((k) => k + 1);
    sfx("ting");
  };
  // mua bằng Xu → mở khóa và mặc luôn
  const tryBuy = (it, via) => {
    const isOutfit = !!OUTFIT_BY_ID[it.id];
    if (onBuy({ ...it, kind: isOutfit ? "costume" : "acc" }, via)) {
      sfx("unlock");
      pop(isOutfit ? { ...a, outfit: it.id } : { ...a, [it.slot]: it.id });
    } else sfx("bad");
  };
  const pickOutfit = (o) => {
    if (!isOwned(o)) return;
    pop({ ...a, outfit: o.id });
  };
  // mỗi lớp (slot) giữ 1 món; các lớp khác giữ nguyên → đeo cùng lúc mũ + kính + ba lô/vật cầm tay + thú cưng
  const toggleAcc = (it) => {
    if (!isOwned(it)) return;
    const on = a[it.slot] === it.id;
    pop({ ...a, [it.slot]: on ? null : it.id });
  };
  const setOff = (id, k, v) => {
    const cur = offOf(a, id);
    setA({ ...a, offs: { ...(a.offs || {}), [id]: { ...cur, [k]: v } } });
  };
  const setGender = (g) => {
    if (g === a.gender) return;
    pop({ ...a, gender: g, outfit: `${g}_default` });
  };
  const worn = WEAR_SLOTS.filter((sl) => a[sl] && ACC_BY_ID[a[sl]]);

  const priceBtns = (it) =>
    isOwned(it) ? null : (
      <div className="mt-1 grid gap-1">
        <Btn small tone="cream" disabled={coins < it.price} onClick={() => tryBuy(it, "coins")}>
          {L(`Mua · ${it.price} xu`, `Buy · ${it.price}`)}
        </Btn>
        {it.stars && (
          <Btn small tone="green" disabled={totalStars < it.stars} onClick={() => tryBuy(it, "stars")}>
            {t("needStars", { n: it.stars })}
          </Btn>
        )}
      </div>
    );
  const slider = (id, k, min, max, step, label) => (
    <label className="block">
      <span className="text-[11px] font-black text-[#8A6D52]">{label}</span>
      <input type="range" min={min} max={max} step={step} value={offOf(a, id)[k]} onChange={(e) => setOff(id, k, Number(e.target.value))} className="w-full accent-[#E86A92]" />
    </label>
  );

  return (
    <Modal wide title={L("Cửa hàng & Tủ đồ", "Shop & Wardrobe")} onClose={onClose}>
      <div className="grid gap-4 md:grid-cols-[minmax(250px,330px)_1fr]">
        {/* CỘT TRÁI – BỤC THỬ ĐỒ */}
        <div className="flex flex-col items-center rounded-[24px] border-[1.5px] border-[#CDB59A] bg-gradient-to-b from-[#FFF4DE] to-[#F5E6D3] p-3">
          <div className="relative z-10 flex w-full gap-1 rounded-full border border-[#D9C4A8] bg-white p-1">
            {["boy", "girl"].map((g) => (
              <button key={g} type="button" onClick={() => setGender(g)} className={`flex-1 rounded-full py-1.5 font-black transition ${a.gender === g ? "bg-[#4A3525] text-white" : "hover:bg-[#F5E6D3]"}`}>
                {t(g)}
              </button>
            ))}
          </div>
          {/* chừa khoảng trống phía trên & hai bên để mũ, ba lô, thú cưng không bị cắt */}
          <div className="relative mt-2 w-full overflow-visible pt-[24%]">
            <div className="relative mx-auto w-[44%] pb-[9%]">
              <AvatarFigure a={a} bounceKey={fx} sparkle={fx > 0} className="relative z-[2] w-full overflow-visible drop-shadow-[0_4px_0_rgba(74,53,37,.25)]" />
            </div>
            <svg viewBox="0 0 200 46" className="absolute bottom-0 left-1/2 w-[82%] -translate-x-1/2" aria-hidden="true">
              <ellipse cx="100" cy="30" rx="96" ry="14" fill="#B07A4F" stroke="#4A3525" strokeWidth="3" />
              <ellipse cx="100" cy="20" rx="96" ry="14" fill="#D9A877" stroke="#4A3525" strokeWidth="3" />
              <ellipse cx="100" cy="19" rx="70" ry="8" fill="none" stroke="#B07A4F" strokeWidth="2" strokeDasharray="6 5" />
            </svg>
          </div>
          {/* các lớp đang mặc + thanh trượt riêng cho từng lớp */}
          <div className="mt-3 w-full">
            <div className="mb-1 text-xs font-black uppercase text-[#8A6D52]">{t("layers")}</div>
            {worn.length ? (
              <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {worn.map((sl) => {
                  const it = ACC_BY_ID[a[sl]];
                  return (
                    <div key={sl} className="rounded-2xl border border-[#D9C4A8] bg-white p-2">
                      <div className="flex items-center gap-2">
                        <ImgThumb src={accImg(it.id)} alt="" className="h-9 w-9" />
                        <div className="min-w-0 flex-1 leading-tight">
                          <div className="text-[11px] font-black uppercase text-[#8A6D52]">{t(`slot_${sl}`)}</div>
                          <div className="truncate text-sm font-extrabold">{L(it.name, it.en)}</div>
                        </div>
                        <button type="button" onClick={() => pop({ ...a, [sl]: null })} className="rounded-full border border-[#D9C4A8] px-2 text-xs font-black hover:bg-[#FCE1E0]">
                          ✕ {t("removeIt")}
                        </button>
                      </div>
                      <div className="mt-1 grid grid-cols-3 gap-2">
                        {slider(it.id, "y", -20, 20, 0.5, t("upDown"))}
                        {slider(it.id, "x", -25, 25, 0.5, t("leftRight"))}
                        {slider(it.id, "s", 0.6, 1.5, 0.05, t("size"))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center text-xs font-bold text-[#8A6D52]">{t("nothingWorn")}</div>
            )}
          </div>
          <div className="mt-3 flex w-full gap-2">
            <Btn small tone="cream" className="flex-1" onClick={() => pop({ ...DEFAULT_AVATAR2, gender: a.gender, outfit: `${a.gender}_default` })}>
              {t("reset")}
            </Btn>
            <Btn small tone="brown" className="flex-1" onClick={() => onSave(a)}>
              {t("save")}
            </Btn>
          </div>
          <div className="mt-2 rounded-full border border-[#D9C4A8] bg-[#FBE3A8] px-3 py-0.5 text-sm font-black">{t("coinsStars", { c: coins, s: totalStars })}</div>
        </div>

        {/* CỘT PHẢI – CỬA HÀNG & TỦ ĐỒ */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {WARD_TABS.map(([id, lb]) => (
              <Btn key={id} small tone={tab === id ? "selected" : "cream"} onClick={() => setTab(id)}>
                {L(lb.vi, lb.en)}
              </Btn>
            ))}
          </div>
          {tab === "outfit" && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {OUTFITS.filter((o) => o.gender === a.gender && (!o.hidden || isOwned(o))).map((o) => (
                <div key={o.id}>
                  <ItemTile name={L(o.name, o.en)} sub={a.outfit === o.id ? t("wearing") : !o.price ? t("free") : isOwned(o) ? t("owned") : null} active={a.outfit === o.id} locked={!isOwned(o)} onClick={() => pickOutfit(o)}>
                    <ImgThumb src={avatarImg(o.id)} alt={L(o.name, o.en)} className="h-20 w-full" />
                  </ItemTile>
                  {priceBtns(o)}
                </div>
              ))}
            </div>
          )}
          {(tab === "acc" || tab === "pet") && (
            <>
              {tab === "pet" && <div className="mb-1 text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{L("Đi cùng nhân vật", "Walks with you")}</div>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {ACC_ITEMS.filter((it) => (tab === "pet" ? it.tab === "pet" : it.tab !== "pet")).map((it) => (
                  <div key={it.id}>
                    <ItemTile
                      name={L(it.name, it.en)}
                      sub={a[it.slot] === it.id ? t("wearing") : `${t(`slot_${it.slot}`)}${!it.price ? ` · ${t("free")}` : isOwned(it) ? ` · ${t("owned")}` : ""}`}
                      active={a[it.slot] === it.id}
                      locked={!isOwned(it)}
                      onClick={() => toggleAcc(it)}
                    >
                      <ImgThumb src={accImg(it.id)} alt={L(it.name, it.en)} className="h-20 w-full" />
                    </ItemTile>
                    {priceBtns(it)}
                  </div>
                ))}
              </div>
            </>
          )}
          {(tab === "decor" || tab === "pet") && (
            <>
              {tab === "decor" && (
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{L("Phòng", "Room")}</span>
                  {["current", ...ROOM_FILTERS].map((id) => (
                    <button key={id} type="button" onClick={() => setRoomF(id)} className={`rounded-full border px-3 py-1 text-sm font-bold ${roomF === id ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white"}`}>
                      {id === "current" ? L(`Phòng hiện tại · ${t(`room_${roomId}`)}`, `This room · ${t(`room_${roomId}`)}`) : t(`room_${id}`)}
                    </button>
                  ))}
                </div>
              )}
              {tab === "decor" ? (
                decorRoom === "explore" && <div className="mb-2 flex flex-wrap gap-1.5">
                  {DECOR_CATS.filter((c) => c.id !== "pets").map((c) => (
                    <button key={c.id} type="button" onClick={() => setCat(c.id)} className={`rounded-full border px-3 py-1 text-sm font-bold ${cat === c.id ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white"}`}>
                      {stripEmoji(t(`cat_${c.id}`))}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mb-1 mt-4 text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{L("Sống trong phòng", "Lives in your room")}</div>
              )}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {DECOR.filter((d) => (tab === "pet" ? d.cat === "pets" : decorRoom === "explore" ? d.cat === cat : d.room === decorRoom) && !d.hidden).map((d) => (
                  <div key={d.id} className="rounded-2xl border border-[#E3D2BC] bg-white p-2 text-center">
                    <DecorArt id={d.id} className="mx-auto h-20 w-full" />
                    <div className="text-[13px] font-extrabold leading-tight">{L(d.name, d.en)}</div>
                    <div className="text-xs font-bold text-[#8A6D52]">{L(`Trong phòng: ${decorOwned[d.id] || 0}`, `In your rooms: ${decorOwned[d.id] || 0}`)}</div>
                    <Btn small keepIcon tone="cream" className="mt-1 w-full" disabled={coins < d.price} onClick={() => onBuy({ ...d, kind: "decor", targetRoom: tab === "decor" ? decorRoom : roomId }, "coins")}>
                      {L(`Mua · ${d.price} xu`, `Buy · ${d.price}`)}
                    </Btn>
                  </div>
                ))}
              </div>
              {tab === "decor" && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-[#D9C4A8] bg-[#FFFBF2] p-3">
                  <div className="mr-auto text-sm font-bold">
                    {L("Túi mù: nhận ngẫu nhiên 1 món đồ", "Blind box: get one random item")}
                    <div className="text-xs text-[#8A6D52]">{L("Đồ nội thất mua xong được đặt ngay vào phòng, kéo thả lại trong “Sắp xếp phòng”.", "Furniture goes straight into your room; move it in “Arrange room”.")}</div>
                  </div>
                  <Btn small tone="cream" disabled={coins < BLIND_BOX_PRICE} onClick={() => { const r = onBlindBox && onBlindBox(); if (r) setReveal(r); }}>
                    {L(`Mở túi mù · ${BLIND_BOX_PRICE} xu`, `Open box · ${BLIND_BOX_PRICE}`)}
                  </Btn>
                  {reveal && (
                    <div className="wh-pop flex w-full items-center gap-3 rounded-xl bg-white p-2">
                      {reveal.kind === "decor" ? <DecorArt id={reveal.id} className="h-16 w-16" /> : <ImgThumb src={reveal.kind === "costume" ? avatarImg(reveal.id) : accImg(reveal.id)} alt="" className="h-16 w-16" />}
                      <div className="font-bold">
                        {t("youGot")} <span className="font-extrabold">{L(reveal.name, reveal.en)}</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          {tab === "wall" && curRoom.outdoor && (
            <div>
              <div className="mb-2 text-sm font-bold text-[#8A6D52]">{L("Vườn ở ngoài trời nên không đổi màu tường. Chọn ánh sáng cho khu vườn nhé.", "The garden is outdoors, so it has no walls to paint. Pick the light for your garden.")}</div>
              <div className="grid grid-cols-3 gap-2">
                {GARDEN_LIGHTS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      sfx("ting");
                      onLight && onLight(g.id);
                    }}
                    className={`rounded-2xl border p-2 text-center transition ${(light || "sunny") === g.id ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white hover:bg-[#FBF3E6]"}`}
                  >
                    <div className="relative mx-auto h-16 w-full overflow-hidden rounded-xl border border-[#EFE3D3]">
                      <img src={curRoom.bg} alt="" className="h-full w-full object-cover" draggable={false} />
                      {g.overlay && <div className="absolute inset-0" style={g.overlay} />}
                    </div>
                    <div className="mt-1 text-sm font-bold">{L(g.vi, g.en)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {tab === "wall" && !curRoom.outdoor && (
            <div>
              <div className="mb-2 text-sm font-bold text-[#8A6D52]">{L("Chọn một tông màu nhẹ cho tường phòng. Nét vẽ tay vẫn giữ nguyên.", "Pick a soft tone for your room walls. The hand-drawn lines stay clear.")}</div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WALL_TINTS.map((wt) => (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => {
                      sfx("ting");
                      onWall && onWall(wt.id);
                    }}
                    className={`rounded-2xl border p-2 text-center transition ${(wall || "none") === wt.id ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white hover:bg-[#FBF3E6]"}`}
                  >
                    <div className="relative mx-auto h-16 w-full overflow-hidden rounded-xl border border-[#EFE3D3]">
                      <div className="relative h-full w-full">
                        <img src={curRoom.bg} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                        {wt.color && <div className="absolute inset-0" style={{ background: wt.color, mixBlendMode: "multiply", opacity: 0.42, WebkitMask: `url(${curRoom.wallMask}) center / contain no-repeat`, mask: `url(${curRoom.wallMask}) center / contain no-repeat` }} />}
                      </div>
                    </div>
                    <div className="mt-1 text-sm font-bold">{L(wt.vi, wt.en)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-4">
            <EarnCoins compact />
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* Màn chào mừng: 3 cô giáo đứng trước ngôi nhà (public/scenes/welcome_house.png) */
function WelcomeHouse({ onEnter, langBtn }) {
  const { t, L, vi } = useLang();
  const jpg = useImgOk("/scenes/welcome_house.jpg");
  const png = useImgOk("/scenes/welcome_house.png");
  const src = jpg ? "/scenes/welcome_house.jpg" : png ? "/scenes/welcome_house.png" : null;
  const ok = jpg === false && png === false ? false : src ? true : null;
  return (
    <div className="relative flex h-[100dvh] min-h-[520px] flex-col items-center justify-end overflow-hidden bg-[#F5E6D3]">
      {ok !== false ? (
        src && (
          <>
            {/* nền mờ lấp hai bên, ảnh chính hiện TRỌN VẸN phía trên thanh chào mừng (không bị che) */}
            <img src={src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg" />
            <div className="relative min-h-0 w-full flex-1">
              <img src={src} alt="WonderHome" className="wh-fade absolute inset-0 h-full w-full object-cover object-[50%_60%] md:object-contain md:object-bottom" />
            </div>
          </>
        )
      ) : (
        <div className="paper-dots absolute inset-0" />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-black/0 to-black/0" />
      <div className="absolute right-3 top-3 z-10">{langBtn}</div>
      {ok === false && (
        <div className="relative z-[1] mb-4 flex items-end gap-2">
          {Object.values(TEACHERS).map((tc) => (
            <img key={tc.id} src={tc.img} alt={L(tc.name, tc.nameEn)} className="h-48 w-auto object-contain md:h-64" />
          ))}
        </div>
      )}
      {/* Khung chào mừng: thanh ngang gọn ở sát mép dưới, không che ngôi nhà, 3 cô giáo và chú rồng */}
      <div className="relative z-[1] flex w-full shrink-0 justify-center px-3 pb-3 pt-2">
      <div className="wh-pop relative w-full max-w-3xl rounded-[22px] border-[1.5px] border-[#CDB59A] bg-[#FFFDF7]/92 px-4 py-2.5 shadow-[0_6px_0_rgba(74,53,37,.25)] backdrop-blur-[2px] md:px-6">
        <div className="flex flex-col items-center gap-3 text-center md:flex-row md:text-left">
          <div className="min-w-0 flex-1">
            <div className="font-title text-lg font-extrabold leading-tight md:text-xl">{t("welcomeHi")}</div>
            <p className="text-xs font-bold text-[#8A6D52] md:text-sm">{t("welcomeSub")}</p>
            <div className="mt-1.5 flex flex-wrap justify-center gap-1 md:justify-start">
              {Object.values(TEACHERS).map((tc) => (
                <span key={tc.id} className="rounded-full border border-[#D9C4A8] px-2 py-0.5 text-[11px] font-black" style={{ background: tc.soft }}>
                  {L(tc.name, tc.nameEn)}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={onEnter}
            className="sketch-sm wh-pulse shrink-0 rounded-full border-[1.5px] border-[#CDB59A] bg-[#4A3525] px-5 py-2.5 font-title text-lg font-extrabold text-white"
          >
            {t("enterHouse")}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}

/* Cách đăng nhập khác Google (vẫn lưu chung public.wh_progress qua Supabase Auth):
   1) Mã học sinh + PIN 4 số – ẩn danh, email nội bộ <mã>@wonderhome.local (cần TẮT "Confirm email" trên Supabase)
   2) Email & Mật khẩu – Đăng nhập / Đăng ký */
const cleanCode = (c) =>
  String(c || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 24);
const pinPassword = (code, pin) => `wh5-${code}-pin-${pin}`;
function OtherLogin() {
  const { L } = useLang();
  const [mode, setMode] = useState("code");
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const explain = (e) => {
    const m = (e && e.message) || String(e || "");
    if (/confirm/i.test(m)) return L("Tài khoản cần xác nhận email. Giáo viên hãy tắt “Confirm email” trong Supabase (Authentication → Sign In / Providers → Email).", "This account needs email confirmation. Teacher: turn off “Confirm email” in Supabase (Authentication → Sign In / Providers → Email).");
    if (/invalid login/i.test(m)) return L("Sai mã/email hoặc mật khẩu (PIN).", "Wrong code/email or password (PIN).");
    return m;
  };
  const loginCode = async () => {
    const c = cleanCode(code);
    if (c.length < 3 || !/^\d{4}$/.test(pin)) {
      setErr(L("Mã học sinh từ 3 ký tự và PIN đúng 4 chữ số.", "Student code needs 3+ characters and a 4-digit PIN."));
      return;
    }
    setBusy(true);
    setErr("");
    setMsg("");
    const em = `${c}@wonderhome.local`;
    const password = pinPassword(c, pin);
    let { error } = await supabase.auth.signInWithPassword({ email: em, password });
    if (error && /invalid login/i.test(error.message)) {
      // chưa có mã này → tạo mới; đã có mà sai PIN → báo sai PIN
      const r = await supabase.auth.signUp({ email: em, password, options: { data: { full_name: code.trim(), login: "code" } } });
      if (r.error) error = /already|registered/i.test(r.error.message) ? { message: "Invalid login credentials" } : r.error;
      else if (!r.data.session) error = { message: "Email not confirmed" };
      else error = null;
    }
    setBusy(false);
    if (error) setErr(explain(error));
  };
  const loginEmail = async (signup) => {
    if (!email.includes("@") || pw.length < 6) {
      setErr(L("Nhập email hợp lệ và mật khẩu từ 6 ký tự.", "Enter a valid email and a password of 6+ characters."));
      return;
    }
    setBusy(true);
    setErr("");
    setMsg("");
    const r = signup ? await supabase.auth.signUp({ email: email.trim(), password: pw }) : await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (r.error) setErr(explain(r.error));
    else if (signup && !r.data.session) setMsg(L("Đã tạo tài khoản. Hãy mở email để xác nhận rồi đăng nhập.", "Account created. Check your email to confirm, then sign in."));
  };
  const inp = "mt-1 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 text-base font-bold outline-none";
  return (
    <div className="rounded-2xl border border-[#E3D2BC] bg-[#FFFDF7] p-3">
      <div className="mb-2 flex gap-1.5 text-sm font-bold">
        <button type="button" onClick={() => setMode("code")} className={`rounded-full border px-3 py-1 ${mode === "code" ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white"}`}>
          {L("Mã học sinh + PIN (khuyên dùng)", "Student code + PIN (recommended)")}
        </button>
        <button type="button" onClick={() => setMode("email")} className={`rounded-full border px-3 py-1 ${mode === "email" ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white"}`}>
          {L("Email & Mật khẩu", "Email & Password")}
        </button>
      </div>
      {mode === "code" ? (
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <label className="text-xs font-black text-[#8A6D52]">
            {L("Mã học sinh", "Student code")}
            <input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="username" placeholder="6a1-minhan" className={inp} />
          </label>
          <label className="text-xs font-black text-[#8A6D52]">
            {L("PIN 4 số", "4-digit PIN")}
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" type="password" autoComplete="current-password" placeholder="••••" className={inp} />
          </label>
          <Btn tone="brown" className="col-span-2" disabled={busy} onClick={loginCode}>
            {busy ? L("Đang vào…", "Signing in…") : L("Vào học", "Start")}
          </Btn>
          <div className="col-span-2 text-xs font-bold text-[#8A6D52]">{L("Lần đầu nhập mã mới sẽ tự tạo tài khoản. Không cần email, nhớ mã và PIN để học trên máy khác.", "A new code creates your account. No email needed – remember your code and PIN to use other devices.")}</div>
        </div>
      ) : (
        <div className="grid gap-2">
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="email@example.com" className={inp} />
          <input value={pw} onChange={(e) => setPw(e.target.value)} type="password" autoComplete="current-password" placeholder={L("Mật khẩu (từ 6 ký tự)", "Password (6+ characters)")} className={inp} />
          <div className="grid grid-cols-2 gap-2">
            <Btn tone="brown" disabled={busy} onClick={() => loginEmail(false)}>{L("Đăng nhập", "Sign in")}</Btn>
            <Btn tone="cream" disabled={busy} onClick={() => loginEmail(true)}>{L("Đăng ký mới", "Sign up")}</Btn>
          </div>
        </div>
      )}
      {err && <div className="mt-2 rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">{err}</div>}
      {msg && <div className="mt-2 rounded-xl bg-[#DDF2E3] px-3 py-2 text-sm font-bold text-[#24553A]">{msg}</div>}
    </div>
  );
}

function Welcome({ onGoogle, onDemo, onTeacher, busy, authError }) {
  const { t, L, vi } = useLang();
  const [demoOpen, setDemoOpen] = useState(false);
  const [name, setName] = useState("");
  const [cls, setCls] = useState("6A1");
  return (
    <div className="paper-dots flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <Panel tone="wood" className="p-5 md:p-8">
          <div className="text-center">
            <div className="inline-block rounded-full border border-[#D9C4A8] bg-[#FFFDF7] px-4 py-1 text-sm font-black"><TU en="Grade 6 · Global Success" vi="Tiếng Anh 6 · Global Success" /></div>
            <h1 className="mt-3 font-title text-5xl font-extrabold leading-none md:text-6xl">WonderHome</h1>
            <div className="font-title text-2xl font-bold text-[#8A6D52]">Speak &amp; Build</div>
            <p className="mx-auto mt-2 max-w-xl font-bold">{t("tagline")}</p>
          </div>
          <div className="mt-5 grid grid-cols-3 items-end gap-2 md:gap-6">
            {Object.values(TEACHERS).map((tc, i) => (
              <div key={tc.id} className="text-center">
                <img src={tc.img} alt={L(tc.name, tc.nameEn)} className={`mx-auto h-40 w-auto object-contain md:h-60 ${i === 1 ? "md:h-64" : ""}`} />
                <div className="mt-1 inline-block rounded-full border border-[#D9C4A8] px-3 py-0.5 font-title text-base font-extrabold md:text-lg" style={{ background: tc.soft }}>
                  {L(tc.name, tc.nameEn)}
                </div>
                <div className="mt-0.5 hidden text-xs font-bold text-[#8A6D52] md:block">{vi ? tc.role : tc.roleEn}</div>
              </div>
            ))}
          </div>
          <div className="mx-auto mt-6 grid max-w-md gap-3">
            <Btn tone="cream" onClick={onGoogle} disabled={busy}>
              <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
              </svg>
              {busy ? t("googleBusy") : t("google")}
            </Btn>
            <OtherLogin />
            <Btn tone="gold" onClick={() => setDemoOpen(true)}>
              {t("demo")}
            </Btn>
            {authError && <div className="rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">{authError}</div>}
            <button type="button" onClick={onTeacher} className="text-sm font-black underline decoration-dotted">
              {t("teacherPortal")}
            </button>
          </div>
        </Panel>
      </div>
      {demoOpen && (
        <Modal title={L("Vào chơi Demo", "Play in Demo mode")} onClose={() => setDemoOpen(false)}>
          <p className="mb-3 font-bold text-[#8A6D52]">{L("Tiến trình được lưu trên trình duyệt này.", "Progress is saved in this browser.")}</p>
          <label className="block font-black">
            {L("Tên của bạn", "Your name")}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={L("Ví dụ: Minh Anh", "e.g. Minh Anh")} className="mt-1 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 font-bold outline-none" />
          </label>
          <label className="mt-3 block font-black">
            {L("Lớp", "Class")}
            <input value={cls} onChange={(e) => setCls(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 font-bold outline-none" />
          </label>
          <div className="mt-4 flex justify-end">
            <Btn tone="brown" disabled={!name.trim()} onClick={() => onDemo(name.trim(), cls.trim())}>
              {L("Vào nhà thôi! ➜", "Let's go in! ➜")}
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

const TOUR_FLAGS = { home: "wh_tour_home_seen", world: "wh_tour_world_seen", map: "wh_tour_map_seen", lesson: "wh_tour_lesson_seen" };
const TOUR_STEPS = {
  home: [
    { target: "explore-btn", en: "Tap here to explore the map and start speaking missions.", vi: "Bấm vào đây để ra bản đồ và bắt đầu các thử thách nói tiếng Anh." },
    { target: "stats", en: "Earn Stars to unlock new areas, and Coins to decorate your home.", vi: "Kiếm Sao để mở vòng mới, kiếm Xu để mua đồ và mở thêm phòng." },
    { target: "shop-btn", en: "Buy outfits, pets, furniture, and change your room wall color here.", vi: "Thay đồ, mua nội thất, thú cưng và đổi màu tường phòng tại đây." },
    { target: "room-icons", en: "Switch rooms here. Spend Coins to unlock more cozy rooms.", vi: "Chuyển đổi giữa các phòng tại đây. Tích Xu để mở thêm phòng mới." },
    { target: "voice-capsule", en: "Listen to your first recording next to today's to hear how much you improved.", vi: "Nghe lại bản ghi đầu tiên cạnh bản mới để thấy rõ mình tiến bộ." },
    { target: "settings-btn", en: "Switch English/Bilingual mode, adjust volume, or replay this guide anytime.", vi: "Đổi EN/VI, chỉnh âm lượng hoặc xem lại hướng dẫn bất cứ lúc nào." },
  ],
  world: [
    { target: "world-open", en: "Tap an open Unit to enter its area map.", vi: "Bấm vào Unit đang mở để vào bản đồ khu vực của Unit đó." },
    { target: "world-locked", en: "Grey Units with a lock are opened by your teacher.", vi: "Unit màu xám có ổ khóa sẽ được giáo viên mở sau." },
  ],
  map: [
    { target: "map-first-spot", en: "Tap any bright place on the map to start your speaking challenge.", vi: "Chạm vào địa điểm đang sáng trên bản đồ để bắt đầu làm bài." },
    { target: "map-locked", en: "Earn Stars in earlier spots to unlock new wonders ahead.", vi: "Đạt đủ Sao ở các điểm trước để mở khóa kỳ quan tiếp theo." },
  ],
  lesson: [{ target: "mic-btn", en: "Tap the mic, read aloud clearly, and get instant color feedback.", vi: "Bấm nút Micro, đọc rõ câu tiếng Anh để máy chấm điểm ngay." }],
};

/* Hồ sơ học sinh sau khi đăng nhập Google: bắt buộc Họ tên + Lớp, lưu cùng email vào wh_progress */
function StudentInfo({ user, initialName, initialClass, onSave }) {
  const { L } = useLang();
  const [name, setName] = useState(initialName || user.name || "");
  const [cls, setCls] = useState(initialClass || "");
  const ok = name.trim().length >= 2 && cls.trim().length >= 2;
  return (
    <Modal title={L("Thông tin học sinh", "Student details")} onClose={null}>
      <p className="text-sm font-bold text-[#6B5442]">{L("Bạn điền họ tên và lớp để cô giáo theo dõi kết quả nhé.", "Enter your full name and class so your teacher can follow your progress.")}</p>
      {user.email && (
        <div className="mt-3 rounded-xl border border-[#E3D2BC] bg-white/70 px-3 py-2 text-sm font-bold text-[#8A6D52]">
          {L("Tài khoản", "Account")}: {user.email}
        </div>
      )}
      <label className="mt-3 block font-black">
        {L("Họ và tên", "Full name")}
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={L("Ví dụ: Nguyễn Minh An", "e.g. Nguyen Minh An")} className="mt-1 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 font-bold outline-none" />
      </label>
      <label className="mt-3 block font-black">
        {L("Lớp", "Class")}
        <div className="mt-1 flex flex-wrap gap-1.5">
          {CLASSES.map((c) => (
            <button key={c} type="button" onClick={() => setCls(c)} className={`rounded-full border px-3 py-1.5 text-sm font-bold ${cls === c ? "border-[#4A3525] bg-[#4A3525] text-white" : "border-[#D9C4A8] bg-white"}`}>
              {c}
            </button>
          ))}
        </div>
        <input value={cls} onChange={(e) => setCls(e.target.value.toUpperCase())} placeholder={L("Hoặc gõ lớp khác, ví dụ 6A7", "Or type another class, e.g. 6A7")} className="mt-2 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 font-bold outline-none" />
      </label>
      <div className="mt-4 flex justify-end">
        <Btn tone="brown" disabled={!ok} onClick={() => onSave(name.trim(), cls.trim())}>
          {L("Lưu và vào nhà", "Save and enter")}
        </Btn>
      </div>
    </Modal>
  );
}

function Tutorial({ onClose, user, needClass }) {
  const [cls, setCls] = useState(user.className || "");
  const { t, L } = useLang();
  const steps = [
    ["🏠", t("tut1")],
    ["1️⃣", t("tut2")],
    ["⭐", t("tut3")],
    ["🔊", t("tut4")],
    ["🟢", t("tut5")],
    ["🎧", t("tut6")],
  ];
  return (
    <Modal title={t("tutTitle")} onClose={null}>
      <TeacherSay teacher={SCREEN_TEACHER.welcome} small>
        {t("tutHi", { name: user.name })}
      </TeacherSay>
      <ul className="mt-3 space-y-2">
        {steps.map(([ic, line]) => (
          <li key={line} className="flex gap-3 rounded-xl border-2 border-[#E5D3BC] bg-white p-2.5 font-bold">
            <span className="text-xl">{ic}</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {needClass && (
        <label className="mt-3 block font-black">
          {t("whichClass")}
          <input value={cls} onChange={(e) => setCls(e.target.value)} placeholder={L("Ví dụ: 6A1", "e.g. 6A1")} className="mt-1 w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 font-bold outline-none" />
        </label>
      )}
      <div className="mt-4 flex justify-end">
        <Btn tone="brown" onClick={() => onClose(cls.trim())}>
          {t("tutGo")}
        </Btn>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------------------
   21. CỔNG QUẢN TRỊ GIÁO VIÊN
   --------------------------------------------------------------------------- */
function localStudents() {
  const out = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("wh5:progress:")) {
        const p = LS.get(k, null);
        if (p && p.profile && p.profile.user_id !== TEACHER_VIEW_ID) out.push({ ...p.profile, unit5: p.unit5 || {}, coins: p.coins, boss_audio_local: LS.get(`wh5:boss:${p.profile.user_id}`, null), updated_at: p.updated_at, source: "local" });
      }
    }
  } catch {
    /* bỏ qua */
  }
  return out;
}
const countDone = (u5) => [1, 2, 3, 4, 5, 6].filter((n) => (u5?.[`r${n}`]?.stars || 0) >= 1).length;
const totalStars = (u5) => [1, 2, 3, 4, 5, 6].reduce((a, n) => a + (u5?.[`r${n}`]?.stars || 0), 0);

const CLASSES = ["6A1", "6A2", "6A3", "6A4", "6A5", "6A6"];
const SKILL_KEYS = ["pron", "vocab", "grammar", "comm"];
/** % theo từng kỹ năng: trung bình 10 lượt gần nhất có kỹ năng đó */
function skillPct(u5) {
  const h = u5?.history || [];
  const out = {};
  SKILL_KEYS.forEach((k) => {
    const xs = h.filter((e) => e.skills && e.skills[k] != null).slice(0, 10).map((e) => e.skills[k]);
    out[k] = xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  });
  return out;
}
/** điểm % mới nhất của Level n (Level 6 = sao/3) */
const levelScore = (u5, n) => {
  const rec = u5?.[`r${n}`];
  if (!rec) return null;
  if (rec.score != null) return rec.score;
  return rec.last != null ? Math.round((rec.last / 3) * 100) : null;
};
const lastAt = (r) => r.unit5?.history?.[0]?.at || r.updated_at;
const pctColor = (v) => (v == null ? "#B9A38B" : v >= 80 ? "#2E8A57" : v >= 50 ? "#C98A10" : "#C0392B");
function downloadCsv(name, rows) {
  const csv = rows.map((l) => l.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const ROUND_NAME = { 1: "Level 1 · Sound Lab", 2: "Level 2 · Word Power", 3: "Level 3 · Sentence Builder", 4: "Level 4 · Chat Time", 5: "Level 5 · Mission", 6: "Level 6 · Boss Challenge" };
const wrongText = (w, en) =>
  w.kind === "choice"
    ? en
      ? `${w.q} → chose “${w.picked}”, correct: “${w.answer}”`
      : `${w.q} → chọn “${w.picked}”, đúng: “${w.answer}”`
    : w.kind === "speech"
    ? en
      ? `Read “${w.target}” – unclear/wrong words: ${w.bad.join(", ")}${w.score != null ? ` (${w.score}%)` : ""}`
      : `Đọc “${w.target}” – từ sai/mờ: ${w.bad.join(", ")}${w.score != null ? ` (${w.score}%)` : ""}`
    : `${en ? "Missing branches" : "Nhánh chưa nói tới"}: ${(w.bad || []).join(", ")}`;

function StudentHistory({ r, onClose }) {
  const h = r.unit5?.history || [];
  const { L, en } = useLang();
  const exportOne = () =>
    downloadCsv(`lich-su-${(r.full_name || "hoc-sinh").replace(/\s+/g, "-")}.csv`, [
      en ? ["Date & time", "Level", "Stars", "Score %", "Correct", "Pronunciation %", "Vocabulary %", "Grammar %", "Conversation %", "Coins", "Mistakes"] : ["Ngày giờ", "Level", "Sao", "Điểm %", "Câu đúng", "Phát âm %", "Từ vựng %", "Ngữ pháp %", "Hội thoại %", "Xu nhận", "Lỗi sai"],
      ...h.map((e) => [fmtTime(e.at), ROUND_NAME[e.round] || e.round, e.stars, e.score, e.total ? `${e.correct}/${e.total}` : "", ...SKILL_KEYS.map((k) => e.skills?.[k] ?? ""), e.coins, (e.wrong || []).map((w) => wrongText(w, en)).join(" | ")]),
    ]);
  return (
    <Modal wide title={`📋 ${L("Lịch sử chi tiết", "Detailed history")} · ${r.full_name || ""} (${r.class_name || "?"})`} onClose={onClose}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="mr-auto text-sm font-bold text-[#8A6D52]">{L(`${h.length} lượt làm bài gần nhất (tối đa ${HISTORY_MAX})`, `${h.length} latest attempts (max ${HISTORY_MAX})`)}</div>
        <Btn small tone="green" disabled={!h.length} onClick={exportOne}>
          📥 {L("Xuất file Excel (.csv)", "Export Excel (.csv)")}
        </Btn>
      </div>
      {!h.length && <div className="rounded-xl bg-[#F5E6D3] p-4 text-center font-bold">{L("Học sinh chưa có lượt làm bài nào được ghi lịch sử (lịch sử bắt đầu ghi từ bản cập nhật này).", "No attempts recorded yet (history starts from this update).")}</div>}
      <div className="space-y-2">
        {h.map((e) => (
          <div key={e.at} className="rounded-2xl border-2 border-[#E5D3BC] bg-white p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F5E6D3] px-2 py-0.5 text-xs font-black">🕒 {fmtTime(e.at)}</span>
              <span className="font-extrabold">{ROUND_NAME[e.round] || `Level ${e.round}`}</span>
              <Stars n={e.stars} size={14} />
              {e.score != null && <span className="text-sm font-black">{e.score}%</span>}
              {e.total ? <span className="text-xs font-bold text-[#8A6D52]">{L(`đúng ${e.correct}/${e.total} câu`, `${e.correct}/${e.total} correct`)}</span> : null}
              <span className="ml-auto text-xs font-black">🪙 +{e.coins || 0}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {SKILL_KEYS.filter((k) => e.skills?.[k] != null).map((k) => (
                <span key={k} className="rounded-full border-2 px-2 py-0.5 text-xs font-black" style={{ borderColor: pctColor(e.skills[k]), color: pctColor(e.skills[k]) }}>
                  {L(SKILLS[k].vi, SKILLS[k].en)}: {e.skills[k]}%
                </span>
              ))}
            </div>
            {e.wrong?.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm font-bold text-[#7A3A30]">
                {e.wrong.map((w, k) => (
                  <li key={k}>{wrongText(w, en)}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}

/* Cấu hình chung do giáo viên đặt (Unit nào đang khóa) – lưu ở 1 dòng đặc biệt trong wh_progress, không cần bảng mới */
const ADMIN_ROW_ID = "__admin_settings__";
const DEFAULT_LOCKED_UNITS = [6, 7, 8, 9, 10, 11, 12];
const LOCKED_LS = "wh5:lockedUnits";
const isAdminRow = (r) => r?.user_id === ADMIN_ROW_ID;
async function loadLockedUnits() {
  let v = LS.get(LOCKED_LS, null);
  try {
    const { data, error } = await Promise.race([
      supabase.from(PROGRESS_TABLE).select("unit5").eq("user_id", ADMIN_ROW_ID).maybeSingle(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000)),
    ]);
    if (!error && Array.isArray(data?.unit5?.lockedUnits)) {
      v = data.unit5.lockedUnits;
      LS.set(LOCKED_LS, v);
    }
  } catch {
    /* dùng bản trên máy */
  }
  return Array.isArray(v) ? v : DEFAULT_LOCKED_UNITS;
}
async function saveLockedUnits(list) {
  LS.set(LOCKED_LS, list);
  try {
    const { error } = await supabase
      .from(PROGRESS_TABLE)
      .upsert({ user_id: ADMIN_ROW_ID, student_name: "(cấu hình giáo viên)", full_name: "(cấu hình giáo viên)", unit5: { lockedUnits: list }, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    return !error;
  } catch {
    return false;
  }
}

function TeacherPortal({ onClose, onUnlock, onViewMap, lockedUnits = DEFAULT_LOCKED_UNITS, onLockedChange }) {
  const { L, en } = useLang();
  const [pin, setPin] = useState("");
  const [ok, setOk] = useState(false);
  const [pinHashV, setPinHashV] = useState(null);
  const [pinOk, setPinOk] = useState(false);
  const [changePin, setChangePin] = useState(false);
  const [cap, setCap] = useState(null);
  useEffect(() => {
    let live = true;
    loadPinHash().then((h) => live && setPinHashV(h));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    let live = true;
    setPinOk(false);
    if (pin.length >= 4 && pinHashV) checkPin(pin, pinHashV).then((v) => live && setPinOk(v));
    return () => {
      live = false;
    };
  }, [pin, pinHashV]);
  const unlock = () => {
    try {
      sessionStorage.setItem(TEACHER_SESSION_KEY, "1");
    } catch {
      /* bỏ qua */
    }
    setOk(true);
    onUnlock && onUnlock();
  };
  const [rows, setRows] = useState([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [onlyNotDone, setOnlyNotDone] = useState(false);
  const [q, setQ] = useState("");
  const [cls, setCls] = useState("all");
  const [audio, setAudio] = useState({});
  const [hist, setHist] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNote("");
    const local = localStudents();
    let remote = [];
    try {
      const { data, error } = await Promise.race([
        supabase.from(PROGRESS_TABLE).select("*").order("updated_at", { ascending: false }),
        new Promise((_, rej) => setTimeout(() => rej(new Error("hết thời gian chờ kết nối")), 8000)),
      ]);
      if (error) throw error;
      remote = (data || []).filter((r) => !isAdminRow(r)).map((r) => ({ ...r, coins: r.unit5?.wallet, source: "supabase" }));
      if (!remote.length) setNote(L("Supabase chưa trả về học sinh nào (cần đăng nhập Google bằng email giáo viên đã khai báo trong bảng wh_teachers). Đang hiện thêm dữ liệu Demo trên máy này.", "Supabase returned no students (sign in with Google using a teacher email listed in the wh_teachers table). Showing Demo data saved on this device."));
      // Xu lấy từ bảng profiles nếu giáo viên có quyền đọc
      if (remote.length) {
        const { data: pf } = await supabase.from(PROFILES_TABLE).select("id, coins").in("id", remote.map((r) => r.user_id));
        (pf || []).forEach((p) => {
          const r = remote.find((x) => x.user_id === p.id);
          if (r && typeof p.coins === "number") r.coins = p.coins;
        });
      }
    } catch (e) {
      setNote(L(`Chưa đọc được dữ liệu Supabase (${e.message || e}). Đang hiện dữ liệu Demo lưu trên máy này.`, `Couldn't read Supabase (${e.message || e}). Showing Demo data saved on this device.`));
    }
    setRows([...remote, ...local.filter((l) => !remote.some((r) => r.user_id === l.user_id))]);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [en]);

  useEffect(() => {
    if (ok) load();
  }, [ok, load]);

  const playBoss = async (r) => {
    if (r.boss_audio_local) {
      setAudio((a) => ({ ...a, [r.user_id]: r.boss_audio_local }));
      return;
    }
    if (!r.boss_audio_path) return;
    const { data, error } = await supabase.storage.from(RECORDINGS_BUCKET).createSignedUrl(r.boss_audio_path, 3600);
    if (error) setNote(`${L("Không mở được ghi âm", "Couldn't open the recording")}: ${error.message}`);
    else setAudio((a) => ({ ...a, [r.user_id]: data.signedUrl }));
  };

  const normCls = (c) => (c || "").toUpperCase().replace(/\s+/g, "");
  const classList = [...new Set([...CLASSES, ...rows.map((r) => normCls(r.class_name)).filter(Boolean)])];
  const filtered = rows
    .filter((r) => (cls === "all" ? true : normCls(r.class_name) === cls))
    .filter((r) => (onlyNotDone ? countDone(r.unit5) < 6 : true))
    .filter((r) => `${r.full_name || ""} ${r.email || ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => normCls(x.class_name).localeCompare(normCls(y.class_name)) || (x.full_name || "").localeCompare(y.full_name || "", "vi"));

  const exportCsv = () => {
    downloadCsv(`wonderhome-unit5-${cls === "all" ? "tat-ca" : cls}-${new Date().toISOString().slice(0, 10)}.csv`, [
      en
        ? ["Name", "Email", "Class", "Last session", "Total stars (/18)", "Coins", "Pronunciation /t/ /d/ %", "Vocabulary %", "Grammar %", "Conversation/Tour %", ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`L${n} stars`, `L${n} score %`]), "Levels done", "Attempts", "Latest mistakes", "Level 6 recording"]
        : ["Họ tên", "Email", "Lớp", "Lần học gần nhất", "Tổng sao (/18)", "Tổng xu", "Phát âm /t/ /d/ %", "Từ vựng %", "Ngữ pháp %", "Hội thoại/Thuyết minh %", ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`L${n} sao`, `L${n} điểm %`]), "Số Level đã làm", "Số lượt làm bài", "Lỗi sai gần nhất", "Ghi âm Level 6"],
      ...filtered.map((r) => {
        const u = r.unit5 || {};
        const sp = skillPct(u);
        return [
          r.full_name || "",
          r.email || "",
          r.class_name || "",
          fmtTime(lastAt(r)),
          totalStars(u),
          r.coins ?? "",
          ...SKILL_KEYS.map((k) => sp[k] ?? ""),
          ...[1, 2, 3, 4, 5, 6].flatMap((n) => [u[`r${n}`]?.stars ?? 0, levelScore(u, n) ?? ""]),
          `${countDone(u)}/6`,
          (u.history || []).length,
          (u.history?.[0]?.wrong || []).map((w) => wrongText(w, en)).join(" | "),
          r.boss_audio_path ? r.boss_audio_path : r.boss_audio_local ? L("(lưu trên máy)", "(saved on device)") : "",
        ];
      }),
    ]);
  };

  if (!ok)
    return (
      <Modal title={L("🔑 Cổng Quản trị Giáo viên", "🔑 Teacher portal")} onClose={onClose}>
        <p className="mb-3 font-bold text-[#8A6D52]">{L("Nhập mã PIN giáo viên để xem tiến độ học sinh.", "Enter the teacher PIN to see student progress.")}</p>
        <input
          type="password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && pinOk && unlock()}
          className="w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2.5 text-lg font-bold tracking-widest outline-none"
          placeholder={L("Mã PIN", "PIN")}
        />
        {pin && pinHashV && !pinOk && pin.length >= 4 && <div className="mt-2 text-sm font-bold text-[#C0392B]">{L("Mã PIN chưa đúng.", "Wrong PIN.")}</div>}
        <div className="mt-4 flex justify-end">
          <Btn tone="brown" disabled={!pinOk} onClick={unlock}>
            {L("Mở cổng ➜", "Open ➜")}
          </Btn>
        </div>
      </Modal>
    );

  return (
    <Modal wide title={L("🔑 Bảng điều khiển Giáo viên · Unit 5", "🔑 Teacher dashboard · Unit 5")} onClose={onClose}>
      <div className="flex flex-wrap items-center gap-2">
        <select value={cls} onChange={(e) => setCls(e.target.value)} className="min-h-[44px] rounded-xl border border-[#D9C4A8] bg-white px-3 font-black outline-none">
          <option value="all">{L("Tất cả các lớp", "All classes")}</option>
          {classList.map((c) => (
            <option key={c} value={c}>
              {L("Lớp", "Class")} {c}
            </option>
          ))}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("🔍 Tìm tên học sinh…", "🔍 Search student name…")} className="min-h-[44px] min-w-[180px] flex-1 rounded-xl border border-[#D9C4A8] bg-white px-3 font-bold outline-none" />
        <Btn small tone={onlyNotDone ? "selected" : "cream"} onClick={() => setOnlyNotDone((v) => !v)}>
          {onlyNotDone ? "✔ " : ""}
          {L("Chỉ HS chưa làm xong", "Not finished only")}
        </Btn>
        <Btn small tone="blue" onClick={load}>
          ↻ {L("Tải lại", "Reload")}
        </Btn>
        <Btn small tone="green" onClick={exportCsv} disabled={!filtered.length}>
          📥 {L("Xuất file Excel (.csv)", "Export Excel (.csv)")}
        </Btn>
        <Btn small tone="gold" onClick={() => setChangePin(true)}>
          🔑 {L("Đổi mã PIN", "Change PIN")}
        </Btn>
      </div>
      {/* Quản lý mở khóa Unit (lưu Supabase, học sinh thấy ngay ở lần mở bản đồ tiếp theo) */}
      <div className="mt-3 rounded-2xl border border-[#E3D2BC] bg-[#FFFBF2] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto font-extrabold">{L("Quản lý mở khóa Unit", "Unit access")}</div>
          {onViewMap && (
            <Btn small tone="brown" onClick={onViewMap}>
              {L("Xem bản đồ (quyền Giáo viên)", "View map (teacher)")}
            </Btn>
          )}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {WORLD_UNITS.map((u) => {
            const locked = lockedUnits.includes(u.n);
            return (
              <button
                key={u.n}
                type="button"
                role="switch"
                aria-checked={!locked}
                onClick={() => onLockedChange && onLockedChange(locked ? lockedUnits.filter((x) => x !== u.n) : [...lockedUnits, u.n].sort((a, b) => a - b))}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-sm font-bold ${locked ? "border-[#E3D2BC] bg-[#F3EDE5] text-[#8A7A6A]" : "border-[#9CCFAE] bg-[#EAF6EE] text-[#24553A]"}`}
              >
                <span>Unit {u.n}</span>
                <span className={`relative h-5 w-9 rounded-full transition ${locked ? "bg-[#D9CFC3]" : "bg-[#3E9E6B]"}`}>
                  <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${locked ? "left-0.5" : "left-[18px]"}`} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-1 text-xs font-bold text-[#8A6D52]">{L("Xanh = Mở cho học sinh · Xám = Khóa. Giáo viên vẫn xem được mọi Unit.", "Green = open for students · Grey = locked. Teachers can still view every Unit.")}</div>
      </div>
      {note && <div className="mt-2 rounded-xl bg-[#FFF4DE] px-3 py-2 text-sm font-bold">{note}</div>}
      <div className="mt-2 text-sm font-bold text-[#8A6D52]">
        {loading ? L("Đang tải…", "Loading…") : L(`${filtered.length} học sinh · % kỹ năng = trung bình 10 lượt gần nhất · viền đỏ = chưa xong đủ 6 Level`, `${filtered.length} students · skill % = average of the last 10 attempts · red edge = not all 6 Levels done`)}
      </div>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-[#D9C4A8]">
        <table className="w-full min-w-[900px] border-collapse bg-white text-sm font-bold">
          <thead className="bg-[#F5E6D3] text-left">
            <tr>
              {(en ? ["Student", "Class", "Last session", "⭐ Stars", "🪙 Coins", "Pronunciation /t/ /d/", "Vocabulary", "Grammar", "Conversation / Tour", ""] : ["Học sinh", "Lớp", "Lần học gần nhất", "⭐ Sao", "🪙 Xu", "Phát âm /t/ /d/", "Từ vựng", "Ngữ pháp", "Hội thoại / Thuyết minh", ""]).map((h) => (
                <th key={h} className="border-b-2 border-[#4A3525] px-2 py-2 font-black">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => {
              const u = r.unit5 || {};
              const done = countDone(u);
              const sp = skillPct(u);
              return (
                <tr key={r.user_id} className={`border-b border-[#E5D3BC] align-top ${done < 6 ? "bg-[#FFF8F6]" : ""}`}>
                  <td className={`border-l-4 px-2 py-2 ${done < 6 ? "border-l-[#D9534F]" : "border-l-[#3E9E6B]"}`}>
                    <div className="font-extrabold">{r.full_name || L("(chưa có tên)", "(no name)")}</div>
                    <div className="text-xs text-[#8A6D52]">
                      {r.email || "Demo"} · {r.source === "local" ? L("lưu trên máy", "this device") : "Supabase"}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <span key={n} className="rounded-md border border-[#E5D3BC] px-1 text-[11px]" title={ROUND_NAME[n]}>
                          L{n}: {u[`r${n}`]?.stars || 0}⭐{levelScore(u, n) != null ? ` ${levelScore(u, n)}%` : ""}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-2 py-2">{r.class_name || "?"}</td>
                  <td className="whitespace-nowrap px-2 py-2">{fmtTime(lastAt(r))}</td>
                  <td className="px-2 py-2 font-black">{totalStars(u)}/18</td>
                  <td className="px-2 py-2">{r.coins ?? "–"}</td>
                  {SKILL_KEYS.map((k) => (
                    <td key={k} className="px-2 py-2 font-black" style={{ color: pctColor(sp[k]) }}>
                      {sp[k] == null ? "–" : `${sp[k]}%`}
                    </td>
                  ))}
                  <td className="space-y-1 px-2 py-2">
                    <Btn small tone="blue" onClick={() => setHist(r)}>
                      📋 {L("Xem lịch sử chi tiết", "Detailed history")}
                    </Btn>
                    {Object.keys(u.capsule || {}).length > 0 && (
                      <Btn small tone="gold" onClick={() => setCap(r)}>
                        ⏳ {L(`Lần đầu vs Mới nhất (${Object.keys(u.capsule).length})`, `First vs Latest (${Object.keys(u.capsule).length})`)}
                      </Btn>
                    )}
                    {(r.boss_audio_path || r.boss_audio_local) &&
                      (audio[r.user_id] ? (
                        <audio controls src={audio[r.user_id]} className="h-9 w-48" />
                      ) : (
                        <Btn small tone="green" onClick={() => playBoss(r)}>
                          ▶ {L("Ghi âm Level 6", "Level 6 recording")}
                        </Btn>
                      ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && !filtered.length && <div className="bg-[#F5E6D3] p-4 text-center font-bold">{L("Chưa có học sinh nào.", "No students yet.")}</div>}
      </div>
      {hist && <StudentHistory r={hist} onClose={() => setHist(null)} />}
      {cap && <VoiceCapsule userId={cap.user_id} capsule={cap.unit5?.capsule} studentName={cap.full_name || cap.email} onClose={() => setCap(null)} />}
      {changePin && <ChangePin hash={pinHashV} onClose={() => setChangePin(false)} onSaved={(h) => setPinHashV(h)} />}
    </Modal>
  );
}

/* ---------------------------------------------------------------------------
   21b. CHẶNG 1 – HỘP THỜI GIAN GIỌNG NÓI (Voice Time Capsule)
        - Bản ghi "Lần đầu" bị khóa vĩnh viễn, bản "Hôm nay" luôn là lần luyện mới nhất
        - Âm thanh: IndexedDB trên máy (nghe tức thì) + Supabase Storage (đồng bộ)
        - Thông tin (ngày, điểm, đường dẫn) lưu trong wh_progress.unit5.capsule
   --------------------------------------------------------------------------- */
const CAPSULE_DB = "wh5-capsule";
const CapsuleCtx = createContext(null);
const hashStr = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
};
const capsuleKey = (round, label) => `r${round}-${hashStr(String(label || "").trim().toLowerCase())}`;
function capsuleDb() {
  return new Promise((resolve) => {
    try {
      const r = indexedDB.open(CAPSULE_DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore("audio");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
async function capsulePut(id, blob, at) {
  const db = await capsuleDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("audio", "readwrite");
      tx.objectStore("audio").put({ blob, at }, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
async function capsuleGet(id) {
  const db = await capsuleDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const rq = db.transaction("audio", "readonly").objectStore("audio").get(id);
      rq.onsuccess = () => resolve(rq.result || null);
      rq.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
const audioExt = (type = "") => (type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm");
const fmtDay = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};
/** Gộp Hộp thời gian máy này + Supabase: "first" = bản sớm nhất, "latest" = bản mới nhất */
function mergeCapsule(a = {}, b = {}) {
  const out = { ...a };
  Object.entries(b || {}).forEach(([k, v]) => {
    const x = out[k];
    if (!x) {
      out[k] = v;
      return;
    }
    const first = [x.first, v.first].filter(Boolean).sort((p, q) => (p.at < q.at ? -1 : 1))[0];
    const latest = [x.latest, v.latest].filter(Boolean).sort((p, q) => (p.at > q.at ? -1 : 1))[0];
    out[k] = { ...x, ...v, first, latest };
  });
  return out;
}

function CapsuleRow({ k, e, userId, player, playing }) {
  const { L } = useLang();
  const diff = e.first && e.latest ? (e.latest.score ?? 0) - (e.first.score ?? 0) : null;
  const slotBtn = (slot, tone, viTxt, enTxt) => {
    const s = e[slot];
    if (!s) return null;
    const id = `${k}:${slot}`;
    return (
      <Btn small tone={tone} onClick={() => player(userId, k, slot, s)} title={s.path || L("Lưu trên máy", "Saved on device")}>
        {playing === id ? "⏸" : "▶"} {L(viTxt, enTxt)} ({L("Ngày", "Day")} {fmtDay(s.at)} · {L("Điểm", "Score")} {s.score ?? "–"}%)
      </Btn>
    );
  };
  return (
    <div className="rounded-2xl border border-[#D9C4A8] bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <span className="mr-2 rounded-full bg-[#F5E6D3] px-2 py-0.5 text-xs font-black">Level {e.round}</span>
          <span className="font-title text-lg font-extrabold leading-snug">{e.label}</span>
        </div>
        {diff != null &&
          (diff > 0 ? (
            <span className="rounded-full border-2 border-[#2E8A57] bg-[#DDF2E3] px-3 py-1 text-sm font-black text-[#24553A]">📈 {L(`Tăng +${diff}% độ chuẩn xác!`, `+${diff}% more accurate!`)}</span>
          ) : diff === 0 ? (
            <span className="rounded-full border-2 border-[#C98A10] bg-[#FFF4DE] px-3 py-1 text-sm font-black text-[#5C4210]">🤝 {L("Giữ vững phong độ", "Steady as before")}</span>
          ) : (
            <span className="rounded-full border-2 border-[#D9822B] bg-[#FDEBD0] px-3 py-1 text-sm font-black text-[#8A4A12]">💪 {L(`${diff}% · luyện thêm nhé!`, `${diff}% · keep practising!`)}</span>
          ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {slotBtn("first", "gold", "Nghe lần đầu", "First time")}
        {e.latest ? slotBtn("latest", "green", "Nghe hôm nay", "Today") : <span className="self-center text-sm font-bold text-[#8A6D52]">{L("⏳ Tuần sau luyện lại bài này để nghe so sánh nhé!", "⏳ Practise this again next week to compare!")}</span>}
      </div>
    </div>
  );
}

/** Danh sách "Lần đầu vs Hôm nay" – dùng cho học sinh/phụ huynh và trong Cổng Giáo viên */
function VoiceCapsule({ userId, capsule, onClose, studentName }) {
  const { L } = useLang();
  const [playing, setPlaying] = useState(null);
  const [note, setNote] = useState("");
  const audio = useRef(null);
  const urls = useRef([]);
  useEffect(
    () => () => {
      audio.current && audio.current.pause();
      urls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    []
  );
  const entries = Object.entries(capsule || {})
    .filter(([, e]) => e && e.first)
    .sort(([, a], [, b]) => (a.round - b.round) || (a.first.at < b.first.at ? -1 : 1));

  const player = async (uid, k, slot, s) => {
    const id = `${k}:${slot}`;
    if (audio.current) audio.current.pause();
    if (playing === id) {
      setPlaying(null);
      return;
    }
    setNote("");
    let src = null;
    const rec = await capsuleGet(`${uid}:${k}:${slot}`);
    // bản trên máy có thể cũ hơn bản trên Supabase (luyện ở máy khác) → chỉ dùng khi đúng lần ghi
    if (rec?.blob && (!s.path || rec.at === s.at)) {
      src = URL.createObjectURL(rec.blob);
      urls.current.push(src);
    }
    if (!src && s.path) {
      try {
        const { data, error } = await supabase.storage.from(RECORDINGS_BUCKET).createSignedUrl(s.path, 3600);
        if (error) throw error;
        src = data.signedUrl;
      } catch (e) {
        setNote(L(`Chưa mở được bản ghi trên máy chủ (${e.message || e}).`, `Couldn't open the recording (${e.message || e}).`));
      }
    }
    if (!src) {
      if (!s.path) setNote(L("Bản ghi này chỉ lưu trên máy mà bạn đã luyện, chưa có trên máy này.", "This recording is only saved on the device it was made on."));
      return;
    }
    const a = new Audio(src);
    audio.current = a;
    a.onended = () => setPlaying(null);
    a.play().then(
      () => setPlaying(id),
      () => setNote(L("Trình duyệt chưa phát được tệp âm thanh này.", "This browser can't play the recording."))
    );
  };

  const improved = entries.filter(([, e]) => e.latest && (e.latest.score ?? 0) > (e.first.score ?? 0)).length;
  return (
    <Modal wide title={`⏳ ${L("Hộp thời gian giọng nói", "Voice time capsule")}${studentName ? ` · ${studentName}` : ""}`} onClose={onClose}>
      <p className="mb-3 font-bold text-[#8A6D52]">
        {L(
          "Bản ghi đầu tiên được khóa lại mãi mãi như một chiếc hộp thời gian. Mỗi lần luyện lại, bản “Hôm nay” được cập nhật để so sánh bạn đã tiến bộ thế nào.",
          "Your very first recording is locked forever like a time capsule. Each time you practise again, “Today” is updated so you can hear how much you've grown."
        )}
      </p>
      {entries.length > 0 && (
        <div className="mb-3 rounded-xl bg-[#FFF4DE] px-3 py-2 font-black">
          🎙️ {L(`${entries.length} câu/bài đã lưu · ${improved} câu đã tiến bộ`, `${entries.length} saved · ${improved} improved`)}
        </div>
      )}
      {note && <div className="mb-2 rounded-xl bg-[#FCE1E0] px-3 py-2 text-sm font-bold text-[#A33A35]">{note}</div>}
      <div className="space-y-2">
        {entries.map(([k, e]) => (
          <CapsuleRow key={k} k={k} e={e} userId={userId} player={player} playing={playing} />
        ))}
      </div>
      {!entries.length && (
        <div className="rounded-2xl border border-dashed border-[#D9C4A8] bg-[#FFFBF2] p-4 text-center font-bold">
          {L("Hộp còn trống. Hãy bấm 🎤 đọc câu ở Level 1 (Sound Lab), Level 5 hoặc nói với Rồng con ở Level 6 để cất giọng nói đầu tiên vào hộp!", "The capsule is empty. Tap 🎤 in Level 1 (Sound Lab), Level 5 or the Level 6 dragon challenge to save your first recording!")}
        </div>
      )}
    </Modal>
  );
}

/* ---------------------------------------------------------------------------
   21c. CHẶNG 1 – BẢN ĐỒ KHU VỰC UNIT 5 (4 vòng từ trung tâm ra ngoài)
        Toạ độ x/y = % trên ảnh public/scenes/unit5_map.png (tỉ lệ 3:4)
   --------------------------------------------------------------------------- */
const MAP_IMG = "/scenes/unit5_map.png";
const MAP_RINGS = [
  { id: 1, vi: "Vòng 1 · Trung tâm", en: "Ring 1 · Town centre", hub: { x: 48, y: 80 } },
  { id: 2, vi: "Vòng 2 · Trung tâm", en: "Ring 2 · Town centre", hub: { x: 48, y: 80 } },
  { id: 3, vi: "Vòng 3 · Giao nhau", en: "Ring 3 · Crossroads", hub: { x: 45, y: 64 } },
  { id: 4, vi: "Vòng 4 · Thiên nhiên", en: "Ring 4 · Wild nature", hub: { x: 52, y: 45 } },
];
const MAP_PLACES = [
  { id: "square", ring: 1, level: 1, x: 30, y: 73, icon: "⛲", vi: "Quảng trường", en: "Town square", scene: "/scenes/town_square.png" },
  { id: "station", ring: 1, level: 1, x: 70, y: 89, icon: "🚉", vi: "Nhà ga", en: "Train station", scene: "/scenes/station.png" },
  { id: "gallery", ring: 2, level: 2, x: 83, y: 75, icon: "🖼️", vi: "Phòng tranh", en: "Art gallery", scene: "/scenes/gallery.png" },
  { id: "cathedral", ring: 2, level: 2, x: 12, y: 83, icon: "⛪", vi: "Nhà thờ lớn", en: "Cathedral", scene: "/scenes/cathedral.png" },
  { id: "bridge", ring: 3, level: 3, x: 46, y: 65, icon: "🌉", vi: "Cây cầu gỗ", en: "Wooden bridge", scene: "/scenes/campsite_trail.png" },
  { id: "trail", ring: 3, level: 3, x: 22, y: 59, icon: "🥾", vi: "Đường mòn", en: "Forest trail", scene: "/scenes/campsite_trail.png" },
  { id: "campsite", ring: 3, level: 4, x: 65, y: 55, icon: "⛺", vi: "Khu cắm trại", en: "Campsite", scene: "/scenes/campsite_trail.png" },
  { id: "muine", ring: 4, level: 5, x: 30, y: 38, icon: "🏜️", vi: "Đồi cát Mũi Né", en: "Mui Ne sand dunes", scene: "/scenes/desert.png" },
  { id: "bangioc", ring: 4, level: 5, x: 69, y: 31, icon: "💦", vi: "Thác Bản Giốc", en: "Ban Gioc Waterfall", scene: "/scenes/waterfall.png" },
  { id: "fansipan", ring: 4, level: 5, x: 15, y: 17, icon: "⛰️", vi: "Fansipan", en: "Fansipan", scene: "/scenes/fansipan.png" },
  { id: "cave", ring: 4, level: 6, x: 84, y: 42, icon: "🦇", vi: "Hang động", en: "The cave", scene: "/scenes/cave_forest.png" },
  { id: "forest", ring: 4, level: 6, x: 12, y: 46, icon: "🌴", vi: "Rừng", en: "The forest", scene: "/scenes/cave_forest.png" },
  { id: "halong", ring: 4, level: 6, x: 46, y: 17, icon: "⛵", vi: "Vịnh Hạ Long", en: "Ha Long Bay", scene: "/scenes/bay.png" },
];
/* Icon địa điểm vẽ màu nước (public/icons/map/*.png): hiển thị trần, không khung tròn; thiếu ảnh → vòng tròn emoji cũ */
const PLACE_ICONS = {
  square: "square", station: "station", gallery: "gallery", cathedral: "cathedral",
  bridge: "bridge", trail: "trail", campsite: "campsite",
  muine: "mui_ne", bangioc: "ban_gioc", fansipan: "fansipan", cave: "cave", forest: "forest", halong: "ha_long",
};
function PlaceMarkerIcon({ pl, st }) {
  const src = PLACE_ICONS[pl.id] ? `/icons/map/${PLACE_ICONS[pl.id]}.png` : "";
  const ok = useImgOk(src);
  const badges = (
    <>
      {st === "done" && <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-[#3E9E6B] text-[9px] text-white">✓</span>}
      {st === "locked" && (
        <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-white text-[#6B5442] shadow-sm">
          <Icon name="lock" size={10} strokeWidth={2.2} />
        </span>
      )}
    </>
  );
  if (src && ok)
    return (
      <span className="relative mx-auto block h-[clamp(40px,5.6vw,64px)] w-[clamp(40px,5.6vw,64px)]">
        <img
          src={src}
          alt=""
          draggable={false}
          className={`h-full w-full object-contain drop-shadow-[0_1px_1px_rgba(74,53,37,.15)] transition-[filter] duration-200 group-hover:drop-shadow-[0_5px_7px_rgba(74,53,37,.38)] ${st === "locked" ? "opacity-75" : ""}`}
        />
        {badges}
      </span>
    );
  return (
    <span
      className={`relative mx-auto grid h-[clamp(28px,3.6vw,40px)] w-[clamp(28px,3.6vw,40px)] place-items-center rounded-full border-[1.5px] text-[clamp(14px,1.9vw,20px)] shadow-sm ${
        st === "done" ? "border-[#3E9E6B] bg-[#E6F5EB]" : st === "todo" ? "wh-pulse border-[#8A6D52] bg-[#FFFDF7]" : "border-[#A8988A] bg-[#E9E2D8]"
      }`}
    >
      {pl.icon}
      {badges}
    </span>
  );
}
const MAP_BY_ID = Object.fromEntries(MAP_PLACES.map((p) => [p.id, p]));
// Thứ tự đường mòn trên bản đồ: Vòng 1–2 (phố) → Vòng 3 (rừng ven sông) → Vòng 4 (kỳ quan)
const MAP_TRAIL = ["cathedral", "square", "station", "gallery", "bridge", "campsite", "trail", "forest", "muine", "fansipan", "halong", "bangioc", "cave"];
const ringRank = (r) => (r <= 2 ? 1 : r === 3 ? 2 : 3); // 1,2 chung quảng trường trung tâm
function mapPath(a, b) {
  const ha = MAP_RINGS[a.ring - 1].hub;
  const hb = MAP_RINGS[b.ring - 1].hub;
  const chain = [];
  const ra = ringRank(a.ring);
  const rb = ringRank(b.ring);
  const hubs = [MAP_RINGS[0].hub, MAP_RINGS[2].hub, MAP_RINGS[3].hub];
  const step = ra <= rb ? 1 : -1;
  for (let r = ra; r !== rb + step; r += step) chain.push(hubs[r - 1]);
  const pts = a.id === b.id ? [b] : [a, ha, ...chain, hb, b];
  return pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.5);
}

/** Ảnh cảnh bên trong một địa điểm; chưa có ảnh riêng → phóng to bản đồ tại địa điểm đó */
function MapPlaceScene({ place, stars, locked, onStart, onBack }) {
  const { L } = useLang();
  const ok = useImgOk(place.scene);
  const avatar = useContext(AvatarCtx);
  const round = UNIT5_ROUNDS[place.level - 1];
  return (
    <div className="space-y-3">
      <div className="relative h-[clamp(300px,52vw,460px)] w-full overflow-hidden rounded-[26px] border-[1.5px] border-[#CDB59A] bg-[#F5E6D3]">
        <div className="wh-fade absolute inset-0">
          {ok === false ? (
            <img src={MAP_IMG} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ transform: "scale(3)", transformOrigin: `${place.x}% ${place.y}%` }} />
          ) : (
            <img src={place.scene} alt={place.en} className="absolute inset-0 h-full w-full object-cover" />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" />
        </div>
        <div className="absolute left-3 top-3 z-10 rounded-full border border-[#D9C4A8] bg-[#FFFDF7]/95 px-3 py-1 font-black shadow">
          {place.icon} {L(place.vi, place.en)}
        </div>
        <div className="wh-pop pointer-events-none absolute bottom-[4%] left-[14%] z-10 w-[clamp(64px,9vw,104px)] -translate-x-1/2">
          <AvatarFigure a={avatar} className="w-full drop-shadow-[0_4px_0_rgba(0,0,0,.25)]" />
        </div>
      </div>
      <Panel tone="wood" className="flex flex-wrap items-center gap-3 p-4">
        {round?.sticker && <img src={round.sticker} alt="" className="h-14 w-auto" />}
        <div className="mr-auto min-w-0">
          <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">
            Level {place.level} · {L(round?.item, round?.itemEn)}
          </div>
          <div className="font-title text-xl font-extrabold leading-tight">{round?.title}</div>
          <Stars n={stars} size={20} />
        </div>
        <Btn tone="cream" onClick={onBack}>
          ← {L("Về bản đồ", "Back to map")}
        </Btn>
        <Btn tone="brown" disabled={locked} onClick={onStart}>
          {stars ? L(`Chơi lại Level ${place.level}`, `Replay Level ${place.level}`) : L("Bắt đầu", "Start")}
        </Btn>
      </Panel>
    </div>
  );
}

/* Xong 1 Level → về bản đồ, nhân vật tự đi theo đường mòn tới địa điểm đầu tiên của Level kế tiếp */
let pendingMapWalk = null;

/** Bản đồ khu vực Unit 5 – ngang 16:9 + cột chú thích Level 1 → 6 (không khóa cứng Level) */
function AreaMap({ stars, onOpenLevel, onWorld, onVisit, bar, tint }) {
  const { L } = useLang();
  const avatar = useContext(AvatarCtx);
  const P = (id) => ({ ...MAP_BY_ID[id], ...REGION_PLACES[id], level: LEVEL_OF_PLACE[id] });
  const startId = REGION_PLACES[LS.get("wh5:mapAt", "station")] ? LS.get("wh5:mapAt", "station") : "station";
  const w = useWalker({ x: REGION_PLACES[startId].x, y: REGION_PLACES[startId].y });
  const [at, setAt] = useState(startId);
  const [inside, setInside] = useState(null);
  const nextN = (LEVELS.find((l) => !(stars[l.n] >= 1)) || LEVELS[5]).n;
  const [sel, setSel] = useState(nextN);
  const [warn, setWarn] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    Ambient.setScene("forest");
    return () => Ambient.setScene("room");
  }, []);
  useEffect(() => {
    const pw = pendingMapWalk;
    pendingMapWalk = null;
    if (!pw || !REGION_PLACES[pw.to]) return;
    setSel(pw.level);
    const tm = setTimeout(() => go(pw.to, false), 500);
    return () => clearTimeout(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = (n, placeId) => {
    if (n === 6 && !(stars[5] >= 1) && warn !== "l6") {
      setWarn("l6");
      sfx("tap");
      return;
    }
    setWarn("");
    onOpenLevel(n, placeId || LEVELS[n - 1].places[0]);
  };
  // đi theo đường mòn tới địa điểm rồi mở cảnh bên trong
  const go = (id, enter = true) => {
    if (busy.current) return;
    setSel(LEVEL_OF_PLACE[id]);
    const i0 = REGION_TRAIL.indexOf(at);
    const i1 = REGION_TRAIL.indexOf(id);
    const step = i1 >= i0 ? 1 : -1;
    const pts = [];
    for (let i = i0 + step; step > 0 ? i <= i1 : i >= i1; i += step) pts.push(REGION_PLACES[REGION_TRAIL[i]]);
    busy.current = true;
    const next = (k) => {
      if (k >= pts.length) {
        busy.current = false;
        setAt(id);
        LS.set("wh5:mapAt", id);
        sfx("bell");
        if (enter) {
          onVisit && onVisit(id);
          setInside(id);
        }
        return;
      }
      w.walkTo(pts[k].x, pts[k].y, () => next(k + 1));
    };
    next(0);
  };

  if (inside) {
    const p = P(inside);
    return (
      <Panel className="p-3 md:p-5">
        {bar}
        <MapPlaceScene place={p} stars={stars[p.level] || 0} locked={false} onBack={() => setInside(null)} onStart={() => start(p.level, p.id)} />
      </Panel>
    );
  }

  const trail = REGION_TRAIL.map((id) => `${REGION_PLACES[id].x},${REGION_PLACES[id].y}`).join(" ");
  const tName = (id) => L(TEACHERS[id].name, TEACHERS[id].nameEn);
  return (
    <Panel className="p-3 md:p-4">
      {bar}
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-title text-xl font-extrabold leading-tight md:text-2xl">{L("Bản đồ khu vực Unit 5", "Unit 5 area map")}</h2>
        <Btn small tone="cream" onClick={onWorld}>
          {L("Bản đồ Vùng đất", "Land map")}
        </Btn>
      </div>
      <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="wh-hscroll -mx-1 overflow-x-auto px-1 pb-1 md:overflow-visible">
            <div className="relative aspect-[16/9] w-full min-w-[680px] select-none overflow-hidden rounded-2xl border border-[#CDB59A] md:min-w-0">
              <img src={REGION_MAP_IMG} alt="Unit 5 map" draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-fill" />
              {tint && <div className="pointer-events-none absolute inset-0 z-[5] transition-colors duration-1000" style={{ background: tint }} />}
              <svg className="pointer-events-none absolute inset-0 z-[6] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline points={trail} fill="none" stroke="#8A6D52" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                <polyline points={trail} fill="none" stroke="#FFF4DE" strokeWidth="2.5" strokeDasharray="2 7" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
              {REGION_TRAIL.map((id, idx) => {
                const pl = P(id);
                const n = stars[pl.level] || 0;
                const st = n >= 1 ? "done" : "todo";
                const isSel = sel === pl.level;
                return (
                  <button
                    key={id}
                    type="button"
                    data-tour={idx === 0 ? "map-first-spot" : undefined}
                    onClick={() => go(id)}
                    title={`Level ${pl.level} · ${L(pl.vi, pl.en)}`}
                    className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 text-center transition hover:scale-110 ${isSel ? "scale-105" : ""}`}
                    style={{ left: `${pl.x}%`, top: `${pl.y}%`, touchAction: "manipulation" }}
                  >
                    <PlaceMarkerIcon pl={pl} st={st} />
                    <span className={`mt-0.5 block whitespace-nowrap rounded-full px-1.5 text-[10px] font-bold leading-[15px] md:text-[11px] ${isSel ? "bg-[#4A3525] text-white" : "bg-[#FFFDF7]/95"}`}>
                      <span className="opacity-70">L{pl.level} · </span>
                      {L(pl.vi, pl.en)}
                      {n > 0 && <span className={isSel ? "text-[#FBD36B]" : "text-[#C98A10]"}> {"★".repeat(n)}</span>}
                    </span>
                  </button>
                );
              })}
              <div
                className="pointer-events-none absolute z-30"
                style={{ left: `${w.pos.x}%`, top: `${w.pos.y}%`, width: "clamp(26px,4%,50px)", transform: "translate(-50%,-100%)", transition: `left ${w.dur}ms linear, top ${w.dur}ms linear` }}
              >
                <AvatarFigure a={avatar} walking={w.walking} facing={w.facing} showPet={false} className="w-full drop-shadow-[0_3px_0_rgba(74,53,37,.35)]" />
              </div>
            </div>
          </div>
          <div className="mt-1 text-center text-[11px] font-bold text-[#A08A73] md:hidden">{L("← Vuốt ngang xem bản đồ →", "← Swipe to see the whole map →")}</div>
          <div className="mt-1 px-1 text-xs font-bold text-[#8A6D52]">{L("Bấm một địa điểm để đi tới, hoặc chọn Level bên cạnh rồi bấm Bắt đầu.", "Tap a place to walk there, or pick a Level and tap Start.")}</div>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-1">
          {LEVELS.map((lv) => {
            const n = stars[lv.n] || 0;
            const isSel = sel === lv.n;
            const t = TEACHERS[lv.teacher];
            return (
              <div
                key={lv.n}
                role="button"
                tabIndex={0}
                onClick={() => setSel(lv.n)}
                onKeyDown={(e) => e.key === "Enter" && setSel(lv.n)}
                className={`rounded-2xl border bg-[#FFFDF7] p-2.5 text-left transition ${isSel ? "border-[#B99572] shadow-[0_0_0_3px_rgba(201,138,90,.25)]" : "border-[#E3D2BC] hover:bg-white"}`}
                style={{ touchAction: "manipulation" }}
              >
                <div className="flex items-center gap-2">
                  <img src={t.img} alt="" className="h-9 w-9 shrink-0 rounded-full border border-[#EFE3D3] bg-white object-cover object-top" />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex flex-wrap items-center gap-1 font-extrabold">
                      Level {lv.n}
                      {lv.n === nextN && n === 0 && <span className="rounded-full bg-[#FBE8BC] px-1.5 text-[10px] font-black text-[#7A5A10]">{L("Tiếp theo", "Next")}</span>}
                      {n > 0 && <span className="text-xs text-[#C98A10]">{"★".repeat(n)}</span>}
                    </div>
                    <div className="truncate text-xs font-bold" style={{ color: t.color }}>{tName(lv.teacher)}</div>
                  </div>
                </div>
                {isSel && (
                  <div className="mt-2 space-y-1 text-xs font-bold text-[#5B4A3B]">
                    <div><span className="text-[#8A6D52]">{L("Địa điểm: ", "Places: ")}</span>{lv.places.map((id) => L(MAP_BY_ID[id].vi, MAP_BY_ID[id].en)).join(", ")}</div>
                    <div><span className="text-[#8A6D52]">{L("Bạn sẽ: ", "You will: ")}</span>{L(lv.vi, lv.en)}</div>
                    <div className="text-[#8A6D52]">{L(`≈ ${lv.mins} phút · ${lv.qs} ${lv.n === 6 ? "bài nói" : "câu"}`, `≈ ${lv.mins} min · ${lv.qs} ${lv.n === 6 ? "talk" : lv.qs === 1 ? "question" : "questions"}`)}</div>
                    {warn === "l6" && lv.n === 6 && <div className="rounded-lg bg-[#FFF1D6] px-2 py-1 text-[#7A5A10]">{L("Bạn chưa làm Level 5. Vẫn vào Boss? Bấm Bắt đầu lần nữa.", "You haven't done Level 5 yet. Still go to the Boss? Tap Start again.")}</div>}
                    <Btn small tone="brown" className="mt-1 w-full" onClick={(e) => { e.stopPropagation(); start(lv.n); }}>
                      {L("Bắt đầu", "Start")} ▶
                    </Btn>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}

/* ---------------------------------------------------------------------------
   21d. CHẶNG 1 – MÃ PIN GIÁO VIÊN: lưu dạng băm SHA-256 (Supabase wh_settings + localStorage)
   --------------------------------------------------------------------------- */
const SETTINGS_TABLE = "wh_settings";
const PIN_HASH_KEY = "wh5:teacherPinHash";
async function pinHash(pin) {
  try {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`wonderhome-pin:${pin}`));
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}
async function loadPinHash() {
  let h = LS.get(PIN_HASH_KEY, null);
  try {
    const { data, error } = await Promise.race([
      supabase.from(SETTINGS_TABLE).select("value").eq("key", "teacher_pin_hash").maybeSingle(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 5000)),
    ]);
    if (!error && data?.value) {
      h = data.value;
      LS.set(PIN_HASH_KEY, h);
    }
  } catch {
    /* dùng bản trên máy */
  }
  return h || (await pinHash(TEACHER_PIN));
}
async function checkPin(pin, hash) {
  if (!pin) return false;
  const h = await pinHash(pin);
  if (h == null) return pin === TEACHER_PIN && !LS.get(PIN_HASH_KEY, null); // trình duyệt không hỗ trợ băm
  return h === hash;
}
async function savePin(newPin) {
  const h = await pinHash(newPin);
  if (!h) return { ok: false, remote: false };
  LS.set(PIN_HASH_KEY, h);
  let remote = false;
  try {
    const { error } = await supabase.from(SETTINGS_TABLE).upsert({ key: "teacher_pin_hash", value: h, updated_at: new Date().toISOString() }, { onConflict: "key" });
    remote = !error;
  } catch {
    remote = false;
  }
  return { ok: true, remote, hash: h };
}

function ChangePin({ hash, onClose, onSaved }) {
  const { L } = useLang();
  const [cur, setCur] = useState("");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = /^\d{4,8}$/.test(a) && a === b;
  const submit = async () => {
    setBusy(true);
    setMsg("");
    if (!(await checkPin(cur, hash))) {
      setMsg(L("❌ Mã PIN hiện tại chưa đúng.", "❌ Current PIN is wrong."));
      setBusy(false);
      return;
    }
    const r = await savePin(a);
    setBusy(false);
    if (!r.ok) {
      setMsg(L("❌ Trình duyệt này không hỗ trợ đổi mã PIN (cần trang https).", "❌ This browser can't change the PIN (https needed)."));
      return;
    }
    sfx("bell");
    onSaved(r.hash);
    setMsg(r.remote ? L("✅ Đã đổi mã PIN và đồng bộ lên Supabase.", "✅ PIN changed and synced to Supabase.") : L("✅ Đã đổi mã PIN trên máy này. Chưa đồng bộ Supabase (cần chạy phần wh_settings trong schema.sql).", "✅ PIN changed on this device. Not synced to Supabase yet (run the wh_settings part of schema.sql)."));
    setCur("");
    setA("");
    setB("");
  };
  const inp = "w-full rounded-xl border border-[#D9C4A8] bg-white px-3 py-2 text-lg font-bold tracking-widest outline-none";
  return (
    <Modal title={L("🔑 Đổi mã PIN", "🔑 Change PIN")} onClose={onClose}>
      <div className="space-y-2">
        <input type="password" inputMode="numeric" value={cur} onChange={(e) => setCur(e.target.value)} className={inp} placeholder={L("Mã PIN hiện tại", "Current PIN")} />
        <input type="password" inputMode="numeric" value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ""))} className={inp} placeholder={L("Mã PIN mới (4–8 số)", "New PIN (4–8 digits)")} />
        <input type="password" inputMode="numeric" value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ""))} className={inp} placeholder={L("Nhập lại mã PIN mới", "Repeat new PIN")} />
        {a && b && a !== b && <div className="text-sm font-bold text-[#C0392B]">{L("Hai mã PIN mới chưa khớp.", "The new PINs don't match.")}</div>}
        {msg && <div className="rounded-xl bg-[#FFF4DE] px-3 py-2 text-sm font-bold">{msg}</div>}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Btn tone="wood" onClick={onClose}>
          {L("Đóng", "Close")}
        </Btn>
        <Btn tone="brown" disabled={!valid || !cur || busy} onClick={submit}>
          {busy ? "…" : L("Lưu mã mới", "Save new PIN")}
        </Btn>
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------------------------
   21e. CHẶNG 2 – NĂNG LƯỢNG 5 Ô/NGÀY & NHỊP SÁNG – TRƯA – CHIỀU – TỐI
        - Ngày mới ở Ngôi nhà: đầy 5 ô. Đi bộ / trả lời nhanh: không tốn.
        - Hoàn thành 1 level: −1 ô (thoát giữa chừng: không trừ).
        - Hết ô thứ 5 hoặc bấm đi ngủ → Màn hình Hết ngày → [🛏 Về nhà đi ngủ] → ngày mới.
   --------------------------------------------------------------------------- */
const ENERGY_MAX = 5;
const todayStr = () => new Date().toLocaleDateString("en-CA");
const newGameDay = (n = 1) => ({ n, date: todayStr(), energy: ENERGY_MAX, stars: 0, coins: 0, places: [], levels: [] });
function normDay(d) {
  if (!d || typeof d !== "object") return newGameDay(1);
  const e = Number.isFinite(d.energy) ? Math.max(0, Math.min(ENERGY_MAX, d.energy)) : ENERGY_MAX;
  return { ...newGameDay(d.n || 1), ...d, energy: e, places: Array.isArray(d.places) ? d.places : [], levels: Array.isArray(d.levels) ? d.levels : [] };
}
/** Mặt trời theo số ô đã dùng */
const SUN_PHASES = [
  { icon: "🌅", vi: "Sáng sớm", en: "Early morning", tint: "rgba(255,236,190,0)" },
  { icon: "🌤️", vi: "Buổi sáng", en: "Morning", tint: "rgba(255,240,200,0.06)" },
  { icon: "☀️", vi: "Buổi trưa", en: "Noon", tint: "rgba(255,245,210,0.08)" },
  { icon: "🌇", vi: "Buổi chiều", en: "Afternoon", tint: "rgba(255,150,60,0.16)" },
  { icon: "🌆", vi: "Hoàng hôn", en: "Sunset", tint: "rgba(205,90,70,0.26)" },
  { icon: "🌙", vi: "Buổi tối", en: "Night", tint: "rgba(20,30,85,0.48)" },
];
const sunOf = (day) => SUN_PHASES[Math.max(0, Math.min(ENERGY_MAX, ENERGY_MAX - (day?.energy ?? ENERGY_MAX)))];

/** Thanh trạng thái trên cùng của Bản đồ vùng đất & Bản đồ khu vực */
/* Ảnh nhân vật đắp chăn ngủ theo giới tính đang chọn + Zzz bay nhẹ, nhịp thở êm */
const SLEEP_CSS = `@keyframes wh-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}@keyframes wh-zzz{0%{opacity:0;transform:translate(0,0) scale(.7)}30%{opacity:1}100%{opacity:0;transform:translate(10px,-18px) scale(1.1)}}`;
function SleepFigure({ gender, size = 40, dim = false }) {
  return (
    <span className="relative inline-block" style={{ width: size, height: size }}>
      <style>{SLEEP_CSS}</style>
      <img src={`/avatars/sleep_${gender === "girl" ? "girl" : "boy"}.png`} alt="" draggable={false} className="h-full w-full object-contain" style={{ animation: "wh-breathe 3.2s ease-in-out infinite", filter: dim ? "saturate(.7) brightness(.92)" : undefined }} />
      {[0, 1.1, 2.2].map((d, i) => (
        <span key={i} className="pointer-events-none absolute font-black text-[#7A86C9]" style={{ right: -2 + i * 3, top: -2 - i * 4, fontSize: 9 + i * 2, animation: `wh-zzz 3.3s ${d}s ease-out infinite` }}>
          z
        </span>
      ))}
    </span>
  );
}
function EnergyInfo({ energy, gender, demo, onSleep, onQuickSleep, onClose }) {
  const { L } = useLang();
  return (
    <Modal title={L("Năng lượng của bạn", "Your energy")} onClose={onClose}>
      <div className="flex items-center gap-3">
        <SleepFigure gender={gender} size={72} dim={energy <= 0} />
        <div className="font-title text-2xl font-extrabold">{energy}/{ENERGY_MAX}</div>
      </div>
      <div className="mt-3 space-y-3 text-sm font-bold leading-snug">
        <div>
          <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">{L("Năng lượng dùng để làm gì?", "What is energy for?")}</div>
          {L("Mỗi lần hoàn thành 1 bài luyện nói chính tốn 1 năng lượng (5/5 mỗi ngày). Nghe mẫu, xem Sổ tay và luyện sửa lỗi Khắc phục nhanh KHÔNG tốn năng lượng.", "Each main speaking lesson you finish uses 1 energy (5/5 per day). Listening to models, the Handbook and Quick fix practice use NO energy.")}
        </div>
        <div>
          <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">{L("Vì sao có giới hạn và cần đi ngủ?", "Why is there a limit?")}</div>
          {L("Để bạn nghỉ mắt, giữ giọng và học đều mỗi ngày 10–15 phút, nhớ lâu hơn học dồn một lúc.", "So you rest your eyes and voice, and practise 10–15 minutes every day – you remember more than cramming.")}
        </div>
        <div>
          <div className="text-xs font-black uppercase tracking-wide text-[#8A6D52]">{L("Hồi năng lượng và thưởng ngày mai", "Refill and tomorrow's bonus")}</div>
          {L("Hết năng lượng (0/5) thì bấm Đi ngủ. Sang ngày mới năng lượng tự hồi 5/5 và bạn được thêm +30 Xu Thưởng Ngủ Ngon.", "When you reach 0/5, tap Sleep. Next day your energy refills to 5/5 and you get +30 Good-night coins.")}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {demo && (
          <Btn tone="gold" onClick={onQuickSleep}>
            {L("Ngủ nhanh → Sang ngày mai", "Quick sleep → Next day")}
          </Btn>
        )}
        <Btn tone="brown" onClick={onSleep}>
          🛏 {L("Đi ngủ", "Sleep")}
        </Btn>
      </div>
    </Modal>
  );
}

function DayBar({ day, stars, coins, onHandbook, onHome, onSleep, extra, gender, onEnergy }) {
  const { L } = useLang();
  const sun = sunOf(day);
  const used = ENERGY_MAX - day.energy;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-[22px] border border-[#D9C4A8] bg-[#FFFBF2] px-3 py-2">
      <button
        type="button"
        onClick={onEnergy}
        className={`flex min-h-[40px] items-center gap-2 rounded-2xl border px-2 py-1 transition ${day.energy > 0 ? "border-[#E8D8BE] bg-[#FFF8E9] hover:bg-white" : "border-[#C9C2E0] bg-[#ECEAF6]"}`}
        style={{ touchAction: "manipulation" }}
        title={L(`Năng lượng: còn ${day.energy}/${ENERGY_MAX} – bấm để xem giải thích`, `Energy: ${day.energy}/${ENERGY_MAX} left – tap for details`)}
      >
        <SleepFigure gender={gender} size={34} dim={day.energy <= 0} />
        <span className="flex flex-col items-start leading-none">
          <span className="text-[10px] font-black uppercase text-[#8A6D52]">{L("Năng lượng", "Energy")} {day.energy}/{ENERGY_MAX}</span>
          <span className="mt-1 flex gap-0.5">
            {Array.from({ length: ENERGY_MAX }, (_, i) => (
              <span key={i} className={`h-2.5 w-4 rounded-sm ${i < day.energy ? "bg-[#F2B134]" : "bg-[#D8D0C4]"}`} />
            ))}
          </span>
        </span>
      </button>
      {/* Mặt trời đi dần qua bầu trời */}
      <div className="relative hidden h-9 w-[132px] overflow-hidden rounded-full border sm:block border-[#D9C4A8]" style={{ background: used >= 5 ? "linear-gradient(#1E2A55,#3A3F7A)" : used >= 4 ? "linear-gradient(#F59E6B,#F7C98B)" : used >= 3 ? "linear-gradient(#FFC98A,#FFE7B8)" : "linear-gradient(#BFE3F7,#EAF6FF)" }} title={L(sun.vi, sun.en)}>
        <span className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-xl transition-all duration-700" style={{ left: `${12 + (used / ENERGY_MAX) * 76}%`, top: `${used >= 5 ? 50 : 70 - Math.sin((used / ENERGY_MAX) * Math.PI) * 40}%` }}>
          {sun.icon}
        </span>
      </div>
      <span className="text-sm font-black">{L(sun.vi, sun.en)} · {L("Ngày", "Day")} {day.n}</span>
      <div className="ml-auto flex flex-wrap gap-2">
        {extra}
        <Btn small tone="blue" onClick={onHandbook}>
          📖 {L("Sổ tay", "Handbook")}
        </Btn>
        <Btn small tone="cream" onClick={onSleep} title={L("Kết thúc ngày", "End the day")}>
          🛏 {L("Đi ngủ", "Sleep")}
        </Btn>
        <Btn small tone="wood" onClick={onHome}>
          🏡 {L("Về nhà", "Home")}
        </Btn>
      </div>
    </div>
  );
}

/** Màn hình Hết ngày: trời tối dần, tóm tắt sao / xu / địa điểm */
function EndOfDay({ day, early, onSleep, onCancel, gender, quick = false }) {
  const { L } = useLang();
  const [sleeping] = useState(false);
  useEffect(() => {
    if (!quick) return;
    sfx("bell");
    onSleep(); // Ngủ nhanh: về thẳng Phòng Ngủ, nằm trên giường
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quick]);
  const placeName = (id) => (MAP_BY_ID[id] ? `${MAP_BY_ID[id].icon} ${L(MAP_BY_ID[id].vi, MAP_BY_ID[id].en)}` : id);
  const go = () => {
    sfx("bell");
    onSleep(); // về Phòng Ngủ, nằm trên giường tới khi bấm Thức dậy
  };
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3" style={{ background: "linear-gradient(180deg, rgba(14,20,60,.92), rgba(40,30,80,.88))", animation: "wh-dusk 1.2s ease-out" }}>
      <style>{`@keyframes wh-dusk{from{background:rgba(255,170,90,.0)}to{}}@keyframes wh-twinkle{0%,100%{opacity:.25}50%{opacity:1}}`}</style>
      {[[8, 12], [22, 30], [35, 8], [52, 20], [68, 10], [80, 28], [92, 14], [15, 70], [88, 75], [60, 85]].map(([x, y], i) => (
        <span key={i} className="pointer-events-none absolute text-lg" style={{ left: `${x}%`, top: `${y}%`, animation: `wh-twinkle ${1.6 + (i % 4) * 0.4}s infinite` }}>
          ✨
        </span>
      ))}
      {sleeping ? (
        <div className="wh-pop text-center text-white">
          <div className="mx-auto w-fit"><SleepFigure gender={gender} size={220} /></div>
          <div className="mt-3 font-title text-3xl font-extrabold">{L("Chúc ngủ ngon… Zzz", "Good night… Zzz")}</div>
          <div className="mt-1 font-bold opacity-80">{L("Sáng mai bạn có đầy 5/5 năng lượng và +30 Xu Thưởng Ngủ Ngon!", "Tomorrow: 5/5 energy and +30 Good-night coins!")}</div>
        </div>
      ) : (
        <div className="wh-pop w-full max-w-lg">
          <Panel className="p-5">
            <div className="text-center">
              <div className="text-5xl">🌙</div>
              <h2 className="mt-1 font-title text-3xl font-extrabold">{early ? L("Kết thúc ngày sớm?", "End the day early?") : L(`Hết ngày ${day.n}!`, `End of day ${day.n}!`)}</h2>
              <p className="font-bold text-[#8A6D52]">{early ? L(`Bạn vẫn còn ${day.energy} ô năng lượng. Đi ngủ bây giờ sẽ sang ngày mới.`, `You still have ${day.energy} energy. Sleeping now starts a new day.`) : L("Bạn đã dùng hết 5 ô năng lượng. Trời tối rồi, về nhà nghỉ ngơi thôi!", "You used all 5 energy. It's dark now, time to go home and rest!")}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-[#D9C4A8] bg-[#FFF4DE] p-3 text-center">
                <div className="text-xs font-black uppercase text-[#8A6D52]">{L("Sao kiếm được", "Stars earned")}</div>
                <div className="font-title text-3xl font-extrabold">⭐ {day.stars}</div>
              </div>
              <div className="rounded-2xl border border-[#D9C4A8] bg-[#FFF4DE] p-3 text-center">
                <div className="text-xs font-black uppercase text-[#8A6D52]">{L("Xu nhận được", "Coins earned")}</div>
                <div className="font-title text-3xl font-extrabold">🪙 {day.coins}</div>
              </div>
            </div>
            <div className="mt-3 rounded-2xl border border-[#D9C4A8] bg-white p-3">
              <div className="text-xs font-black uppercase text-[#8A6D52]">{L("Địa điểm đã đi trong ngày", "Places visited today")}</div>
              {day.places.length || day.levels.length ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {day.places.map((id) => (
                    <span key={id} className="rounded-full border border-[#D9C4A8] bg-[#F5E6D3] px-2 py-0.5 text-sm font-black">
                      {placeName(id)}
                    </span>
                  ))}
                  {day.levels.map((n, i) => (
                    <span key={`l${i}`} className="rounded-full border-2 border-[#2E8A57] bg-[#DDF2E3] px-2 py-0.5 text-sm font-black">
                      ✅ Level {n}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="mt-1 font-bold text-[#8A6D52]">{L("Hôm nay bạn chưa ra ngoài khám phá.", "You didn't go exploring today.")}</div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {early && (
                <Btn tone="wood" onClick={onCancel}>
                  {L("Chơi tiếp", "Keep playing")}
                </Btn>
              )}
              <Btn tone="brown" onClick={go}>
                🛏 {L("Về nhà đi ngủ", "Go home to sleep")}
              </Btn>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   21f. CHẶNG 2 – BẢN ĐỒ VÙNG ĐẤT TIẾNG ANH 6 (chọn Unit)
   --------------------------------------------------------------------------- */
/* Phạm vi ôn speaking cuối kỳ 1: Unit 3, 4, 5 … đến Unit 12. Dữ liệu dạng mảng: thêm nội dung Unit 3/4 sau
   chỉ cần gắn `area` (mã bản đồ khu vực) cho Unit đó, không phải vẽ lại bản đồ. */
const TEACHER_VIEW_ID = "teacher-view";
const WORLD_HOME = { x: 7, y: 84 };
function WorldHomeIcon() {
  const ok = useImgOk("/icons/map/home.png");
  if (ok) return <img src="/icons/map/home.png" alt="" draggable={false} className="mx-auto block h-[clamp(44px,7vw,80px)] w-[clamp(44px,7vw,80px)] object-contain drop-shadow-[0_3px_4px_rgba(74,53,37,.25)]" />;
  return <div className="mx-auto grid h-[clamp(36px,6vw,64px)] w-[clamp(36px,6vw,64px)] place-items-center rounded-[40%_60%_55%_45%] border border-[#8A6D52] bg-[#DCEFC9] text-[clamp(18px,3vw,32px)]">🏡</div>;
}
const WORLD_UNITS = [
  { n: 3, en: "My Friends", vi: "Bạn bè của em", icon: "🧑‍🤝‍🧑", x: 22, y: 70 },
  { n: 4, en: "My Neighbourhood", vi: "Khu phố của em", icon: "🏘️", x: 38, y: 70, area: "unit4preview" },
  { n: 5, en: "Natural Wonders of Viet Nam", vi: "Kỳ quan thiên nhiên Việt Nam", icon: "🏞️", x: 55, y: 66, area: "unit5" },
  { n: 6, en: "Our Tet Holiday", vi: "Tết của chúng mình", icon: "🧧", x: 72, y: 70 },
  { n: 7, en: "Television", vi: "Truyền hình", icon: "📺", x: 89, y: 66 },
  { n: 8, en: "Sports and Games", vi: "Thể thao & trò chơi", icon: "⚽", x: 89, y: 26 },
  { n: 9, en: "Cities of the World", vi: "Các thành phố thế giới", icon: "🗼", x: 72, y: 22 },
  { n: 10, en: "Our Houses in the Future", vi: "Ngôi nhà tương lai", icon: "🛸", x: 55, y: 26 },
  { n: 11, en: "Our Greener World", vi: "Thế giới xanh hơn", icon: "♻️", x: 38, y: 22 },
  { n: 12, en: "Robots", vi: "Người máy", icon: "🤖", x: 21, y: 26 },
];

function WorldMap({ stars, startAt, onEnterUnit, bar, tint, lockedUnits = DEFAULT_LOCKED_UNITS, teacherView = false }) {
  const { L } = useLang();
  const avatar = useContext(AvatarCtx);
  const startU = WORLD_UNITS.find((u) => u.area === startAt);
  const start = startU || WORLD_HOME;
  const w = useWalker({ x: start.x, y: start.y });
  const [msg, setMsg] = useState("");
  const busy = useRef(false);
  const unit5Stars = [1, 2, 3, 4, 5, 6].reduce((a, n) => a + (stars[n] || 0), 0);
  // open = học sinh vào được · locked = giáo viên khóa · soon = đã mở nhưng chưa có nội dung
  const stateOf = (u) => (lockedUnits.includes(u.n) && !teacherView ? "locked" : u.area ? "open" : "soon");
  const click = (u) => {
    const st = stateOf(u);
    if (st === "locked") return;
    if (st === "soon") {
      sfx("bell");
      setMsg(L(`Unit ${u.n} · ${u.vi}: nội dung đang được chuẩn bị, sắp ra mắt.`, `Unit ${u.n} · ${u.en}: content is coming soon.`));
      return;
    }
    if (busy.current) return;
    busy.current = true;
    setMsg("");
    w.walkTo(u.x, u.y, () => {
      busy.current = false;
      sfx("unlock");
      onEnterUnit(u.area, u.n);
    });
  };
  const chain = [WORLD_HOME, ...WORLD_UNITS];
  return (
    <Panel className="p-3 md:p-4">
      {bar}
      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <h2 className="font-title text-xl font-extrabold leading-tight md:text-2xl">{L("Bản đồ Vùng đất Tiếng Anh 6", "The Land of English 6")}</h2>
        {teacherView && <span className="rounded-full border border-[#B9CBE8] bg-[#EEF3FB] px-2 text-xs font-bold text-[#24406E]">{L("Đang xem với quyền Giáo viên", "Teacher view")}</span>}
      </div>
      {msg && <div className="wh-pop mb-2 rounded-xl border border-[#E3D2BC] bg-[#FFF4DE] px-3 py-2 text-sm font-bold">{msg}</div>}
      <div className="wh-hscroll -mx-1 overflow-x-auto px-1 pb-1">
      <div className="relative w-full min-w-[680px] select-none overflow-hidden rounded-2xl border border-[#CDB59A]" style={{ height: "max(min(62vh, 50vw), 340px)", background: "radial-gradient(circle at 30% 30%, #CDEBF4 0%, #A4D6E8 55%, #86C3DB 100%)" }}>
        {tint && <div className="pointer-events-none absolute inset-0 z-[25] transition-colors duration-1000" style={{ background: tint }} />}
        {/* đường mòn nối các khu vực */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {chain.slice(1).map((u, i) => (
            <line key={i} x1={chain[i].x} y1={chain[i].y} x2={u.x} y2={u.y} stroke="#FFF7E6" strokeWidth="5" strokeDasharray="1 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity=".9" />
          ))}
        </svg>
        {/* ngôi nhà xuất phát */}
        <div className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${WORLD_HOME.x}%`, top: `${WORLD_HOME.y}%` }}>
          <WorldHomeIcon />
          <div className="mt-0.5 whitespace-nowrap rounded-full bg-[#FFFDF7]/95 px-1.5 text-[9px] font-bold sm:text-[11px]">WonderHome</div>
        </div>
        {/* các khu vực Unit 3–12 */}
        {WORLD_UNITS.map((u) => {
          const st = stateOf(u);
          const big = !!u.area;
          return (
            <button
              key={u.n}
              data-tour={u.area ? "world-open" : st === "locked" && u.n === (WORLD_UNITS.find((x) => stateOf(x) === "locked") || {}).n ? "world-locked" : undefined}
              type="button"
              disabled={st === "locked"}
              onClick={() => click(u)}
              className={`group absolute z-10 w-[15%] -translate-x-1/2 -translate-y-1/2 text-center transition ${st === "locked" ? "cursor-not-allowed opacity-60" : "hover:scale-105"}`}
              style={{ left: `${u.x}%`, top: `${u.y}%` }}
              title={`Unit ${u.n} · ${L(u.vi, u.en)}${st === "locked" ? L(" (đang khóa)", " (locked)") : ""}`}
            >
              {big ? (
                <span
                  className={`relative mx-auto grid h-[clamp(46px,9vw,110px)] w-[clamp(56px,11vw,130px)] place-items-center overflow-hidden border border-[#6B5442] shadow-[0_3px_0_rgba(74,53,37,.18)] ${st === "open" ? "wh-pulse" : ""}`}
                  style={{ borderRadius: "40% 60% 52% 48%", background: `url(${MAP_IMG}) center 70%/cover` }}
                />
              ) : (
                <span className="relative mx-auto block w-[clamp(64px,10vw,124px)]">
                  <img src={`/islands/unit${u.n}.png`} alt="" draggable={false} className={`w-full drop-shadow-[0_4px_4px_rgba(40,70,90,.25)] ${st === "locked" ? "opacity-75 grayscale-[60%]" : ""}`} />
                  {st === "locked" && (
                    <span className="absolute inset-0 grid place-items-center text-[#4A3525]">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-white/85"><Icon name="lock" size={15} strokeWidth={2} /></span>
                    </span>
                  )}
                </span>
              )}
              <span className="mx-auto mt-1 block w-fit max-w-[140px] rounded-xl border border-[#C9B398]/70 bg-[#FFF9F0]/90 px-2 py-0.5 text-center leading-tight shadow-sm">
                <span className="block text-[11px] font-extrabold sm:text-xs">Unit {u.n}</span>
                <span className="block text-[10px] font-bold text-[#5B4A3B] sm:text-[11px]">{L(u.vi, u.en)}</span>
              </span>
              {big && <span className="mx-auto mt-0.5 block w-fit rounded-full bg-[#FFFDF7]/90 px-1.5 text-[9px] font-bold text-[#B07A10] sm:text-[11px]">★ {unit5Stars}/18</span>}
            </button>
          );
        })}
        {/* nhân vật */}
        <div className="pointer-events-none absolute z-30" style={{ left: `${w.pos.x}%`, top: `${w.pos.y}%`, width: "clamp(24px,3.6%,46px)", transform: "translate(-50%,-100%)", transition: `left ${w.dur}ms linear, top ${w.dur}ms linear` }}>
          <AvatarFigure a={avatar} walking={w.walking} facing={w.facing} showPet={false} className="w-full drop-shadow-[0_3px_0_rgba(74,53,37,.35)]" />
        </div>
      </div>
      </div>
      <div className="mt-1 text-center text-[11px] font-bold text-[#A08A73] sm:hidden">{L("← Vuốt ngang xem bản đồ →", "← Swipe to see the whole map →")}</div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-[#8A6D52]">
        <span>{L("Bấm vào một Unit đang mở để đi tới Bản đồ khu vực.", "Tap an open Unit to walk to its area map.")}</span>
        <span className="inline-flex items-center gap-1"><Icon name="lock" size={12} strokeWidth={2} /> {L("Giáo viên đang khóa", "Locked by your teacher")}</span>
      </div>
    </Panel>
  );
}

/* ---------------------------------------------------------------------------
   22. ỨNG DỤNG CHÍNH
   --------------------------------------------------------------------------- */
const ROUND_VIEWS = { 1: Round1, 2: Round2, 3: Round3, 4: Round4, 5: Round5, 6: Round6 };

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [progress, setProgress] = useState({ unit5: {}, tutorialSeen: false });
  const [roomId, setRoomId] = useState("explore");
  const [bedSleeping, setBedSleeping] = useState(false); // đang nằm ngủ trên giường (chỉ trong phiên)
  const [active, setActive] = useState(null); // vòng đang chơi
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState("");
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(AUDIO.enabled);
  const [volume, setVolume] = useState(AUDIO.volume);
  const [isTeacher, setIsTeacher] = useState(false);
  const [missionFor, setMissionFor] = useState(null); // Thẻ luật chơi trước khi vào vòng
  const [handbookTab, setHandbookTab] = useState(null); // Sổ tay tra cứu
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [arranging, setArranging] = useState(false);
  const [draftLayout, setDraftLayout] = useState([]);
  const [selDecor, setSelDecor] = useState(null);
  const [walkOpen, setWalkOpen] = useState(false); // Đi dạo phố & kỳ quan
  const [outside, setOutside] = useState(null); // null = ở nhà · "world" = Bản đồ Vùng đất · "unit5" = Bản đồ khu vực Unit 5
  const [endDay, setEndDay] = useState(null); // null | "auto" (hết 5 ô) | "early" (bấm đi ngủ)
  const [capsuleOpen, setCapsuleOpen] = useState(false); // ⏳ Hộp thời gian giọng nói
  const [settingsOpen, setSettingsOpen] = useState(false); // ⚙️ menu cài đặt
  const [energyOpen, setEnergyOpen] = useState(false);
  const [quickSleep, setQuickSleep] = useState(false);
  const [lockedUnits, setLockedUnits] = useState(() => LS.get(LOCKED_LS, DEFAULT_LOCKED_UNITS)); // Unit giáo viên đang khóa
  useEffect(() => {
    loadLockedUnits().then(setLockedUnits);
  }, []);
  const changeLocked = async (list) => {
    setLockedUnits(list);
    const ok = await saveLockedUnits(list);
    if (!ok) console.warn("[WonderHome] Chưa lưu được cấu hình khóa Unit lên Supabase – đã lưu trên máy này.");
  };
  const [showVi, setShowVi] = useState(() => LS.get("wh5:vi", true)); // true = VI song ngữ · false = EN 100% tiếng Anh
  const lang = useMemo(() => makeLang(showVi), [showVi]);
  const { t, L } = lang;
  const [loadedFor, setLoadedFor] = useState(null);
  const [splash, setSplash] = useState(() => !sessionStorage.getItem("wh5:entered")); // màn chào mừng trước nhà

  // Âm thanh nền chỉ được phép bắt đầu sau thao tác đầu tiên của người dùng
  useEffect(() => {
    const kick = () => Ambient.ensure();
    window.addEventListener("pointerdown", kick);
    return () => window.removeEventListener("pointerdown", kick);
  }, []);
  const toastT = useRef(null);

  const say = (m) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast(""), 3000);
  };

  /* ---- Đăng nhập ---- */
  const fromSession = (session) => {
    if (!session?.user) return null;
    const u = session.user;
    const md = u.user_metadata || {};
    return { id: u.id, email: u.email, name: md.full_name || md.name || (u.email || "").split("@")[0], avatar: md.avatar_url || md.picture, mode: "google" };
  };
  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const g = fromSession(data.session);
        if (g) {
          LS.del("wh5:demoUser");
          setUser(g);
        } else {
          const demo = LS.get("wh5:demoUser", null);
          if (demo) setUser(demo);
        }
        setAuthReady(true);
      })
      .catch(() => {
        const demo = LS.get("wh5:demoUser", null);
        if (demo) setUser(demo);
        setAuthReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const g = fromSession(session);
      if (g) {
        LS.del("wh5:demoUser");
        setUser(g);
      }
    });
    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const loginGoogle = async () => {
    setAuthBusy(true);
    setAuthError("");
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin + window.location.pathname } });
    if (error) {
      setAuthBusy(false);
      setAuthError(L(`Chưa đăng nhập được với Google: ${error.message}. Bạn có thể dùng Chế độ Demo.`, `Couldn't sign in with Google: ${error.message}. You can use Demo mode.`));
    }
  };
  const loginDemo = (name, className) => {
    const slug = name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const u = { id: `demo-${slug}-${(className || "").toLowerCase()}`, name, className, email: "", mode: "demo" };
    LS.set("wh5:demoUser", u);
    setUser(u);
    sfx("unlock");
  };
  const logout = async () => {
    if (user?.mode === "google") await supabase.auth.signOut();
    LS.del("wh5:demoUser");
    setUser(null);
    setActive(null);
    setProgress({ unit5: {}, tutorialSeen: false });
  };

  /* ---- Vai trò: giáo viên = email Google có trong bảng wh_teachers ---- */
  useEffect(() => {
    setIsTeacher(false);
    if (user?.mode !== "google" || !user.email) return;
    supabase
      .from("wh_teachers")
      .select("email")
      .ilike("email", user.email)
      .maybeSingle()
      .then(({ data }) => setIsTeacher(!!data))
      .catch(() => setIsTeacher(false));
  }, [user]);
  const isDemoMode = user?.mode === "demo";
  const [pinUnlocked, setPinUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(TEACHER_SESSION_KEY) === "1";
    } catch {
      return false;
    }
  });
  const role = isTeacher ? "teacher" : isDemoMode ? "demo" : "student";
  /* Demo & Giáo viên: "Xem hết" mở sẵn mọi phòng, đồ mẫu, vòng bản đồ, Level.
     Chỉ là lớp hiển thị – KHÔNG ghi gì vào tiến trình / Supabase của học sinh. */
  const viewAllAllowed = isDemoMode || isTeacher || pinUnlocked;
  const [viewAllPref, setViewAllPref] = useState(() => LS.get("wh_view_all", true));
  const viewAll = viewAllAllowed && viewAllPref !== false;
  const setViewAll = (v) => {
    LS.set("wh_view_all", v);
    setViewAllPref(v);
  };
  /* Công cụ thuyết trình (Mock, Skip, Ngủ nhanh) chỉ hiện khi đang "Xem hết"; "Xem như HS" luôn ẩn */
  const showTeacherDemoTools = (role === "teacher" || viewAllAllowed) && viewAllPref !== false;
  const canUseDemoButton = showTeacherDemoTools;
  const demoAccess = useMemo(() => ({ canUseDemoButton, isStudent: role === "student" }), [canUseDemoButton, role]);

  /* ---- Tải tiến trình ---- */
  /* Demo → "Xem như HS": dùng kho tiến trình riêng (khóa :hs) để đồ mẫu & 10.000 Xu không rò sang bản học sinh */
  const demoHS = user?.mode === "demo" && !viewAll;
  const progKeyRef = useRef(null);
  useEffect(() => {
    if (!user) return;
    const pkey = `wh5:progress:${user.id}${demoHS ? ":hs" : ""}`;
    progKeyRef.current = pkey;
    const local = LS.get(pkey, null);
    const base = {
      unit5: local?.unit5 || {},
      tutorialSeen: !!local?.tutorialSeen || !!LS.get(`wh5:tutorial:${user.id}`, false),
      className: local?.profile?.class_name || user.className || "",
      fullName: local?.unit5?.profile?.name || "",
      bossAudioPath: local?.bossAudioPath || null,
      coins: user.mode === "demo" && !demoHS ? Math.max(local?.coins ?? 0, DEMO_COINS) : local?.coins ?? STARTING_COINS,
      avatar: normAvatar(local?.avatar),
      owned: local?.owned || [],
      decor: local?.decor || {},
      layout: local?.layout || [],
      profileAt: local?.profileAt || null,
      day: normDay(local?.day),
      region: local?.region || "home",
    };
    setProgress(base);
    setLoadedFor(null);
    if (user.mode !== "google") {
      setTimeout(() => setLoadedFor(pkey), 0);
      return;
    }
    const mergeProg = (p, data) => {
      const merged = { ...p.unit5 };
      let remoteWorld = null;
      Object.entries(data.unit5 || {}).forEach(([k, v]) => {
        if (k === "world") {
          remoteWorld = v;
        } else if (k === "history") {
          const seen = new Set();
          merged.history = [...(merged.history || []), ...(v || [])]
            .filter((h) => h && !seen.has(h.at) && seen.add(h.at))
            .sort((x, y) => (x.at < y.at ? 1 : -1))
            .slice(0, HISTORY_MAX);
        } else if (k === "capsule") {
          merged.capsule = mergeCapsule(merged.capsule, v);
        } else if (k === "checkin") {
          if (!merged.checkin || v > merged.checkin) merged.checkin = v;
        } else if (!merged[k] || (v?.stars || 0) > (merged[k]?.stars || 0)) merged[k] = v;
      });
      // Ngày chơi / năng lượng / khu vực: lấy bản "đi xa hơn" (ngày lớn hơn, hoặc cùng ngày mà ít năng lượng hơn)
      const rw = remoteWorld || (data.game_day ? { day: { n: data.game_day, energy: data.energy }, region: data.current_region } : null);
      let day = p.day;
      let region = p.region;
      if (rw?.day) {
        const rd = normDay({ ...p.day, ...rw.day });
        if (rd.n > p.day.n || (rd.n === p.day.n && rd.energy < p.day.energy)) {
          day = rd;
          region = rw.region || region;
        }
      }
      return { ...p, day, region, unit5: merged, fullName: p.fullName || merged?.profile?.name || "", tutorialSeen: p.tutorialSeen || !!data.tutorial_seen, className: p.className || data.class_name || "", bossAudioPath: data.boss_audio_path || p.bossAudioPath };
    };
    // Nhân vật, xu, kho đồ, bố cục phòng lưu ở bảng profiles
    const mergeProf = (p, data) => {
      const remoteNewer = !p.profileAt || (data.updated_at && data.updated_at > p.profileAt);
      if (!remoteNewer) return p;
      return {
        ...p,
        avatar: data.avatar || p.avatar,
        coins: typeof data.coins === "number" ? data.coins : p.coins,
        owned: data.owned_items || p.owned,
        decor: data.decor_items || p.decor,
        layout: data.room_layout || p.layout,
        profileAt: data.updated_at || p.profileAt,
      };
    };
    let live = true;
    Promise.allSettled([
      supabase.from(PROGRESS_TABLE).select("*").eq("user_id", user.id).maybeSingle(),
      supabase.from(PROFILES_TABLE).select("avatar, coins, owned_items, decor_items, room_layout, updated_at").eq("id", user.id).maybeSingle(),
    ]).then(([pr, pf]) => {
      if (!live) return;
      setProgress((p) => {
        let q = p;
        if (pr.status === "fulfilled" && pr.value?.data) q = mergeProg(q, pr.value.data);
        if (pf.status === "fulfilled" && pf.value?.data) q = mergeProf(q, pf.value.data);
        return q;
      });
      setLoadedFor(user.id);
    });
    return () => {
      live = false;
    };
  }, [user, demoHS]);

  /* ---- Điểm danh mỗi ngày: +15 xu (1 lần/ngày) ---- */
  useEffect(() => {
    if (!user || !loadedFor || (loadedFor !== user.id && loadedFor !== progKeyRef.current)) return;
    const today = new Date().toLocaleDateString("en-CA");
    const day = normDay(progress.day);
    // Ngày mới theo lịch → về Ngôi nhà với đầy 5 ô năng lượng
    if (day.date !== today) {
      const fresh = { ...progress, day: { ...newGameDay(day.n + 1) }, region: "home" };
      if (progress.unit5?.checkin === today) {
        setProgress(fresh);
        persist(fresh);
        return;
      }
      progress.day = fresh.day;
      progress.region = "home";
    } else if (progress.region === "world" || progress.region === "unit5") {
      setOutside(progress.region); // đăng nhập lại đúng nơi đang đứng trong ngày
    }
    if (progress.unit5?.checkin === today) return;
    const next = { ...progress, coins: (progress.coins ?? 0) + 15, unit5: { ...progress.unit5, checkin: today } };
    setProgress(next);
    persist(next);
    setTimeout(() => say(lang.t("checkin")), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedFor]);

  const persist = useCallback(
    async (next) => {
      if (!user) return;
      const now = new Date().toISOString();
      const fullName = next.fullName || next.unit5?.profile?.name || user.name;
      const profile = { user_id: user.id, full_name: fullName, email: user.email || "", class_name: next.className || "" };
      LS.set(progKeyRef.current || `wh5:progress:${user.id}`, {
        profile,
        unit5: next.unit5,
        tutorialSeen: next.tutorialSeen,
        bossAudioPath: next.bossAudioPath,
        coins: next.coins,
        avatar: next.avatar,
        owned: next.owned,
        decor: next.decor,
        layout: next.layout,
        day: next.day,
        region: next.region,
        profileAt: now,
        updated_at: now,
      });
      if (user.mode === "google") {
        const { error } = await supabase.from(PROGRESS_TABLE).upsert(
          {
            ...profile,
            unit5: { ...next.unit5, wallet: next.coins ?? 0, world: { day: next.day, region: next.region || "home" } },
            total_stars: totalStars(next.unit5),
            boss_audio_path: next.bossAudioPath || null,
            tutorial_seen: !!next.tutorialSeen,
            updated_at: now,
          },
          { onConflict: "user_id" }
        );
        if (error) console.warn("[WonderHome] Lưu Supabase lỗi:", error.message);
        // Các cột tóm tắt dễ đọc trong bảng wh_progress (lưu riêng: nếu bảng thiếu cột nào thì chỉ bỏ qua phần này)
        const done = [1, 2, 3, 4, 5, 6].filter((n) => (next.unit5?.[`r${n}`]?.stars || 0) >= 1);
        const summary = {
          student_name: user.name,
          stars: totalStars(next.unit5),
          coins: next.coins ?? 0,
          completed_levels: done,
          skill_scores: skillPct(next.unit5),
          history: next.unit5?.history || [],
          owned_items: next.owned || [],
          room_items: { decor: next.decor || {}, layout: next.layout || [] },
          avatar_state: next.avatar || null,
        };
        let { error: sErr } = await supabase.from(PROGRESS_TABLE).update(summary).eq("user_id", user.id);
        // cột completed_levels kiểu số (int) → gửi số Level đã xong thay cho danh sách
        if (sErr) ({ error: sErr } = await supabase.from(PROGRESS_TABLE).update({ ...summary, completed_levels: done.length }).eq("user_id", user.id));
        if (sErr) console.warn("[WonderHome] Bỏ qua cột tóm tắt wh_progress:", sErr.message);
        // Chặng 2: khu vực đang đứng, năng lượng, ngày chơi
        const { error: wErr } = await supabase
          .from(PROGRESS_TABLE)
          .update({ current_region: next.region || "home", energy: next.day?.energy ?? ENERGY_MAX, game_day: next.day?.n ?? 1 })
          .eq("user_id", user.id);
        if (wErr) console.warn("[WonderHome] Chưa lưu được current_region/energy/game_day (cần chạy SQL Chặng 2):", wErr.message);
        const { error: pErr } = await supabase.from(PROFILES_TABLE).upsert(
          {
            id: user.id,
            full_name: user.name,
            class_name: next.className || "",
            avatar: next.avatar,
            coins: next.coins,
            owned_items: next.owned,
            decor_items: next.decor,
            room_layout: next.layout,
            updated_at: now,
          },
          { onConflict: "id" }
        );
        if (pErr) console.warn("[WonderHome] Lưu hồ sơ nhân vật lỗi:", pErr.message);
      }
    },
    [user]
  );

  /* ---- ⏳ Hộp thời gian giọng nói: lần đầu khóa vĩnh viễn, các lần sau thay "Hôm nay" ---- */
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const activeRef = useRef(null);
  const saveCapsule = useCallback(
    async ({ round, label, score, blob, path: knownPath }) => {
      if (!user || !blob || !round) return;
      const key = capsuleKey(round, label);
      const p0 = progressRef.current;
      const prev = p0.unit5?.capsule?.[key];
      const slot = prev?.first ? "latest" : "first";
      const at = new Date().toISOString();
      const entry = { at, score: Math.round(score * 100), mime: blob.type || "audio/webm" };
      const write = (patchEntry) => {
        const p = progressRef.current;
        const cur = p.unit5?.capsule?.[key] || { round, label };
        if (cur[slot] && cur[slot].at !== at && slot === "first") return; // bản đầu tiên đã khóa
        const next = { ...p, unit5: { ...p.unit5, capsule: { ...(p.unit5?.capsule || {}), [key]: { ...cur, round, label, [slot]: { ...entry, ...patchEntry } } } } };
        progressRef.current = next;
        setProgress(next);
        persist(next);
      };
      write({});
      await capsulePut(`${user.id}:${key}:${slot}`, blob, at);
      if (user.mode === "google") {
        let path = knownPath || null;
        if (!path) {
          const pth = `${user.id}/capsule/${key}-${slot}.${audioExt(blob.type)}`;
          const { error } = await supabase.storage.from(RECORDINGS_BUCKET).upload(pth, blob, { contentType: blob.type || "audio/webm", upsert: true });
          if (error) console.warn("[WonderHome] Hộp thời gian: chưa tải được ghi âm:", error.message);
          else path = pth;
        }
        if (path) write({ path });
      }
      if (slot === "first") say(L("⏳ Đã cất bản ghi đầu tiên vào Hộp thời gian!", "⏳ Your first recording is in the time capsule!"));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, persist, showVi]
  );
  const capsuleApi = useMemo(() => ({ save: (o) => activeRef.current && saveCapsule({ ...o, round: activeRef.current }) }), [saveCapsule]);

  const stars = useMemo(() => {
    const s = {};
    for (let n = 1; n <= 6; n++) s[n] = progress.unit5?.[`r${n}`]?.stars || 0;
    return s;
  }, [progress]);
  const unlocked = (n) => viewAll || n === 1 || stars[n - 1] >= UNIT5_META.passStars;
  const total = Object.values(stars).reduce((a, b) => a + b, 0);

  /* Từ Bản đồ khu vực: bấm Bắt đầu → vào thẳng câu hỏi (không qua thẻ luật, không đi bộ lần 2) */
  const startDirect = (n, placeId) => {
    pendingStartPlace = placeId || null;
    if (normDay(progress.day).energy <= 0) {
      sfx("bad");
      setEndDay("auto");
      return;
    }
    // Level 1–6 không khóa cứng: bấm Level nào cũng vào được
    sfx("page");
    setActive(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openRound = (n) => {
    if (normDay(progress.day).energy <= 0) {
      sfx("bad");
      setEndDay("auto");
      return;
    }
    if (!unlocked(n)) {
      sfx("bad");
      say(t("lockedItem", { n, p: UNIT5_META.passStars, m: n - 1 }));
      return;
    }
    sfx("page");
    setMissionFor(n);
  };

  /* ---- Xu, cửa hàng, túi mù, tủ đồ, sắp xếp phòng ---- */
  const update = (patch) => {
    const next = { ...progress, ...patch };
    setProgress(next);
    persist(next);
    return next;
  };
  const buyItem = (it, via = "coins") => {
    const coins = progress.coins ?? 0;
    if (it.kind === "decor") {
      if (coins < it.price) return false;
      // mua xong đặt ngay vào đúng phòng của món đồ (hoặc phòng đang lọc), ở vị trí đẹp sẵn; kéo thả lại trong Sắp xếp phòng
      const want = it.targetRoom || it.room || roomId;
      const owned = { ...progress.decor, [it.id]: (progress.decor?.[it.id] || 0) + 1 };
      if (!roomsOpen.includes(want)) {
        update({ coins: coins - it.price, decor: owned });
        sfx("coin");
        say(L(`Đã mua ${it.name} và cất vào kho. Mở ${t(`room_${want}`)} để bày nhé!`, `Bought ${it.en} and put it in storage. Open the ${t(`room_${want}`)} to place it!`));
        return true;
      }
      const sp = starterSpot(it.id);
      const base = shownLayout(want);
      const lay = [...base, { uid: `${it.id}-${Date.now()}`, id: it.id, x: sp ? sp.x + (base.some((l) => l.id === it.id) ? 6 : 0) : 40 + Math.random() * 25, y: sp ? sp.y : 14 + Math.random() * 8, s: 1, f: false, z: sp ? sp.z || 0 : 0 }];
      update({ coins: coins - it.price, decor: owned, ...layoutPatch(want, lay) });
      sfx("coin");
      say(t("bought", { name: L(it.name, it.en) }) + (want !== roomId ? ` → ${t(`room_${want}`)}` : ""));
      return true;
    }
    if ((progress.owned || []).includes(it.id)) return true;
    if (via === "stars") {
      if (!it.stars || total < it.stars) return false;
      update({ owned: [...(progress.owned || []), it.id] });
    } else {
      if (coins < it.price) return false;
      update({ coins: coins - it.price, owned: [...(progress.owned || []), it.id] });
    }
    sfx("bell");
    say(t("unlockedItem", { name: L(it.name, it.en) }));
    return true;
  };
  const openBlindBox = () => {
    const coins = progress.coins ?? 0;
    if (coins < BLIND_BOX_PRICE) return null;
    const owned = progress.owned || [];
    const pool = [
      ...DECOR.filter((d) => !d.hidden).map((d) => ({ ...d, kind: "decor" })),
      ...OUTFITS.filter((c) => c.price && !c.hidden && !owned.includes(c.id) && IMG_STATE[avatarImg(c.id)] === true).map((c) => ({ ...c, kind: "costume" })),
      ...ACC_ITEMS.filter((c) => c.price && !owned.includes(c.id)).map((c) => ({ ...c, kind: "acc" })),
    ];
    const got = pool[Math.floor(Math.random() * pool.length)];
    if (got.kind === "decor") update({ coins: coins - BLIND_BOX_PRICE, decor: { ...progress.decor, [got.id]: (progress.decor?.[got.id] || 0) + 1 } });
    else update({ coins: coins - BLIND_BOX_PRICE, owned: [...owned, got.id] });
    sfx("bell");
    return got;
  };
  const saveAvatar = (a) => {
    update({ avatar: a });
    setWardrobeOpen(false);
    sfx("bell");
    say(t("savedAvatar"));
  };
  /* Bố cục từng phòng: Phòng Thám Hiểm = progress.layout (như cũ); phòng khác = unit5.layouts[roomId] */
  const isPreview = (l) => String(l.uid || "").startsWith("starter-");
  const layoutOf = (rid, p = progress) => (rid === "explore" ? p.layout || [] : p.unit5?.layouts?.[rid] || []).filter((l) => !isPreview(l));
  const layoutPatch = (rid, lay, p = progress) => (rid === "explore" ? { layout: lay } : { unit5: { ...p.unit5, layouts: { ...(p.unit5?.layouts || {}), [rid]: lay } } });
  const allPlacedExcept = (rid) => ROOMS.filter((r) => r.id !== rid).flatMap((r) => layoutOf(r.id));
  /* Demo/GV "Xem hết": phòng chưa có đồ thì hiện sẵn bố cục mẫu đủ 6 món (chỉ hiển thị, không lưu) */
  const shownLayout = (rid) => {
    const lay = layoutOf(rid);
    return viewAll && !lay.some((l) => !l.core) && STARTER_LAYOUT[rid]?.length ? [...lay, ...STARTER_LAYOUT[rid]] : lay;
  };
  const startArrange = () => {
    setDraftLayout(shownLayout(roomId));
    setSelDecor(null);
    setArranging(true);
  };
  const saveArrange = () => {
    update(layoutPatch(roomId, draftLayout.filter((l) => !isPreview(l))));
    setArranging(false);
    setSelDecor(null);
    say(t("savedLayout"));
  };
  const roomsOpen = viewAll ? ROOMS.map((r) => r.id) : ["explore", ...(progress.unit5?.rooms || [])];
  const unlockRoom = (r) => {
    const coins = progress.coins ?? 0;
    if (roomsOpen.includes(r.id)) return;
    if (coins < r.price) {
      sfx("bad");
      say(L(`Cần ${r.price} xu để mở ${t(`room_${r.id}`)}. Bạn còn ${coins} xu.`, `You need ${r.price} coins to open the ${t(`room_${r.id}`)}. You have ${coins}.`));
      return;
    }
    update({ coins: coins - r.price, unit5: { ...progress.unit5, rooms: [...(progress.unit5?.rooms || []), r.id] } });
    sfx("unlock");
    say(L(`Đã mở ${t(`room_${r.id}`)}!`, `${t(`room_${r.id}`)} unlocked!`));
  };
  const setWall = (id) => update({ unit5: { ...progress.unit5, wall: id } });
  const setGardenLight = (id) => update({ unit5: { ...progress.unit5, gardenLight: id } });

  /* Demo: Skip câu = giả lập nói chuẩn cho câu đang hiện rồi bấm nút đi tiếp; Skip Level = sang Level kế tiếp */
  const lessonRef = useRef(null);
  const demoSkipQuestion = () => {
    if (!canUseDemoButton) return;
    const run = (k) => {
      [...DemoSkip.speakers].forEach((f) => f());
      if (k < 2) setTimeout(() => run(k + 1), 250); // chọn đáp án → ô luyện nói hiện ra → giả lập nói chuẩn
      else setTimeout(clickNext, 300);
    };
    const clickNext = () => {
      const root = lessonRef.current;
      if (!root) return;
      const re = /^(Tiếp tục|Next|Tiếp|Kiểm tra|Check|Hoàn thành|Finish|Xong|Done|Nộp|Submit)/i;
      const btns = [...root.querySelectorAll("button")].filter((b) => !b.disabled && b.offsetParent !== null && re.test(b.innerText.replace(/[▶⏭✓]/g, "").trim()));
      if (btns.length) btns[btns.length - 1].click();
      else sfx("tap");
    };
    run(0);
  };
  const skipGuard = useRef(0);
  const demoSkipLevel = () => {
    if (!canUseDemoButton || !active) return;
    const now = Date.now();
    if (now - skipGuard.current < 600) return; // chống bấm đúp: mỗi lần bấm chỉ sang đúng 1 Level
    skipGuard.current = now;
    stopSpeak();
    sfx("page");
    if (active >= 6) {
      setActive(null);
      return;
    }
    setActive(active + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const completeRound = async (n, starsOrScore, extra = {}) => {
    const st = n === 6 ? starsOrScore : scoreToStars(starsOrScore);
    const prevBest = stars[n] || 0;
    const wasUnlocked = n < 6 && unlocked(n + 1);
    let bossAudioPath = progress.bossAudioPath || null;
    let uploadMsg = "";
    if (n === 6 && extra.blob) {
      if (user.mode === "google") {
        const ext = (extra.blob.type || "").includes("mp4") ? "m4a" : (extra.blob.type || "").includes("ogg") ? "ogg" : "webm";
        const path = `${user.id}/unit5-boss-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from(RECORDINGS_BUCKET).upload(path, extra.blob, { contentType: extra.blob.type || "audio/webm", upsert: true });
        if (error) uploadMsg = L(`Chưa tải được ghi âm lên máy chủ (${error.message}).`, `Couldn't upload the recording (${error.message}).`);
        else {
          bossAudioPath = path;
          uploadMsg = L("Ghi âm đã được gửi cho giáo viên.", "Your recording was sent to your teacher.");
        }
      } else {
        const dataUrl = await blobToDataUrl(extra.blob);
        if (dataUrl && LS.set(`wh5:boss:${user.id}`, dataUrl)) uploadMsg = L("Ghi âm đã lưu trên máy này để giáo viên nghe lại.", "Your recording is saved on this device for your teacher.");
      }
    }
    const rec = {
      stars: Math.max(prevBest, st),
      last: st,
      score: n === 6 ? undefined : Math.round(starsOrScore * 100),
      plays: (progress.unit5?.[`r${n}`]?.plays || 0) + 1,
      at: new Date().toISOString(),
      ...(n === 6 ? { seconds: extra.seconds, covered: extra.covered, transcript: extra.transcript } : {}),
    };
    // Chi tiết theo kỹ năng + lỗi sai để giáo viên xem lịch sử
    const detail =
      n === 6
        ? [{ skill: "comm", score: st / 3, label: "Boss talk" }]
        : extra.detail || [];
    const log = extra.log || [];
    const skills = {};
    Object.keys(SKILLS).forEach((k) => {
      const xs = detail.filter((d) => d.skill === k);
      const sp = log.filter((e) => e.type === "speech");
      if (k === "pron" && sp.length) {
        // phát âm = điểm micro của mọi lần đọc trong vòng + các câu phân loại /t/ /d/
        const all = [...sp.map((e) => e.score), ...xs.map((d) => d.score)];
        skills.pron = Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 100);
      } else if (xs.length) skills[k] = Math.round((xs.reduce((a, d) => a + d.score, 0) / xs.length) * 100);
    });
    const wrong = [
      ...log.filter((e) => e.type === "choice" && !e.ok).map((e) => ({ kind: "choice", skill: e.skill, q: e.q, picked: e.picked, answer: e.answer })),
      ...log.filter((e) => e.type === "speech" && e.bad?.length).map((e) => ({ kind: "speech", skill: "pron", target: e.target, said: e.said, bad: e.bad.slice(0, 6), score: Math.round(e.score * 100) })),
    ].slice(0, 20);
    if (n === 6 && Array.isArray(extra.coveredIds)) {
      const miss = round6.branches.filter((b) => !extra.coveredIds.includes(b.id)).map((b) => b.title);
      if (miss.length) wrong.push({ kind: "boss", skill: "comm", q: "Nhánh chưa nói tới / Missing branches", bad: miss });
    }
    const correct = n === 6 ? 0 : detail.filter((d) => d.score >= 0.7).length;
    const earned = correct * 5 + 20 + (n === 6 ? 30 : 0);
    const entry = { at: rec.at, round: n, stars: st, score: n === 6 ? Math.round((st / 3) * 100) : rec.score, skills, correct, total: detail.length, coins: earned, wrong, seconds: extra.seconds };
    const history = [entry, ...(progress.unit5?.history || [])].slice(0, HISTORY_MAX);
    const d0 = normDay(progress.day);
    const day = { ...d0, energy: Math.max(0, d0.energy - 1), stars: d0.stars + st, coins: d0.coins + earned, levels: [...d0.levels, n] };
    const next = { ...progress, unit5: { ...progress.unit5, [`r${n}`]: rec, history }, bossAudioPath, coins: (progress.coins ?? 0) + earned, day };
    progressRef.current = next;
    setProgress(next);
    persist(next);
    // ⏳ Hộp thời gian: bài nói Boss Level 6 (dùng lại tệp vừa gửi giáo viên nếu có)
    if (n === 6 && extra.blob && !extra.demo) {
      saveCapsule({
        round: 6,
        label: L("Bài nói Boss – Rồng con Hạ Long", "Boss talk – Ha Long baby dragon"),
        score: st / 3,
        blob: extra.blob,
        path: bossAudioPath && bossAudioPath !== progress.bossAudioPath ? bossAudioPath : null,
      });
    }
    const nowUnlocked = n < 6 && Math.max(prevBest, st) >= UNIT5_META.passStars && !wasUnlocked;
    // Khắc phục nhanh: tối đa 3 từ đọc sai trong Level (đỏ trước, rồi cam), kèm câu ngữ cảnh
    const fixes = [];
    const sp = log.filter((e) => e.type === "speech");
    for (const pass of ["red", "bad"])
      for (const e of sp)
        for (const wd of e[pass] || []) {
          const k = wd.toLowerCase();
          if (fixes.length < 3 && k.length > 1 && !fixes.some((f) => f.word.toLowerCase() === k)) fixes.push({ word: wd, ctx: e.target, red: pass === "red" });
        }
    setResult({ n, stars: st, best: rec.stars, score: rec.score, nowUnlocked, uploadMsg, earned, correct, fixes });
    setActive(null);
    sfx(st >= 2 ? "win" : "star");
    if (nowUnlocked) setTimeout(() => sfx("unlock"), 700);
  };

  // Hồ sơ học sinh (Google): bắt buộc xác nhận Họ tên + Lớp một lần, lưu cùng email
  const needProfile = !!user && user.mode === "google" && !isTeacher && !(progress.unit5?.profile?.confirmed && progress.className);
  const saveProfile = (name, cls) => {
    const next = { ...progress, fullName: name, className: cls, unit5: { ...progress.unit5, profile: { name, className: cls, email: user.email || "", confirmed: true } } };
    setProgress(next);
    persist(next);
  };

  /* ---------------- Hướng dẫn Spotlight: 3 lượt (Ngôi nhà, Bản đồ khu vực, Màn làm bài) ---------------- */
  const [tour, setTour] = useState(null);
  const [tourKey, setTourKey] = useState(0);
  const tourScreen = active ? "lesson" : outside === "unit5" ? "map" : outside === "world" ? "world" : !outside && !walkOpen ? "home" : null;
  const anyModal = wardrobeOpen || capsuleOpen || !!handbookTab || settingsOpen || needProfile;
  useEffect(() => {
    if (!user || tour || !tourScreen || anyModal) return;
    if (LS.get(TOUR_FLAGS[tourScreen], false)) return;
    if (tourScreen === "home" && progress.tutorialSeen) return;
    // chờ phần tử đầu tiên của lượt xuất hiện rồi mới bật (tránh chạy khi màn chưa vẽ xong)
    const first = TOUR_STEPS[tourScreen].map((x) => x.target);
    const id = setInterval(() => {
      const ok = first.some((t) => {
        const el = document.querySelector(`[data-tour="${t}"]`);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (ok) {
        clearInterval(id);
        setTour(tourScreen);
      }
    }, 700);
    return () => clearInterval(id);
  }, [user, tour, tourScreen, anyModal, progress.tutorialSeen]);
  useEffect(() => {
    if (tour && tour !== tourScreen) setTour(null);
  }, [tour, tourScreen]);
  const finishTour = (which, reason) => {
    setTour(null);
    if (reason === "none") return;
    LS.set(TOUR_FLAGS[which], true);
    if (which === "home" && !progress.tutorialSeen) {
      if (user) LS.set(`wh5:tutorial:${user.id}`, true);
      const next = { ...progress, tutorialSeen: true };
      setProgress(next);
      persist(next);
    }
  };
  const replayTour = () => {
    const screen = tourScreen || "home";
    if (!tourScreen) goOutside(null);
    try {
      localStorage.removeItem(TOUR_FLAGS[screen]);
    } catch {
      /* bỏ qua */
    }
    setTourKey((k) => k + 1);
    setTimeout(() => setTour(screen), 350);
  };

  /* ---------------- Render ---------------- */
  if (!authReady)
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="font-title text-2xl font-extrabold">{t("loading")}</div>
      </div>
    );

  const toggleLang = () => {
    const v = !showVi;
    setShowVi(v);
    LS.set("wh5:vi", v);
    sfx("tap");
  };
  const langBtn = (
    <div className="inline-flex overflow-hidden rounded-full border border-[#D9C4A8] bg-[#FFFDF7] text-sm font-bold" title={t("langTitle")}>
      {[
        [false, "EN"],
        [true, "VI"],
      ].map(([v, n]) => (
        <button key={n} type="button" onClick={() => showVi !== v && toggleLang()} className={`px-2.5 py-1 transition ${showVi === v ? "bg-[#4A3525] text-white" : "hover:bg-[#F5E6D3]"}`}>
          {n}
        </button>
      ))}
    </div>
  );

  if (splash)
    return (
      <LangCtx.Provider value={{ vi: showVi }}>
        <GlobalStyle />
        <WelcomeHouse
          langBtn={langBtn}
          onEnter={() => {
            sessionStorage.setItem("wh5:entered", "1");
            Ambient.ensure();
            sfx("unlock");
            setSplash(false);
          }}
        />
      </LangCtx.Provider>
    );

  if (!user)
    return (
      <LangCtx.Provider value={{ vi: showVi }}>
        <GlobalStyle />
        <div className="fixed right-3 top-3 z-40">{langBtn}</div>
        <Welcome onGoogle={loginGoogle} onDemo={loginDemo} onTeacher={() => setTeacherOpen(true)} busy={authBusy} authError={authError} />
        {teacherOpen && (
          <TeacherPortal
            onClose={() => setTeacherOpen(false)}
            onUnlock={() => setPinUnlocked(true)}
            lockedUnits={lockedUnits}
            onLockedChange={changeLocked}
            onViewMap={() => {
              // vào bản đồ với quyền Giáo viên (tài khoản xem riêng, không tính là học sinh)
              const u = { id: TEACHER_VIEW_ID, name: L("Giáo viên", "Teacher"), className: "", email: "", mode: "demo" };
              LS.set(`wh5:tutorial:${u.id}`, true);
              LS.set("wh5:demoUser", u);
              setTeacherOpen(false);
              setUser(u);
              setOutside("world");
            }}
          />
        )}
        <Toast toast={toast} />
      </LangCtx.Provider>
    );

  const room = ROOMS.find((r) => r.id === roomId);
  const ActiveRound = active ? ROUND_VIEWS[active] : null;
  const activeData = active ? UNIT5_ROUNDS[active - 1] : null;
  activeRef.current = active;
  const playing = !!active || walkOpen || !!outside; // khi làm bài: ẩn các tab rườm rà, chỉ giữ Sổ tay
  const day = normDay(progress.day);
  const goOutside = (r) => {
    setOutside(r);
    if ((progress.region || "home") !== (r || "home")) update({ region: r || "home" });
  };
  const visitPlace = (id) => {
    if (day.places.includes(id)) return;
    update({ day: { ...day, places: [...day.places, id] } });
  };
  /* Bấm Đi ngủ: về Phòng Ngủ, nhân vật nằm trên giường; chỉ sang ngày mới khi bấm Thức dậy */
  const goToBed = () => {
    stopSpeak();
    setOutside(null);
    setEndDay(null);
    setActive(null);
    setQuickSleep(false);
    setEnergyOpen(false);
    setRoomId("explore");
    setBedSleeping(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const wakeUp = () => {
    setBedSleeping(false);
    sleep();
  };
  const sleep = () => {
    const next = { ...progress, coins: (progress.coins ?? 0) + 30, day: newGameDay(day.n + 1), region: "home" };
    setProgress(next);
    persist(next);
    setOutside(null);
    setEndDay(null);
    setActive(null);
    sfx("unlock");
    say(L(`🌅 Chào buổi sáng! Ngày ${day.n + 1}: đầy 5/5 năng lượng và +30 Xu Thưởng Ngủ Ngon.`, `🌅 Good morning! Day ${day.n + 1}: 5/5 energy and +30 Good-night coins.`));
    setQuickSleep(false);
  };
  const gender = normAvatar(progress.avatar).gender;
  const dayBar = (
    <DayBar day={day} stars={total} coins={progress.coins ?? 0} gender={gender} onEnergy={() => setEnergyOpen(true)} onHandbook={() => setHandbookTab("vocab")} onHome={() => goOutside(null)} onSleep={() => setEndDay("early")} />
  );
  const showEndDay = bedSleeping ? null : endDay || (day.energy <= 0 && !active && !result && !missionFor ? "auto" : null);
  const placeStars = Object.fromEntries(Object.keys(PLACE_QUESTS).map((id) => [id, progress.unit5?.[`place_${id}`]?.stars || 0]));
  const rewardPlace = (id, res) => {
    const key = `place_${id}`;
    const prev = progress.unit5?.[key] || {};
    const d0 = normDay(progress.day);
    update({
      coins: (progress.coins ?? 0) + (res.coins || 0),
      day: { ...d0, coins: d0.coins + (res.coins || 0) },
      unit5: { ...progress.unit5, [key]: { stars: Math.max(prev.stars || 0, res.stars || 0), plays: (prev.plays || 0) + 1, at: new Date().toISOString() } },
    });
    if (res.coins) say(L(`🪙 +${res.coins} xu từ ${PLACE_QUESTS[id].vi}!`, `🪙 +${res.coins} coins from the ${PLACE_QUESTS[id].name}!`));
  };

  return (
    <DemoAccess.Provider value={demoAccess}>
    <CapsuleCtx.Provider value={capsuleApi}>
    <LangCtx.Provider value={{ vi: showVi }}>
    <AvatarCtx.Provider value={normAvatar(progress.avatar)}>
    <GlobalStyle />
    <div className="paper-dots min-h-screen pb-16">
      {/* Thanh trên: luôn 1 hàng – logo | tên · sao · xu · loa · ⚙️ (âm lượng, EN/VI, đăng xuất nằm trong ⚙️) */}
      <header className="sticky top-0 z-30 border-b border-[#E3D2BC] bg-[#FBF4EA]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl flex-nowrap items-center gap-1.5 px-2 sm:gap-2 sm:px-3">
          <button type="button" onClick={() => { if (!active) { goOutside(null); setRoomId("explore"); } }} className="mr-auto flex min-w-0 shrink-0 items-center gap-2" title="WonderHome">
            <span className="font-title text-lg font-extrabold leading-none sm:text-xl">WonderHome</span>
          </button>
          <div className="flex min-w-0 items-center gap-1 rounded-full border border-[#E3D2BC] bg-white/70 px-2 py-1 text-sm font-bold">
            {user.avatar && <img src={user.avatar} alt="" className="hidden h-6 w-6 rounded-full sm:block" />}
            <span className="max-w-[72px] truncate sm:max-w-[150px]">{progress.fullName || user.name}</span>
            {progress.className && <span className="hidden text-xs text-[#8A6D52] md:inline">· {progress.className}</span>}
          </div>
          <div data-tour="stats" className="flex shrink-0 items-center gap-1 rounded-full">
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#E3D2BC] bg-white/70 px-2 py-1 text-sm font-bold" title={L("Sao", "Stars")}>
            <span className="text-[#E0A21B]">★</span> {total}
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#E3D2BC] bg-white/70 px-2 py-1 text-sm font-bold" title={t("coinsTitle")}>
            <span className="grid h-4 w-4 place-items-center rounded-full bg-[#F2C14E] text-[9px] font-black text-[#7A5A10]">¢</span> {progress.coins ?? 0}
          </div>
          </div>
          <button
            type="button"
            title={t("soundTitle")}
            aria-label={t("soundTitle")}
            onClick={() => {
              const v = !soundOn;
              Ambient.setEnabled(v);
              setSoundOn(v);
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#E3D2BC] bg-white/70 text-[#4A3525] hover:bg-white"
          >
            <Icon name={soundOn ? "volume" : "mute"} size={18} />
          </button>
          <div className="relative shrink-0">
            <button type="button" data-tour="settings-btn" aria-label={L("Cài đặt", "Settings")} title={L("Cài đặt", "Settings")} onClick={() => setSettingsOpen((v) => !v)} className={`grid h-9 w-9 place-items-center rounded-full border border-[#E3D2BC] text-[#4A3525] ${settingsOpen ? "bg-[#F3E4CF]" : "bg-white/70 hover:bg-white"}`}>
              <Icon name="settings" size={18} />
            </button>
            {settingsOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setSettingsOpen(false)} />
                <div className="wh-pop absolute right-0 top-11 z-50 w-64 rounded-2xl border border-[#E3D2BC] bg-[#FFFDF7] p-3 shadow-xl">
                  <div className="text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{t("volume")}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={Math.round(volume * 100)}
                      onChange={(e) => {
                        const v = Number(e.target.value) / 100;
                        Ambient.setVolume(v);
                        setVolume(v);
                      }}
                      className="w-full accent-[#C98A5A]"
                      aria-label={t("volume")}
                    />
                    <span className="w-10 text-right text-xs font-bold tabular-nums">{Math.round(volume * 100)}%</span>
                  </div>
                  <div className="mt-3 text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{L("Ngôn ngữ", "Language")}</div>
                  <div className="mt-1">{langBtn}</div>
                  <div className="mt-3 border-t border-[#EFE3D3] pt-3">
                    <Btn small tone="cream" className="mb-2 w-full" onClick={() => { setSettingsOpen(false); replayTour(); }}>
                      {L("Xem lại hướng dẫn", "Replay guide")}
                    </Btn>
                    <Btn small tone="cream" className="w-full" onClick={() => { setSettingsOpen(false); logout(); }}>
                      {t("logout")}
                    </Btn>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {viewAllAllowed && (
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-2 px-3 pt-2 text-xs font-bold text-[#9C8670]">
          {viewAll && <span className="mr-auto italic opacity-80">{L("Demo · Đã mở khóa tất cả (học sinh vẫn cần tích Sao & Xu)", "Demo · Everything unlocked (students still earn Stars & Coins)")}</span>}
          <div className="flex overflow-hidden rounded-full border border-[#E3D2BC] bg-white/70">
            {[
              [true, L("Xem hết (GV/Demo)", "View all (Teacher/Demo)")],
              [false, L("Xem như HS", "View as student")],
            ].map(([v, label]) => (
              <button key={String(v)} type="button" onClick={() => { setViewAll(v); sfx("tap"); }} className={`px-2.5 py-1 ${viewAll === v ? "bg-[#F3E4CF] text-[#4A3525]" : "text-[#8A6D52]"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      <main className="mx-auto max-w-7xl px-3 pt-4">
        {/* Đi dạo phố & kỳ quan */}
        {outside === "world" && !ActiveRound ? (
          <WorldMap stars={stars} startAt={progress.region} tint={sunOf(day).tint} bar={dayBar} lockedUnits={lockedUnits} teacherView={viewAll || isTeacher || pinUnlocked || user.id === TEACHER_VIEW_ID} onEnterUnit={(area) => goOutside(area)} />
        ) : outside === "unit4preview" && !ActiveRound ? (
          <Unit4Preview L={L} onBack={() => goOutside("world")} onPlayUnit5={() => goOutside("unit5")} />
        ) : outside === "unit5" && !ActiveRound ? (
          <AreaMap stars={stars} allOpen={viewAll} levelUnlocked={unlocked} onOpenLevel={startDirect} onWorld={() => goOutside("world")} onVisit={visitPlace} bar={dayBar} tint={sunOf(day).tint} />
        ) : walkOpen && !ActiveRound ? (
          <WalkWorld placeStars={placeStars} onReward={rewardPlace} onClose={() => setWalkOpen(false)} onHandbook={() => setHandbookTab("vocab")} />
        ) : /* Đang chơi một vòng */
        ActiveRound ? (
          <Panel className="p-3 md:p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Btn
                small
                tone="cream"
                onClick={() => {
                  stopSpeak();
                  setActive(null);
                }}
              >
                ← {L("Quay lại", "Back")}
              </Btn>
              <div className="mr-auto min-w-0">
                <div className="text-xs font-bold uppercase tracking-wide text-[#8A6D52]">
                  Level {activeData.id} · {L(activeData.levelVi, activeData.level).replace(/^Level \d+:\s*/, "")}
                </div>
                <h2 className="truncate font-title text-lg font-extrabold leading-tight md:text-xl">{activeData.title.replace(/^Boss Challenge:\s*/, "")}</h2>
              </div>
              <Stars n={stars[activeData.id]} size={18} />
              <Btn small tone="cream" onClick={() => setHandbookTab(HANDBOOK_DEFAULT[activeData.id] || "vocab")}>
                {t("handbook")}
              </Btn>
            </div>
            {canUseDemoButton && (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-[#E0C9A6] bg-[#FFF8EA] px-3 py-2 text-xs font-bold text-[#8A6D52]">
                <span className="mr-auto">{L("Công cụ Demo (học sinh không thấy)", "Demo tools (hidden for students)")}</span>
                <Btn small tone="cream" onClick={demoSkipQuestion}>
                  ⏭ {L("Skip câu", "Skip question")}
                </Btn>
                <Btn small tone="cream" onClick={demoSkipLevel}>
                  ⏩ {L("Skip Level", "Skip Level")}
                </Btn>
              </div>
            )}
            <div ref={lessonRef}>
              <ActiveRound key={active} onFinish={(scoreOrStars, extra) => completeRound(active, scoreOrStars, extra)} />
            </div>
          </Panel>
        ) : (
          /* NGÔI NHÀ: 5 icon phòng · phòng đang xem · thẻ "Tiếp theo" */
          (() => {
            const isOpenRoom = roomsOpen.includes(room.id);
            const nOpen = UNIT5_ROUNDS.filter((r) => unlocked(r.id)).length;
            const nextR = UNIT5_ROUNDS.find((r) => unlocked(r.id) && !(stars[r.id] >= 1)) || UNIT5_ROUNDS.find((r) => !unlocked(r.id));
            return (
              <div className="space-y-3">
                {/* 5 icon phòng gọn (không ghi Unit) */}
                <nav data-tour="room-icons" className="flex w-fit max-w-full items-center gap-2 overflow-x-auto pb-1" aria-label={L("Các phòng", "Rooms")}>
                  {ROOM_ORDER.map((id) => {
                    const r = ROOMS.find((x) => x.id === id);
                    const open = roomsOpen.includes(id);
                    const cur = roomId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        title={open ? t(`room_${id}`) : L(`${t(`room_${id}`)} · mở bằng ${r.price} xu`, `${t(`room_${id}`)} · open for ${r.price} coins`)}
                        onClick={() => {
                          if (arranging) return;
                          sfx(open ? "page" : "tap");
                          setRoomId(id);
                        }}
                        className={`relative flex shrink-0 flex-col items-center gap-0.5 rounded-2xl border px-2.5 py-1.5 text-[#4A3525] transition ${cur ? "border-[#B99572] bg-[#F3E4CF]" : "border-[#E3D2BC] bg-white/60 hover:bg-white"}`}
                      >
                        <span className={`grid h-9 w-9 place-items-center ${open ? "" : "opacity-50 grayscale"}`}>
                          <RoomIcon id={id} size={40} />
                        </span>
                        <span className="whitespace-nowrap text-[11px] font-bold leading-none">{t(`room_${id}`)}</span>
                        {!open && (
                          <span className="absolute -right-1 -top-1 flex items-center gap-0.5 rounded-full border border-[#E3D2BC] bg-[#FFFDF7] px-1 text-[10px] font-bold text-[#8A6D52]">
                            <Icon name="lock" size={10} strokeWidth={2} /> {r.price}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
                <div className={`grid gap-3 ${room.id === "explore" ? "lg:grid-cols-[1fr_280px]" : ""}`}>
                  <Panel tone="wood" className="p-2 md:p-3">
                    <div className="mb-2 flex flex-wrap items-center gap-2 px-1">
                      <h2 className="mr-auto font-title text-xl font-extrabold leading-tight">{t(`room_${room.id}`)}</h2>
                      {!arranging && isOpenRoom && (
                        <>
                          <Btn small tone="cream" tour="shop-btn" onClick={() => setWardrobeOpen(true)}>
                            {L("Cửa hàng & Tủ đồ", "Shop & Wardrobe")}
                          </Btn>
                          <Btn small tone="cream" tour="voice-capsule" onClick={() => setCapsuleOpen(true)}>
                            {L("Hộp giọng nói", "Voice box")}
                          </Btn>
                          <Btn small tone="cream" onClick={() => setHandbookTab("vocab")}>
                            {L("Sổ tay", "Handbook")}
                          </Btn>
                          <Btn small tone="cream" onClick={startArrange}>
                            {L("Sắp xếp phòng", "Arrange room")}
                          </Btn>
                          <Btn small tone="brown" tour="explore-btn" onClick={() => goOutside("world")}>
                            {L("Ra ngoài khám phá", "Go out exploring")}
                          </Btn>
                        </>
                      )}
                    </div>
                    {isOpenRoom ? (
                      <>
                        <ExplorerRoom
                          stars={stars}
                          onOpen={openRound}
                          sleeping={bedSleeping && room.id === "explore"}
                          gender={gender}
                          onWake={wakeUp}
                          room={room}
                          core={room.id === "explore"}
                          wall={progress.unit5?.wall}
                          light={progress.unit5?.gardenLight}
                          allOpen={viewAll}
                          layout={arranging ? draftLayout : shownLayout(room.id)}
                          arranging={arranging}
                          onLayoutChange={setDraftLayout}
                          sel={selDecor}
                          setSel={setSelDecor}
                          onAvatarClick={() => setWardrobeOpen(true)}
                        />
                        {arranging && (
                          <ArrangeBar
                            layout={draftLayout}
                            otherPlaced={allPlacedExcept(room.id)}
                            decorOwned={progress.decor || {}}
                            sel={selDecor}
                            setSel={setSelDecor}
                            onChange={setDraftLayout}
                            onSave={saveArrange}
                            onCancel={() => {
                              setArranging(false);
                              setSelDecor(null);
                            }}
                          />
                        )}
                      </>
                    ) : (
                      /* Phòng chưa mở: ảnh phòng + ổ khóa, mở bằng Xu */
                      <div className="relative mx-auto w-full overflow-hidden rounded-2xl" style={{ aspectRatio: "1700 / 995" }}>
                        <div className="h-full w-full opacity-60 grayscale-[35%]">
                          <RoomBackdrop room={room} />
                        </div>
                        <div className="absolute inset-0 grid place-items-center p-3">
                          <div className="wh-pop w-full max-w-sm rounded-2xl border border-[#D9C4A8] bg-[#FFFDF7]/95 px-5 py-4 text-center shadow-lg">
                            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-[#E3D2BC] text-[#6B5442]">
                              <Icon name="lock" size={22} />
                            </div>
                            <div className="mt-2 font-title text-xl font-extrabold">{t(`room_${room.id}`)}</div>
                            <div className="text-sm font-bold text-[#8A6D52]">{L(`Mở phòng này với ${room.price} xu để trang trí theo ý bạn.`, `Open this room for ${room.price} coins and decorate it your way.`)}</div>
                            <div className="mt-3 flex flex-wrap justify-center gap-2">
                              <Btn small tone="cream" onClick={() => setRoomId("explore")}>
                                {L("Về Phòng Ngủ", "Back to Bedroom")}
                              </Btn>
                              <Btn small tone="brown" disabled={(progress.coins ?? 0) < room.price} onClick={() => unlockRoom(room)}>
                                {L(`Mở phòng · ${room.price} xu`, `Open · ${room.price} coins`)}
                              </Btn>
                            </div>
                            {(progress.coins ?? 0) < room.price && <div className="mt-2 text-xs font-bold text-[#8A6D52]">{L(`Bạn đang có ${progress.coins ?? 0} xu.`, `You have ${progress.coins ?? 0} coins.`)}</div>}
                          </div>
                        </div>
                      </div>
                    )}
                  </Panel>
                  {room.id === "explore" && (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-[#E3D2BC] bg-[#FFFDF7] p-3">
                        <div className="text-xs font-bold uppercase tracking-wide text-[#8A6D52]">{L("Luyện nói ở đâu?", "Where do I practise?")}</div>
                        <div className="mt-1 text-sm font-bold leading-snug">{L("Phòng Ngủ để nghỉ ngơi, trang trí, thay đồ và chơi với thú cưng. Mọi nhiệm vụ luyện nói nằm ở Bản đồ khu vực Unit 5.", "Your Bedroom is for resting, decorating, dressing up and playing with pets. All speaking missions are on the Unit 5 area map.")}</div>
                        <Btn small tone="brown" className="mt-2 w-full" onClick={() => goOutside("unit5")}>
                          {L("Tới Bản đồ khu vực", "Open the area map")}
                        </Btn>
                        <div className="mt-2 text-xs font-bold text-[#8A6D52]">{L(`Đồ vật đã nhận: ${nOpen}/6`, `Items earned: ${nOpen}/6`)}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        )}
      </main>

      {/* Kết quả vòng chơi */}
      {result && (
        <Modal title={t("roundDone", { n: result.n })} onClose={() => setResult(null)}>
          <div className="text-center">
            <img src={UNIT5_ROUNDS[result.n - 1].sticker} alt="" className="wh-pop mx-auto h-32 w-auto" />
            <div className="mt-2 flex justify-center">
              <Stars n={result.stars} size={44} />
            </div>
            {result.score != null && <div className="mt-1 font-black text-[#8A6D52]">{t("scorePct", { n: result.score })}</div>}
            <div className="mt-2 font-bold">
              {result.stars === 3 ? t("res3") : result.stars === 2 ? t("res2") : t("res1")}
            </div>
            {result.nowUnlocked && <div className="wh-pop mt-3 rounded-xl bg-[#DDF2E3] px-3 py-2 font-black text-[#24553A]">{t("nowUnlocked", { n: result.n + 1, name: L(UNIT5_ROUNDS[result.n].item, UNIT5_ROUNDS[result.n].itemEn) })}</div>}
            {result.earned > 0 && (
              <div className="mt-2">
                <div className="wh-pop inline-block rounded-full border border-[#D9C4A8] bg-[#FBE3A8] px-3 py-1 font-black">{t("earned", { n: result.earned })}</div>
                <div className="mt-1 text-xs font-bold text-[#8A6D52]">{result.n === 6 ? t("bossBreak") : t("coinBreak", { c: result.correct || 0, b: "" })}</div>
              </div>
            )}
            {result.uploadMsg && <div className="mt-2 text-sm font-bold text-[#8A6D52]">{result.uploadMsg}</div>}
            <QuickFix level={result.n} fixes={result.fixes || []} />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Btn
                tone="wood"
                onClick={() => {
                  setResult(null);
                  setActive(result.n);
                }}
              >
                {t("playAgain")}
              </Btn>
              {result.n < 6 ? (
                <Btn
                  tone="brown"
                  onClick={() => {
                    const n = result.n + 1;
                    pendingMapWalk = { level: n, to: LEVELS[n - 1].places[0] };
                    stopSpeak();
                    setResult(null);
                    setActive(null);
                    goOutside("unit5");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  {L("Về bản đồ & đi tiếp", "Back to map & go on")} ➜
                </Btn>
              ) : (
                <Btn tone="brown" onClick={() => { stopSpeak(); setResult(null); setActive(null); goOutside("unit5"); }}>
                  {L("Về bản đồ", "Back to map")}
                </Btn>
              )}
            </div>
          </div>
        </Modal>
      )}

      {needProfile && <StudentInfo user={user} initialName={progress.fullName} initialClass={progress.className} onSave={saveProfile} />}
      {tour && (
        <SpotlightTour
          key={tour + tourKey}
          steps={TOUR_STEPS[tour].map((s) => ({ target: s.target, text: showVi ? s.vi : s.en }))}
          vi={showVi}
          avatar="/teachers/susu.png"
          intro={tour === "home" ? { title: L("Gặp 3 cô giáo của bạn", "Meet your 3 teachers"), people: TEACHER_INTRO.map((x) => ({ name: L(TEACHERS[x.id].name, TEACHERS[x.id].nameEn), img: TEACHERS[x.id].img, color: TEACHERS[x.id].color, text: showVi ? x.vi : x.en })) } : null}
          onFinish={(reason) => finishTour(tour, reason)}
        />
      )}
      {missionFor && (
        <MissionCard
          round={UNIT5_ROUNDS[missionFor - 1]}
          onBack={() => setMissionFor(null)}
          onHandbook={() => setHandbookTab(HANDBOOK_DEFAULT[missionFor] || "vocab")}
          onStart={() => {
            const n = missionFor;
            setMissionFor(null);
            setActive(n);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
      {handbookTab && <Handbook initial={handbookTab} onClose={() => setHandbookTab(null)} />}
      {!bedSleeping && (showEndDay || quickSleep) && <EndOfDay day={day} gender={gender} quick={quickSleep} early={showEndDay === "early" && day.energy > 0} onSleep={goToBed} onCancel={() => setEndDay(null)} />}
      {energyOpen && (
        <EnergyInfo
          energy={day.energy}
          gender={gender}
          demo={canUseDemoButton}
          onClose={() => setEnergyOpen(false)}
          onSleep={() => { setEnergyOpen(false); setEndDay("early"); }}
          onQuickSleep={() => { setEnergyOpen(false); setQuickSleep(true); }}
        />
      )}
      {capsuleOpen && <VoiceCapsule userId={user.id} capsule={progress.unit5?.capsule} onClose={() => setCapsuleOpen(false)} />}
      {wardrobeOpen && (
        <Wardrobe
          avatar={progress.avatar}
          owned={progress.owned || []}
          coins={progress.coins ?? 0}
          totalStars={total}
          decorOwned={progress.decor || {}}
          wall={progress.unit5?.wall}
          onWall={setWall}
          roomId={roomId}
          light={progress.unit5?.gardenLight}
          onLight={setGardenLight}
          onBlindBox={openBlindBox}
          onSave={saveAvatar}
          onAutoSave={(av) => update({ avatar: av })}
          onBuy={buyItem}
          onClose={() => setWardrobeOpen(false)}
        />
      )}
      {teacherOpen && <TeacherPortal onClose={() => setTeacherOpen(false)} onUnlock={() => setPinUnlocked(true)} lockedUnits={lockedUnits} onLockedChange={changeLocked} onViewMap={() => { setTeacherOpen(false); goOutside("world"); }} />}
      <Toast toast={toast} />
    </div>
    </AvatarCtx.Provider>
    </LangCtx.Provider>
    </CapsuleCtx.Provider>
    </DemoAccess.Provider>
  );
}
