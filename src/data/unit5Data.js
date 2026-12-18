/* ============================================================================
   WonderHome – Speak & Build
   UNIT 5: NATURAL WONDERS OF VIET NAM (Tiếng Anh 6 – Global Success)
   Dữ liệu đầy đủ cho 6 vòng chơi trong Phòng Thám Hiểm.
   Quy ước:
   - Trong trường "marked", phần nằm trong [ ] là âm cần chú ý (tô màu).
   - "explanation": giải thích tiếng Việt rõ bản chất ngữ pháp / từ vựng (hiện ở bảng "Xem lại nhé!").
   - "pronunciationTip": mẹo khẩu hình / âm cuối riêng cho từ hoặc câu (dùng khi chấm phát âm).
   - "stops": các trạm dừng trên Bản đồ phiêu lưu; "count" = số câu hỏi giải tại trạm đó.
   ============================================================================ */

export const UNIT5_META = {
  unit: 5,
  title: "Natural Wonders of Viet Nam",
  titleVi: "Kỳ quan thiên nhiên Việt Nam",
  room: "Phòng Thám Hiểm",
  passStars: 2, // cần >= 2 sao để mở khóa vật phẩm tiếp theo
};

/* Ảnh nhân vật cô giáo (public/items) */
export const TEACHERS = {
  // Ảnh đã đối chiếu theo bảng tên trên áo: "Cô Su Su" (áo len vàng, tết tóc), "Cô Bo Bo" (áo polo cam, kính tròn),
  // "Cô Khanh Khanh" (cầm micro – hướng dẫn viên; bản nhà thám hiểm đội mũ cầm bản đồ dùng ở Boss).
  susu: {
    id: "susu",
    name: "Cô Susu",
    nameEn: "Ms Susu",
    role: "Chào mừng · Hướng dẫn · Level 1 · Hộp giọng nói",
    roleEn: "Welcome, guide, Level 1 & Voice box",
    img: "/teachers/susu.png",
    color: "#E86A92",
    soft: "#FDE4EC",
  },
  bobo: {
    id: "bobo",
    name: "Cô Bobo",
    nameEn: "Ms Bobo",
    role: "Level 2–4 · Sổ tay",
    roleEn: "Levels 2–4 & Handbook",
    img: "/teachers/bobo.png",
    color: "#4F7CC9",
    soft: "#E3ECFA",
  },
  khanh: {
    id: "khanh",
    name: "Cô Khanh Khanh",
    nameEn: "Ms Khanh Khanh",
    role: "Level 5–6 (Boss) · Tổng kết ngày",
    roleEn: "Levels 5–6 (Boss) & End of day",
    img: "/teachers/khanhkhanh_mic.png",
    img2: "/teachers/khanhkhanh.png",
    color: "#E08A2E",
    soft: "#FCEBD5",
  },
};

/* Cô phụ trách theo kỹ năng: pron → Susu, vocab/grammar → Bobo, comm → Khanh Khanh */
export const SKILL_TEACHER = { pron: "susu", vocab: "bobo", grammar: "bobo", comm: "khanh" };
export const SKILLS = {
  pron: { vi: "Phát âm /t/ & /d/", en: "Pronunciation /t/ & /d/" },
  vocab: { vi: "Từ vựng", en: "Vocabulary" },
  grammar: { vi: "Ngữ pháp", en: "Grammar" },
  comm: { vi: "Hội thoại / Thuyết minh", en: "Conversation / Tour talk" },
};

/* ============================================================================
   MẸO ÂM CUỐI dùng chung khi chấm phát âm
   ============================================================================ */
export const FINAL_SOUND_TIPS = {
  t: "đặt đầu lưỡi chạm lợi trên (ngay sau răng cửa) rồi bật nhẹ hơi ra, cổ họng KHÔNG rung",
  d: "đặt đầu lưỡi chạm lợi trên rồi bật hơi thật nhẹ, cổ họng RUNG nhẹ",
  s: "khép hờ hai hàm răng, đầu lưỡi gần lợi trên rồi thổi hơi “xì” nhẹ /s/ như tiếng rắn",
  z: "giữ khẩu hình như /s/ nhưng cho cổ họng rung – nghe như tiếng ong “zzz”",
  k: "nâng cuống lưỡi chạm vòm mềm phía sau rồi bật hơi /k/ dứt khoát",
};

/* ============================================================================
   MÀN 0 – ÔN TẬP UNIT 4 (My neighbourhood) trên con phố trước khi vào Unit 5
   ============================================================================ */
export const unit4Warmup = [
  {
    stop: "square",
    q: "People meet, sit and feed the pigeons in the big open space in the centre of the town. It's a _______.",
    qVi: "Mọi người gặp nhau, ngồi chơi, cho chim bồ câu ăn ở khoảng đất rộng giữa thị trấn.",
    options: ["square", "railway station", "cathedral"],
    answer: "square",
    sentence: "People meet and sit in the square.",
    explanation: "Từ khóa “big open space in the centre of the town” (khoảng đất rộng ở trung tâm) → square (quảng trường).",
    pronunciationTip: "square /skweə(r)/: bật /sk/ liền nhau rồi tròn môi /w/; cuối câu “square” kéo dài nhẹ, không thêm âm “ờ” thừa.",
  },
  {
    stop: "gallery",
    q: "You can see a lot of paintings and art in an _______.",
    qVi: "Bạn có thể xem nhiều bức tranh và tác phẩm nghệ thuật ở đây.",
    options: ["art gallery", "square", "railway station"],
    answer: "art gallery",
    sentence: "You can see a lot of paintings and art in an art gallery.",
    explanation: "Từ khóa “paintings and art” (tranh và nghệ thuật) → art gallery (phòng tranh). Trước “art” bắt đầu bằng nguyên âm nên dùng “an”.",
    pronunciationTip: "art gallery /ɑːt ˈɡæləri/: bật rõ âm cuối /t/ của “art”, nhấn GAL-lery; nối “an art” thành “a-nart”.",
  },
  {
    stop: "cathedral",
    q: "A _______ is a big and very old church.",
    qVi: "Đây là một nhà thờ lớn và rất cổ.",
    options: ["cathedral", "art gallery", "square"],
    answer: "cathedral",
    sentence: "A cathedral is a big and very old church.",
    explanation: "Từ khóa “big … old church” (nhà thờ lớn, cổ) → cathedral (nhà thờ lớn / thánh đường).",
    pronunciationTip: "cathedral /kəˈθiːdrəl/: nhấn âm thứ hai -THE-, âm /θ/ đặt đầu lưỡi giữa hai răng rồi thổi hơi; “church” kết thúc bằng /tʃ/.",
  },
  {
    stop: "station",
    q: "We go to the _______ to catch a train to Ha Long.",
    qVi: "Chúng mình đến đây để bắt tàu hỏa đi Hạ Long.",
    options: ["railway station", "cathedral", "art gallery"],
    answer: "railway station",
    sentence: "We go to the railway station to catch a train.",
    explanation: "Từ khóa “catch a train” (bắt tàu hỏa) → railway station (nhà ga xe lửa).",
    pronunciationTip: "railway station /ˈreɪlweɪ ˈsteɪʃn/: nhấn RAIL- và STA-; “train” bắt đầu bằng cụm /tr/ – bật /t/ rồi cuộn lưỡi /r/ ngay.",
  },
];

/* ============================================================================
   CÁC TRẠM DỪNG TRÊN BẢN ĐỒ PHIÊU LƯU (loại cảnh quyết định hình vẽ)
   type: square | gallery | cathedral | station | bridge | desert | waterfall | mountain | cave | bay | camp | snow
   ============================================================================ */
export const LANDMARKS = {
  square: { name: "Square", vi: "Quảng trường", zone: "street" },
  gallery: { name: "Art Gallery", vi: "Phòng tranh", zone: "street" },
  cathedral: { name: "Cathedral", vi: "Nhà thờ lớn", zone: "street" },
  station: { name: "Railway Station", vi: "Nhà ga", zone: "street" },
  bridge: { name: "Wooden Bridge", vi: "Cầu gỗ treo", zone: "forest" },
  desert: { name: "Mui Ne Sand Dunes", vi: "Đồi cát Mũi Né", zone: "desert" },
  waterfall: { name: "Ban Gioc Waterfall", vi: "Thác Bản Giốc", zone: "forest" },
  mountain: { name: "Fansipan", vi: "Đỉnh Phan Xi Păng", zone: "forest" },
  cave: { name: "Son Doong Cave", vi: "Hang Sơn Đoòng", zone: "forest" },
  bay: { name: "Ha Long Bay", vi: "Vịnh Hạ Long", zone: "sea" },
  camp: { name: "Camping Site", vi: "Khu cắm trại", zone: "desert" },
  snow: { name: "The Himalayas", vi: "Dãy Himalayas", zone: "forest" },
};

/* ============================================================================
   ROUND 1 – Vật phẩm số 1: GIƯỜNG NGỦ – Pronunciation /t/ & /d/
   ============================================================================ */
