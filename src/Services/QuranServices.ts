import {
  QuranDayDto,
  QuranJuzDto,
  QuranLogDto,
  QuranLogInputDto,
  QuranPageText,
  QuranProgressDto,
  QuranRangeDto,
  QuranSurahDto,
  UpdateQuranProgressDto,
} from "../interfaces/Quran";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

// الفهرس ثابت، فبنحمّله مرة واحدة بس في الجلسة
let surahsCache: Promise<QuranSurahDto[]> | null = null;
let juzCache: Promise<QuranJuzDto[]> | null = null;

export const QuranServices = {
  getSurahs: () => {
    surahsCache ??= axiosInstance
      .get<QuranSurahDto[]>("quran/surahs")
      .then((r) => r.data)
      .catch((err) => {
        surahsCache = null;
        throw err;
      });
    return surahsCache;
  },

  getJuz: () => {
    juzCache ??= axiosInstance
      .get<QuranJuzDto[]>("quran/juz")
      .then((r) => r.data)
      .catch((err) => {
        juzCache = null;
        throw err;
      });
    return juzCache;
  },

  getProgress: async (date: Date) => {
    const res = await axiosInstance.get<QuranProgressDto>("quran/progress", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  updateProgress: async (dto: UpdateQuranProgressDto, date: Date) => {
    const res = await axiosInstance.put<QuranProgressDto>("quran/progress", dto, {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },
};

export const QuranLogServices = {
  getDay: async (date: Date) => {
    const res = await axiosInstance.get<QuranDayDto>("quran-logs/day", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  getRange: async (from: Date, to: Date) => {
    const res = await axiosInstance.get<QuranRangeDto>("quran-logs/range", {
      params: { from: formatDateOnly(from), to: formatDateOnly(to) },
    });
    return res.data;
  },

  add: async (dto: QuranLogInputDto) => {
    const res = await axiosInstance.post<{ message: string; log: QuranLogDto }>("quran-logs", dto);
    return res.data;
  },

  update: async (id: number, dto: QuranLogInputDto) => {
    const res = await axiosInstance.put<{ message: string; log: QuranLogDto }>(`quran-logs/${id}`, dto);
    return res.data;
  },
};

// ============ نص المصحف ============

const TEXT_API = "https://api.alquran.cloud/v1/page";
const EDITION = "quran-uthmani";
const pageCacheKey = (page: number) => `quran:${EDITION}:p${page}`;

/**
 * نص صفحة من المصحف (رواية حفص - الرسم العثماني) من alquran.cloud.
 * بنخزن كل صفحة في localStorage بعد أول مرة، فالقراءة بعد كده بتشتغل من غير نت.
 */
export async function getPageText(page: number): Promise<QuranPageText> {
  try {
    const cached = localStorage.getItem(pageCacheKey(page));
    if (cached) return JSON.parse(cached);
  } catch {
    /* التخزين مش متاح */
  }

  const res = await fetch(`${TEXT_API}/${page}/${EDITION}`);
  if (!res.ok) throw new Error("تعذر تحميل الصفحة");
  const json = await res.json();
  const data: QuranPageText = { page, ayahs: json.data.ayahs };

  try {
    localStorage.setItem(pageCacheKey(page), JSON.stringify(data));
  } catch {
    /* المساحة خلصت: مش مشكلة */
  }
  return data;
}

/** نحمّل الصفحة الجاية في الخلفية عشان التقليب يبقى سريع */
export function prefetchPage(page: number) {
  if (page < 1 || page > 604) return;
  getPageText(page).catch(() => undefined);
}
