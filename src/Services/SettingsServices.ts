import { IUserSettings, IUserSettingsResponse } from "../interfaces/Settings";
import axiosInstance from "./axiosInstance";

const SettingsServices = {
  get: async () => {
    const res = await axiosInstance.get<IUserSettingsResponse>("settings");
    return res.data;
  },

  save: async (data: IUserSettings) => {
    const res = await axiosInstance.put<IUserSettingsResponse>("settings", data);
    return res.data;
  },

  /** يرجّع الإعدادات الافتراضية */
  reset: async () => {
    const res = await axiosInstance.delete<IUserSettingsResponse>("settings");
    return res.data;
  },
};

export default SettingsServices;
