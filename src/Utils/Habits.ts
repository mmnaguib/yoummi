import {
  HabitCategory,
  HabitDto,
  HabitResponseDto,
  HabitTrackingType,
  WeekDay,
  WeekDaysValue,
} from "../interfaces/Habit";

// ============ الاختيارات والأسماء بالعربي ============

export const CATEGORY_OPTIONS: { value: HabitCategory; label: string; icon: string }[] = [
  { value: "Health", label: "الصحة", icon: "💧" },
  { value: "Fitness", label: "الرياضة", icon: "🏋️" },
  { value: "Learning", label: "التعلّم", icon: "📚" },
  { value: "Productivity", label: "الإنتاجية", icon: "🎯" },
  { value: "Lifestyle", label: "نمط الحياة", icon: "🌿" },
  { value: "Personal", label: "شخصي", icon: "🙂" },
  { value: "Other", label: "أخرى", icon: "✨" },
];

export const TRACKING_OPTIONS: { value: HabitTrackingType; label: string; hint: string }[] = [
  { value: "Check", label: "تمت / لا", hint: "زي النوم بدري أو الجيم" },
  { value: "Count", label: "بالعدد", hint: "زي 8 أكواب مية أو 10 صفحات قراءة" },
];

// الأسبوع بيبدأ بالسبت
export const WEEK_DAYS: { value: WeekDay; label: string; short: string }[] = [
  { value: "Saturday", label: "السبت", short: "سبت" },
  { value: "Sunday", label: "الأحد", short: "أحد" },
  { value: "Monday", label: "الاثنين", short: "اثنين" },
  { value: "Tuesday", label: "الثلاثاء", short: "ثلاثاء" },
  { value: "Wednesday", label: "الأربعاء", short: "أربعاء" },
  { value: "Thursday", label: "الخميس", short: "خميس" },
  { value: "Friday", label: "الجمعة", short: "جمعة" },
];

export const ALL_DAYS: WeekDay[] = WEEK_DAYS.map((d) => d.value);

export const UNIT_SUGGESTIONS = ["كوب", "صفحة", "دقيقة", "خطوة", "مرة", "ساعة", "كيلو"];

/** أيقونة العادة: من التصنيف */
export const categoryIcon = (category: HabitCategory) =>
  CATEGORY_OPTIONS.find((c) => c.value === category)?.icon ?? "✨";

export const categoryLabel = (category: HabitCategory) =>
  CATEGORY_OPTIONS.find((c) => c.value === category)?.label ?? category;

/**
 * تجميع أي قائمة حسب التصنيف، بنفس ترتيب CATEGORY_OPTIONS،
 * ومن غير المجموعات الفاضية. ترتيب العناصر جوه كل مجموعة بيفضل زي ما هو.
 */
export function groupByCategory<T>(items: T[], getCategory: (item: T) => HabitCategory) {
  return CATEGORY_OPTIONS.map((category) => ({
    ...category,
    items: items.filter((item) => getCategory(item) === category.value),
  })).filter((group) => group.items.length > 0);
}

// ============ أيام الأسبوع ============

// نفس قيم الـ [Flags] enum في السيرفر (لو رجع رقم بدل نص)
const DAY_FLAGS: Record<WeekDay, number> = {
  Saturday: 1,
  Sunday: 2,
  Monday: 4,
  Tuesday: 8,
  Wednesday: 16,
  Thursday: 32,
  Friday: 64,
};

/** "Saturday, Monday" أو "Everyday" أو رقم ← مصفوفة أيام */
export function parseScheduleDays(value: WeekDaysValue | number | null | undefined): WeekDay[] {
  if (value === null || value === undefined) return [];

  if (typeof value === "number") {
    return ALL_DAYS.filter((day) => (value & DAY_FLAGS[day]) !== 0);
  }

  const parts = value.split(",").map((p) => p.trim());
  if (parts.includes("Everyday")) return [...ALL_DAYS];
  return ALL_DAYS.filter((day) => parts.includes(day));
}

