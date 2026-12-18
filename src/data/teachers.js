/* Vai trò 3 cô giáo dùng chung toàn game (một nguồn duy nhất):
   Ms Susu  – Màn chào mừng, hướng dẫn Spotlight đầu game, Level 1, Hộp thời gian giọng nói
   Ms Bobo  – Level 2, Level 3, Level 4 và toàn bộ Sổ tay
   Ms Khanh Khanh – Level 5, Level 6 (Boss) và màn Tổng kết hết ngày / Đi ngủ */
export { TEACHERS } from "./unit5Data.js";
export const LEVEL_TEACHER = { 1: "susu", 2: "bobo", 3: "bobo", 4: "bobo", 5: "khanh", 6: "khanh" };
export const SCREEN_TEACHER = { welcome: "susu", tour: "susu", capsule: "susu", handbook: "bobo", endOfDay: "khanh" };
export const TEACHER_INTRO = [
  { id: "susu", vi: "Chào bạn đến WonderHome, dẫn bạn đi một vòng, phụ trách Level 1 và Hộp giọng nói.", en: "Welcomes you, shows you around, and runs Level 1 and the Voice box." },
  { id: "bobo", vi: "Phụ trách Level 2, 3, 4 và Sổ tay từ vựng, ngữ pháp.", en: "Runs Levels 2, 3, 4 and the vocabulary & grammar Handbook." },
  { id: "khanh", vi: "Phụ trách Level 5, Level 6 (Boss) và tổng kết cuối ngày.", en: "Runs Level 5, the Level 6 Boss and your end-of-day summary." },
];
