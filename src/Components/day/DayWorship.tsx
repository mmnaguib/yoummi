import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Check, X } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarSummaryDto } from "../../interfaces/Azkar";
import { PrayerDayDto, PrayerDayItemDto } from "../../interfaces/Prayer";
import { QuranProgressDto } from "../../interfaces/Quran";
import { PrayerLogServices } from "../../Services/PrayerServices";
import { getErrorMessage } from "../../Utils/apiError";
import { getPrayerDay } from "../../Utils/prayerTimes";
import { azkarCategoryIcon, azkarCategoryLabel, prayerStatusLabel, SLOT_TO_TIME_KEY, slotIcon } from "../../Utils/worship";
import { pct } from "./useDayData";

type Tab = "prayers" | "azkar" | "quran";

interface Props {
  prayers: PrayerDayDto | null;
  azkar: AzkarSummaryDto | null;
  quran: QuranProgressDto | null;
  onPrayerLogged: () => void;
}

/** عباداتي اليوم: الصلوات (تسجيل سريع) + ملخص الأذكار + الورد، وكل تبويب له زرار يفتح الموديول */
const DayWorship = ({ prayers, azkar, quran, onPrayerLogged }: Props) => {
  const { settings, format } = useSettings();
  const n = format.number;
  const [tab, setTab] = useState<Tab>("prayers");
  const [saving, setSaving] = useState<number | null>(null);

  const times = useMemo(() => getPrayerDay(settings), [settings]);
  const fard = prayers?.items.filter((i) => i.prayer.type === "Fard") ?? [];

  const timeOf = (item: PrayerDayItemDto) => {
    const key = SLOT_TO_TIME_KEY[item.prayer.slot];
    const t = key && times?.times.find((p) => p.key === key);
    return t ? format.time(t.time) : null;
  };

  // تسجيل سريع "في وقتها" — والتعديل من صفحة الصلاة
  const quickLog = async (item: PrayerDayItemDto) => {
    if (item.log || saving || !prayers) return;
    setSaving(item.prayer.id);
    try {
      await PrayerLogServices.add({ prayerItemId: item.prayer.id, date: prayers.date, status: "OnTime", inJamaah: false });
      toast.success(`اتسجلت ${item.prayer.name} في وقتها`);
      onPrayerLogged();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تسجيل الصلاة"));
    } finally {
      setSaving(null);
    }
  };

  const tabs: { value: Tab; label: string }[] = [
    { value: "prayers", label: "الصلوات" },
    { value: "azkar", label: "الأذكار" },
    { value: "quran", label: "القرآن" },
  ];

  const goal = quran?.dailyGoalPages ?? 0;
  const read = quran?.todayPages ?? 0;

  return (
    <section className="card d-card d-worship">
      <header className="d-card-head">
        <h2>
          <span className="d-head-emoji" aria-hidden>
            🕌
          </span>
          عباداتي اليوم
        </h2>
        {prayers && (
          <span className="d-pill">
            {n(prayers.fardDone)}/{n(prayers.fardTotal)} فروض
          </span>
        )}
      </header>

      <div className="d-tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            className={tab === t.value ? "selected" : ""}
            onClick={() => setTab(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "prayers" && (
        <>
          <div className="d-prayers">
            {fard.map((item) => {
              const st = item.log?.status;
              const done = !!item.log && st !== "Missed";
              return (
                <button
                  key={item.prayer.id}
                  type="button"
                  className={`d-prayer ${done ? "done" : st === "Missed" ? "missed" : ""}`}
                  onClick={() => quickLog(item)}
                  disabled={saving === item.prayer.id}
                  title={item.log ? prayerStatusLabel(item.log.status) : "اضغط لو صليتها في وقتها"}
                >
                  <span className="d-prayer-icon">{slotIcon(item.prayer.slot)}</span>
                  <strong>{item.prayer.name}</strong>
                  <small>{timeOf(item) ?? " "}</small>
                  <span className="d-prayer-state">
                    {done ? <Check size={13} strokeWidth={3} /> : st === "Missed" ? <X size={13} strokeWidth={3} /> : null}
                  </span>
                </button>
              );
            })}
            {!prayers && <p className="muted">جاري التحميل...</p>}
          </div>
          <Link to="/prayers" className="d-more">
            السنن والتفاصيل وتعديل التسجيل ←
          </Link>
        </>
      )}

      {tab === "azkar" && (
        <>
          <ul className="d-azkar-list">
            {(azkar?.categories ?? []).map((c) => (
              <li key={c.category}>
                <Link to={`/azkar?category=${c.category}`}>
                  <span>
                    {azkarCategoryIcon(c.category)} {azkarCategoryLabel(c.category)}
                  </span>
                  <span className="d-azkar-count">
                    {n(c.completed)}/{n(c.total)}
                  </span>
                  <div className="d-bar">
                    <span style={{ width: `${pct(c.completed, c.total)}%` }} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/azkar" className="d-more">
            افتح الأذكار ←
          </Link>
        </>
      )}

      {tab === "quran" && (
        <>
          <div className="d-quran-mini">
            <div>
              <small className="muted">ورد النهارده</small>
              <strong>
                {n(read)} / {n(goal)} صفحة
              </strong>
              <div className="d-bar">
                <span style={{ width: `${pct(read, goal)}%` }} />
              </div>
            </div>
            <div>
              <small className="muted">العلامة</small>
              <strong>🔖 صفحة {n(quran?.lastPage ?? 1)}</strong>
            </div>
          </div>
          <Link to={`/quran/page/${quran?.lastPage ?? 1}`} className="d-more">
            كمّل القراءة ←
          </Link>
        </>
      )}
    </section>
  );
};

export default DayWorship;
