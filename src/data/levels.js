/* Unit 5 – 6 Level trên Bản đồ khu vực (ảnh nền ngang 16:9: public/scenes/unit5_region_map.png).
   Toạ độ địa điểm tính theo % ảnh (x từ trái, y từ trên). Đường mòn chữ S nối theo thứ tự TRAIL. */
export const REGION_MAP_IMG = "/scenes/unit5_region_map.png";
export const REGION_PLACES = {
  station: { x: 13, y: 79 },
  square: { x: 28, y: 76 },
  cathedral: { x: 15, y: 44 },
  gallery: { x: 30, y: 41 },
  bridge: { x: 41, y: 65 },
  trail: { x: 52, y: 55 },
  campsite: { x: 67, y: 82 },
  cave: { x: 89, y: 77 },
  muine: { x: 86, y: 45 },
  bangioc: { x: 59, y: 34 },
  fansipan: { x: 41, y: 15 },
  halong: { x: 80, y: 21 },
};
export const REGION_TRAIL = ["station", "square", "cathedral", "gallery", "bridge", "trail", "campsite", "cave", "muine", "bangioc", "fansipan", "halong"];
export const LEVELS = [
  { n: 1, teacher: "susu", places: ["station", "square"], vi: "Khởi động phát âm /t/, /d/ và ôn từ Unit 4", en: "Warm up /t/ and /d/ and review Unit 4 words", mins: 5, qs: 8 },
  { n: 2, teacher: "bobo", places: ["cathedral", "gallery"], vi: "Từ vựng kỳ quan và đồ du lịch", en: "Wonder words and travel items", mins: 6, qs: 10 },
  { n: 3, teacher: "bobo", places: ["bridge", "trail"], vi: "Ghép câu must / mustn't và so sánh", en: "Build must / mustn't and comparison sentences", mins: 6, qs: 8 },
  { n: 4, teacher: "bobo", places: ["campsite"], vi: "Hội thoại rủ bạn chuẩn bị đồ cắm trại", en: "Chat to plan what to pack for camping", mins: 5, qs: 6 },
  { n: 5, teacher: "khanh", places: ["fansipan", "bangioc", "muine", "cave"], vi: "Mô tả và gợi ý du lịch các kỳ quan thiên nhiên", en: "Describe natural wonders and suggest trips", mins: 7, qs: 6 },
  { n: 6, teacher: "khanh", places: ["halong"], vi: "Thử thách Boss: nói trọn một đoạn ngắn", en: "Boss challenge: give a short talk", mins: 3, qs: 1 },
];
export const LEVEL_OF_PLACE = Object.fromEntries(LEVELS.flatMap((l) => l.places.map((p) => [p, l.n])));
