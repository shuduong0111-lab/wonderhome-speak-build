/* Thẻ Tự Nói (speaking production) cho Level 3–5: không đáp án A/B, không lộ câu mẫu trước khi nói.
   checks: tiêu chí chấm trên transcript (regex). model: câu mẫu chỉ hiện SAU khi nói. */
const R = (vi, en, re) => ({ vi, en, re });
const MUST = R("must / mustn't / should", "must / mustn't / should", /\b(must|should)(n'?t| not)?\b/i);
const MUSTNT = R("mustn't (cấm)", "mustn't (not allowed)", /\bmust ?(n'?t|not)\b/i);
const MUSTYES = R("must (nên làm)", "must (do it)", /\bmust\b(?! ?(n'?t|not))/i);
const REASON = R("Lý do: because / so / it is…", "Reason: because / so / it is…", /\b(because|since|so|as it|it'?s|it is|or you|or)\b/i);
const words = (n) => ({ vi: `≥ ${n} từ`, en: `≥ ${n} words`, minWords: n });

export const L3_PROMPTS = [
  { place: { vi: "Dãy Himalaya", en: "The Himalayas" }, badges: ["Himalayas", "✓ bring", "compass"], frame: "You must ...", checks: [MUSTYES, R("bring", "bring", /\bbring\b/i), R("compass", "compass", /\bcompass\b/i)], model: "You must bring a compass." },
  { place: { vi: "Bảo tàng", en: "Museum" }, badges: ["Museum", "✗ litter"], frame: "You mustn't ...", checks: [MUSTNT, R("litter", "litter", /\blitter\b/i)], model: "You mustn't litter." },
  { place: { vi: "Bãi biển", en: "Beach" }, badges: ["Beach", "suncream", "không đếm được · rất ít"], frame: "We have a ... suncream.", checks: [R("a little", "a little", /\ba little\b/i), R("suncream", "suncream", /\bsun ?cream\b/i)], model: "We have a little suncream." },
  { place: { vi: "Chuyến đi", en: "Trip" }, badges: ["Trip", "bottles of water", "đếm được · ít"], frame: "We have a ... bottles of water.", checks: [R("a few", "a few", /\ba few\b/i), R("bottles of water", "bottles of water", /\bbottles?\b.*\bwater\b/i)], model: "We have a few bottles of water." },
  { place: { vi: "Hang động", en: "Cave" }, badges: ["Cave", "✓ take", "torch"], frame: "You must ...", checks: [MUSTYES, R("take / bring", "take / bring", /\b(take|bring)\b/i), R("torch", "torch", /\b(torch|flashlight)\b/i)], model: "You must take a torch." },
  { place: { vi: "Vịnh Hạ Long", en: "Ha Long Bay" }, badges: ["Ha Long Bay", "✗ swim alone"], frame: "You mustn't ...", checks: [MUSTNT, R("swim alone", "swim alone", /\bswim\b.*\balone\b/i)], model: "You mustn't swim alone." },
];

export const L4_PROMPTS = [
  { place: { vi: "Lượt 1 · Đáp lời", en: "Turn 1 · Reply" }, partner: "Let's go for a picnic this Sunday!", task: { vi: "Đồng ý và hỏi mấy giờ đi.", en: "Agree and ask what time." }, badges: ["✓ agree", "⏰ time?"], frame: "Sure! What time ...?", checks: [R("Đồng ý: sure / great / fine / OK / love to", "Agree: sure / great / fine / OK / love to", /\b(sure|great|fine|ok(ay)?|love to|good idea|sounds good|yes)\b/i), R("Hỏi giờ: what time / when", "Ask the time: what time / when", /\b(what time|when)\b/i)], model: "Sure, I'd love to! What time shall we meet?" },
  { place: { vi: "Lượt 2 · Bạn rủ trước", en: "Turn 2 · You invite" }, task: { vi: "Rủ bạn đi Vịnh Hạ Long và đề xuất 9 giờ.", en: "Invite your friend to Ha Long Bay and suggest 9 o'clock." }, badges: ["Ha Long Bay", "9:00"], frame: "Let's ... at ...", checks: [R("Lời rủ: let's / shall we / how about", "Invite: let's / shall we / how about", /\b(let'?s|shall we|how about|why don'?t we|would you like)\b/i), R("Địa điểm: Ha Long Bay", "Place: Ha Long Bay", /\bha ?long\b/i), R("Giờ: 9 / nine", "Time: 9 / nine", /\b(9|nine)\b/i)], model: "Let's go to Ha Long Bay this Sunday. Shall we meet at nine o'clock?" },
  { place: { vi: "Lượt 2 · Bạn rủ trước", en: "Turn 2 · You invite" }, task: { vi: "Rủ bạn ra công viên và đề xuất 9 giờ sáng.", en: "Invite your friend to the park and suggest 9 a.m." }, badges: ["park", "9 a.m."], frame: "How about ... at ...?", checks: [R("Lời rủ: let's / shall we / how about", "Invite: let's / shall we / how about", /\b(let'?s|shall we|how about|why don'?t we|would you like)\b/i), R("Địa điểm: park", "Place: park", /\bpark\b/i), R("Giờ: 9 / nine", "Time: 9 / nine", /\b(9|nine)\b/i)], model: "How about going to the park on Sunday? Let's meet at nine a.m." },
];

export const L5_PROMPTS = [
  { place: { vi: "Hướng dẫn viên · Himalaya", en: "Tour guide · Himalayas" }, partner: "Anything else?", task: { vi: "Nói 1 lời khuyên + 1 lý do.", en: "Give one piece of advice + a reason." }, badges: ["compass", "get lost"], frame: "You must ... because ...", checks: [MUST, R("compass", "compass", /\bcompass\b/i), REASON, words(8)], model: "You must bring a compass because you can get lost easily." },
  { place: { vi: "Hướng dẫn viên · Himalaya", en: "Tour guide · Himalayas" }, partner: "Anything else?", task: { vi: "Nói 1 lời khuyên + 1 lý do.", en: "Give one piece of advice + a reason." }, badges: ["warm clothes", "very cold"], frame: "You must ... because ...", checks: [MUST, R("warm clothes", "warm clothes", /\bwarm\b.*\bclothes\b|\bclothes\b/i), REASON, words(8)], model: "You must take warm clothes because it is very cold at night." },
  { place: { vi: "Hướng dẫn viên · Himalaya", en: "Tour guide · Himalayas" }, partner: "Anything else?", task: { vi: "Nói 1 điều cấm + 1 lý do.", en: "Say one rule + a reason." }, badges: ["litter", "keep clean"], frame: "You mustn't ... so ...", checks: [MUST, R("litter", "litter", /\blitter\b/i), REASON, words(8)], model: "You mustn't litter, so we can keep the mountain clean." },
  { place: { vi: "Hướng dẫn viên · Himalaya", en: "Tour guide · Himalayas" }, partner: "Anything else?", task: { vi: "Nói 1 điều cấm + 1 lý do.", en: "Say one rule + a reason." }, badges: ["walk alone", "dangerous"], frame: "You mustn't ... because ...", checks: [MUST, R("walk alone", "walk alone", /\b(walk|go)\b.*\balone\b/i), REASON, words(8)], model: "You mustn't walk alone because it is dangerous." },
  { place: { vi: "Kể về Vịnh Hạ Long", en: "Talk about Ha Long Bay" }, long: true, task: { vi: "Kể 3–4 câu từ ghi chú.", en: "Say 3–4 sentences from the notes." }, badges: ["Ha Long Bay", "Quang Ninh", "islands", "kayak", "seafood"], frame: "Ha Long Bay is in ... It has ... You can ...", checks: [R("Quang Ninh", "Quang Ninh", /\bquang ?ninh\b/i), R("islands", "islands", /\bisland/i), R("kayak", "kayak", /\bkayak/i), R("seafood", "seafood", /\bsea ?food\b/i), words(20)], model: "Ha Long Bay is in Quang Ninh Province. It has thousands of beautiful islands. You can go kayaking there. You should try the fresh seafood too." },
  { place: { vi: "Kể về Mũi Né", en: "Talk about Mui Ne" }, long: true, task: { vi: "Kể 3–4 câu từ ghi chú.", en: "Say 3–4 sentences from the notes." }, badges: ["Mui Ne", "Binh Thuan", "red sand dunes", "watch sunset", "sandboard"], frame: "Mui Ne is in ... It is famous for ... You can ...", checks: [R("Binh Thuan", "Binh Thuan", /\bbinh ?thuan\b/i), R("red sand dunes", "red sand dunes", /\bsand ?dunes?\b/i), R("watch the sunset", "watch the sunset", /\bsunset\b/i), R("sandboard", "sandboard", /\bsand ?board/i), words(20)], model: "Mui Ne is in Binh Thuan Province. It is famous for its red sand dunes. You can watch the sunset there. You can also go sandboarding." },
  {
    place: { vi: "Bắc cầu sang Level 6 · Nói nối các nhánh", en: "Bridge to Level 6 · Link the branches" },
    long: true,
    task: { vi: "Nói ~30 giây về Fansipan: mở bài → vị trí & đặc điểm → 1 nội quy → kết bài. Dùng First / Also / Finally để nối ý.", en: "Talk for ~30 seconds about Fansipan: opening → location & features → one rule → closing. Link ideas with First / Also / Finally." },
    badges: ["Hello everyone…", "Fansipan · Lao Cai", "highest mountain", "warm clothes", "First / Also / Finally", "I love…"],
    frame: "Hello everyone. Today I want to talk about … First, … Also, … Finally, … I love … very much.",
    checks: [
      R("Mở bài: Hello / Today I want to talk about", "Opening: Hello / Today I want to talk about", /\b(hello|hi everyone|today i (want|would like) to talk)\b/i),
      R("Vị trí / đặc điểm: Lao Cai / highest / mountain", "Location / features: Lao Cai / highest / mountain", /\b(lao ?cai|highest|mountain)\b/i),
      R("Từ nối: first / also / then / finally", "Linkers: first / also / then / finally", /\b(first(ly)?|also|then|after that|finally)\b/i),
      R("Nội quy: must / mustn't / should", "A rule: must / mustn't / should", /\b(must|should)\b/i),
      R("Kết bài: I love / Thank you", "Closing: I love / Thank you", /\b(i love|thank you|thanks)\b/i),
      words(40),
    ],
    model: "Hello everyone. Today I want to talk about Fansipan. First, it is in Lao Cai Province and it is the highest mountain in Viet Nam. Also, it is very cold at the top, so you must bring warm clothes. You mustn't litter on the mountain. Finally, you can take a cable car and enjoy the view. I love Fansipan very much. Thank you!",
  },
];

/* Ví dụ mẫu hiện ở câu đầu mỗi Level (khác câu cần nói, để học sinh hiểu cách làm) */
export const OPEN_EXAMPLES = {
  3: { badges: ["Fansipan", "✓ wear", "boots"], answer: "You must wear boots.", note: { vi: "✓ = nên làm → must · ✗ = cấm → mustn't · “ít, đếm được” → a few · “ít, không đếm được” → a little", en: "✓ = do it → must · ✗ = not allowed → mustn't · “few, countable” → a few · “little, uncountable” → a little" } },
  4: { badges: ["“Let's go swimming!”", "✓ agree", "⏰ time?"], answer: "Great idea! When shall we go?", note: { vi: "Lượt 1: đồng ý + hỏi giờ. Lượt 2: bạn tự rủ (let's / shall we / how about) + nơi + giờ.", en: "Turn 1: agree + ask the time. Turn 2: invite (let's / shall we / how about) + place + time." } },
  5: { badges: ["“Anything else?”", "suncream", "very sunny"], answer: "You must bring suncream because it is very sunny.", note: { vi: "Nói 2 vế liền nhau: lời khuyên (must / mustn't) + lý do (because / so …).", en: "Say two parts together: advice (must / mustn't) + a reason (because / so …)." } },
};

/* ---- Chuẩn hoá transcript trước khi chấm tiêu chí ---- */
export function normSpeech(t) {
  return String(t || "")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/(\d{1,2})[:.]00\b/g, "$1") // 9:00 → 9
    .replace(/(\d)\s*(a\.?m\.?|p\.?m\.?)/g, "$1 $2") // 9am → 9 am
    .replace(/\bo'? ?clock\b/g, "o'clock")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b([a-z0-9']+)(?: \1\b)+/g, "$1") // "you you must" → "you must" (Chrome mobile hay lặp từ)
    .trim();
}
const CONTRACT = [
  [/\bmustn'?t\b/g, "must not"],
  [/\bcan'?t\b/g, "cannot"],
  [/\bwon'?t\b/g, "will not"],
  [/\bshouldn'?t\b/g, "should not"],
  [/\bdon'?t\b/g, "do not"],
  [/\bdoesn'?t\b/g, "does not"],
  [/\bisn'?t\b/g, "is not"],
  [/\baren'?t\b/g, "are not"],
  [/\bit'?s\b/g, "it is"],
  [/\bthere'?s\b/g, "there is"],
  [/\blet'?s\b/g, "let us"],
  [/\bi'?d\b/g, "i would"],
];
const expand = (t) => CONTRACT.reduce((x, [re, to]) => x.replace(re, to), t);
const contract = (t) =>
  t
    .replace(/\bmust not\b/g, "mustn't")
    .replace(/\bcan not\b|\bcannot\b/g, "can't")
    .replace(/\bwill not\b/g, "won't")
    .replace(/\bshould not\b/g, "shouldn't")
    .replace(/\bdo not\b/g, "don't")
    .replace(/\bdoes not\b/g, "doesn't")
    .replace(/\bit is\b/g, "it's")
    .replace(/\bthere is\b/g, "there's")
    .replace(/\blet us\b/g, "let's");
/* Từ ghép SGK viết liền / tách: sun cream ↔ suncream … */
const COMPOUNDS = [["sun cream", "suncream"], ["back pack", "backpack"], ["sea food", "seafood"], ["sand board", "sandboard"], ["flash light", "flashlight"], ["sleeping bag", "sleepingbag"]];
const joinForm = (t) => COMPOUNDS.reduce((x, [a, b]) => x.replace(new RegExp(`\\b${a}\\b`, "g"), b), t);
const splitForm = (t) => COMPOUNDS.reduce((x, [a, b]) => x.replace(new RegExp(`\\b${b}\\b`, "g"), a), t);
/* Số chữ ↔ số thường (1–12, đủ cho giờ hẹn) */
const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const digitsForm = (t) => t.replace(new RegExp(`\\b(${NUM.join("|")})\\b`, "g"), (w) => String(NUM.indexOf(w)));
const wordsForm = (t) => t.replace(/\b(\d{1,2})\b/g, (d) => NUM[+d] || d);
/* Số ít ↔ số nhiều cho vài danh từ đồ dùng hay gặp */
const PLURALS = ["plaster", "bottle", "compass", "torch", "boot", "island", "map", "tent"];
const singularForm = (t) => t.replace(new RegExp(`\\b(${PLURALS.join("|")})(es|s)\\b`, "g"), "$1");

/* Các dạng tương đương của 1 câu: chuẩn hoá, đầy đủ, rút gọn, từ ghép, số, số ít */
export const speechForms = (t) => {
  const n = normSpeech(t);
  const full = expand(n);
  const base = [n, full, contract(full)];
  const out = new Set();
  for (const f of base) {
    for (const g of [f, joinForm(f), splitForm(f)]) {
      out.add(g);
      out.add(digitsForm(g));
      out.add(wordsForm(g));
      out.add(singularForm(g));
    }
  }
  return [...out];
};

/* Lỗi nhận diện hay gặp – CHỈ dùng khi câu đang kỳ vọng "mustn't" */
const MUSTNT_ALIAS = /\b(mustnt|musnt|mustn|must and|must in|muslim|muslin|muscle|muscles)\b/;

/* Chấm 1 tiêu chí trên nhiều phương án nhận diện. Trả { ok, fuzzy } */
export function checkSpeech(c, candidates, model = "") {
  const words = (x) => x.split(/\s+/).filter(Boolean).length;
  let fuzzy = false;
  for (const cand of candidates) {
    for (const f of speechForms(cand)) {
      if (c.minWords ? words(f) >= c.minWords : c.re.test(f)) return { ok: true, fuzzy: false };
    }
  }
  const wantsMustnt = !!c.re && c.re.test("must not") && /mustn'?t|must not/i.test(model);
  if (wantsMustnt) {
    for (const cand of candidates) {
      const n = normSpeech(cand);
      if (MUSTNT_ALIAS.test(n)) {
        // thay biến thể nghe nhầm bằng "mustn't" rồi chấm lại tiêu chí
        const fixed = n.replace(MUSTNT_ALIAS, "mustn't");
        if (speechForms(fixed).some((f) => c.re.test(f))) fuzzy = true;
      }
    }
  }
  return { ok: fuzzy, fuzzy };
}
