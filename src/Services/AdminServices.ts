import { AdminStatsDto, AdminUserDto, PagedResult } from "../interfaces/Admin";
import { AdminOpinionDto, AdminOpinionsFilter, OpinionStatus } from "../interfaces/Opinion";
import axiosInstance from "./axiosInstance";

type AdminOpinionResponse = { message: string; opinion: AdminOpinionDto };

/** لوحة السوبر أدمن */
export const AdminServices = {
  getStats: async () => {
    const res = await axiosInstance.get<AdminStatsDto>("admin/stats");
    return res.data;
  },

  getUsers: async (params: { search?: string; page?: number; pageSize?: number } = {}) => {
    const res = await axiosInstance.get<PagedResult<AdminUserDto>>("admin/users", {
      params: { ...params, search: params.search?.trim() || undefined },
    });
    return res.data;
  },

  getOpinions: async (filter: AdminOpinionsFilter = {}) => {
    const res = await axiosInstance.get<PagedResult<AdminOpinionDto>>("admin/opinions", {
      params: { ...filter, search: filter.search?.trim() || undefined },
    });
    return res.data;
  },

  reply: async (id: number, reply: string) => {
    const res = await axiosInstance.put<AdminOpinionResponse>(`admin/opinions/${id}/reply`, { reply });
    return res.data;
  },

  setStatus: async (id: number, status: OpinionStatus) => {
    const res = await axiosInstance.patch<AdminOpinionResponse>(`admin/opinions/${id}/status`, { status });
    return res.data;
  },

  removeOpinion: async (id: number) => {
    const res = await axiosInstance.delete<{ message: string }>(`admin/opinions/${id}`);
    return res.data;
  },
};
