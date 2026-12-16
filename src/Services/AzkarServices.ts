import {
  AzkarCategory,
  AzkarDayDto,
  AzkarHistoryDto,
  AzkarItemDto,
  AzkarSummaryDto,
  CreateAzkarItemDto,
  CreateAzkarLogDto,
  CreateAzkarLogResponse,
  CreateMyAzkarItemDto,
  UpdateAzkarLogResponse,
} from "../interfaces/Azkar";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

/** الأذكار: العامة (السوبر أدمن بيضيفها) + الخاصة بالمستخدم */
export const AzkarItemServices = {
  getAll: async (category?: AzkarCategory) => {
    const res = await axiosInstance.get<AzkarItemDto[]>("azkar-items", { params: { category } });
    return res.data;
  },

  getMine: async () => {
    const res = await axiosInstance.get<AzkarItemDto[]>("azkar-items/mine");
    return res.data;
  },

  /** ذكر عام — سوبر أدمن بس */
  add: async (dto: CreateAzkarItemDto) => {
    const res = await axiosInstance.post<{ message: string; zikr: AzkarItemDto }>("azkar-items", dto);
    return res.data;
  },

  /** ذكر خاص بيا */
  addMine: async (dto: CreateMyAzkarItemDto) => {
    const res = await axiosInstance.post<{ message: string; zikr: AzkarItemDto }>("azkar-items/mine", dto);
    return res.data;
  },
};

/** تسجيل الأذكار والتسبيح (إضافة وعرض وتعديل العدد) */
export const AzkarLogServices = {
  getDay: async (date: Date, category?: AzkarCategory) => {
    const res = await axiosInstance.get<AzkarDayDto>("azkar-logs/day", {
      params: { date: formatDateOnly(date), category },
    });
    return res.data;
  },

  getSummary: async (date: Date) => {
    const res = await axiosInstance.get<AzkarSummaryDto>("azkar-logs/summary", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  /** قلت إيه وكام مرة في اليوم */
  getHistory: async (date: Date) => {
    const res = await axiosInstance.get<AzkarHistoryDto>("azkar-logs/history", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  /** بيضيف العدد على اللي اتقال قبل كده في نفس اليوم */
  add: async (dto: CreateAzkarLogDto) => {
    const res = await axiosInstance.post<CreateAzkarLogResponse>("azkar-logs", dto);
    return res.data;
  },

  /** تعديل عدد سطر في السجل */
  update: async (id: number, count: number) => {
    const res = await axiosInstance.put<UpdateAzkarLogResponse>(`azkar-logs/${id}`, { count });
    return res.data;
  },
};