export const round1 = {
  id: 1,
  key: "round1",
  item: "Giường ngủ",
  sticker: "/items/bed_wooden.png",
  title: "Pronunciation: /t/ & /d/",
  titleVi: "Phát âm: /t/ và /d/",
  teacher: "susu",
  level: "Level 1: Sound Lab",
  levelVi: "Level 1: Phòng thí nghiệm âm",
  itemEn: "Bed",
  missionEn: {
    intro: "Your adventure begins! Walk along the familiar Unit 4 street, cross the wooden bridge and enter the Wonders Trail. Every stop is a pronunciation challenge.",
    rules: ["Quickly review 4 places from Unit 4 on the street.", "Listen to each word and put it in the /t/ column (no voice) or the /d/ column (voiced).", "Tap 🎤 and read 4 textbook sentences aloud – red words need another try."],
  },
  mission: {
    intro:
      "Chuyến thám hiểm bắt đầu! Bạn đi qua con phố quen thuộc của Unit 4, băng qua cây cầu gỗ rồi tiến vào con đường mòn kỳ quan. Mỗi trạm dừng là một thử thách phát âm.",
    rules: [
      "Ôn nhanh 4 địa điểm Unit 4 trên con phố.",
      "Nghe từng từ rồi xếp vào cột /t/ (cổ không rung) hoặc /d/ (cổ rung).",
      "Bấm 🎤 đọc to 4 câu SGK – từ đỏ là từ cần đọc lại.",
    ],
  },
  stops: [
    { type: "square", count: 1 },
    { type: "gallery", count: 1 },
    { type: "cathedral", count: 1 },
    { type: "station", count: 1 },
    { type: "bridge", count: 4 },
    { type: "desert", count: 4 },
    { type: "waterfall", count: 4 },
    { type: "mountain", count: 4 },
    { type: "bay", count: 4 },
  ],
  theory: {
    heading: "Thẻ lý thuyết nhanh của Cô Susu",
    intro:
      "Hai âm /t/ và /d/ có CÙNG một khẩu hình: đầu lưỡi chạm vào phần lợi ngay sau răng cửa hàng trên, chặn luồng hơi rồi bật mạnh ra. Điểm khác nhau duy nhất nằm ở dây thanh quản!",
    sounds: [
      {
        symbol: "/t/",
        type: "Âm VÔ THANH (voiceless)",
        mouth: [
          "Đầu lưỡi chạm vào lợi trên, ngay sau răng cửa.",
          "Giữ hơi lại một chút rồi bật mạnh luồng hơi ra ngoài.",
          "Dây thanh quản KHÔNG rung – đặt tay lên cổ sẽ không thấy rung.",
          "Đặt tờ giấy trước miệng: tờ giấy sẽ lay động vì hơi bật mạnh.",
        ],
        tip: "Giống tiếng 'th' nhẹ trong tiếng Việt nhưng bật hơi mạnh hơn, KHÔNG phải 't' tiếng Việt.",
        examples: ["tent", "boat", "forest"],
      },
      {
        symbol: "/d/",
        type: "Âm HỮU THANH (voiced)",
        mouth: [
          "Đầu lưỡi cũng chạm vào lợi trên, ngay sau răng cửa.",
          "Bật hơi ra nhẹ hơn âm /t/.",
          "Dây thanh quản RUNG – đặt tay lên cổ sẽ cảm thấy rung nhẹ.",
          "Âm /d/ ở cuối từ (sand, cold, wind) phải đọc rõ, không được nuốt mất.",
        ],
        tip: "Không đọc thành 'đ' tiếng Việt (lưỡi đặt cao hơn, ở lợi chứ không ở răng).",
        examples: ["sand", "red", "island"],
      },
    ],
    remember: "Mẹo nhớ: Tay đặt lên cổ – RUNG là /d/, KHÔNG RUNG là /t/. Nhớ đọc rõ âm cuối nhé!",
  },
  words: [
    {
      word: "mountain", marked: "moun[t]ain", ipa: "/ˈmaʊntən/", sound: "t", vi: "núi",
      explanation: "Chữ “t” trong moun-T-ain đọc là /t/ (vô thanh) – cổ không rung.",
      pronunciationTip: "Nhấn âm đầu MOUN-; /t/ ở giữa bật rất nhẹ rồi chuyển ngay sang /ən/.",
    },
    {
      word: "waterfall", marked: "wa[t]erfall", ipa: "/ˈwɔːtəfɔːl/", sound: "t", vi: "thác nước",
      explanation: "Chữ “t” trong wa-T-erfall đọc là /t/ – bật hơi, không rung cổ.",
      pronunciationTip: "Nhấn WA-; tròn môi /ɔː/ hai lần (WA-ter-FALL), cuối từ cong lưỡi nhẹ /l/.",
    },
    {
      word: "desert", marked: "deser[t]", ipa: "/ˈdezət/", sound: "t", vi: "sa mạc",
      explanation: "Âm cuối của desert là /t/ – đây là âm cần chú ý (âm đầu /d/ chỉ là âm phụ).",
      pronunciationTip: "Nhấn DE-; chữ “s” đọc /z/; kết thúc bằng /t/ bật nhẹ – đừng nuốt mất âm cuối.",
    },
    {
      word: "plaster", marked: "plas[t]er", ipa: "/ˈplɑːstə(r)/", sound: "t", vi: "băng dán cá nhân",
      explanation: "Cụm “st” trong plas-T-er: âm /t/ đứng sau /s/ nên vô thanh, bật nhẹ.",
      pronunciationTip: "Nhấn PLAS-; giữ cụm /st/ liền nhau, không chèn “ơ” giữa /s/ và /t/.",
    },
    {
      word: "boat", marked: "boa[t]", ipa: "/bəʊt/", sound: "t", vi: "con thuyền",
      explanation: "Âm cuối của boat là /t/ – nếu bỏ âm này sẽ nghe thành “bow”.",
      pronunciationTip: "Nguyên âm đôi /əʊ/ trượt từ “ơ” sang “u”, rồi chặn lưỡi ở lợi trên bật nhẹ /t/.",
    },
    {
      word: "forest", marked: "fores[t]", ipa: "/ˈfɒrɪst/", sound: "t", vi: "khu rừng",
      explanation: "Âm cuối của forest là cụm /st/ – kết thúc bằng /t/ vô thanh.",
      pronunciationTip: "Nhấn FO-; cuối từ đọc rõ /s/ rồi /t/ liền nhau: fo-rist.",
    },
    {
      word: "tent", marked: "[t]en[t]", ipa: "/tent/", sound: "t", vi: "cái lều",
      explanation: "tent có HAI âm /t/ – ở đầu và ở cuối từ.",
      pronunciationTip: "Bật mạnh /t/ đầu, rồi đọc rõ /t/ cuối – nếu thiếu âm cuối sẽ nghe thành “ten”.",
    },
    {
      word: "torch", marked: "[t]orch", ipa: "/tɔːtʃ/", sound: "t", vi: "đèn pin",
      explanation: "Âm đầu của torch là /t/ bật hơi mạnh.",
      pronunciationTip: "Bật /t/ đầu, tròn môi /ɔː/, kết thúc bằng /tʃ/ như “ch” bật hơi.",
    },
    {
      word: "island", marked: "islan[d]", ipa: "/ˈaɪlənd/", sound: "d", vi: "hòn đảo",
      explanation: "Âm cuối của island là /d/ (hữu thanh). Chú ý: chữ “s” trong island là âm câm!",
      pronunciationTip: "Đọc /ˈaɪ-lənd/ – KHÔNG đọc chữ “s”; nhấn AI-, kết thúc /nd/ cổ rung nhẹ.",
    },
    {
      word: "wonder", marked: "won[d]er", ipa: "/ˈwʌndə(r)/", sound: "d", vi: "kỳ quan",
      explanation: "Chữ “d” trong won-D-er đọc /d/ – cổ họng rung.",
      pronunciationTip: "Nhấn WON-; “o” đọc /ʌ/ như “ă”, nối /n/ sang /d/ êm: WUN-dơ.",
    },
    {
      word: "sand", marked: "san[d]", ipa: "/sænd/", sound: "d", vi: "cát",
      explanation: "Âm cuối của sand là /d/ – nếu thiếu sẽ nghe thành “san”.",
      pronunciationTip: "Mở miệng rộng /æ/ (giữa a và e), kết thúc /nd/: lưỡi chạm lợi, cổ rung.",
    },
    {
      word: "landscape", marked: "lan[d]scape", ipa: "/ˈlændskeɪp/", sound: "d", vi: "phong cảnh",
      explanation: "Chữ “d” trong lan-D-scape đọc /d/ hữu thanh (nằm giữa từ).",
      pronunciationTip: "Nhấn LAND-; giữ cụm /nd/ rồi chuyển nhanh sang /sk/, kết thúc /p/ mím môi bật nhẹ.",
    },
    {
      word: "countryside", marked: "countrysi[d]e", ipa: "/ˈkʌntrisaɪd/", sound: "d", vi: "vùng nông thôn",
      explanation: "Âm cần chú ý là /d/ ở cuối (si-DE, chữ “e” câm).",
      pronunciationTip: "Nhấn COUN-; cuối từ /saɪd/ phải chặn lưỡi đọc rõ /d/, cổ rung.",
    },
    {
      word: "red", marked: "re[d]", ipa: "/red/", sound: "d", vi: "màu đỏ",
      explanation: "Âm cuối của red là /d/ – cổ rung, bật hơi nhẹ.",
      pronunciationTip: "Cuộn lưỡi /r/ (không chạm vòm), mở /e/, kết thúc /d/ rõ ràng.",
    },
    {
      word: "cold", marked: "col[d]", ipa: "/kəʊld/", sound: "d", vi: "lạnh",
      explanation: "Âm cuối của cold là /d/ (sau /l/) – nếu thiếu sẽ nghe thành “coal”.",
      pronunciationTip: "Trượt /əʊ/, cong lưỡi /l/ rồi chạm lợi bật nhẹ /d/.",
    },
    {
      word: "wind", marked: "win[d]", ipa: "/wɪnd/", sound: "d", vi: "gió",
      explanation: "Âm cuối của wind là /d/ hữu thanh.",
      pronunciationTip: "Tròn môi /w/, nguyên âm ngắn /ɪ/, kết thúc /nd/ cổ rung.",
    },
  ],
  sentences: [
    {
      text: "Where's my hat? – Oh, it's on your head.",
      speak: "Where's my hat? Oh, it's on your head.",
      marked: "Where's my ha[t]? – Oh, i[t]'s on your hea[d].",
      vi: "Mũ của tớ đâu rồi? – Ồ, nó ở trên đầu cậu đó.",
      tip: "Lên giọng nhẹ ở câu hỏi, xuống giọng ở câu trả lời. Phân biệt rõ hat /t/ – head /d/.",
      pronunciationTip: "Phân biệt cặp hat /t/ (không rung) – head /d/ (rung); “it's” đọc /ɪts/ gọn.",
    },
    {
      text: "Where do they stay on their holiday?",
      speak: "Where do they stay on their holiday?",
      marked: "Where [d]o they s[t]ay on their holi[d]ay?",
      vi: "Họ ở đâu trong kỳ nghỉ của họ?",
      tip: "Câu hỏi Wh- xuống giọng ở cuối câu.",
      pronunciationTip: "“do” bắt đầu /d/ rung; “stay” giữ cụm /st/ liền; nhấn HOL- trong holiday và xuống giọng cuối câu.",
    },
    {
      text: "I need some plasters and a tent for the desert.",
      speak: "I need some plasters and a tent for the desert.",
      marked: "I nee[d] some plas[t]ers an[d] a [t]en[t] for the [d]eser[t].",
      vi: "Tớ cần vài miếng băng dán và một cái lều để đi sa mạc.",
      tip: "Đọc rõ âm cuối của need, and, tent, desert.",
      pronunciationTip: "Giữ âm cuối: need /d/, plasters /z/, tent /t/, desert /t/ – đừng nuốt âm cuối nào.",
    },
    {
      text: "Ha Long Bay is a famous natural wonder in Viet Nam.",
      speak: "Ha Long Bay is a famous natural wonder in Viet Nam.",
      marked: "Ha Long Bay is a famous na[t]ural won[d]er in Vie[t] Nam.",
      vi: "Vịnh Hạ Long là một kỳ quan thiên nhiên nổi tiếng ở Việt Nam.",
      tip: "Nhấn vào FAmous, NAtural, WONder.",
      pronunciationTip: "Nhấn FA-mous, NA-tural, WON-der; “natural” đọc /ˈnætʃrəl/ (t đọc như “ch”).",
    },
  ],
};

