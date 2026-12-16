import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

const HabitLogsServices = {
    GetLogByDate: async (habitId: number, date: Date = new Date()) => {
        const formattedDate = formatDateOnly(date); // مثال: "2026-12-13"
        const res = await axiosInstance.get(`Habit/${habitId}/logs/${formattedDate}`);
        return res.data;
    },

    GetLogsRange: async (habitId: number, from?: Date, to: Date = new Date()) => {
        const params: Record<string, string> = {
            to: formatDateOnly(to),
        };
        if (from) {
            params.from = formatDateOnly(from);
        }

        const res = await axiosInstance.get(`Habit/${habitId}/logs`, { params });
        return res.data;
    },
};

export default HabitLogsServices;