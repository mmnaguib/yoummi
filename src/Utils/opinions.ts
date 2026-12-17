import { OpinionStatus, OpinionType } from "../interfaces/Opinion";

export const OPINION_TYPES: { value: OpinionType; label: string; icon: string; hint: string }[] = [
  { value: "Opinion", label: "رأي", icon: "💬", hint: "قولّنا انطباعك عن التطبيق" },
  { value: "Suggestion", label: "اقتراح", icon: "💡", hint: "فكرة أو ميزة نفسك تشوفها" },
  { value: "Complaint", label: "مشكلة / شكوى", icon: "⚠️", hint: "حاجة مش شغالة أو مضايقاك" },
];

export const OPINION_STATUSES: { value: OpinionStatus; label: string; icon: string }[] = [
  { value: "Pending", label: "قيد المراجعة", icon: "⏳" },
  { value: "Replied", label: "تم الرد", icon: "✅" },
  { value: "Closed", label: "مقفول", icon: "🔒" },
];

export const opinionTypeLabel = (t: OpinionType) => OPINION_TYPES.find((x) => x.value === t)?.label ?? t;
export const opinionTypeIcon = (t: OpinionType) => OPINION_TYPES.find((x) => x.value === t)?.icon ?? "💬";
export const opinionStatusLabel = (s: OpinionStatus) => OPINION_STATUSES.find((x) => x.value === s)?.label ?? s;
export const opinionStatusIcon = (s: OpinionStatus) => OPINION_STATUSES.find((x) => x.value === s)?.icon ?? "";

export const MAX_IMAGE_MB = 3;
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