/* ============================================================================
   ROUND 2 – Vật phẩm số 2: ĐÈN LỒNG HỘI AN – Vocabulary Power
   ============================================================================ */
export const round2 = {
  id: 2,
  key: "round2",
  item: "Đèn lồng Hội An",
  sticker: "/items/hoian_lantern.png",
  title: "Vocabulary Power",
  titleVi: "Sức mạnh từ vựng",
  teacher: "bobo",
  level: "Level 2: Word Power",
  levelVi: "Level 2: Sức mạnh từ vựng",
  intro:
    "Lật từng thẻ để nghe phát âm, xem nghĩa và câu mô tả. Sau đó giải 6 câu đố để thắp sáng chiếc đèn lồng Hội An nhé!",
  itemEn: "Hoi An Lantern",
  missionEn: {
    intro: "The Hoi An lantern only lights up when an explorer names the wonders and travel items correctly. Walk past the sand dunes, the waterfall and the bay to solve the riddles!",
    rules: ["Listen to the English riddle and choose one word.", "Check the “Your answer / Correct answer” board and the explanation.", "Say the full answer sentence aloud to earn stars."],
  },
  mission: {
    intro:
      "Chiếc đèn lồng Hội An chỉ sáng lên khi nhà thám hiểm gọi đúng tên các kỳ quan và đồ dùng du lịch. Bạn hãy đi qua đồi cát, thác nước và vịnh biển để giải 6 câu đố!",
    rules: [
      "Nghe câu đố tiếng Anh, chọn đúng 1 từ.",
      "Xem bảng “Em chọn / Đáp án đúng” và lời giải thích.",
      "Đọc to câu trả lời hoàn chỉnh để nhận sao.",
    ],
  },
  stops: [
    { type: "mountain", count: 2 },
    { type: "desert", count: 2 },
    { type: "bay", count: 2 },
  ],
  wonders: [
    {
      word: "Ha Long Bay", ipa: "/ˌhɑː ˈlɒŋ ˈbeɪ/", vi: "Vịnh Hạ Long", place: "Quảng Ninh", emoji: "🏝️",
      def: "a bay in the north of Viet Nam with thousands of limestone islands",
      desc: "Ha Long Bay has thousands of limestone islands and many beautiful caves.",
      descVi: "Vịnh Hạ Long có hàng nghìn đảo đá vôi và nhiều hang động đẹp.",
      pronunciationTip: "Nhấn đều HA LONG BAY; “Bay” là nguyên âm đôi /eɪ/ trượt từ “e” sang “i”.",
    },
    {
      word: "Mui Ne", ipa: "/ˌmuːi ˈneɪ/", vi: "Mũi Né", place: "Phan Thiết", emoji: "🏜️",
      def: "a coastal place famous for its red and white sand dunes",
      desc: "Mui Ne is famous for its red sand dunes and long sunny beaches.",
      descVi: "Mũi Né nổi tiếng với những đồi cát đỏ và bãi biển dài đầy nắng.",
      pronunciationTip: "Đọc /muːi neɪ/; trong câu mô tả nhớ đọc rõ /d/ cuối của red và sand.",
    },
    {
      word: "Son Doong Cave", ipa: "/ˌsɒn ˈduːŋ keɪv/", vi: "Hang Sơn Đoòng", place: "Phong Nha – Kẻ Bàng", emoji: "🕳️",
      def: "the largest cave in the world, with a forest and a river inside",
      desc: "Son Doong Cave is the largest cave in the world. It has its own forest and river inside.",
      descVi: "Hang Sơn Đoòng là hang động lớn nhất thế giới, bên trong có cả rừng và sông riêng.",
      pronunciationTip: "“cave” /keɪv/ kết thúc bằng /v/: răng trên chạm môi dưới, cổ rung.",
    },
    {
      word: "Fansipan", ipa: "/ˈfænsɪpæn/", vi: "Đỉnh Phan Xi Păng", place: "Lào Cai", emoji: "🏔️",
      def: "the highest mountain in Viet Nam, often called the Roof of Indochina",
      desc: "Fansipan is the highest mountain in Viet Nam. It is very cold at the top.",
      descVi: "Fansipan là ngọn núi cao nhất Việt Nam. Trên đỉnh trời rất lạnh.",
      pronunciationTip: "Nhấn FAN-si-pan; âm /f/ đặt răng trên chạm nhẹ môi dưới rồi thổi hơi, cuối từ /n/ đọc rõ.",
    },
    {
      word: "Phu Quoc Island", ipa: "/ˌfuː ˈkwɒk ˈaɪlənd/", vi: "Đảo Phú Quốc", place: "Biển Tây Nam", emoji: "🏖️",
      def: "the biggest island in Viet Nam, with white sand and clear blue water",
      desc: "Phu Quoc Island has white sand beaches and clear blue water.",
      descVi: "Đảo Phú Quốc có bãi biển cát trắng và nước biển trong xanh.",
      pronunciationTip: "“island” không đọc chữ “s”: /ˈaɪlənd/, kết thúc /d/ rung nhẹ.",
    },
    {
      word: "Ban Gioc Waterfall", ipa: "/ˌbæn ˈʒɒk ˈwɔːtəfɔːl/", vi: "Thác Bản Giốc", place: "Cao Bằng", emoji: "💧",
      def: "a very big waterfall on the border of Viet Nam and China",
      desc: "Ban Gioc Waterfall is a big and beautiful waterfall in Cao Bang.",
      descVi: "Thác Bản Giốc là một thác nước lớn và đẹp ở Cao Bằng.",
      pronunciationTip: "Nhấn WA- trong waterfall, “t” bật nhẹ /t/; “big” kết thúc /ɡ/ rung.",
    },
    {
      word: "Ganh Da Dia", ipa: "/ˌɡæn ˌdɑː ˈdiːə/", vi: "Gành Đá Đĩa", place: "Phú Yên", emoji: "🪨",
      def: "a coast with thousands of black rock columns shaped like plates",
      desc: "Ganh Da Dia has thousands of black rock columns next to the sea.",
      descVi: "Gành Đá Đĩa có hàng nghìn cột đá đen xếp sát nhau bên bờ biển.",
      pronunciationTip: "“columns” /ˈkɒləmz/ kết thúc /z/ – cổ họng rung; “next” giữ cụm /kst/.",
    },
    {
      word: "Cat Ba Island", ipa: "/ˌkæt ˈbɑː ˈaɪlənd/", vi: "Đảo Cát Bà", place: "Hải Phòng", emoji: "🌳",
      def: "a big island near Ha Long Bay with a national park and forests",
      desc: "Cat Ba Island has a national park with green forests and quiet beaches.",
      descVi: "Đảo Cát Bà có vườn quốc gia với rừng xanh và những bãi biển yên tĩnh.",
      pronunciationTip: "“forests” kết thúc cụm /sts/ – đọc chậm từng âm rồi nối dần.",
    },
  ],
  travelItems: [
    {
      word: "backpack", ipa: "/ˈbækpæk/", vi: "ba lô", emoji: "🎒",
      def: "a bag that you carry on your back",
      desc: "A backpack is a bag that you carry on your back.",
      descVi: "Ba lô là cái túi mà bạn đeo trên lưng.",
      pronunciationTip: "Nhấn BACK-; hai âm /k/ cuối mỗi phần đều bật dứt khoát.",
    },
    {
      word: "compass", ipa: "/ˈkʌmpəs/", vi: "la bàn", emoji: "🧭",
      def: "a tool that shows you north, south, east and west",
      desc: "A compass helps you find the right direction.",
      descVi: "La bàn giúp bạn tìm đúng phương hướng.",
      pronunciationTip: "Nhấn COM- (đọc /kʌm/ như “căm”), kết thúc /s/ thổi hơi nhẹ.",
    },
    {
      word: "plaster", ipa: "/ˈplɑːstə(r)/", vi: "băng dán cá nhân", emoji: "🩹",
      def: "a small piece of material that you stick on a cut",
      desc: "You put a plaster on a small cut.",
      descVi: "Bạn dán băng cá nhân lên vết đứt tay nhỏ.",
      pronunciationTip: "Giữ cụm /pl/ và /st/ liền mạch; “cut” kết thúc /t/ bật nhẹ.",
    },
    {
      word: "sleeping bag", ipa: "/ˈsliːpɪŋ bæɡ/", vi: "túi ngủ", emoji: "🛌",
      def: "a warm bag that you sleep in when you go camping",
      desc: "You sleep in a sleeping bag when you go camping.",
      descVi: "Bạn ngủ trong túi ngủ khi đi cắm trại.",
      pronunciationTip: "Nhấn SLEE-; /iː/ kéo dài; “bag” kết thúc /ɡ/ rung, không đọc thành “back”.",
    },
    {
      word: "suncream", ipa: "/ˈsʌnkriːm/", vi: "kem chống nắng", emoji: "🧴",
      def: "a cream that protects your skin from the sun",
      desc: "You put suncream on your skin to protect it from the sun.",
      descVi: "Bạn bôi kem chống nắng lên da để bảo vệ da khỏi ánh nắng.",
      pronunciationTip: "Nhấn SUN-; /kr/ liền nhau, kết thúc /m/ mím môi.",
    },
    {
      word: "scissors", ipa: "/ˈsɪzəz/", vi: "cái kéo", emoji: "✂️",
      def: "a tool with two blades for cutting paper or rope",
      desc: "You use scissors to cut paper or rope.",
      descVi: "Bạn dùng kéo để cắt giấy hoặc dây thừng.",
      pronunciationTip: "Chữ “ss” đọc /z/ và cuối từ cũng là /z/ – cổ họng rung cả hai lần.",
    },
    {
      word: "torch", ipa: "/tɔːtʃ/", vi: "đèn pin", emoji: "🔦",
      def: "a small electric light that you can carry",
      desc: "You use a torch to see in the dark.",
      descVi: "Bạn dùng đèn pin để nhìn trong bóng tối.",
      pronunciationTip: "Bật /t/ đầu, tròn môi /ɔː/, kết thúc /tʃ/; “dark” kết thúc /k/.",
    },
    {
      word: "walking boots", ipa: "/ˈwɔːkɪŋ buːts/", vi: "giày đi bộ đường dài", emoji: "🥾",
      def: "strong shoes for walking or climbing in the mountains",
      desc: "You wear walking boots when you climb mountains.",
      descVi: "Bạn mang giày đi bộ đường dài khi leo núi.",
      pronunciationTip: "Chữ “l” trong walking câm; “boots” kết thúc cụm /ts/ – bật /t/ rồi xì /s/.",
    },
  ],
  riddles: [
    {
      clue: "It is the highest mountain in Viet Nam. It is very cold at the top.",
      clueVi: "Đây là ngọn núi cao nhất Việt Nam, trên đỉnh rất lạnh.",
      options: ["Fansipan", "Mui Ne", "Cat Ba Island", "Ganh Da Dia"],
      answer: "Fansipan",
      say: "Fansipan is the highest mountain in Viet Nam.",
      explanation: "Từ khóa “the highest mountain” (ngọn núi cao nhất) → Fansipan. Mui Ne là đồi cát, Cat Ba là đảo, Ganh Da Dia là bờ đá.",
      pronunciationTip: "Nhấn FAN-; “highest” kết thúc cụm /st/, “mountain” nhấn MOUN-.",
    },
    {
      clue: "You use it to see in the dark when you explore a cave.",
      clueVi: "Bạn dùng nó để nhìn trong bóng tối khi khám phá hang động.",
      options: ["compass", "torch", "scissors", "suncream"],
      answer: "torch",
      say: "I need a torch to see in the dark.",
      explanation: "Từ khóa “see in the dark” (nhìn trong bóng tối) → torch (đèn pin). Compass chỉ hướng, scissors để cắt, suncream để chống nắng.",
      pronunciationTip: "“need” kết thúc /d/, “torch” /tɔːtʃ/, “dark” kết thúc /k/ bật dứt khoát.",
    },
    {
      clue: "It is famous for its red sand dunes and sunny beaches.",
      clueVi: "Nơi này nổi tiếng với đồi cát đỏ và bãi biển đầy nắng.",
      options: ["Mui Ne", "Fansipan", "Son Doong Cave", "Cat Ba Island"],
      answer: "Mui Ne",
      say: "Mui Ne is famous for its red sand dunes.",
      explanation: "Từ khóa “red sand dunes” (đồi cát đỏ) → Mui Ne. Fansipan là núi, Son Doong là hang, Cat Ba là đảo có rừng.",
      pronunciationTip: "Đọc rõ /d/ cuối của red và sand; “dunes” kết thúc /z/ rung.",
    },
    {
      clue: "You put it on your skin to protect it from the sun.",
      clueVi: "Bạn bôi nó lên da để bảo vệ da khỏi ánh nắng.",
      options: ["walking boots", "suncream", "torch", "plaster"],
      answer: "suncream",
      say: "I put suncream on my skin to protect it from the sun.",
      explanation: "Từ khóa “protect … from the sun” (bảo vệ khỏi nắng) → suncream. Suncream là danh từ KHÔNG đếm được.",
      pronunciationTip: "“put” và “protect” kết thúc /t/; nối “put it” thành “pu-tit”.",
    },
    {
      clue: "It has thousands of limestone islands. It is in Quang Ninh.",
      clueVi: "Nơi này có hàng nghìn đảo đá vôi và nằm ở Quảng Ninh.",
      options: ["Phu Quoc Island", "Son Doong Cave", "Ha Long Bay", "Ban Gioc Waterfall"],
      answer: "Ha Long Bay",
      say: "Ha Long Bay has thousands of limestone islands.",
      explanation: "Từ khóa “thousands of limestone islands … Quang Ninh” → Ha Long Bay. Phu Quoc là một hòn đảo lớn ở phía Nam.",
      pronunciationTip: "“thousands” bắt đầu /θ/ (lưỡi giữa răng) và kết thúc /z/; “islands” không đọc chữ “s” đầu.",
    },
    {
      clue: "It helps you find the way when you get lost in the forest.",
      clueVi: "Nó giúp bạn tìm đường khi bị lạc trong rừng.",
      options: ["plaster", "backpack", "compass", "sleeping bag"],
      answer: "compass",
      say: "A compass helps me find the way.",
      explanation: "Từ khóa “find the way … get lost” (tìm đường khi bị lạc) → compass (la bàn).",
      pronunciationTip: "“helps” kết thúc cụm /ps/; “find” kết thúc /d/ rung nhẹ.",
    },
  ],
};

