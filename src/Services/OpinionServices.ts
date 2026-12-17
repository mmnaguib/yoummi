import { CreateOpinionInput, OpinionDto, OpinionResponse } from "../interfaces/Opinion";
import axiosInstance from "./axiosInstance";

/** رايك يهمنا: آراء المستخدم الحالي */
export const OpinionServices = {
  getMine: async () => {
    const res = await axiosInstance.get<OpinionDto[]>("opinions");
    return res.data;
  },

  /** multipart عشان الصورة */
  add: async (input: CreateOpinionInput) => {
    const form = new FormData();
    form.append("title", input.title);
    form.append("description", input.description);
    form.append("type", input.type);
    if (input.rating) form.append("rating", String(input.rating));
    if (input.image) form.append("image", input.image);
    const res = await axiosInstance.post<OpinionResponse>("opinions", form);
    return res.data;
  },

  remove: async (id: number) => {
    const res = await axiosInstance.delete<{ message: string }>(`opinions/${id}`);
    return res.data;
  },
};
