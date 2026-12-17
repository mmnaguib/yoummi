import { IAuthResponse, ILogin, IRegister, IRegisterResponse, IUser } from "../interfaces/Auth";
import authStorage from "../Utils/authStorage";
import axiosInstance from "./axiosInstance";

const AuthServices = {
  login: async (data: ILogin) => {
    const res = await axiosInstance.post<IAuthResponse>("auth/login", data);
    return res.data;
  },

  register: async (data: IRegister) => {
    const res = await axiosInstance.post<IRegisterResponse>("auth/register", data);
    return res.data;
  },

  me: async () => {
    const res = await axiosInstance.get<IUser>("auth/me");
    return res.data;
  },

  /** بنلغي الـ refresh token على السيرفر عشان مايتستخدمش تاني */
  logout: async () => {
    await axiosInstance.post("auth/logout", { refreshToken: authStorage.getRefreshToken() });
  },
};

export default AuthServices;