/* ============================================================================
   ROUND 3 – Vật phẩm số 3: BÀN HỌC & SỔ TAY – Grammar Lab
   ============================================================================ */
export const round3 = {
  id: 3,
  key: "round3",
  item: "Bàn học & Sổ tay",
  sticker: "/items/study_desk_laptop.png",
  title: "Grammar Lab",
  titleVi: "Phòng thí nghiệm Ngữ pháp",
  teacher: "bobo",
  level: "Level 3: Sentence Builder",
  levelVi: "Level 3: Xây câu ngữ pháp",
  itemEn: "Study Desk & Notebook",
  missionEn: {
    intro: "Ms Bobo gives you a grammar notebook. On the way to the dunes, the cave, the mountain and the bay, use quantifiers and must / mustn't to get ready for the trip.",
    rules: ["Fill in the blank with one word.", "Read the grammar explanation on the review board.", "Say the full sentence aloud. Need help? Open 📖 Handbook."],
  },
  mission: {
    intro:
      "Cô Bobo gửi cho bạn một chiếc sổ tay ngữ pháp. Trên đường tới đồi cát, hang động, đỉnh núi và vịnh biển, bạn sẽ dùng lượng từ và must / mustn't để chuẩn bị cho chuyến đi.",
    rules: [
      "Điền đúng 1 từ vào chỗ trống (10 câu).",
      "Đọc kỹ giải thích ngữ pháp ở bảng “Xem lại nhé!”.",
      "Đọc to cả câu hoàn chỉnh. Cần ôn? Mở 📖 Sổ tay tra cứu.",
    ],
  },
  stops: [
    { type: "desert", count: 3 },
    { type: "cave", count: 3 },
    { type: "mountain", count: 2 },
    { type: "bay", count: 2 },
  ],
  theory: {
    heading: "Sổ tay Ngữ pháp của Cô Bobo",
    parts: [
      {
        title: "Phần 1: Danh từ đếm được & không đếm được – Lượng từ",
        blocks: [
          {
            label: "Danh từ đếm được (Countable nouns)",
            text: "Đếm được bằng số 1, 2, 3…; có dạng số ít và số nhiều.",
            examples: ["a tent – two tents", "an island – many islands", "a plaster – a few plasters"],
          },
          {
            label: "Danh từ không đếm được (Uncountable nouns)",
            text: "Không đếm trực tiếp được, KHÔNG thêm -s, đi với động từ số ít.",
            examples: ["water", "suncream", "sand", "food", "rubbish", "information"],
          },
        ],
        table: {
          head: ["Lượng từ", "Đi với", "Dùng trong câu", "Ví dụ"],
          rows: [
            ["many", "Danh từ đếm được số nhiều", "Phủ định, câu hỏi (How many…?)", "There aren't many people in the desert."],
            ["much", "Danh từ không đếm được", "Phủ định, câu hỏi (How much…?)", "How much water do we need?"],
            ["a few", "Danh từ đếm được số nhiều", "Khẳng định – một vài, đủ dùng", "I need a few plasters."],
            ["a little", "Danh từ không đếm được", "Khẳng định – một chút, đủ dùng", "We have a little suncream left."],
            ["some", "Cả hai loại", "Câu khẳng định, lời mời / đề nghị", "Let's pack some snacks."],
            ["any", "Cả hai loại", "Câu phủ định và câu hỏi", "Are there any caves here?"],
          ],
        },
      },
      {
        title: "Phần 2: Động từ khuyết thiếu must / mustn't",
        blocks: [
          {
            label: "S + must + V (nguyên thể)",
            text: "Diễn tả điều BẮT BUỘC, cần thiết phải làm.",
            examples: ["You must bring warm clothes.", "Hikers must wear walking boots."],
          },
          {
            label: "S + mustn't (must not) + V (nguyên thể)",
            text: "Diễn tả điều CẤM, không được phép làm.",
            examples: ["Tourists mustn't litter.", "You mustn't make a fire in the forest."],
          },
        ],
        note:
          "Lưu ý: must / mustn't dùng cho MỌI ngôi (I, you, he, she, they…), không thêm -s, sau đó luôn là động từ nguyên thể KHÔNG 'to'.",
      },
    ],
  },
  questions: [
    {
      q: "We have _______ suncream left, so let's buy some more.",
      options: ["a few", "a little"],
      answer: "a little",
      explain: "'suncream' là danh từ không đếm được → dùng 'a little'.",
      explanation: "“suncream” là danh từ KHÔNG đếm được (không nói “two suncreams”) → dùng “a little” (một chút). “a few” chỉ đi với danh từ đếm được số nhiều.",
      pronunciationTip: "“left” kết thúc cụm /ft/; nối “let's buy” gọn /lets baɪ/; “little” /ˈlɪtl/.",
    },
    {
      q: "Are there _______ caves in Ha Long Bay?",
      options: ["some", "any"],
      answer: "any",
      explain: "Câu hỏi (Are there…?) → dùng 'any'.",
      explanation: "Đây là câu hỏi Yes/No “Are there…?” → dùng “any”. “some” dùng trong câu khẳng định hoặc lời mời.",
      pronunciationTip: "“caves” kết thúc /vz/ – cổ rung; lên giọng ở cuối câu hỏi Yes/No.",
    },
    {
      q: "There aren't _______ people in the desert because it's too hot.",
      options: ["many", "much"],
      answer: "many",
      explain: "'people' là danh từ đếm được số nhiều, câu phủ định → dùng 'many'.",
      explanation: "“people” là danh từ ĐẾM ĐƯỢC số nhiều (một người, hai người) và câu ở dạng phủ định “aren't” → dùng “many”. “much” chỉ đi với danh từ không đếm được.",
      pronunciationTip: "“aren't” kết thúc /nt/, “desert” kết thúc /t/, “hot” kết thúc /t/ – bật nhẹ cả ba.",
    },
    {
      q: "I only need _______ plasters in my backpack.",
      options: ["a few", "a little"],
      answer: "a few",
      explain: "'plasters' là danh từ đếm được số nhiều → dùng 'a few'.",
      explanation: "“plasters” có đuôi -s, là danh từ ĐẾM ĐƯỢC số nhiều → dùng “a few” (một vài). “a little” đi với danh từ không đếm được như water, suncream.",
      pronunciationTip: "“need” kết thúc /d/; “plasters” kết thúc /z/ – cổ họng rung nhẹ.",
    },
    {
      q: "How _______ water do we need for the trip to Fansipan?",
      options: ["many", "much"],
      answer: "much",
      explain: "'water' là danh từ không đếm được → How much.",
      explanation: "“water” là danh từ KHÔNG đếm được → hỏi số lượng bằng “How much”. “How many” chỉ đi với danh từ đếm được số nhiều (How many bottles…?).",
      pronunciationTip: "“much” kết thúc /tʃ/; “trip” kết thúc /p/ mím môi bật nhẹ; xuống giọng cuối câu hỏi Wh-.",
    },
    {
      q: "Let's pack _______ snacks and fruit for our picnic.",
      options: ["some", "any"],
      answer: "some",
      explain: "Câu khẳng định / lời đề nghị → dùng 'some'.",
      explanation: "“Let's…” là lời ĐỀ NGHỊ ở dạng khẳng định → dùng “some”. “any” dùng cho câu phủ định và câu hỏi.",
      pronunciationTip: "“snacks” kết thúc /ks/, “fruit” kết thúc /t/, “picnic” kết thúc /k/.",
    },
    {
      q: "You _______ bring warm clothes when visiting the Himalayas.",
      options: ["must", "mustn't"],
      answer: "must",
      explain: "Dãy Himalayas rất lạnh → BẮT BUỘC mang áo ấm → 'must'.",
      explanation: "Dãy Himalayas rất lạnh nên mang áo ấm là việc BẮT BUỘC, cần thiết → “must + V nguyên thể” (must bring).",
      pronunciationTip: "“must” kết thúc cụm /st/ – đọc rõ /t/ để không lẫn với “mustn't”; “clothes” /kləʊðz/.",
    },
    {
      q: "Tourists _______ litter or drop rubbish in Ha Long Bay.",
      options: ["must", "mustn't"],
      answer: "mustn't",
      explain: "Xả rác là hành động bị CẤM → 'mustn't'.",
      explanation: "Xả rác là hành vi gây hại môi trường, bị CẤM → dùng “mustn't + V nguyên thể” (mustn't litter).",
      pronunciationTip: "“mustn't” /ˈmʌsnt/ – chữ “t” đầu câm, kết thúc /nt/; “tourists” kết thúc /sts/.",
    },
    {
      q: "Hikers _______ wear walking boots when climbing the mountain.",
      options: ["must", "mustn't"],
      answer: "must",
      explain: "Leo núi cần giày chuyên dụng → BẮT BUỘC → 'must'.",
      explanation: "Leo núi cần giày chắc chắn để an toàn → việc BẮT BUỘC → “must wear”.",
      pronunciationTip: "“boots” kết thúc /ts/; “climbing” chữ “b” câm: /ˈklaɪmɪŋ/.",
    },
    {
      q: "Visitors _______ make a fire in the dry forest.",
      options: ["must", "mustn't"],
      answer: "mustn't",
      explain: "Đốt lửa trong rừng khô rất nguy hiểm → CẤM → 'mustn't'.",
      explanation: "Đốt lửa trong rừng khô có thể gây cháy rừng – hành vi gây hại môi trường bị CẤM → “mustn't make”.",
      pronunciationTip: "“visitors” kết thúc /z/; “forest” kết thúc /st/ – đừng nuốt âm /t/.",
    },
  ],
};

