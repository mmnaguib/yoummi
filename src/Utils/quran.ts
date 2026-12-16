import { QuranLogType, QuranSurahDto } from "../interfaces/Quran";

export const TOTAL_PAGES = 604;

export const QURAN_LOG_TYPES: { value: QuranLogType; label: string; icon: string }[] = [
  { value: "Reading", label: "قراءة", icon: "📖" },
  { value: "Memorization", label: "حفظ", icon: "🧠" },
  { value: "Revision", label: "مراجعة", icon: "🔁" },
];

export const quranLogTypeLabel = (t: QuranLogType) => QURAN_LOG_TYPES.find((o) => o.value === t)?.label ?? t;

export const clampPage = (p: number) => Math.min(TOTAL_PAGES, Math.max(1, Math.round(p) || 1));

/** السورة اللي الصفحة فيها (آخر سورة بدأت قبلها أو فيها) */
export function surahForPage(surahs: QuranSurahDto[], page: number) {
  let found: QuranSurahDto | undefined;
  for (const s of surahs) {
    if (s.startPage <= page) found = s;
    else break;
  }
  return found;
}

/** اسم السورة من غير "سُورَةُ" اللي في الـ API */
export const cleanSurahName = (name: string) => name.replace(/^سُورَةُ\s*/, "");

const stripMarks = (s: string) => s.replace(/[ً-ٰٟۖ-ۭ﻿]/g, "").replace(/\s+/g, " ").trim();
const BASMALA_PLAIN = stripMarks("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ");

/**
 * أول آية في كل سورة (غير الفاتحة والتوبة) نصها في الـ API بيبدأ بالبسملة،
 * فبنشيلها من الآية ونعرضها لوحدها فوق السورة.
 */
export function splitBasmala(text: string, surah: number, numberInSurah: number) {
  const clean = text.replace(/﻿/g, "");
  if (numberInSurah !== 1 || surah === 1 || surah === 9) return { basmala: false, text: clean };

  const words = clean.split(" ");
  // البسملة 4 كلمات
  if (words.length > 4 && stripMarks(words.slice(0, 4).join(" ")) === BASMALA_PLAIN) {
    return { basmala: true, text: words.slice(4).join(" ") };
  }
  return { basmala: true, text: clean };
}

/** رقم الآية بالأرقام العربية جوه ﴿ ﴾ */
export const ayahMarker = (n: number) => `﴿${n.toLocaleString("ar-EG")}﴾`;