/** مصفوفة أيام ← النص اللي السيرفر بيفهمه */
export function serializeScheduleDays(days: WeekDay[]): WeekDaysValue {
  if (days.length === 0) return "None";
  if (ALL_DAYS.every((d) => days.includes(d))) return "Everyday";
  // نحافظ على ترتيب الأسبوع
  return ALL_DAYS.filter((d) => days.includes(d)).join(", ");
}

/** وصف الأيام بالعربي للعرض */
export function describeScheduleDays(value: WeekDaysValue): string {
  const days = parseScheduleDays(value);
  if (days.length === ALL_DAYS.length) return "كل يوم";
  if (days.length === 0) return "مفيش أيام";
  return WEEK_DAYS.filter((d) => days.includes(d.value))
    .map((d) => d.label)
    .join("، ");
}

/** وصف الهدف: "5 صفحة" أو "تمت / لا" */
export function describeTarget(habit: Pick<HabitResponseDto, "trackingType" | "targetValue" | "unit">) {
  return habit.trackingType === "Count"
    ? `${habit.targetValue ?? 0} ${habit.unit ?? ""}`.trim()
    : "تمت / لا";
}

// ============ الوقت ============

/** "07:30:00" ← "07:30" عشان input type="time" */
export const toTimeInput = (time: string | null) => (time ? time.slice(0, 5) : "");

/** "07:30" ← "07:30:00" عشان السيرفر */
export const fromTimeInput = (time: string) => (time ? `${time.slice(0, 5)}:00` : null);

// ============ الفورم ============

export interface HabitFormValues {
  title: string;
  category: HabitCategory;
  trackingType: HabitTrackingType;
  targetValue: string; // نص عشان الـ input، وبيتحول رقم وقت الإرسال
  unit: string;
  groupKey: string;
  days: WeekDay[];
  reminderTime: string; // "HH:mm"
  isActive: boolean;
  sortNumber: number;
}

export const emptyHabitForm: HabitFormValues = {
  title: "",
  category: "Other",
  trackingType: "Check",
  targetValue: "",
  unit: "",
  groupKey: "",
  days: [...ALL_DAYS],
  reminderTime: "",
  isActive: true,
  sortNumber: 0, // 0 = السيرفر يحطها آخر القائمة
};

export function habitToFormValues(habit: HabitResponseDto): HabitFormValues {
  return {
    title: habit.title,
    category: habit.category,
    trackingType: habit.trackingType,
    targetValue: habit.targetValue?.toString() ?? "",
    unit: habit.unit ?? "",
    groupKey: habit.groupKey ?? "",
    days: parseScheduleDays(habit.scheduleDays),
    reminderTime: toTimeInput(habit.reminderTime),
    isActive: habit.isActive,
    sortNumber: habit.sortNumber,
  };
}

/** بيرجع رسالة خطأ لو الفورم ناقص، أو null لو تمام (نفس قواعد السيرفر) */
export function validateHabitForm(values: HabitFormValues): string | null {
  if (!values.title.trim()) return "اكتب اسم العادة";
  if (values.title.trim().length > 100) return "اسم العادة طويل (أقصى حد 100 حرف)";
  if (values.days.length === 0) return "اختر يوم واحد على الأقل";

  if (values.trackingType === "Count") {
    const target = Number(values.targetValue);
    if (!values.targetValue || Number.isNaN(target) || target <= 0)
      return "اكتب الهدف كرقم أكبر من صفر";
    if (!values.unit.trim()) return "اكتب الوحدة (صفحة، مرة، دقيقة...)";
  }
  return null;
}

export function formValuesToDto(values: HabitFormValues): HabitDto {
  const isCount = values.trackingType === "Count";
  return {
    title: values.title.trim(),
    category: values.category,
    trackingType: values.trackingType,
    targetValue: isCount ? Number(values.targetValue) : null,
    unit: isCount ? values.unit.trim() : null,
    groupKey: values.groupKey.trim() || null,
    isActive: values.isActive,
    sortNumber: values.sortNumber,
    scheduleDays: serializeScheduleDays(values.days),
    reminderTime: fromTimeInput(values.reminderTime),
  };
}

/** عادة موجودة ← dto كامل (مفيد للتعديلات السريعة زي الإيقاف والتفعيل) */
export const habitToDto = (habit: HabitResponseDto): HabitDto =>
  formValuesToDto(habitToFormValues(habit));
