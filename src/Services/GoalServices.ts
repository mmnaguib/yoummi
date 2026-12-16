import { GoalDto, GoalInputDto, GoalStatus, GoalsFilter, GoalsSummaryDto } from "../interfaces/Goal";
import axiosInstance from "./axiosInstance";

type GoalResponse = { message: string; goal: GoalDto };

export const GoalServices = {
  getAll: async (filter: GoalsFilter = {}) => {
    const res = await axiosInstance.get<GoalDto[]>("goals", { params: filter });
    return res.data;
  },

  getSummary: async () => {
    const res = await axiosInstance.get<GoalsSummaryDto>("goals/summary");
    return res.data;
  },

  add: async (dto: GoalInputDto) => {
    const res = await axiosInstance.post<GoalResponse>("goals", dto);
    return res.data;
  },

  update: async (id: number, dto: GoalInputDto) => {
    const res = await axiosInstance.put<GoalResponse>(`goals/${id}`, dto);
    return res.data;
  },

  /** الحالة بتتظبط لوحدها: 0 = لسه، 100 = خلص */
  setProgress: async (id: number, progress: number) => {
    const res = await axiosInstance.patch<GoalResponse>(`goals/${id}/progress`, { progress });
    return res.data;
  },

  setStatus: async (id: number, status: GoalStatus) => {
    const res = await axiosInstance.patch<GoalResponse>(`goals/${id}/status`, { status });
    return res.data;
  },

  remove: async (id: number) => {
    const res = await axiosInstance.delete<{ message: string }>(`goals/${id}`);
    return res.data;
  },
};
