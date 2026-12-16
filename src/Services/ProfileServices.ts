import { IAuthResponse, IChangePassword, IUpdateProfile, IUserResponse } from "../interfaces/Auth";
import authStorage from "../Utils/authStorage";
import axiosInstance from "./axiosInstance";

const ProfileServices = {
  update: async (data: IUpdateProfile) => {
    const res = await axiosInstance.put<IUserResponse>("auth/edit", data);
    return res.data;
  },

  /** السيرفر بيغيّر الـ SecurityStamp مع تغيير الباسورد، فبنحفظ التوكن الجديد على طول */
  changePassword: async (data: IChangePassword) => {
    const res = await axiosInstance.post<IAuthResponse>("auth/change-password", data);
    authStorage.save(res.data);
    return res.data;
  },

  uploadImage: async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const res = await axiosInstance.patch<IUserResponse & { imageUrl: string }>(
      "auth/uploadImage",
      form,
    );
    return res.data;
  },

  deleteImage: async () => {
    const res = await axiosInstance.delete<IUserResponse>("auth/image");
    return res.data;
  },
};

export default ProfileServices;
