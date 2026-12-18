/* Cấu hình chung cho 5 phòng của Ngôi nhà:
   ảnh nền, mặt nạ tô màu tường, giá mở phòng, 6 món nội thất riêng và bố cục mẫu (starterLayout).
   Toạ độ bố cục tính theo % của khung phòng 1700×995: x = giữa món đồ tính từ trái, y = đáy món đồ tính từ dưới lên.
   z = độ lệch lớp (dương = nằm trên, âm = nằm dưới), s = tỉ lệ, f = lật ngang. */

export const ROOM_DEFS = [
  { id: "living", vi: "Phòng Khách", en: "Living Room", price: 120, icon: "🛋️", bg: "/rooms/living.png", wallMask: "/rooms/living-wall-mask.png" },
  { id: "study", vi: "Phòng Học", en: "Study Room", price: 150, icon: "📚", bg: "/rooms/study.png", wallMask: "/rooms/study-wall-mask.png" },
  { id: "kitchen", vi: "Nhà Bếp", en: "Kitchen", price: 200, icon: "🍳", bg: "/rooms/kitchen.png", wallMask: "/rooms/kitchen-wall-mask.png" },
  { id: "explore", vi: "Phòng Ngủ", en: "Bedroom", price: 0, icon: "🧭", bg: "/room-bg.png", wallMask: "/room-wall-mask.png" },
  /* Vườn là ngoài trời: không tô màu tường, thay bằng 3 kiểu ánh sáng */
  { id: "garden", vi: "Vườn Cây", en: "Garden", price: 250, icon: "🌳", bg: "/rooms/garden.png", outdoor: true },
];

/* Thứ tự lọc trong Cửa hàng → Nội thất */
export const ROOM_FILTERS = ["living", "study", "kitchen", "explore", "garden"];

/* 24 món nội thất riêng cho 4 phòng mới (ảnh public/items/<phòng>/<tên>.png). w = bề rộng (% khung phòng). */
const I = (room, key, vi, en, price, w) => ({ id: `${room}_${key}`, room, name: vi, en, cat: "room", price, w, img: `/items/${room}/${key}.png` });
export const ROOM_ITEMS = [
  // Nhà Bếp
  I("kitchen", "fridge", "Tủ lạnh", "Fridge", 120, 9.5),
  I("kitchen", "dining_table", "Bàn ăn", "Dining table", 100, 13),
  I("kitchen", "dining_chair", "Ghế ăn", "Dining chair", 50, 6.5),
  I("kitchen", "cart", "Xe đẩy", "Kitchen cart", 70, 8),
  I("kitchen", "tea_tray", "Khay trà", "Tea tray", 40, 7.5),
  I("kitchen", "spice_shelf", "Kệ gia vị", "Spice shelf", 60, 8),
  // Phòng Khách
  I("living", "sofa", "Sofa", "Sofa", 120, 17),
  I("living", "coffee_table", "Bàn trà", "Coffee table", 70, 11),
  I("living", "armchair", "Ghế bành", "Armchair", 90, 10),
  I("living", "rug", "Thảm dệt", "Woven rug", 60, 24),
  I("living", "floor_lamp", "Đèn cây", "Floor lamp", 50, 4.8),
  I("living", "plant", "Chậu cây", "Potted plant", 40, 7),
  // Phòng Học
  I("study", "desk", "Bàn học", "Study desk", 110, 15),
  I("study", "desk_chair", "Ghế học", "Desk chair", 60, 7),
  I("study", "bookcase", "Kệ sách", "Bookcase", 100, 8.5),
  I("study", "desk_lamp", "Đèn bàn", "Desk lamp", 45, 4),
  I("study", "globe", "Quả địa cầu", "Globe", 60, 4.6),
  I("study", "notebooks", "Sổ & ống bút", "Notebooks & pens", 40, 5.4),
  // Vườn Cây
  I("garden", "bench", "Ghế băng", "Garden bench", 100, 13),
  I("garden", "bistro_table", "Bàn trà sắt", "Bistro table", 90, 9.5),
  I("garden", "planter", "Bồn trồng rau", "Vegetable planter", 80, 12),
  I("garden", "watering_can", "Bình tưới", "Watering can", 40, 5.5),
  I("garden", "sunflowers", "Chậu hoa", "Sunflower pot", 60, 8),
  I("garden", "post_lantern", "Đèn sân vườn", "Garden lantern", 70, 4.6),
];

