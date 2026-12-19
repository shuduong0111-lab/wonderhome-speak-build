import { useState } from "react";

/* Bản xem trước giao diện Unit 4 · Phố Lạc Lối (chỉ hình ảnh & ý tưởng, không micro, không Supabase).
   L(vi, en) = hàm chọn ngôn ngữ do App truyền vào. */
const IMG = "/preview/unit4/";
const PINS = [
  { n: 1, x: 46, y: 63 },
  { n: 2, x: 48, y: 45 },
  { n: 3, x: 22, y: 57 },
  { n: 4, x: 14, y: 16 },
  { n: 5, x: 16, y: 79 },
  { n: 6, x: 75, y: 84 },
];
const TEACHER = {
  susu: { vi: "Cô Susu", en: "Ms Susu", color: "#E86A92" },
  bobo: { vi: "Cô Bobo", en: "Ms Bobo", color: "#3C78C8" },
  khanh: { vi: "Cô Khanh Khanh", en: "Ms Khanh Khanh", color: "#D9822B" },
};
const LEVELS = [
  {
    n: 1, t: "susu",
    vi: "Ngõ Chuông Gió", en: "Wind Chime Lane",
    skill: { vi: "/ɪ/ và /iː/", en: "/ɪ/ vs /iː/" },
    how: { vi: "Dây đèn lồng ngắn cho /ɪ/, dây dài cho /iː/. Đọc đúng độ dài thì đèn sáng.", en: "A short lantern string for /ɪ/, a long one for /iː/. Say the right length and the lights come on." },
    oops: { vi: "Lỡ nói “sheep” thay “ship” → Con cừu khổng lồ trôi trên sông Hoài!", en: "Said “sheep” instead of “ship” → A giant sheep floats down the Hoai River!" },
    gift: { vi: "Chuông gió", en: "Wind chime" },
  },
  {
    n: 2, t: "bobo",
    vi: "Quảng trường & 4 địa điểm", en: "The Square & 4 places",
    skill: { vi: "5 địa điểm + 8 tính từ", en: "5 places + 8 adjectives" },
    how: { vi: "Nói đúng tên để chữ bay về biển hiệu; nói “noisy” hay “quiet” thì không khí phố đổi theo.", en: "Say the name and the letters fly back to the sign; say “noisy” or “quiet” and the street changes its mood." },
    oops: { vi: "Biển hiệu vẫn xám, chữ còn bay lơ lửng chờ bạn gọi lại.", en: "The sign stays grey and the letters float, waiting for you to call them again." },
    gift: { vi: "Biển hiệu gỗ", en: "Wooden sign" },
  },
  {
    n: 3, t: "bobo",
    vi: "Phố Cái Cân", en: "Scales Street",
    skill: { vi: "So sánh hơn", en: "Comparatives" },
    how: { vi: "Đặt hai nơi lên cái cân và nói câu so sánh: “Binh Minh is noisier than Long Son.”", en: "Put two places on the scales and compare them: “Binh Minh is noisier than Long Son.”" },
    oops: { vi: "Nói “more taller” → Tòa nhà cao vọt rồi cong như cọng bún!", en: "Said “more taller” → The building shoots up and bends like a noodle!" },
    gift: { vi: "Cái cân đồng", en: "Brass scales" },
  },
  {
    n: 4, t: "bobo",
    vi: "Bến Xích Lô", en: "Cyclo Stop",
    skill: { vi: "Hỏi & chỉ đường", en: "Asking & giving directions" },
    how: { vi: "Bà cụ hơi nghễnh ngãng hỏi lại: “The first or the second turning?” – bạn nhấn rõ từ khóa.", en: "A granny who can't hear well asks again: “The first or the second turning?” – you stress the key words." },
    oops: { vi: "Rẽ nhầm → Xích lô bay vào hàng bóng bay!", en: "Wrong turn → The cyclo flies into the balloon stall!" },
    gift: { vi: "Xích lô mini", en: "Mini cyclo" },
  },
  {
    n: 5, t: "khanh",
    vi: "Đài Phát Thanh Phố", en: "Town Radio",
    skill: { vi: "Audio guide Hội An", en: "Hoi An audio guide" },
    how: { vi: "Dẫn du khách qua Chùa Cầu, nhà cổ Tấn Ký, sông Hoài bằng first, then, after that, finally.", en: "Guide visitors past Chua Cau, Tan Ky Old House and the Hoai River with first, then, after that, finally." },
    oops: { vi: "Thiếu từ nối → Du khách đứng ngơ ngác giữa ngã ba!", en: "Missing a linker → The tourists stand lost at the crossroads!" },
    gift: { vi: "Radio cổ", en: "Old radio" },
  },
  {
    n: 6, t: "khanh",
    vi: "Chợ Đêm · Boss Vẹt Cãi Ngược", en: "Night Market · The Contrary Parrot",
    skill: { vi: "3 vòng cãi lại vẹt", en: "3 rounds against the parrot" },
    how: { vi: "Sửa câu so sánh sai, chỉ lại đường đúng, rồi nói 4 câu về điều bạn thích/không thích ở khu phố.", en: "Fix a wrong comparison, give the right way, then say 4 sentences about what you like or dislike in your neighbourhood." },
    oops: { vi: "Vẹt không chê – nó cười nhại rồi cho bạn nghe lại câu mẫu.", en: "The parrot doesn't scold – it laughs and plays the model again." },
    gift: { vi: "Vẹt con", en: "Baby parrot" },
  },
];
const SPACES = [
  { img: "tailor_shop.jpg", vi: "Tiệm May Phố Cổ", en: "Old Town Tailor", d: { vi: "Mặc thử đồ và mặc cả giảm 20% bằng câu so sánh trên cái cân.", en: "Try on clothes and bargain 20% off with comparisons on the scales." } },
  { img: "balcony.jpg", vi: "Ban công Phố Cổ", en: "Old Town Balcony", d: { vi: "Nơi trưng bày 6 vật phẩm thưởng sau mỗi Level.", en: "Where your 6 level rewards are displayed." } },
  { img: "parrots.jpg", vi: "Boss Vẹt Cãi Ngược", en: "The Contrary Parrot", d: { vi: "4 biểu cảm: cãi hăng, cười nhại, rụng lông khi thua, vẹt con làm quà.", en: "4 moods: arguing, mocking, losing feathers, and a baby parrot gift." }, dark: true },
  { img: "boy_lantern.jpg", vi: "Thả đèn hoa đăng cuối ngày", en: "Float a lantern at day's end", d: { vi: "Ghi lại giọng bạn và thả đèn hoa đăng trên sông Hoài.", en: "Record your voice and float a lantern on the Hoai River." }, dark: true },
];

