import {
  CreatePrayerItemDto,
  CreatePrayerLogDto,
  PrayerDayDto,
  PrayerItemDto,
  PrayerLogDto,
  PrayerRangeDto,
  PrayerType,
  UpdatePrayerLogDto,
} from "../interfaces/Prayer";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

/** قائمة الصلوات (القراءة للكل، الإضافة للسوبر أدمن) */
export const PrayerItemServices = {
  getAll: async (type?: PrayerType) => {
    const res = await axiosInstance.get<PrayerItemDto[]>("prayer-items", { params: { type } });
    return res.data;
  },

  /** سوبر أدمن بس */
  add: async (dto: CreatePrayerItemDto) => {
    const res = await axiosInstance.post<{ message: string; prayer: PrayerItemDto }>("prayer-items", dto);
    return res.data;
  },
};

/** تسجيل الصلوات (إضافة وعرض بس) */
export const PrayerLogServices = {
  /** كل الصلوات + تسجيلي في اليوم ده */
  getDay: async (date: Date) => {
    const res = await axiosInstance.get<PrayerDayDto>("prayer-logs/day", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  getRange: async (from: Date, to: Date) => {
    const res = await axiosInstance.get<PrayerRangeDto>("prayer-logs/range", {
      params: { from: formatDateOnly(from), to: formatDateOnly(to) },
    });
    return res.data;
  },

  /** مرة واحدة لكل صلاة في اليوم */
  add: async (dto: CreatePrayerLogDto) => {
    const res = await axiosInstance.post<{ message: string; log: PrayerLogDto }>("prayer-logs", dto);
    return res.data;
  },

  /** تعديل الحالة والجماعة والملاحظات */
  update: async (id: number, dto: UpdatePrayerLogDto) => {
    const res = await axiosInstance.put<{ message: string; log: PrayerLogDto }>(`prayer-logs/${id}`, dto);
    return res.data;
  },
};
