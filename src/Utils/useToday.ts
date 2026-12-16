import { useMemo } from "react";
import { useFormatter } from "../Context/SettingsContext";

/** "النهارده" حسب المنطقة الزمنية في إعدادات المستخدم (ثابت طول اليوم عشان الـ effects) */
export function useToday() {
  const format = useFormatter();
  const key = format.today().toDateString();
  return useMemo(() => new Date(key), [key]);
}

export const addDays = (d: Date, days: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
};
