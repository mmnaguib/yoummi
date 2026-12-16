import { NoteCountsDto, NoteDto, NoteInputDto, NotesFilter } from "../interfaces/Note";
import axiosInstance from "./axiosInstance";

type NoteResponse = { message: string; note: NoteDto };

export const NoteServices = {
  getAll: async (filter: NotesFilter = {}) => {
    const res = await axiosInstance.get<NoteDto[]>("notes", {
      params: { ...filter, search: filter.search?.trim() || undefined },
    });
    return res.data;
  },

  getCounts: async () => {
    const res = await axiosInstance.get<NoteCountsDto>("notes/counts");
    return res.data;
  },

  add: async (dto: NoteInputDto) => {
    const res = await axiosInstance.post<NoteResponse>("notes", dto);
    return res.data;
  },

  update: async (id: number, dto: NoteInputDto) => {
    const res = await axiosInstance.put<NoteResponse>(`notes/${id}`, dto);
    return res.data;
  },

  togglePin: async (id: number) => {
    const res = await axiosInstance.patch<NoteResponse>(`notes/${id}/pin`);
    return res.data;
  },

  toggleArchive: async (id: number) => {
    const res = await axiosInstance.patch<NoteResponse>(`notes/${id}/archive`);
    return res.data;
  },

  remove: async (id: number) => {
    const res = await axiosInstance.delete<{ message: string }>(`notes/${id}`);
    return res.data;
  },
};
