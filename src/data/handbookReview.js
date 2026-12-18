/* Sổ tay – mục "Ôn tập Unit trước". Cấu trúc động: Sổ tay của Unit N tự hiện ôn tập Unit (N-1) nếu có dữ liệu. */
export const PREV_UNIT = { 5: 4, 4: 3 };
export const UNIT_TITLES = {
  3: { en: "My Friends", vi: "Bạn bè của em" },
  4: { en: "My Neighbourhood", vi: "Khu phố của em" },
  5: { en: "Natural Wonders of Viet Nam", vi: "Kỳ quan thiên nhiên Việt Nam" },
};
export const UNIT_REVIEW = {
  4: {
    vocab: [
      { word: "square", vi: "quảng trường", ex: "People meet in the square." },
      { word: "cathedral", vi: "nhà thờ lớn", ex: "The cathedral is very old." },
      { word: "art gallery", vi: "phòng tranh", ex: "There is an art gallery near my house." },
      { word: "railway station", vi: "nhà ga", ex: "The railway station is busy." },
      { word: "temple", vi: "đền, chùa", ex: "We visit the temple at Tet." },
      { word: "market", vi: "chợ", ex: "My mum goes to the market every morning." },
      { word: "noisy / quiet", vi: "ồn ào / yên tĩnh", ex: "My street is quiet." },
      { word: "crowded", vi: "đông đúc", ex: "The market is crowded." },
      { word: "modern / historic", vi: "hiện đại / cổ kính", ex: "Hoi An is a historic town." },
      { word: "convenient", vi: "tiện lợi", ex: "Living here is convenient." },
    ],
    grammar: [
      {
        title: { en: "Comparative adjectives", vi: "So sánh hơn của tính từ" },
        rules: [
          { en: "Short adjective + -er + than: quiet → quieter than", vi: "Tính từ ngắn + -er + than: quiet → quieter than" },
          { en: "more + long adjective + than: more modern than", vi: "more + tính từ dài + than: more modern than" },
          { en: "Irregular: good → better, bad → worse", vi: "Bất quy tắc: good → better, bad → worse" },
        ],
        ex: "My village is quieter than the city.",
      },
      {
        title: { en: "Asking for and giving directions", vi: "Hỏi và chỉ đường" },
        rules: [
          { en: "Excuse me, where is the …? / How can I get to the …?", vi: "Excuse me, where is the …? / How can I get to the …? (Xin lỗi, … ở đâu?)" },
          { en: "Go straight. Turn left / right. It's on your left.", vi: "Go straight (đi thẳng). Turn left / right (rẽ trái / phải). It's on your left (ở bên trái bạn)." },
          { en: "It's next to / opposite / between … and …", vi: "It's next to (bên cạnh) / opposite (đối diện) / between … and … (ở giữa)." },
        ],
        ex: "Go straight and turn left. The art gallery is opposite the park.",
      },
    ],
  },
};