/* Bố cục mẫu: phòng nào cũng ngay ngắn, đủ 6 món (Phòng Thám Hiểm giữ 6 vật phẩm Unit 5 như cũ) */
const S = (room, key, x, y, extra = {}) => ({ uid: `starter-${room}_${key}`, id: `${room}_${key}`, x, y, s: 1, f: false, z: 0, ...extra });
export const STARTER_LAYOUT = {
  explore: [],
  kitchen: [
    S("kitchen", "spice_shelf", 31, 58, { z: -30 }), // treo trên tường bếp, phía trên quầy
    S("kitchen", "fridge", 60, 42),
    S("kitchen", "cart", 72, 30),
    S("kitchen", "dining_table", 50, 16),
    S("kitchen", "dining_chair", 39, 18),
    S("kitchen", "tea_tray", 50, 32, { z: 60 }), // đặt trên bàn ăn
  ],
  living: [
    S("living", "rug", 50, 15, { z: -80 }), // thảm nằm dưới cùng giữa sàn
    S("living", "sofa", 64, 32),
    S("living", "coffee_table", 50, 22),
    S("living", "armchair", 34, 21, { f: true }),
    S("living", "floor_lamp", 76, 30),
    S("living", "plant", 25, 33),
  ],
  study: [
    S("study", "desk", 36, 34),
    S("study", "desk_chair", 42, 23),
    S("study", "bookcase", 73, 30),
    S("study", "desk_lamp", 30, 50, { z: 60 }), // 3 món đặt trên bàn học
    S("study", "globe", 41, 50, { z: 60 }),
    S("study", "notebooks", 36, 49, { z: 61 }),
  ],
  garden: [
    S("garden", "bench", 30, 50),
    S("garden", "planter", 72, 50),
    S("garden", "watering_can", 62, 46),
    S("garden", "sunflowers", 17, 43),
    S("garden", "bistro_table", 68, 27),
    S("garden", "post_lantern", 40, 22), // cạnh lối đi lát đá
  ],
};

/* Ánh sáng cho Vườn (ngoài trời) thay cho màu tường */
export const GARDEN_LIGHTS = [
  { id: "sunny", vi: "Sáng nắng", en: "Sunny morning", overlay: null },
  { id: "golden", vi: "Chiều vàng", en: "Golden afternoon", overlay: { background: "linear-gradient(160deg, rgba(255,214,140,.85), rgba(255,226,170,.6))", mixBlendMode: "multiply", opacity: 0.75 } },
  { id: "sunset", vi: "Hoàng hôn", en: "Sunset", overlay: { background: "linear-gradient(180deg, rgba(255,150,130,.9), rgba(250,170,140,.7) 50%, rgba(190,150,200,.7))", mixBlendMode: "multiply", opacity: 0.7 } },
];

/* ---- Vùng đi bộ & vật cản cho nhân vật ----
   Toạ độ % theo khung phòng: x từ trái, y = vị trí bàn chân tính từ dưới lên.
   walkPolygon = mặt sàn đi được (đã chừa mép tường); obstacles = hộp cố định của phòng (tủ bếp, lò sưởi, gác lửng…). */
export const WALK = {
  explore: {
    poly: [[18, 27], [38, 38], [62, 49], [92, 31], [50, 5]],
    obstacles: [[66, 79, 43, 52], [18, 39, 30, 60]], // lò sưởi, gác lửng + lan can
  },
  living: { poly: [[24, 29], [50, 45], [77, 29], [50, 6]], obstacles: [] },
  study: { poly: [[24, 29], [50, 45], [77, 29], [50, 6]], obstacles: [] },
  kitchen: { poly: [[30, 27], [55, 42], [78, 30], [50, 6]], obstacles: [[22, 56, 28, 52]] }, // dãy tủ bếp & bồn rửa
  garden: { poly: [[11, 52], [48, 71], [89, 52], [50, 27]], obstacles: [] }, // cả sân trên tới sát hàng rào
};

