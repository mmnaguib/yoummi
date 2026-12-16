import { INotificationSettings, INotificationSettingsResponse, ITodayNotifications } from "../interfaces/Notifications";
import axiosInstance from "./axiosInstance";

const NotificationServices = {
  publicKey: async () => {
    const res = await axiosInstance.get<{ publicKey: string }>("notifications/public-key");
    return res.data.publicKey;
  },

  getSettings: async () => {
    const res = await axiosInstance.get<INotificationSettingsResponse>("notifications/settings");
    return res.data;
  },

  saveSettings: async (data: INotificationSettings) => {
    const res = await axiosInstance.put<INotificationSettingsResponse>("notifications/settings", data);
    return res.data;
  },

  subscribe: async (sub: PushSubscriptionJSON, deviceName: string) => {
    const res = await axiosInstance.post<{ devicesCount: number }>("notifications/subscribe", {
      endpoint: sub.endpoint,
      keys: { p256dh: sub.keys?.p256dh, auth: sub.keys?.auth },
      deviceName,
    });
    return res.data;
  },

  unsubscribe: async (endpoint: string) => {
    const res = await axiosInstance.post<{ devicesCount: number }>("notifications/unsubscribe", { endpoint });
    return res.data;
  },

  /** إشعارات النهارده ومواعيدها وحالتها */
  today: async () => {
    const res = await axiosInstance.get<ITodayNotifications>("notifications/today");
    return res.data;
  },

  test: async () => {
    const res = await axiosInstance.post<{ sent: number }>("notifications/test");
    return res.data;
  },
};

export default NotificationServices;