/* ============================================================================
   ROUND 4 – Vật phẩm số 4: BA LÔ THÁM HIỂM – Communication: Making Suggestions
   ============================================================================ */
export const round4 = {
  id: 4,
  key: "round4",
  item: "Ba lô thám hiểm",
  sticker: "/items/explorer_backpack.png",
  title: "Communication: Making Suggestions",
  titleVi: "Giao tiếp: Đưa ra lời đề nghị",
  teacher: "bobo",
  level: "Level 4: Chat Time",
  levelVi: "Level 4: Giờ trò chuyện",
  itemEn: "Explorer Backpack",
  missionEn: {
    intro: "Mai invites you to go camping in Mui Ne this weekend! Cross the bridge, walk over the dunes and set up a tent. Use suggestion phrases to chat and pack your backpack.",
    rules: ["Listen to Mai and choose the grammatically correct reply.", "Let's + V · How about + V-ing? · Shall we + V?", "Pick the 5 right items for the backpack, then say your suggestion aloud."],
  },
  mission: {
    intro:
      "Bạn Mai rủ bạn đi cắm trại cuối tuần ở Mũi Né! Hai bạn băng qua cầu gỗ, đi trên đồi cát rồi dựng lều ở khu cắm trại. Hãy dùng mẫu câu đề nghị để trò chuyện và xếp ba lô.",
    rules: [
      "Nghe Mai nói, chọn câu đáp đúng ngữ pháp.",
      "Let's + V · How about + V-ing? · Shall we + V?",
      "Chọn đúng 5 món đồ cho ba lô rồi đọc to lời đề nghị.",
    ],
  },
  stops: [
    { type: "bridge", count: 2 },
    { type: "desert", count: 2 },
    { type: "camp", count: 1 },
  ],
  phraseCard: {
    heading: "Thẻ mẫu câu đề nghị",
    suggest: [
      { form: "Let's + V (nguyên thể)…", example: "Let's go camping in Mui Ne." },
      { form: "How about + V-ing…?", example: "How about taking a tent?" },
      { form: "Shall we + V (nguyên thể)…?", example: "Shall we bring some suncream?" },
    ],
    agree: ["Great idea!", "Sounds good!", "OK. Let's do that.", "Yes, let's."],
    disagree: ["Sorry, I can't.", "I don't think that's a good idea.", "I'd love to, but I'm busy."],
  },
  partner: { name: "Mai", emoji: "👧" },
  scene: "Cuối tuần này, em rủ bạn Mai đi dã ngoại ở Mũi Né và cùng chuẩn bị đồ vào ba lô.",
  dialogue: [
    {
      partner: "The weekend is coming! What shall we do?",
      partnerVi: "Cuối tuần sắp đến rồi! Chúng mình làm gì nhỉ?",
      choices: ["Let's go camping in Mui Ne!", "Let's going camping in Mui Ne!", "How about go camping in Mui Ne?"],
      answer: "Let's go camping in Mui Ne!",
      tip: "Let's + V nguyên thể (go), không dùng V-ing.",
      explanation: "Sau “Let's” luôn là động từ NGUYÊN THỂ (go) → “Let's go…”. “Let's going” sai; “How about” thì phải đi với V-ing (going).",
      pronunciationTip: "“Let's” /lets/ kết thúc /ts/; “camping” nhấn CAM-, kết thúc /ŋ/ không bật “g”.",
    },
    {
      partner: "Great idea! Where can we sleep there?",
      partnerVi: "Ý hay đó! Ở đó mình ngủ ở đâu nhỉ?",
      choices: ["How about take a tent and a sleeping bag?", "How about taking a tent and a sleeping bag?", "Shall we taking a tent and a sleeping bag?"],
      answer: "How about taking a tent and a sleeping bag?",
      tip: "How about + V-ing (taking).",
      explanation: "“How about” là giới từ nên theo sau phải là V-ING → “How about taking…?”. “Shall we” lại đi với V nguyên thể (Shall we take…?).",
      pronunciationTip: "Nối “about taking” và đọc rõ /t/ cuối của “tent”; “bag” kết thúc /ɡ/; lên giọng cuối câu.",
    },
    {
      partner: "Sounds good! But it's very sunny and hot in Mui Ne.",
      partnerVi: "Nghe hay đó! Nhưng ở Mũi Né trời rất nắng và nóng.",
      choices: ["Shall we bring some suncream and a hat?", "Shall we bringing some suncream and a hat?", "Let's to bring some suncream and a hat."],
      answer: "Shall we bring some suncream and a hat?",
      tip: "Shall we + V nguyên thể (bring).",
      explanation: "“Shall we” + động từ NGUYÊN THỂ không “to” → “Shall we bring…?”. “Let's to bring” sai vì thừa “to”.",
      pronunciationTip: "“Shall” bắt đầu /ʃ/ (chu môi “sh”); “hat” kết thúc /t/ bật nhẹ.",
    },
    {
      partner: "Yes, let's. What else do we need for the night?",
      partnerVi: "Ừ, được đó. Buổi tối mình cần thêm gì nữa?",
      choices: ["Let's pack a torch in our backpacks.", "Let's packing a torch in our backpacks.", "How about pack a torch in our backpacks?"],
      answer: "Let's pack a torch in our backpacks.",
      tip: "Let's + V nguyên thể (pack).",
      explanation: "Lại là “Let's + V nguyên thể” → “Let's pack…”. Nếu dùng “How about” thì phải là “How about packing…?”.",
      pronunciationTip: "“pack” kết thúc /k/; “backpacks” kết thúc cụm /ks/ – bật /k/ rồi xì /s/.",
    },
  ],
  packing: {
    prompt: "Chọn đúng 5 món đồ nên mang theo khi đi cắm trại ở Mũi Né (trời nắng, cát nóng, ngủ lều).",
    items: [
      { word: "tent", emoji: "⛺", ok: true },
      { word: "sleeping bag", emoji: "🛌", ok: true },
      { word: "suncream", emoji: "🧴", ok: true },
      { word: "torch", emoji: "🔦", ok: true },
      { word: "water", emoji: "💧", ok: true },
      { word: "winter coat", emoji: "🧥", ok: false },
      { word: "school bag", emoji: "🎒", ok: false },
      { word: "television", emoji: "📺", ok: false },
    ],
    say: "Let's pack a tent, a sleeping bag, some suncream, a torch and some water.",
    explanation: "Mũi Né nắng nóng và ngủ lều → cần lều, túi ngủ, kem chống nắng, đèn pin và nước. Áo khoác mùa đông, cặp sách và ti vi không cần thiết.",
    pronunciationTip: "Đọc rõ âm cuối: tent /t/, bag /ɡ/, torch /tʃ/; ngắt nhẹ sau mỗi dấu phẩy.",
  },
};

/* ============================================================================
   ROUND 5 – Vật phẩm số 5: BẢN ĐỒ KỲ QUAN – Explorer Mission
   ============================================================================ */
