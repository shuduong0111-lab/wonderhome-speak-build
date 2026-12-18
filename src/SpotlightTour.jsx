import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Hướng dẫn kiểu Spotlight dùng chung.
 * steps: [{ target: "explore-btn", text: "Một câu ngắn." }] – target là giá trị data-tour trên phần tử đích.
 * Bước nào không tìm thấy phần tử (ẩn, 0×0) thì tự bỏ qua.
 * vi = true: chế độ song ngữ (nhãn nút có tiếng Việt); false: 100% tiếng Anh.
 */
const MARGIN = 12;
const PAD = 6;

function findTarget(name) {
  const els = document.querySelectorAll(`[data-tour="${name}"]`);
  for (const el of els) {
    const r = el.getBoundingClientRect();
    const cs = window.getComputedStyle(el);
    if (r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none") return el;
  }
  return null;
}

export default function SpotlightTour({ steps, vi = true, onFinish, avatar, intro }) {
  const [introOn, setIntroOn] = useState(!!intro);
  const [idx, setIdx] = useState(0);
  const [rect, setRect] = useState(null);
  const [vw, setVw] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const bubbleRef = useRef(null);
  const [bh, setBh] = useState(0);
  const elRef = useRef(null);

  // Các bước có phần tử thật trên màn (tính lại mỗi lần đổi bước)
  const resolve = useCallback(
    (from) => {
      for (let i = from; i < steps.length; i++) {
        const el = findTarget(steps[i].target);
        if (el) return { i, el };
      }
      return null;
    },
    [steps]
  );

  const finish = useCallback((reason) => onFinish && onFinish(reason), [onFinish]);

  // Chọn bước hiện tại; bỏ qua bước không có phần tử
  useEffect(() => {
    if (introOn) return;
    const found = resolve(idx);
    if (!found) {
      finish("done");
      return;
    }
    if (found.i !== idx) {
      setIdx(found.i);
      return;
    }
    elRef.current = found.el;
    const r = found.el.getBoundingClientRect();
    const off = r.top < MARGIN + 60 || r.bottom > window.innerHeight - MARGIN;
    if (off) found.el.scrollIntoView({ behavior: "smooth", block: "center" });
    setRect(found.el.getBoundingClientRect());
  }, [idx, resolve, finish, introOn]);

  // Bám theo vị trí khi cuộn / đổi cỡ / bố cục thay đổi
  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setVw({ w: window.innerWidth, h: window.innerHeight });
        const el = elRef.current;
        if (el && el.isConnected) setRect(el.getBoundingClientRect());
      });
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const tick = setInterval(update, 400); // bắt kịp hiệu ứng / cuộn mượt
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(tick);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, []);

  // Đếm các bước thật sự có trên màn để hiện 1/5, 2/5…
  const visible = steps.map((s, i) => ({ i, ok: !!findTarget(s.target) })).filter((s) => s.ok || s.i === idx);
  const pos = Math.max(0, visible.findIndex((s) => s.i === idx));
  const total = Math.max(visible.length, 1);
  const last = !resolve(idx + 1);

  const next = useCallback(() => {
    if (!resolve(idx + 1)) finish("done");
    else setIdx(idx + 1);
  }, [idx, resolve, finish]);

  useEffect(() => {
    if (introOn) return;
    const onKey = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        next();
      } else if (e.key === "Escape") finish("skip");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, finish, introOn]);

  useLayoutEffect(() => {
    if (bubbleRef.current) setBh(bubbleRef.current.offsetHeight);
  });

  /* Bước mở đầu: giới thiệu vai trò 3 cô giáo */
  if (introOn)
    return (
      <div role="dialog" aria-modal="true" aria-label={vi ? "Giới thiệu" : "Meet your teachers"} className="fixed inset-0 grid place-items-center p-3" style={{ zIndex: 10000, background: "rgba(32,22,14,.62)" }}>
        <div className="wh-pop max-h-[90dvh] w-full max-w-[min(420px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-[#D9C4A8] bg-[#FFFDF7] p-4 text-[#4A3525] shadow-xl">
          <div className="font-title text-lg font-extrabold">{intro.title}</div>
          <div className="mt-2 space-y-2">
            {intro.people.map((t) => (
              <div key={t.name} className="flex items-center gap-3">
                <img src={t.img} alt="" className="h-12 w-12 shrink-0 rounded-full border border-[#E3D2BC] bg-[#F8EEDF] object-cover object-top" />
                <div className="text-sm font-bold leading-snug">
                  <span style={{ color: t.color }}>{t.name}</span>: {t.text}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={() => finish("skip")} className="text-xs font-bold text-[#8A6D52] hover:underline">
              {vi ? "Bỏ qua" : "Skip"}
            </button>
            <button type="button" autoFocus onClick={() => setIntroOn(false)} className="ml-auto rounded-full border border-[#4A3525] bg-[#4A3525] px-4 py-2 text-sm font-black text-[#FFFDF7]" style={{ touchAction: "manipulation" }}>
              {vi ? "I got it · Hiểu rồi" : "I got it"}
            </button>
          </div>
        </div>
      </div>
    );
  if (!rect) return null;
  const step = steps[idx];

  const hole = {
    left: rect.left - PAD,
    top: rect.top - PAD,
    width: rect.width + PAD * 2,
    height: rect.height + PAD * 2,
  };
  const bw = Math.min(340, vw.w - MARGIN * 2);
  const below = rect.top + rect.height / 2 < vw.h / 2;
  let top = below ? hole.top + hole.height + 12 : hole.top - 12 - bh;
  top = Math.max(MARGIN, Math.min(top, vw.h - MARGIN - bh));
  let left = rect.left + rect.width / 2 - bw / 2;
  left = Math.max(MARGIN, Math.min(left, vw.w - MARGIN - bw));

  const gotIt = last ? (vi ? "I got it · Bắt đầu!" : "Let's go!") : vi ? "I got it · Hiểu rồi" : "I got it";
  const skip = vi ? "Bỏ qua" : "Skip";

  return (
    <div role="dialog" aria-modal="true" aria-label={vi ? "Hướng dẫn" : "Guide"}>
      {/* lớp chặn bấm nhầm */}
      <div className="fixed inset-0" style={{ zIndex: 9998 }} onClick={(e) => e.stopPropagation()} />
      {/* khung sáng */}
      <div
        className="pointer-events-none fixed rounded-2xl"
        style={{
          zIndex: 9999,
          ...hole,
          border: "2px solid #FFE6A8",
          boxShadow: "0 0 0 4px rgba(255,214,130,.35), 0 0 0 9999px rgba(32, 22, 14, 0.62)",
          transition: "left .25s ease, top .25s ease, width .25s ease, height .25s ease",
        }}
      />
      {/* bong bóng */}
      <div
        ref={bubbleRef}
        className="wh-pop fixed rounded-2xl border border-[#D9C4A8] bg-[#FFFDF7] p-3 text-[#4A3525] shadow-xl"
        style={{ zIndex: 10000, top, left, width: bw }}
      >
        <div className="flex items-start gap-2.5">
          {avatar && <img src={avatar} alt="" className="h-10 w-10 shrink-0 rounded-full border border-[#E3D2BC] bg-[#F8EEDF] object-cover object-top" />}
          <p className="text-[15px] font-bold leading-snug">{step.text}</p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs font-bold tabular-nums text-[#8A6D52]">
            {pos + 1}/{total}
          </span>
          <button type="button" onClick={() => finish("skip")} className="ml-1 text-xs font-bold text-[#8A6D52] underline-offset-2 hover:underline">
            {skip}
          </button>
          <button
            type="button"
            autoFocus
            onClick={next}
            className="ml-auto rounded-full border border-[#4A3525] bg-[#4A3525] px-4 py-2 text-sm font-black text-[#FFFDF7] shadow-[0_2px_0_rgba(74,53,37,.25)] hover:bg-[#5D4431]"
          >
            {gotIt}
          </button>
        </div>
      </div>
    </div>
  );
}
