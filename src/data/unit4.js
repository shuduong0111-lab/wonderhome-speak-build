/* ===========================================================================
   UNIT 4 · MY NEIGHBOURHOOD — "Phố Lạc Lối" (dữ liệu MVP, cùng khuôn 6 Level của Unit 5)
   Xưng hô tiếng Việt: "bạn". Chưa gắn vào engine (nhánh unit4).
   =========================================================================== */
export const UNIT4_META = {
  id: 4,
  title: "My Neighbourhood",
  titleVi: "Khu phố của em",
  story: {
    vi: "Cơn bão vừa cuốn bay chữ trên biển hiệu cả khu phố. Hãy nói đúng để gọi chữ và ánh đèn quay về!",
    en: "A storm blew away all the signs in town. Speak clearly to bring the words and lights back!",
  },
  rule: { vi: "Phố làm đúng y lời bạn nói", en: "The town does exactly what you say" },
  capsule: { vi: "Thả đèn hoa đăng", en: "Float a lantern", hint: { vi: "Ghi lại giọng bạn và thả đèn hoa đăng cuối ngày.", en: "Record your voice and float a lantern at the end of the day." } },
  prevUnitId: 3,
};

export const UNIT4_TEACHERS = { 1: "susu", 2: "bobo", 3: "bobo", 4: "bobo", 5: "khanh", 6: "khanh", intro: "susu", handbook: "bobo", endOfDay: "khanh" };

/* Toạ độ % trên bản đồ ngang 16:9 (tạm, chỉnh lại khi có ảnh bản đồ Unit 4) */
export const UNIT4_PLACES = {
  windchime: { x: 14, y: 78, vi: "Ngõ Chuông Gió", en: "Wind Chime Lane" },
  square: { x: 30, y: 62, vi: "Quảng trường", en: "Square" },
  scales: { x: 46, y: 70, vi: "Phố Cái Cân", en: "Scales Street" },
  cyclo: { x: 62, y: 56, vi: "Bến Xích Lô", en: "Cyclo Stop" },
  radio: { x: 74, y: 34, vi: "Đài Phát Thanh Phố", en: "Town Radio" },
  nightmarket: { x: 86, y: 70, vi: "Chợ Đêm", en: "Night Market" },
};

/* Thẻ "Oops! Try again?" — không hiện dấu X đỏ */
export const oops = (said, vi, en) => ({ said, vi, en });

