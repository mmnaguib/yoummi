import { StatsDto, StatsPeriod } from "../interfaces/Stats";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

export const StatsServices = {
  /** كل إحصائيات الفترة لحد اليوم ده (حسب منطقة المستخدم) */
  get: async (period: StatsPeriod, to: Date) => {
    const res = await axiosInstance.get<StatsDto>("stats", { params: { period, to: formatDateOnly(to) } });
    return res.data;
  },
};
