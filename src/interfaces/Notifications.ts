/** نفس NotificationSettingsDto في السيرفر — الأوقات "HH:mm:ss" */
export interface INotificationSettings {
  enabled: boolean;

  prayerAdhan: boolean;
  /** تنبيه قبل الأذان بالدقايق (0 = من غير) */
  prayerReminderMinutes: number;
  includeSunrise: boolean;

  morningAzkar: boolean;
  /** null = تلقائي بعد الفجر */
  morningAzkarTime: string | null;
  eveningAzkar: boolean;
  /** null = تلقائي بعد العصر */
  eveningAzkarTime: string | null;
  sleepAzkar: boolean;
  sleepAzkarTime: string;

  habits: boolean;
  tasks: boolean;
  taskReminderMinutes: number;

  wird: boolean;
  wirdTime: string;
}

export interface INotificationSettingsResponse extends INotificationSettings {
  devicesCount: number;
  missingLocation: boolean;
  isDefault: boolean;
}

export const DEFAULT_NOTIFICATION_SETTINGS: INotificationSettings = {
  enabled: true,
  prayerAdhan: true,
  prayerReminderMinutes: 0,
  includeSunrise: false,
  morningAzkar: true,
  morningAzkarTime: null,
  eveningAzkar: true,
  eveningAzkarTime: null,
  sleepAzkar: false,
  sleepAzkarTime: "22:30:00",
  habits: true,
  tasks: true,
  taskReminderMinutes: 10,
  wird: true,
  wirdTime: "21:00:00",
};

export interface ITodayNotifications {
  enabled: boolean;
  devicesCount: number;
  timeZone: string;
  /** الوقت دلوقتي على السيرفر بتوقيت المستخدم */
  serverNow: string;
  items: {
    title: string;
    body: string;
    /** "HH:mm" بتوقيت المستخدم */
    at: string;
    status: "sent" | "pending" | "missed";
  }[];
}