export default function Unit4Preview({ L, onBack, onPlayUnit5 }) {
  const [reveal, setReveal] = useState(55);
  const [open, setOpen] = useState(1);
  const pill = "inline-flex min-h-[40px] items-center justify-center rounded-xl border px-4 text-sm font-black transition";
  return (
    <div className="rounded-[26px] border border-[#D9C4A8] bg-[#FFFBF2] p-3 md:p-5">
      {/* Thanh trên */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className={`${pill} border-[#D9C4A8] bg-white text-[#4A3525] hover:bg-[#FBF3E6]`}>
          ← {L("Về bản đồ", "Back to map")}
        </button>
        <div className="mr-auto min-w-0">
          <h2 className="font-title text-xl font-extrabold leading-tight text-[#4A3525] md:text-2xl">
            Unit 4 · My Neighbourhood <span className="text-[#8A6D52]">({L("Phố Lạc Lối", "The Lost Street")})</span>
          </h2>
          <span className="mt-0.5 inline-block rounded-full border border-[#E0C9A6] bg-[#FFF4DE] px-2 text-xs font-bold text-[#8A6D52]">{L("Bản xem trước giao diện", "UI Preview")}</span>
        </div>
        <button type="button" onClick={onPlayUnit5} className={`${pill} border-[#4A3525] bg-[#4A3525] text-[#FFFDF7] hover:bg-[#5D4431]`}>
          {L("Chơi đầy đủ ở Unit 5 →", "Play the full game in Unit 5 →")}
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
        {/* Bản đồ Trước / Sau */}
        <div className="mx-auto w-full max-w-[min(100%,calc(72dvh*0.75))]">
          <div className="relative aspect-[3/4] w-full select-none overflow-hidden rounded-2xl border border-[#CDB59A] bg-[#F5E6D3]">
            <img src={`${IMG}map_before.jpg`} alt={L("Phố trước cơn bão: vắng người, mất chữ", "The street before: empty, signs blown away")} draggable={false} className="absolute inset-0 h-full w-full object-fill" />
            <img src={`${IMG}map_after.jpg`} alt={L("Phố đã thắp sáng, có hoa đăng", "The street lit up, with lanterns")} draggable={false} className="absolute inset-0 h-full w-full object-fill" style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }} />
            <div className="pointer-events-none absolute inset-y-0 w-[3px] bg-white/90 shadow" style={{ left: `calc(${reveal}% - 1.5px)` }} />
            {PINS.map((p) => (
              <button
                key={p.n}
                type="button"
                onClick={() => setOpen(p.n)}
                className={`absolute flex h-9 min-w-[40px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 px-2 text-xs font-black shadow ${open === p.n ? "border-[#E86A92] bg-[#FFF0F5] text-[#7A2A44]" : "border-white bg-[#FFFDF7]/90 text-[#4A3525]"}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                L{p.n}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setReveal(0)} className={`${pill} border-[#D9C4A8] bg-white text-[#4A3525]`}>
              {L("Trước bão", "Before")}
            </button>
            <input type="range" min={0} max={100} value={reveal} onChange={(e) => setReveal(Number(e.target.value))} aria-label={L("Kéo để xem trước và sau", "Drag to compare before and after")} className="h-2 min-w-[120px] flex-1 accent-[#C98A5A]" style={{ touchAction: "manipulation" }} />
            <button type="button" onClick={() => setReveal(100)} className={`${pill} border-[#D9C4A8] bg-white text-[#4A3525]`}>
              {L("Đã thắp sáng", "Lit up")}
            </button>
          </div>
        </div>

        {/* Ý tưởng & 6 Level */}
        <div className="min-w-0">
          <div className="rounded-2xl border border-[#E3D2BC] bg-white p-3 font-bold leading-snug text-[#4A3525]">
            🌪️ {L("Cơn bão vừa cuốn bay chữ trên biển hiệu cả khu phố. Hãy nói đúng để gọi chữ và ánh đèn quay về!", "A storm blew away all the signs in town. Speak clearly to bring the words and lights back!")}
          </div>
          <div className="mt-3 space-y-2">
            {LEVELS.map((lv) => {
              const t = TEACHER[lv.t];
              const isOpen = open === lv.n;
              return (
                <button
                  key={lv.n}
                  type="button"
                  onClick={() => setOpen(isOpen ? 0 : lv.n)}
                  className={`block w-full rounded-2xl border bg-[#FFFDF7] p-3 text-left transition ${isOpen ? "border-[#E86A92] shadow-[0_0_0_2px_rgba(232,106,146,.15)]" : "border-[#E3D2BC] hover:bg-[#FBF3E6]"}`}
                >
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-title text-base font-extrabold text-[#4A3525]">L{lv.n} · {L(lv.vi, lv.en)}</span>
                    <span className="text-xs font-black" style={{ color: t.color }}>{L(t.vi, t.en)}</span>
                    <span className="text-xs font-bold text-[#8A6D52]">· {L(lv.skill.vi, lv.skill.en)}</span>
                  </div>
                  {isOpen && (
                    <div className="mt-2 space-y-1.5 text-sm font-bold leading-snug text-[#5C4633]">
                      <div>{L(lv.how.vi, lv.how.en)}</div>
                      <div className="rounded-xl border border-[#F3D9A6] bg-[#FFF6E2] px-2 py-1.5">
                        <span className="font-black text-[#C98A10]">Oops! Try again? </span>
                        {L(lv.oops.vi, lv.oops.en)}
                      </div>
                      <div className="text-xs text-[#8A6D52]">🎁 {L("Quà", "Reward")}: {L(lv.gift.vi, lv.gift.en)}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Không gian & nhân vật */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SPACES.map((s) => (
          <div key={s.img} className="overflow-hidden rounded-2xl border border-[#E3D2BC] bg-white">
            <div className={`aspect-[4/3] w-full ${s.dark ? "bg-[#4B674E]" : "bg-[#F5E6D3]"}`}>
              <img src={`${IMG}${s.img}`} alt={L(s.vi, s.en)} draggable={false} className={`h-full w-full ${s.dark ? "object-contain" : "object-cover"}`} />
            </div>
            <div className="p-3">
              <div className="font-title font-extrabold text-[#4A3525]">{L(s.vi, s.en)}</div>
              <div className="mt-0.5 text-sm font-bold leading-snug text-[#8A6D52]">{L(s.d.vi, s.d.en)}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 overflow-hidden rounded-2xl border border-[#E3D2BC] bg-[#4B674E]">
        <img src={`${IMG}icons.jpg`} alt={L("9 icon minh họa thay chữ", "9 picture icons instead of words")} draggable={false} className="mx-auto max-h-[320px] w-auto" />
        <div className="bg-white p-2 text-center text-xs font-bold text-[#8A6D52]">{L("Icon thay chữ: chạm giữ để nghe từ tiếng Anh (trong bản đầy đủ).", "Picture icons instead of words: press and hold to hear the English word (in the full version).")}</div>
      </div>

      <p className="mt-4 text-center text-xs font-bold italic leading-snug text-[#9A8B7A]">
        {L(
          "Nội dung chi tiết (6 Level, Sổ tay 29 từ có IPA) đã hoàn tất trên nhánh unit4 và đang chờ ghép thành bản chơi đầy đủ sau buổi thi. Hôm nay mời thầy cô trải nghiệm trọn vẹn luồng tương tác tại Unit 5.",
          "The full content (6 levels, a 29-word Handbook with IPA) is ready on the unit4 branch and will become a playable unit after the final. Today, please try the full interactive flow in Unit 5."
        )}
      </p>
    </div>
  );
}