export const round5 = {
  id: 5,
  key: "round5",
  item: "Bản đồ kỳ quan",
  sticker: "/items/globe.png",
  title: "Explorer Mission",
  titleVi: "Nhiệm vụ Nhà thám hiểm",
  teacher: "khanh",
  level: "Level 5: Mission",
  levelVi: "Level 5: Nhiệm vụ thám hiểm",
  itemEn: "Wonders Map",
  missionEn: {
    intro: "The wonders map leads you to two places: the snowy Himalayas and Ha Long Bay. First you are a climbing adviser, then a young tour guide!",
    rules: ["Mission 1: give Nam advice with must / mustn't.", "Mission 2: read the info card and give a 4-sentence tour of Ha Long Bay.", "Speak loudly with clear final sounds so visitors understand."],
  },
  mission: {
    intro:
      "Tấm bản đồ kỳ quan dẫn bạn tới hai nơi: dãy Himalayas phủ tuyết và Vịnh Hạ Long. Bạn sẽ làm cố vấn leo núi rồi trở thành hướng dẫn viên du lịch nhí!",
    rules: [
      "Nhiệm vụ 1: khuyên bạn Nam bằng must / mustn't.",
      "Nhiệm vụ 2: đọc thẻ thông tin, thuyết minh 4 câu về Vịnh Hạ Long.",
      "Nói to, rõ âm cuối để du khách nghe hiểu.",
    ],
  },
  stops: [
    { type: "snow", count: 3 },
    { type: "bay", count: 2 },
    { type: "cave", count: 2 },
  ],
  mission1: {
    title: "Nhiệm vụ 1: Tư vấn chuẩn bị đồ đi dãy Himalayas",
    intro: "Bạn Nam sắp đi leo núi ở dãy Himalayas. Hãy dùng must / mustn't để khuyên bạn ấy nhé!",
    situations: [
      {
        situation: "It is very cold at night in the Himalayas.",
        situationVi: "Ban đêm ở dãy Himalayas rất lạnh.",
        q: "You _______ bring warm clothes and a sleeping bag.",
        options: ["must", "mustn't"],
        answer: "must",
        explain: "Trời rất lạnh → bắt buộc mang áo ấm và túi ngủ.",
        explanation: "Tình huống “very cold at night” → mang áo ấm và túi ngủ là việc BẮT BUỘC để an toàn → “must bring”.",
        pronunciationTip: "“must” giữ /st/ rõ; “clothes” kết thúc /ðz/ – lưỡi chạm răng rồi rung cổ.",
      },
      {
        situation: "The mountain paths are long, steep and rocky.",
        situationVi: "Đường núi dài, dốc và nhiều đá.",
        q: "You _______ wear walking boots.",
        options: ["must", "mustn't"],
        answer: "must",
        explain: "Đường đá dốc → bắt buộc đi giày leo núi.",
        explanation: "Đường “steep and rocky” (dốc, nhiều đá) → đi giày leo núi là CẦN THIẾT → “must wear”.",
        pronunciationTip: "“boots” kết thúc /ts/; chữ “l” trong “walking” câm.",
      },
      {
        situation: "It is dangerous to walk alone in the snow at night.",
        situationVi: "Đi một mình trong tuyết vào ban đêm rất nguy hiểm.",
        q: "You _______ go out alone at night.",
        options: ["must", "mustn't"],
        answer: "mustn't",
        explain: "Nguy hiểm → cấm đi một mình vào ban đêm.",
        explanation: "Từ khóa “dangerous” (nguy hiểm) → hành động bị CẤM để giữ an toàn → “mustn't go out”.",
        pronunciationTip: "“mustn't” /ˈmʌsnt/; “out” và “night” kết thúc /t/ bật nhẹ.",
      },
    ],
  },
  mission2: {
    title: "Nhiệm vụ 2: Hướng dẫn viên du lịch Vịnh Hạ Long",
    intro: "Em là hướng dẫn viên nhí! Đọc thẻ thông tin rồi thuyết minh 4 câu giới thiệu Vịnh Hạ Long cho du khách.",
    infoCard: [
      { label: "Name", value: "Ha Long Bay" },
      { label: "Location", value: "Quang Ninh Province, in the north of Viet Nam" },
      { label: "Natural features", value: "thousands of limestone islands, beautiful caves, green water" },
      { label: "Activities", value: "take a boat trip, explore the caves, go kayaking" },
      { label: "Rules", value: "mustn't litter, must keep the bay clean" },
      { label: "Fun fact", value: "a UNESCO World Natural Heritage Site" },
    ],
    lines: [
      {
        text: "Welcome to Ha Long Bay. It is in Quang Ninh Province, in the north of Viet Nam.",
        vi: "Chào mừng đến với Vịnh Hạ Long. Vịnh nằm ở tỉnh Quảng Ninh, miền Bắc Việt Nam.",
        pronunciationTip: "“north” kết thúc /θ/ – lưỡi giữa hai răng thổi hơi; “Province” kết thúc /s/.",
      },
      {
        text: "It has thousands of limestone islands and many beautiful caves.",
        vi: "Vịnh có hàng nghìn đảo đá vôi và nhiều hang động đẹp.",
        pronunciationTip: "“islands” không đọc chữ “s” đầu, kết thúc /dz/; “caves” kết thúc /vz/.",
      },
      {
        text: "You can take a boat trip, explore the caves and go kayaking.",
        vi: "Bạn có thể đi thuyền, khám phá hang động và chèo thuyền kayak.",
        pronunciationTip: "“boat” kết thúc /t/, “trip” kết thúc /p/; nhấn KAY- trong kayaking.",
      },
      {
        text: "You mustn't litter in the bay. You must keep it clean.",
        vi: "Bạn không được xả rác xuống vịnh. Bạn phải giữ cho vịnh sạch đẹp.",
        pronunciationTip: "Phân biệt rõ “mustn't” /ˈmʌsnt/ và “must” /mʌst/; “keep it” nối thành “kee-pit”.",
      },
    ],
  },
};

/* ============================================================================
   ROUND 6 – Vật phẩm số 6: CHÚ RỒNG CON HẠ LONG – Boss Challenge (30–60 giây)
   ============================================================================ */
export const round6 = {
  id: 6,
  key: "round6",
  item: "Chú Rồng con Hạ Long",
  sticker: "/items/halong_dragon.png",
  stickerLarge: "/items/halong_dragon_large.png",
  title: "Boss Challenge: Talk about Ha Long Bay",
  titleVi: "Thử thách Boss: Nói về Vịnh Hạ Long",
  teacher: "khanh",
  level: "Level 6: Boss Challenge",
  levelVi: "Level 6: Thử thách Boss",
  itemEn: "Ha Long Baby Dragon",
  missionEn: {
    intro: "You have reached Ha Long Bay! The baby dragon guarding the bay only makes friends with explorers who can say lots of great things about it.",
    rules: ["Look at the 5-branch mind map.", "Tap 🎤 and speak freely for 30–60 seconds about Ha Long Bay.", "Cover all 5 branches + speak for 30 seconds = 3 stars."],
  },
  mission: {
    intro:
      "Bạn đã tới Vịnh Hạ Long! Chú Rồng con canh giữ vịnh chỉ chịu làm bạn với nhà thám hiểm nói được thật nhiều điều hay về nơi này.",
    rules: [
      "Nhìn sơ đồ tư duy 5 nhánh.",
      "Bấm 🎤 nói tự do 30–60 giây về Vịnh Hạ Long.",
      "Chạm đủ 5 nhánh + nói đủ 30 giây = 3 sao.",
    ],
  },
  stops: [{ type: "bay", count: 1 }],
  minSeconds: 30,
  maxSeconds: 60,
  task: "Nhìn sơ đồ tư duy và nói tự do 30–60 giây về Vịnh Hạ Long. Cố gắng chạm đủ 5 nhánh để đánh bại Rồng con!",
  taskEn: "Look at the mind map and talk freely for 30–60 seconds about Ha Long Bay. Try to cover all 5 branches to win over the baby dragon!",
  center: "Ha Long Bay",
  branches: [
    {
      id: "name", title: "Name & Location", titleVi: "Tên & Vị trí", color: "#E86A92",
      prompts: ["Ha Long Bay is in…", "It is in the north of…"],
      keywords: ["ha long", "halong", "bay", "quang ninh", "viet nam", "vietnam", "north", "located", "province"],
    },
    {
      id: "features", title: "Natural Features", titleVi: "Đặc điểm tự nhiên", color: "#4F7CC9",
      prompts: ["It has thousands of…", "There are many…"],
      keywords: ["island", "islands", "limestone", "cave", "caves", "rock", "rocks", "water", "sea", "beach", "beautiful", "wonder", "natural", "green", "heritage", "unesco"],
    },
    {
      id: "items", title: "Travel Items", titleVi: "Đồ dùng du lịch", color: "#3E9E6B",
      prompts: ["You should bring…", "Don't forget your…"],
      keywords: ["suncream", "sun cream", "backpack", "torch", "compass", "plaster", "plasters", "camera", "hat", "sleeping bag", "walking boots", "boots", "bring", "take", "pack"],
    },
    {
      id: "activities", title: "Activities", titleVi: "Hoạt động", color: "#E08A2E",
      prompts: ["You can…", "Let's…"],
      keywords: ["boat", "kayak", "kayaking", "swim", "swimming", "explore", "visit", "photo", "photos", "climb", "trip", "seafood", "sightseeing", "can"],
    },
    {
      id: "rules", title: "Rules (must / mustn't)", titleVi: "Quy định", color: "#8B5CC2",
      prompts: ["You must…", "You mustn't…"],
      keywords: ["must", "mustn't", "must not", "litter", "rubbish", "clean", "careful", "follow", "protect"],
    },
  ],
  sampleTalk:
    "Hello everyone. Today I want to talk about Ha Long Bay. It is in Quang Ninh Province in the north of Viet Nam. It is a famous natural wonder. It has thousands of limestone islands and many beautiful caves. The water is green and clear. When you visit Ha Long Bay, you should bring suncream, a hat and a camera in your backpack. You can take a boat trip, go kayaking and explore the caves. You must keep the bay clean and you mustn't litter. I love Ha Long Bay very much.",
  starRule: "5 nhánh + đủ 30 giây = 3 sao · 3–4 nhánh = 2 sao · 1–2 nhánh = 1 sao",
  starRuleEn: "5 branches + 30 seconds = 3 stars · 3–4 branches = 2 stars · 1–2 branches = 1 star",
};

/* ============================================================================
   SỔ TAY TRA CỨU – 23 từ vựng kèm định nghĩa tiếng Anh
   (8 kỳ quan + 8 vật dụng du lịch + 7 từ chỉ cảnh quan thiên nhiên)
   ============================================================================ */
const LANDSCAPE_WORDS = [
  { word: "mountain", ipa: "/ˈmaʊntən/", vi: "núi", emoji: "⛰️", def: "a very high hill", example: "Fansipan is the highest mountain in Viet Nam." },
  { word: "waterfall", ipa: "/ˈwɔːtəfɔːl/", vi: "thác nước", emoji: "💦", def: "a place where water falls from a high place", example: "Ban Gioc is a beautiful waterfall." },
  { word: "desert", ipa: "/ˈdezət/", vi: "sa mạc", emoji: "🏜️", def: "a large, dry area with a lot of sand and very little rain", example: "It's very hot in the desert." },
  { word: "forest", ipa: "/ˈfɒrɪst/", vi: "khu rừng", emoji: "🌲", def: "a large area covered with trees", example: "Cat Ba Island has green forests." },
  { word: "island", ipa: "/ˈaɪlənd/", vi: "hòn đảo", emoji: "🏝️", def: "a piece of land with water all around it", example: "Phu Quoc is a big island." },
  { word: "cave", ipa: "/keɪv/", vi: "hang động", emoji: "🕳️", def: "a large hole in the side of a mountain or under the ground", example: "Son Doong is the largest cave in the world." },
  { word: "river", ipa: "/ˈrɪvə(r)/", vi: "dòng sông", emoji: "🏞️", def: "a long line of water that flows to the sea", example: "There is a river inside Son Doong Cave." },
];

