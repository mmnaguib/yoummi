import { TaskDaySummaryDto, TaskDto, TaskRangeDto, TaskResponseDto } from "../interfaces/Task";
import { formatDateOnly } from "../Utils/DateFormat";
import axiosInstance from "./axiosInstance";

const TaskServices = {
  /** مهام يوم واحد (الافتراضي النهارده) */
  getDay: async (date: Date = new Date()) => {
    const res = await axiosInstance.get<TaskDaySummaryDto>("task", {
      params: { date: formatDateOnly(date) },
    });
    return res.data;
  },

  /** عدد المهام والمكتمل لكل يوم في فترة */
  getRange: async (from: Date, to: Date) => {
    const res = await axiosInstance.get<TaskRangeDto>("task/range", {
      params: { from: formatDateOnly(from), to: formatDateOnly(to) },
    });
    return res.data;
  },

  getOverdue: async (before: Date = new Date()) => {
    const res = await axiosInstance.get<TaskResponseDto[]>("task/overdue", {
      params: { before: formatDateOnly(before) },
    });
    return res.data;
  },

  add: async (task: TaskDto) => {
    const res = await axiosInstance.post<{ message: string; task: TaskResponseDto }>("task", task);
    return res.data;
  },

  update: async (id: number, task: TaskDto) => {
    const res = await axiosInstance.put<{ message: string; task: TaskResponseDto }>(`task/${id}`, task);
    return res.data;
  },

  toggle: async (id: number, isDone: boolean) => {
    const res = await axiosInstance.patch<TaskResponseDto>(`task/${id}/toggle`, { isDone });
    return res.data;
  },

  reorder: async (ids: number[]) => {
    await axiosInstance.put("task/reorder", { ids });
  },

  /** نقل اللي ماخلصش من الأيام اللي فاتت لليوم ده */
  moveUnfinished: async (to: Date, from?: Date) => {
    const res = await axiosInstance.post<{ message: string; moved: number }>("task/move-unfinished", {
      to: formatDateOnly(to),
      from: from ? formatDateOnly(from) : null,
    });
    return res.data;
  },

  remove: async (id: number) => {
    await axiosInstance.delete(`task/${id}`);
  },
};

export default TaskServices;
