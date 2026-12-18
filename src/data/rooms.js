/* Cấu hình chung cho 5 phòng của Ngôi nhà:
   ảnh nền, mặt nạ tô màu tường, giá mở phòng, 6 món nội thất riêng và bố cục mẫu (starterLayout).
   Toạ độ bố cục tính theo % của khung phòng 1700×995: x = giữa món đồ tính từ trái, y = đáy món đồ tính từ dưới lên.
   z = độ lệch lớp (dương = nằm trên, âm = nằm dưới), s = tỉ lệ, f = lật ngang. */

export const ROOM_DEFS = [
  { id: "living", vi: "Phòng Khách", en: "Living Room", price: 120, icon: "🛋️", bg: "/rooms/living.png", wallMask: "/rooms/living-wall-mask.png" },
  { id: "study", vi: "Phòng Học", en: "Study Room", price: 150, icon: "📚", bg: "/rooms/study.png", wallMask: "/rooms/study-wall-mask.png" },
  { id: "kitchen", vi: "Nhà Bếp", en: "Kitchen", price: 200, icon: "🍳", bg: "/rooms/kitchen.png", wallMask: "/rooms/kitchen-wall-mask.png" },
  { id: "explore", vi: "Phòng Thám Hiểm", en: "Explorer Room", price: 0, icon: "🧭", bg: "/room-bg.png", wallMask: "/room-wall-mask.png" },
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