export const HANDBOOK = {
  vocab: [
    ...round2.wonders.map((w) => ({ word: w.word, ipa: w.ipa, vi: w.vi, emoji: w.emoji, def: w.def, example: w.desc, group: "Natural wonders" })),
    ...round2.travelItems.map((w) => ({ word: w.word, ipa: w.ipa, vi: w.vi, emoji: w.emoji, def: w.def, example: w.desc, group: "Travel items" })),
    ...LANDSCAPE_WORDS.map((w) => ({ ...w, group: "Landscapes" })),
  ],
  pronunciation: round1.theory,
  grammar: round3.theory,
  phrases: round4.phraseCard,
  infoCard: round5.mission2.infoCard,
};


/* ===========================================================================
   15 CÂU / VÒNG + NGÂN HÀNG ÔN TẬP NHANH (bốc ngẫu nhiên mỗi lượt chơi)
   =========================================================================== */
/* Sổ tay bản tiếng Anh (chế độ EN = 100% tiếng Anh) */
export const HANDBOOK_EN = {
  pronunciation: {
    heading: "Ms Susu's quick sound card",
    intro: "/t/ and /d/ use the SAME mouth shape: the tip of your tongue touches the ridge just behind your top front teeth, stops the air, then lets it go. The only difference is your voice box!",
    sounds: [
      {
        symbol: "/t/",
        type: "VOICELESS",
        mouth: [
          "Touch the ridge behind your top front teeth with your tongue tip.",
          "Hold the air for a moment, then release a strong puff.",
          "Your throat does NOT buzz – put your hand on your neck and feel nothing.",
          "Hold a piece of paper in front of your mouth: it moves with the puff of air.",
        ],
        tip: "It is a crisp sound with a puff of air – not the soft Vietnamese “t”.",
        examples: ["tent", "boat", "forest"],
      },
      {
        symbol: "/d/",
        type: "VOICED",
        mouth: [
          "Your tongue tip also touches the ridge behind your top front teeth.",
          "Release the air more gently than /t/.",
          "Your throat BUZZES – put your hand on your neck and feel it.",
          "Say the final /d/ clearly (sand, cold, wind) – don't swallow it.",
        ],
        tip: "Don't say the Vietnamese “đ” – your tongue sits on the ridge, not on your teeth.",
        examples: ["sand", "red", "island"],
      },
    ],
    remember: "Remember: hand on your neck – BUZZ is /d/, NO buzz is /t/. Always say the final sound clearly!",
  },
  grammar: {
    heading: "Ms Bobo's grammar notebook",
    parts: [
      {
        title: "Part 1: Countable & uncountable nouns – Quantifiers",
        blocks: [
          { label: "Countable nouns", text: "You can count them (1, 2, 3…). They have singular and plural forms.", examples: ["a tent – two tents", "an island – many islands", "a plaster – a few plasters"] },
          { label: "Uncountable nouns", text: "You can't count them directly. No -s; use a singular verb.", examples: ["water", "suncream", "sand", "food", "rubbish", "information"] },
        ],
        table: {
          head: ["Quantifier", "Goes with", "Used in", "Example"],
          rows: [
            ["many", "Plural countable nouns", "Negatives, questions (How many…?)", "There aren't many people in the desert."],
            ["much", "Uncountable nouns", "Negatives, questions (How much…?)", "How much water do we need?"],
            ["a few", "Plural countable nouns", "Positive – a small number, enough", "I need a few plasters."],
            ["a little", "Uncountable nouns", "Positive – a small amount, enough", "We have a little suncream left."],
            ["some", "Both kinds", "Positive sentences, offers, suggestions", "Let's pack some snacks."],
            ["any", "Both kinds", "Negatives and questions", "Are there any caves here?"],
          ],
        },
      },
      {
        title: "Part 2: Modal verbs must / mustn't",
        blocks: [
          { label: "S + must + base verb", text: "Something is NECESSARY – you have to do it.", examples: ["You must bring warm clothes.", "Hikers must wear walking boots."] },
          { label: "S + mustn't (must not) + base verb", text: "Something is NOT ALLOWED.", examples: ["Tourists mustn't litter.", "You mustn't make a fire in the forest."] },
        ],
        note: "Note: must / mustn't are the same for ALL subjects (I, you, he, she, they…), never add -s, and are always followed by a base verb WITHOUT “to”.",
      },
    ],
  },
  phrases: {
    heading: "Suggestion phrases",
    suggest: [
      { form: "Let's + base verb…", example: "Let's go camping in Mui Ne." },
      { form: "How about + V-ing…?", example: "How about taking a tent?" },
      { form: "Shall we + base verb…?", example: "Shall we bring some suncream?" },
    ],
    agree: ["Great idea!", "Sounds good!", "OK. Let's do that.", "Yes, let's."],
    disagree: ["Sorry, I can't.", "I don't think that's a good idea.", "I'd love to, but I'm busy."],
  },
};

export const ROUND_QUESTION_COUNT = 15;

/** Câu ôn tập từ vựng sinh từ kho 23 từ (định nghĩa tiếng Anh → chọn từ đúng) */
export const REVIEW_BANK = HANDBOOK.vocab.map((v, i, all) => {
  const others = all.filter((o) => o.word !== v.word && o.group === v.group).map((o) => o.word);
  const pool = others.length >= 3 ? others : all.filter((o) => o.word !== v.word).map((o) => o.word);
  const picked = [];
  for (let k = 0; picked.length < 3 && k < pool.length; k++) {
    const w = pool[(i * 7 + k * 5) % pool.length];
    if (!picked.includes(w)) picked.push(w);
  }
  return {
    id: `rv_${i}`,
    q: `Which word matches this meaning? “${v.def}”`,
    qVi: `Từ nào có nghĩa như trên? (Gợi ý: ${v.emoji || ""} ${v.group})`,
    options: [v.word, ...picked],
    answer: v.word,
    explanation: `“${v.word}” ${v.ipa || ""} nghĩa là ${v.vi}. Định nghĩa tiếng Anh: ${v.def}.`,
    sentence: v.word,
    pronunciationTip: "",
  };
});

/* ===========================================================================
   ĐI DẠO PHỐ & KỲ QUAN: bấm để đi, tới công trình → “✨ Wow!” → [🚪 Come in]
   Mỗi nơi có 5 câu, mỗi lần vào bốc ngẫu nhiên 3 câu.
   =========================================================================== */
export const WALK_SCENES = {
  street: {
    id: "street",
    title: "Phố ôn tập Unit 4 – My neighbourhood",
    titleEn: "Unit 4 review street – My neighbourhood",
    image: "/scenes/street.png",
    zone: "street",
    places: ["gallery", "cathedral", "station"],
  },
  wonders: {
    id: "wonders",
    title: "Hành trình kỳ quan Unit 5 – Natural wonders of Viet Nam",
    titleEn: "Unit 5 wonders trip – Natural wonders of Viet Nam",
    image: "/scenes/wonders.png",
    zone: "forest",
    places: ["desert", "waterfall", "bay"],
  },
};

