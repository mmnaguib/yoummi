import {
  DailySummaryDto,
  HabitCategory,
  HabitDto,
  HabitLogDto,
  HabitLogResponseDto,
  HabitResponseDto,
  HabitsOverviewDto,
} from "../interfaces/Habit";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

interface CreateHabitResponse {
  message: string;
  habit: HabitResponseDto;
}

const HabitServices = {
  getAll: async (params?: { category?: HabitCategory; includeInactive?: boolean }) => {
    const res = await axiosInstance.get<HabitResponseDto[]>("habit", { params });
    return res.data;
  },

  getById: async (id: number) => {
    const res = await axiosInstance.get<HabitResponseDto>(`habit/${id}`);
    return res.data;
  },

  getDailyHabits: async (date: Date = new Date()) => {
    const res = await axiosInstance.get<DailySummaryDto>("habit/daily", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  /** إحصائيات كل العادات (الافتراضي آخر 30 يوم لحد asOf) - التواريخ "YYYY-MM-DD" */
  getStats: async (params?: { from?: string; to?: string; asOf?: string }) => {
    const res = await axiosInstance.get<HabitsOverviewDto>("habit/stats", { params });
    return res.data;
  },

  // السيرفر بيرجع 201 Created مش 200، فبنرجّع البيانات نفسها بدل ما نشيك على الـ status
  addHabit: async (habit: HabitDto) => {
    const res = await axiosInstance.post<CreateHabitResponse>("habit", habit);
    return res.data;
  },

  updateHabit: async (id: number, habit: HabitDto) => {
    const res = await axiosInstance.put<CreateHabitResponse>(`habit/${id}`, habit);
    return res.data;
  },

  deleteHabit: async (id: number) => {
    await axiosInstance.delete(`habit/${id}`);
  },

  // ============ السجلات ============
  // date بصيغة "YYYY-MM-DD"

  /** تسجيل اليوم أو تعديله (Check: ابعت status ، Count: ابعت value) */
  saveLog: async (habitId: number, date: string, log: HabitLogDto) => {
    const res = await axiosInstance.put<{ message: string; log: HabitLogResponseDto }>(
      `habit/${habitId}/logs/${date}`,
      log,
    );
    return res.data;
  },

  /** إلغاء تسجيل اليوم */
  deleteLog: async (habitId: number, date: string) => {
    await axiosInstance.delete(`habit/${habitId}/logs/${date}`);
  },
};

export default HabitServices;
