import React from "react";
import { CheckCheck, ListChecks, Trophy } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import Ring from "./Ring";
import { DayData, dayAchievement, pct } from "./useDayData";

/** رسالة تشجيع حسب الإنجاز */
function cheer(p: number, total: number) {
  if (total === 0) return "يومك فاضي… ضيف مهمة أو عادة وابدأ 🌱";
  if (p === 100) return "يوم كامل! ما شاء الله 🏆";
  if (p >= 80) return `أنجزت ${p}% من أهداف اليوم`;
  if (p >= 50) return "نص الطريق… كمّل 💪";
  if (p > 0) return "بداية حلوة، كل خطوة بتفرق";
  return "يلا نبدأ اليوم بخطوة صغيرة";
}

/** ملخص اليوم: الإنجاز الكلي + المهام + العادات + رسالة تشجيع */
const DaySummary = ({ data }: { data: DayData }) => {
  const { format } = useSettings();
  const n = format.number;
  const all = dayAchievement(data);

  const tasksTotal = data.tasks?.total ?? 0;
  const tasksDone = data.tasks?.done ?? 0;
  const habitsTotal = data.habits?.total ?? 0;
  const habitsDone = data.habits?.completed ?? 0;

  return (
    <section className="d-summary" aria-label="ملخص اليوم">
      <div className="d-stat tint-green">
        <Ring value={all.pct} size={74} stroke={7}>
          <strong>{n(all.pct)}%</strong>
        </Ring>
        <div className="d-stat-text">
          <span>إجمالي إنجاز اليوم</span>
          <small>
            {n(all.done)} من {n(all.total)} بند
          </small>
        </div>
      </div>

      <div className="d-stat tint-blue">
        <Ring value={pct(tasksDone, tasksTotal)} size={58} stroke={6} color="var(--accent-blue)">
          <ListChecks size={20} />
        </Ring>
        <div className="d-stat-text">
          <span>المهام المكتملة</span>
          <strong>
            {n(tasksDone)} / {n(tasksTotal)}
          </strong>
          <small>{tasksTotal - tasksDone > 0 ? `فاضل ${n(tasksTotal - tasksDone)}` : tasksTotal ? "خلصت كلها ✓" : "مفيش مهام"}</small>
        </div>
      </div>

      <div className="d-stat tint-green">
        <Ring value={pct(habitsDone, habitsTotal)} size={58} stroke={6}>
          <CheckCheck size={20} />
        </Ring>
        <div className="d-stat-text">
          <span>العادات المكتملة</span>
          <strong>
            {n(habitsDone)} / {n(habitsTotal)}
          </strong>
          <small>
            {habitsTotal - habitsDone > 0 ? `فاضل ${n(habitsTotal - habitsDone)}` : habitsTotal ? "خلصت كلها ✓" : "مفيش عادات النهارده"}
          </small>
        </div>
      </div>

      <div className="d-stat tint-purple d-cheer">
        <span className="d-trophy" aria-hidden>
          <Trophy size={22} />
        </span>
        <div className="d-stat-text">
          <span>{cheer(all.pct, all.total)}</span>
          <div className="d-bar">
            <span style={{ width: `${all.pct}%` }} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default DaySummary;