export const PLACE_QUESTS = {
  gallery: {
    name: "Art Gallery",
    vi: "Phòng tranh",
    scene: "street",
    x: 22,
    interior: "/scenes/gallery.png",
    emoji: "🖼️",
    zone: "street",
    greet: "Welcome to the art gallery! Look at these beautiful paintings.",
    questions: [
      { q: "An art gallery is a place where you can see _______.", qVi: "Phòng tranh là nơi em có thể xem…", options: ["paintings", "trains", "pigeons"], answer: "paintings", explanation: "Art gallery = phòng trưng bày tranh, nên ta xem “paintings” (những bức tranh)." },
      { q: "This painting is _______ than that one. It's really colourful!", qVi: "Bức tranh này đẹp hơn bức kia.", options: ["more beautiful", "beautifuler", "most beautiful"], answer: "more beautiful", explanation: "“beautiful” có 3 âm tiết → so sánh hơn dùng “more + tính từ”: more beautiful. Không thêm -er." },
      { q: "The gallery is _______ the café and the bookshop.", qVi: "Phòng tranh nằm giữa quán cà phê và hiệu sách.", options: ["between", "behind", "on"], answer: "between", explanation: "“between A and B” = ở giữa A và B. Dấu hiệu là có “and” nối 2 địa điểm." },
      { q: "My neighbourhood is _______ than the city centre.", qVi: "Khu phố của mình yên tĩnh hơn trung tâm thành phố.", options: ["quieter", "more quiet", "quietest"], answer: "quieter", explanation: "“quiet” là tính từ ngắn → thêm -er: quieter. So sánh hơn có “than” phía sau." },
      { q: "Is the art gallery open on Sunday? – Yes, it _______.", qVi: "Phòng tranh có mở cửa Chủ nhật không? – Có.", options: ["is", "does", "opens"], answer: "is", explanation: "Câu hỏi dùng “Is…?” thì trả lời ngắn “Yes, it is.”" },
    ],
  },
  cathedral: {
    name: "Cathedral",
    vi: "Nhà thờ lớn",
    scene: "street",
    x: 52,
    interior: "/scenes/cathedral.png",
    emoji: "⛪",
    zone: "street",
    greet: "Wow! The cathedral is very old and very quiet inside.",
    questions: [
      { q: "The cathedral is _______ than the new shopping mall.", qVi: "Nhà thờ lớn cổ hơn trung tâm mua sắm mới.", options: ["older", "more old", "oldest"], answer: "older", explanation: "“old” là tính từ 1 âm tiết → older. Nhà thờ xây từ lâu nên “older” (cổ hơn)." },
      { q: "A cathedral is a big _______.", qVi: "Nhà thờ lớn là một…", options: ["church", "station", "market"], answer: "church", explanation: "Cathedral = nhà thờ lớn, là một “church” (nhà thờ) rất to, thường có tháp chuông cao." },
      { q: "Please be _______ inside the cathedral.", qVi: "Hãy giữ yên lặng bên trong nhà thờ.", options: ["quiet", "noisy", "busy"], answer: "quiet", explanation: "Nơi trang nghiêm cần giữ “quiet” (yên lặng). “noisy” là ồn ào – trái nghĩa." },
      { q: "Turn left, and the cathedral is _______ your right.", qVi: "Rẽ trái, nhà thờ nằm ở bên phải bạn.", options: ["on", "at", "in"], answer: "on", explanation: "Cụm cố định chỉ phương hướng: “on your right / on your left”." },
      { q: "The streets here are _______ than in my village. There are many cars.", qVi: "Đường phố ở đây đông đúc hơn ở làng mình.", options: ["busier", "busyer", "more busy"], answer: "busier", explanation: "“busy” tận cùng phụ âm + y → đổi y thành i rồi thêm -er: busier." },
    ],
  },
  station: {
    name: "Railway Station",
    vi: "Nhà ga",
    scene: "street",
    x: 80,
    interior: "/scenes/station.png",
    emoji: "🚉",
    zone: "street",
    greet: "All aboard! The train to Ha Long leaves at nine o'clock.",
    questions: [
      { q: "You can catch a _______ at the railway station.", qVi: "Em có thể bắt tàu hỏa ở nhà ga.", options: ["train", "plane", "boat"], answer: "train", explanation: "Railway station = ga tàu hỏa, nên ta bắt “train”. Máy bay ở airport, thuyền ở harbour." },
      { q: "Travelling by train is _______ than travelling by bus.", qVi: "Đi tàu hỏa thoải mái hơn đi xe buýt.", options: ["more comfortable", "comfortabler", "comfortable"], answer: "more comfortable", explanation: "“comfortable” là tính từ dài → more comfortable than." },
      { q: "Excuse me, how can I _______ to the railway station?", qVi: "Xin lỗi, làm sao để tôi đến nhà ga?", options: ["get", "go to", "arrive"], answer: "get", explanation: "Mẫu hỏi đường: “How can I get to + địa điểm?”" },
      { q: "The station is _______ to the post office.", qVi: "Nhà ga ở ngay cạnh bưu điện.", options: ["next", "near of", "opposite to"], answer: "next", explanation: "“next to” = ngay bên cạnh. Ta nói “opposite” (đối diện) không có “to”, và “near” không có “of”." },
      { q: "The trains here are _______ than the old ones.", qVi: "Tàu ở đây nhanh hơn tàu cũ.", options: ["faster", "more fast", "fastest"], answer: "faster", explanation: "“fast” là tính từ ngắn → faster than." },
    ],
  },
  desert: {
    name: "Golden Desert",
    vi: "Đồi cát vàng Mũi Né",
    scene: "wonders",
    x: 22,
    interior: "/scenes/desert.png",
    emoji: "🏜️",
    zone: "desert",
    greet: "Wow! The sand dunes are golden and very hot. Drink some water!",
    questions: [
      { q: "It's very hot in the desert. You _______ bring a lot of water.", qVi: "Sa mạc rất nóng. Em phải mang nhiều nước.", options: ["must", "mustn't", "can't"], answer: "must", explanation: "“must” = phải (việc cần làm). Mang nước là việc bắt buộc để an toàn ở sa mạc." },
      { q: "You _______ go out without a hat at noon. The sun is too strong.", qVi: "Em không được ra ngoài lúc trưa mà không đội mũ.", options: ["mustn't", "must", "should"], answer: "mustn't", explanation: "“mustn't” = không được phép. Nắng gắt nên không được ra ngoài mà không đội mũ." },
      { q: "Let's bring some _______. It protects our skin from the sun.", qVi: "Mang kem chống nắng nhé, nó bảo vệ da khỏi nắng.", options: ["suncream", "compass", "torch"], answer: "suncream", explanation: "Suncream = kem chống nắng, bảo vệ da. Compass là la bàn, torch là đèn pin." },
      { q: "A desert is a large area of land with lots of _______ and very little rain.", qVi: "Sa mạc là vùng đất rộng có nhiều cát và rất ít mưa.", options: ["sand", "snow", "trees"], answer: "sand", explanation: "Desert = sa mạc: nhiều “sand” (cát), ít mưa. Nhớ bật rõ âm cuối /d/ trong “sand”." },
      { q: "How about _______ a camel ride on the sand dunes?", qVi: "Cưỡi lạc đà trên đồi cát thì sao?", options: ["taking", "take", "to take"], answer: "taking", explanation: "Sau “How about” động từ thêm -ing: How about taking…?" },
    ],
  },
  waterfall: {
    name: "Ban Gioc Waterfall",
    vi: "Thác Bản Giốc",
    scene: "wonders",
    x: 52,
    interior: "/scenes/waterfall.png",
    emoji: "💦",
    zone: "forest",
    greet: "Listen! The water is falling down the rocks. It's so beautiful!",
    questions: [
      { q: "Ban Gioc is a very beautiful _______ in Cao Bang.", qVi: "Bản Giốc là một thác nước rất đẹp ở Cao Bằng.", options: ["waterfall", "desert", "island"], answer: "waterfall", explanation: "Ban Gioc là “waterfall” (thác nước) nổi tiếng ở Cao Bằng, nằm trên biên giới Việt – Trung." },
      { q: "The rocks are wet. You _______ climb on them.", qVi: "Đá ướt. Em không được trèo lên.", options: ["mustn't", "must", "can"], answer: "mustn't", explanation: "Đá trơn trượt nguy hiểm → “mustn't climb” (không được trèo)." },
      { q: "You must _______ your rubbish home.", qVi: "Em phải mang rác về nhà.", options: ["take", "taking", "to take"], answer: "take", explanation: "Sau “must” dùng động từ nguyên mẫu không “to”: must take." },
      { q: "Let's bring a _______ so we don't get lost in the forest.", qVi: "Mang la bàn để không bị lạc trong rừng nhé.", options: ["compass", "sleeping bag", "plaster"], answer: "compass", explanation: "Compass = la bàn, giúp tìm phương hướng. Đọc nhấn âm đầu: /ˈkʌmpəs/." },
      { q: "Why don't we _______ a photo in front of the waterfall?", qVi: "Sao chúng ta không chụp ảnh trước thác nhỉ?", options: ["take", "taking", "to take"], answer: "take", explanation: "Mẫu gợi ý “Why don't we + động từ nguyên mẫu?”: Why don't we take…?" },
    ],
  },
  bay: {
    name: "Ha Long Bay",
    vi: "Vịnh Hạ Long",
    scene: "wonders",
    x: 80,
    interior: "/scenes/bay.png",
    emoji: "⛵",
    zone: "sea",
    greet: "Welcome aboard! Ha Long Bay has nearly two thousand islands.",
    questions: [
      { q: "Ha Long Bay has many beautiful _______ and caves.", qVi: "Vịnh Hạ Long có nhiều đảo và hang động đẹp.", options: ["islands", "deserts", "waterfalls"], answer: "islands", explanation: "Vịnh Hạ Long có gần 2.000 “islands” (hòn đảo). Chữ s trong island là âm câm: /ˈaɪləndz/." },
      { q: "You _______ throw rubbish into the water.", qVi: "Em không được vứt rác xuống nước.", options: ["mustn't", "must", "should"], answer: "mustn't", explanation: "Vứt rác xuống vịnh là việc bị cấm → mustn't." },
      { q: "Ha Long Bay is in _______ Province.", qVi: "Vịnh Hạ Long thuộc tỉnh…", options: ["Quang Ninh", "Lao Cai", "Binh Thuan"], answer: "Quang Ninh", explanation: "Vịnh Hạ Long ở Quảng Ninh. Lào Cai có Fansipan, Bình Thuận có Mũi Né." },
      { q: "Let's _______ a boat trip around the islands!", qVi: "Cùng đi thuyền quanh các đảo nhé!", options: ["take", "taking", "to take"], answer: "take", explanation: "Sau “Let's” dùng động từ nguyên mẫu: Let's take a boat trip." },
      { q: "We must wear a life _______ on the boat.", qVi: "Chúng ta phải mặc áo phao trên thuyền.", options: ["jacket", "hat", "torch"], answer: "jacket", explanation: "Life jacket = áo phao, bắt buộc khi đi thuyền (must wear). Bật rõ âm cuối /t/ trong “jacket”." },
    ],
  },
};

/* ===========================================================================
   SÂN KHẤU THẾ GIỚI cho 6 vòng: 8 trạm trên 2 bản đồ ảnh vẽ tay (phố → kỳ quan)
   x: vị trí ngang (%) trên ảnh; interior: ảnh bên trong (null = phóng to cận cảnh)
   =========================================================================== */
export const STAGE_SCENES = {
  street: { image: "/scenes/street.png", name: "Old Town Street", vi: "Phố cổ (Unit 4)" },
  wonders: { image: "/scenes/wonders.png", name: "Wonders Trail", vi: "Đường mòn kỳ quan (Unit 5)" },
};
export const STAGE_ROUTE = [
  { id: "square", name: "Square", vi: "Quảng trường", scene: "street", x: 12, interior: null, zoomY: 62, zone: "street", greet: "This is the town square. People meet and feed the pigeons here!" },
  { id: "gallery", name: "Art Gallery", vi: "Phòng tranh", scene: "street", x: 36, interior: "/scenes/gallery.png", zone: "street", greet: "Welcome to the art gallery! Look at these beautiful paintings." },
  { id: "cathedral", name: "Cathedral", vi: "Nhà thờ lớn", scene: "street", x: 61, interior: "/scenes/cathedral.png", zone: "street", greet: "Wow! The cathedral is very old and very quiet inside." },
  { id: "station", name: "Railway Station", vi: "Nhà ga", scene: "street", x: 86, interior: "/scenes/station.png", zone: "street", greet: "All aboard! Our train to the natural wonders leaves soon." },
  { id: "desert", name: "Mui Ne Sand Dunes", vi: "Đồi cát Mũi Né", scene: "wonders", x: 14, interior: "/scenes/desert.png", zone: "desert", greet: "The sand dunes are golden and hot. Drink some water!" },
  { id: "waterfall", name: "Ban Gioc Waterfall", vi: "Thác Bản Giốc", scene: "wonders", x: 38, interior: "/scenes/waterfall.png", zone: "forest", greet: "Listen! The water is falling down the rocks. So beautiful!" },
  { id: "mountain", name: "Fansipan", vi: "Đỉnh Phan Xi Păng", scene: "wonders", x: 62, interior: null, zoomY: 35, zone: "forest", greet: "Fansipan is the highest mountain in Viet Nam. It's cold up here!" },
  { id: "bay", name: "Ha Long Bay", vi: "Vịnh Hạ Long", scene: "wonders", x: 86, interior: "/scenes/bay.png", zone: "sea", greet: "Welcome aboard! Ha Long Bay has nearly two thousand islands." },
];

export const UNIT5_ROUNDS = [round1, round2, round3, round4, round5, round6];

const unit5Data = {
  meta: UNIT5_META,
  teachers: TEACHERS,
  rounds: UNIT5_ROUNDS,
  round1, round2, round3, round4, round5, round6,
  unit4Warmup,
  landmarks: LANDMARKS,
  handbook: HANDBOOK,
  finalSoundTips: FINAL_SOUND_TIPS,
};
export default unit5Data;