export const UNIT4_LEVELS = [
  {
    n: 1, teacher: "susu", place: "windchime", kind: "sound",
    vi: "Phòng Thí Nghiệm Âm · Ngõ Chuông Gió", en: "Sound Lab · Wind Chime Lane",
    task: { vi: "Phân biệt /ɪ/ ngắn và /iː/ dài", en: "Tell short /ɪ/ from long /iː/" },
    shortI: ["noisy", "exciting", "expensive", "friendly"],
    longI: ["clean", "cheap", "peaceful", "convenient"],
    lenient: ["noisy", "friendly"], // chấp nhận /ɪ/ hoặc /i/ ở âm cuối
    strict: ["cheap", "clean", "expensive"],
    pairs: [["live", "leave"], ["ship", "sheep"], ["chip", "cheap"], ["sit", "seat"], ["fill", "feel"]],
    challenge: "The cheap chips are in the big green ship.",
    lengthBars: true, // dây đèn lồng ngắn (/ɪ/) và dài (/iː/)
    oops: [
      oops({ target: "I live here", heard: "I leave here" }, "Nhân vật xách vali ra ga, cả phố vẫy tay khóc!", "Your character packs a suitcase for the station and the whole street waves goodbye in tears!"),
      oops({ target: "A big ship", heard: "A big sheep" }, "Một con cừu khổng lồ đang trôi trên sông Hoài!", "A giant sheep is floating down the Hoai River!"),
    ],
    reward: { id: "wind_chime", vi: "Chuông gió", en: "Wind chime", hint: { vi: "Mở gợi ý: Ủng hiện đại", en: "Unlocks a hint: Modern boots" } },
  },
  {
    n: 2, teacher: "bobo", place: "square", kind: "vocab",
    vi: "Sức Mạnh Từ Vựng · Quảng trường", en: "Word Power · The Square",
    task: { vi: "Gọi đúng tên để biển hiệu sáng màu", en: "Say the names to light up the signs" },
    places: ["square", "art gallery", "cathedral", "temple", "railway station"],
    adjectives: [
      { w: "noisy", vi: "ồn ào", cue: { vi: "còi xe & quán xá", en: "horns and busy cafés" } },
      { w: "quiet", vi: "yên tĩnh", cue: { vi: "thì thầm nhẹ nhàng", en: "soft whispers" } },
      { w: "busy", vi: "nhộn nhịp", cue: { vi: "người qua lại tấp nập", en: "people rushing around" } },
      { w: "crowded", vi: "đông đúc", cue: { vi: "chen chúc đầy người", en: "packed with people" } },
      { w: "modern", vi: "hiện đại", cue: { vi: "toà nhà kính sáng loáng", en: "shiny glass buildings" } },
      { w: "boring", vi: "buồn tẻ", cue: { vi: "ngáp dài", en: "a big yawn" } },
      { w: "peaceful", vi: "yên bình", cue: { vi: "mèo nằm ngủ", en: "a sleeping cat" } },
      { w: "beautiful", vi: "đẹp", cue: { vi: "hoa nở rực rỡ", en: "flowers in bloom" } },
    ],
    signs: "grey-until-correct", // biển xám chỉ có icon, nói đúng thì sáng màu và hiện chữ
    reward: { id: "wooden_sign", vi: "Biển hiệu gỗ", en: "Wooden sign" },
  },
  {
    n: 3, teacher: "bobo", place: "scales", kind: "grammar",
    vi: "Xây Câu · Phố Cái Cân", en: "Sentence Builder · Scales Street",
    task: { vi: "So sánh hơn của tính từ", en: "Comparative adjectives" },
    rules: ["short + er (taller)", "double consonant (bigger, hotter)", "-y → -ier (noisier, busier, friendlier)", "long: more + adj (more peaceful)", "good → better, bad → worse", "quiet → quieter"],
    sentences: ["Binh Minh is noisier than Long Son.", "This building is taller than that one.", "The cathedral is taller than the temple.", "Hoi An is more peaceful than the city."],
    oops: [
      oops({ target: "Binh Minh is noisier than Long Son.", heard: "Long Son is noisier than Binh Minh." }, "Xe máy kéo hết về Long Sơn, trâu đeo tai nghe chống ồn!", "All the motorbikes rush to Long Son, and the buffaloes put on ear defenders!"),
      oops({ target: "This building is taller than that one.", heard: "more taller" }, "Tòa nhà cao vọt hai lần liền rồi gập cong như cọng bún!", "The building shoots up twice and bends like a noodle!"),
    ],
    reward: { id: "brass_scales", vi: "Cái cân đồng", en: "Brass scales" },
  },
  {
    n: 4, teacher: "bobo", place: "cyclo", kind: "chat",
    vi: "Trò Chuyện · Bến Xích Lô", en: "Chat Time · Cyclo Stop",
    task: { vi: "Hỏi và chỉ đường", en: "Ask for and give directions" },
    ask: ["Excuse me. Could you tell me the way to the cinema, please?", "Excuse me. Where's the nearest post office, please?"],
    give: ["Go straight.", "Go along this street.", "Turn left.", "Turn right.", "Cross the road.", "Take the first turning on the left.", "Take the second turning on the right.", "It's on your right.", "It's next to the bank."],
    deafGranny: { prompt: "Sorry? The first or the second turning?", answer: "The SECOND turning, on the LEFT." },
    oops: [
      oops({ target: "Turn left", heard: "Turn right" }, "Xích lô rẽ phải, lao vào hàng bóng bay, cả xe bay lên!", "The cyclo turns right into the balloon stall and floats away!"),
      oops({ target: "second turning", heard: "first turning" }, "Xe rẽ sớm, chui thẳng vào sân nhà bà cụ đang phơi chăn!", "The cyclo turns too early, right into Granny's yard full of drying blankets!"),
    ],
    reward: { id: "mini_cyclo", vi: "Xích lô mini", en: "Mini cyclo" },
  },
  {
    n: 5, teacher: "khanh", place: "radio", kind: "mission",
    vi: "Nhiệm Vụ · Đài Phát Thanh Phố", en: "Mission · Town Radio",
    task: { vi: "Thu bài hướng dẫn du khách qua 3 nơi ở Hội An", en: "Record an audio guide to 3 places in Hoi An" },
    stops: ["Chua Cau", "Tan Ky Old House", "Hoai River"],
    linkers: ["first", "then", "after that", "finally"],
    helpers: ["Let's go to Chua Cau.", "Shall we go there first?", "OK, sure."],
    check: { linkers: 4, stops: 3 }, // MVP: ghi âm, nghe lại, đếm đủ 4 từ nối & 3 địa điểm
    reward: { id: "old_radio", vi: "Chiếc radio cổ", en: "Old radio" },
  },
  {
    n: 6, teacher: "khanh", place: "nightmarket", kind: "boss",
    vi: "Thử Thách Boss · Chợ Đêm (Vẹt Cãi Ngược)", en: "Boss · Night Market (The Contrary Parrot)",
    task: { vi: "Sửa lời vẹt, chỉ đường đúng, nói về khu phố của bạn", en: "Correct the parrot, give the right way, talk about your neighbourhood" },
    rounds: [
      { parrot: "Long Son is noisier than Binh Minh!", answer: "No, it isn't. Binh Minh is noisier than Long Son." },
      { parrot: "Go straight. Take the first turning on the left!", answer: "Go straight. Take the first turning on the right." },
      { prompt: "What do you like / dislike about your neighbourhood?", minSentences: 4 },
    ],
    cheer: { vi: "Vẹt không chê đâu! Nghe lại câu mẫu rồi thử lần nữa nhé.", en: "The parrot isn't laughing! Listen to the model and try again." },
    reward: [{ id: "baby_parrot", vi: "Vẹt con (thú nuôi)", en: "Baby parrot (pet)" }, { id: "parrot_cape", vi: "Áo choàng lông vẹt", en: "Parrot-feather cape" }],
  },
];