/* Món đồ không cản đường: thảm (nằm sát sàn), đồ treo tường, đồ đặt trên bàn, thú cưng */
const NO_BLOCK = /(rug|spice_shelf|tea_tray|desk_lamp|globe|notebooks|watering_can|lantern_wall)/;
export const blocksWalk = (id, cat) => !(cat === "pets" || NO_BLOCK.test(id || ""));

/* Hộp chân của 1 món: rộng theo bề ngang ảnh, sâu ~30% bề ngang (hướng vào trong phòng) */
export const footprint = (x, y, w) => [x - w * 0.42, x + w * 0.42, y - 1, y + Math.max(3, w * 0.3)];

const inPoly = ([x, y], poly) => {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
};
const inBox = ([x, y], b) => x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3];
const nearestOnPoly = ([x, y], poly) => {
  let best = null, bd = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + t * dx, py = ay + t * dy, d = (px - x) ** 2 + (py - y) ** 2;
    if (d < bd) { bd = d; best = [px, py]; }
  }
  // đẩy nhẹ vào trong
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return [best[0] + (cx - best[0]) * 0.04, best[1] + (cy - best[1]) * 0.04];
};

/* Tính điểm đến hợp lệ: kẹp vào mặt sàn, không đứng trong vật cản, dừng trước vật cản nếu đường đi cắt qua */
export function resolveWalk(roomId, from, to, extra = []) {
  const cfg = WALK[roomId] || WALK.living;
  const boxes = [...cfg.obstacles, ...extra];
  const free = (p) => inPoly(p, cfg.poly) && !boxes.some((b) => inBox(p, b));
  let t = [to.x, to.y];
  if (!inPoly(t, cfg.poly)) t = nearestOnPoly(t, cfg.poly);
  const hit = boxes.find((b) => inBox(t, b));
  if (hit) {
    // ra mép gần nhất của hộp (ưu tiên đứng phía trước món đồ)
    const opts = [[t[0], hit[2] - 0.8], [hit[0] - 0.8, t[1]], [hit[1] + 0.8, t[1]], [t[0], hit[3] + 0.8]];
    opts.sort((a, b) => (a[0] - t[0]) ** 2 + (a[1] - t[1]) ** 2 - ((b[0] - t[0]) ** 2 + (b[1] - t[1]) ** 2));
    t = opts.find(free) || [from.x, from.y];
  }
  // đi thẳng; nếu bị chặn thì thử vòng qua 1 điểm rẽ, cuối cùng mới dừng trước vật cản
  const f = [from.x, from.y];
  if (!free(f)) return [{ x: t[0], y: t[1] }];
  const seg = (a, b) => {
    const steps = 40;
    let last = a;
    for (let i = 1; i <= steps; i++) {
      const q = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
      if (!free(q)) return { ok: false, last };
      last = q;
    }
    return { ok: true, last: b };
  };
  if (seg(f, t).ok) return [{ x: t[0], y: t[1] }];
  const vias = [[t[0], f[1]], [f[0], t[1]]];
  for (const b of boxes) vias.push([b[0] - 1.5, b[2] - 1.5], [b[1] + 1.5, b[2] - 1.5], [b[0] - 1.5, b[3] + 1.5], [b[1] + 1.5, b[3] + 1.5]);
  const good = vias.filter((v) => free(v) && seg(f, v).ok && seg(v, t).ok);
  if (good.length) {
    const len = (v) => Math.hypot(v[0] - f[0], v[1] - f[1]) + Math.hypot(t[0] - v[0], t[1] - v[1]);
    good.sort((a, b) => len(a) - len(b));
    return [{ x: good[0][0], y: good[0][1] }, { x: t[0], y: t[1] }];
  }
  const l = seg(f, t).last;
  return [{ x: l[0], y: l[1] }];
}