/* --------------------------- SỔ TAY UNIT 4 (Ms Bobo) --------------------------- */
const V = (w, ipa, vi, ex) => ({ w, ipa, vi, ex });
export const UNIT4_HANDBOOK = {
  vocab: {
    places: [
      V("square", "/skweə(r)/", "quảng trường", "People meet in the square."),
      V("art gallery", "/ˈɑːt ˌɡæləri/", "phòng tranh", "The art gallery is next to the café."),
      V("cathedral", "/kəˈθiːdrəl/", "nhà thờ lớn", "The cathedral is very old."),
      V("temple", "/ˈtempl/", "đền", "There is a temple near my house."),
      V("railway station", "/ˈreɪlweɪ ˌsteɪʃn/", "nhà ga xe lửa", "The railway station is busy in the morning."),
      V("cinema", "/ˈsɪnəmə/", "rạp chiếu phim", "Let's go to the cinema tonight."),
      V("park", "/pɑːk/", "công viên", "The park is quiet and green."),
      V("café", "/ˈkæfeɪ/", "quán cà phê", "My mum likes the café on the corner."),
      V("bank", "/bæŋk/", "ngân hàng", "The post office is next to the bank."),
      V("gym", "/dʒɪm/", "phòng tập thể dục", "My brother goes to the gym every day."),
      V("bus stop", "/ˈbʌs stɒp/", "trạm xe buýt", "The bus stop is on your right."),
      V("post office", "/ˈpəʊst ˌɒfɪs/", "bưu điện", "Where's the nearest post office, please?"),
    ],
    adjectives: [
      V("noisy", "/ˈnɔɪzi/", "ồn ào", "My street is noisy at night."),
      V("quiet", "/ˈkwaɪət/", "yên tĩnh", "The library is quiet."),
      V("busy", "/ˈbɪzi/", "nhộn nhịp", "The market is busy on Sundays."),
      V("crowded", "/ˈkraʊdɪd/", "đông đúc", "The bus is crowded."),
      V("modern", "/ˈmɒdn/", "hiện đại", "There are many modern buildings."),
      V("boring", "/ˈbɔːrɪŋ/", "buồn tẻ", "The town is a bit boring."),
      V("peaceful", "/ˈpiːsfl/", "yên bình", "The countryside is peaceful."),
      V("beautiful", "/ˈbjuːtɪfl/", "đẹp", "Hoi An is beautiful."),
      V("exciting", "/ɪkˈsaɪtɪŋ/", "thú vị, sôi động", "The city is exciting."),
      V("expensive", "/ɪkˈspensɪv/", "đắt", "Food here is expensive."),
      V("cheap", "/tʃiːp/", "rẻ", "The street food is cheap."),
      V("clean", "/kliːn/", "sạch", "The streets are clean."),
      V("convenient", "/kənˈviːniənt/", "thuận tiện", "Living near the bus stop is convenient."),
      V("friendly", "/ˈfrendli/", "thân thiện", "My neighbours are friendly."),
    ],
    living: [
      V("suburbs", "/ˈsʌbɜːbz/", "vùng ngoại ô", "We live in the suburbs."),
      V("outdoor", "/ˈaʊtdɔː(r)/", "ngoài trời", "I like outdoor activities."),
      V("dislike", "/dɪsˈlaɪk/", "không thích", "I dislike the traffic."),
    ],
  },
  pronunciation: {
    mouth: [
      { sound: "/ɪ/", lips: { vi: "Môi thả lỏng, hơi mở", en: "Relaxed lips, slightly open" }, tongue: { vi: "Lưỡi cao vừa, hơi lùi", en: "Tongue high-mid, a little back" }, length: { vi: "Ngắn, gọn", en: "Short" }, tip: { vi: "Gần giống “i” trong “ít” nhưng ngắn hơn, bạn đừng kéo dài.", en: "Like a quick, short “i”. Don't stretch it." } },
      { sound: "/iː/", lips: { vi: "Môi kéo sang hai bên như cười", en: "Lips spread, like a smile" }, tongue: { vi: "Lưỡi cao, đẩy ra trước", en: "Tongue high and forward" }, length: { vi: "Dài, kéo hơi", en: "Long" }, tip: { vi: "Giống “i” kéo dài trong “đi”, bạn giữ âm lâu hơn một chút.", en: "Like a long “ee”. Hold it a little longer." } },
    ],
    shortWords: ["busy", "exciting", "expensive", "cinema", "gym", "dislike"],
    longWords: ["clean", "cheap", "peaceful", "convenient", "cathedral", "street"],
    note: { vi: "Theo SGK, âm cuối của “noisy”, “friendly” có thể đọc /i/ hoặc /ɪ/ đều được.", en: "In the textbook, the final sound of “noisy” and “friendly” can be /i/ or /ɪ/." },
    pairs: [["live", "leave"], ["ship", "sheep"], ["chip", "cheap"], ["sit", "seat"], ["fill", "feel"]],
    challenge: "The cheap chips are in the big green ship.",
  },
  grammar: {
    title: { vi: "So sánh hơn của tính từ", en: "Comparative adjectives" },
    rules: [
      { rule: "1 âm tiết: + er", ex: "tall → taller, cheap → cheaper" },
      { rule: "Tận cùng -e: + r", ex: "large → larger, nice → nicer" },
      { rule: "1 nguyên âm + 1 phụ âm: gấp đôi phụ âm + er", ex: "big → bigger, hot → hotter" },
      { rule: "Tận cùng -y: y → ier", ex: "noisy → noisier, busy → busier, friendly → friendlier" },
      { rule: "2 âm tiết khác: more + adj", ex: "modern → more modern, boring → more boring" },
      { rule: "3 âm tiết trở lên: more + adj", ex: "peaceful → more peaceful, expensive → more expensive" },
      { rule: "Bất quy tắc", ex: "good → better, bad → worse" },
    ],
    note: { vi: "Lưu ý: quiet → quieter.", en: "Note: quiet → quieter." },
    pattern: "A + be + adj-er / more adj + than + B",
    qa: [{ q: "Is your town noisier than Hoi An?", a: "Yes, it is. / No, it isn't. Hoi An is quieter." }],
    mistakes: [
      { wrong: "This building is more taller.", right: "This building is taller." },
      { wrong: "My street is noisyer.", right: "My street is noisier." },
      { wrong: "Binh Minh is noisier Long Son.", right: "Binh Minh is noisier than Long Son." },
      { wrong: "Hoi An more peaceful than the city.", right: "Hoi An is more peaceful than the city." },
    ],
  },
  phrases: {
    askWay: ["Excuse me. Could you tell me the way to the cinema, please?", "Excuse me. Where's the nearest post office, please?"],
    giveWay: ["Go straight.", "Go along this street.", "Turn left.", "Turn right.", "Cross the road.", "Take the first / second turning on the left / right.", "It's on your right / left.", "It's next to the bank."],
    sequence: ["First, ...", "Then, ...", "After that, ...", "Finally, ..."],
    suggest: ["Let's go to Chua Cau.", "Shall we go there first?", "OK, sure."],
    aboutYou: [
      { q: "Where do you live?", a: "I live in a small street near the park." },
      { q: "What is your neighbourhood like?", a: "It's quiet and peaceful." },
      { q: "What do you like about it?", a: "I like the friendly people and the clean streets." },
      { q: "What do you dislike about it?", a: "I dislike the noisy traffic." },
      { q: "Is it better than the city centre?", a: "Yes, it is. It's more peaceful." },
    ],
  },
  hoian: [
    { id: "chuacau", vi: "Chùa Cầu", en: "Chua Cau (Japanese Covered Bridge)", note: { vi: "Biểu tượng của Hội An, in trên tờ tiền 20.000 đồng.", en: "A symbol of Hoi An, printed on the 20,000-dong note." } },
    { id: "tanky", vi: "Nhà cổ Tấn Ký", en: "Tan Ky Old House", note: { vi: "Ngôi nhà gỗ cổ hơn 200 năm tuổi.", en: "A wooden house more than 200 years old." } },
    { id: "hoai", vi: "Sông Hoài", en: "Hoai River", note: { vi: "Nơi thả đèn hoa đăng mỗi tối.", en: "Where people float paper lanterns every evening." } },
  ],
};

/* Ảnh: chưa có ảnh riêng Unit 4 trong public/ (ngoài đảo islands/unit4.png) */
export const UNIT4_IMAGES = {
  map: null, // cần: public/scenes/unit4/unit4_region_map.png (16:9)
  scenes: { windchime: null, square: "/scenes/town_square.png", scales: null, cyclo: "/scenes/street.png", radio: null, nightmarket: null },
};
