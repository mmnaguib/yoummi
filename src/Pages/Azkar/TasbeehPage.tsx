import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { RotateCcw, Save } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarHistoryDto, AzkarItemDto } from "../../interfaces/Azkar";
import { AzkarItemServices, AzkarLogServices } from "../../Services/AzkarServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { useToday } from "../../Utils/useToday";
import { TASBEEH_TARGETS } from "../../Utils/worship";
import { AddMyZikr } from "./AzkarPage";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";

/**
 * السبحة الإلكترونية:
 * تختار الذكر (من التسبيح العام أو أذكارك الخاصة) والعدد المستهدف وتعدّ،
 * والعدد بيتسجل في AzkarLogs (تلقائي لما توصل للهدف، أو بزرار حفظ)،
 * وتحت بيظهر قلت إيه وكام مرة النهارده.
 */
const TasbeehPage = () => {
  const { format } = useSettings();
  const today = useToday();

  const [items, setItems] = useState<AzkarItemDto[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [target, setTarget] = useState(33);
  const [count, setCount] = useState(0);
  const [saved, setSaved] = useState(0); // اللي اتحفظ من العدد الحالي
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<AzkarHistoryDto | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  // تعديل عدد سطر في السجل
  const [editLog, setEditLog] = useState<{ id: number; count: number } | null>(null);

  const n = format.number;
  const selected = useMemo(() => items.find((i) => i.id === selectedId) ?? null, [items, selectedId]);
  const unsaved = count - saved;

  const loadItems = useCallback(async () => {
    try {
      const [tasbeeh, mine] = await Promise.all([
        AzkarItemServices.getAll("Tasbeeh"),
        AzkarItemServices.getMine(),
      ]);
      const all = [...tasbeeh, ...mine];
      setItems(all);
      setSelectedId((id) => id ?? all[0]?.id ?? null);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الأذكار"));
    }
  }, []);

  const loadHistory = useCallback(() => {
    AzkarLogServices.getHistory(today)
      .then(setHistory)
      .catch(() => setHistory(null));
  }, [today]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // ============ الحفظ ============

  const save = useCallback(
    async (zikrId: number | null, amount: number) => {
      if (!zikrId || amount <= 0) return true;
      setSaving(true);
      try {
        await AzkarLogServices.add({ azkarItemId: zikrId, date: formatDateOnly(today), count: amount });
        loadHistory();
        return true;
      } catch (err) {
        toast.error(getErrorMessage(err, "تعذر حفظ التسبيح"));
        return false;
      } finally {
        setSaving(false);
      }
    },
    [today, loadHistory],
  );

  // نحفظ اللي فاضل لو خرج من الصفحة
  const latest = useRef({ selectedId, unsaved, save });
  latest.current = { selectedId, unsaved, save };
  useEffect(
    () => () => {
      const { selectedId: id, unsaved: left, save: s } = latest.current;
      if (left > 0) void s(id, left);
    },
    [],
  );

  const saveNow = async () => {
    const amount = unsaved;
    if (await save(selectedId, amount)) {
      setSaved((s) => s + amount);
      toast.success(`اتسجل ${n(amount)} مرة`);
    }
  };

  const saveEdit = async () => {
    if (!editLog || editLog.count < 1) return;
    try {
      const res = await AzkarLogServices.update(editLog.id, editLog.count);
      toast.success(res.message);
      setEditLog(null);
      loadHistory();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تعديل العدد"));
    }
  };

  // ============ العدّ ============

  const tap = () => {
    if (!selectedId) return;
    const next = count + 1;
    setCount(next);
    if (target > 0 && next % target === 0) {
      if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
      // وصل للهدف: نحفظ تلقائي
      const amount = next - saved;
      save(selectedId, amount).then((ok) => ok && setSaved((s) => s + amount));
    } else if (navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  const reset = async () => {
    if (unsaved > 0) await save(selectedId, unsaved);
    setCount(0);
    setSaved(0);
  };

  const choose = async (id: number) => {
    if (id === selectedId) return;
    // قبل ما نغيّر الذكر نحفظ عدد اللي قبله
    if (unsaved > 0) await save(selectedId, unsaved);
    setSelectedId(id);
    setCount(0);
    setSaved(0);
    const item = items.find((i) => i.id === id);
    if (item && item.repeatCount > 1) setTarget(item.repeatCount);
  };

  // المسافة أو Enter = ضغطة
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const round = target > 0 ? count % target : count;
  const laps = target > 0 ? Math.floor(count / target) : 0;
  const pct = target > 0 ? Math.round((round / target) * 100) : 0;

  // السيرفر بيخزن UTC، ولو الوقت راجع من غير Z نعتبره UTC
  const time = (iso: string) => format.time(new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + "Z"));

  return (
    <div className="page w-page">
      <header className="page-header">
        <div>
          <h1>📿 السبحة الإلكترونية</h1>
          <p className="muted">اختار الذكر والعدد وابدأ — بيتسجل لوحده لما توصل للعدد</p>
        </div>
        <Link to="/azkar" className="btn btn-secondary">
          الأذكار
        </Link>
      </header>

      <div className="w-two-cols">
        <div className="w-col-main">
          <section className="card w-tasbeeh">
            {/* اختيار الذكر */}
            <div className="w-zikr-picker">
              {items.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className={`chip ${i.id === selectedId ? "selected" : ""}`}
                  onClick={() => choose(i.id)}
                  title={i.text}
                >
                  {i.isMine && "⭐ "}
                  {i.title ?? (i.text.length > 30 ? i.text.slice(0, 30) + "…" : i.text)}
                </button>
              ))}
              <button type="button" className="chip w-add-chip" onClick={() => setShowAdd((s) => !s)}>
                {showAdd ? "إلغاء" : "+ ذكر جديد"}
              </button>
            </div>

            {showAdd && (
              <AddMyZikr
                onAdded={() => {
                  setShowAdd(false);
                  loadItems();
                }}
              />
            )}

            {selected && <p className="w-tasbeeh-text">{selected.text}</p>}

            {/* العدد المستهدف */}
            <div className="w-target-row">
              <span>العدد:</span>
              {TASBEEH_TARGETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip ${target === t ? "selected" : ""}`}
                  onClick={() => setTarget(t)}
                >
                  {n(t)}
                </button>
              ))}
              <button type="button" className={`chip ${target === 0 ? "selected" : ""}`} onClick={() => setTarget(0)}>
                مفتوح ∞
              </button>
              <input
                type="number"
                min={1}
                max={100000}
                className="w-target-input"
                value={target > 0 && !TASBEEH_TARGETS.includes(target) ? target : ""}
                placeholder="عدد تاني"
                onChange={(e) => setTarget(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>

            {/* الزرار الكبير */}
            <button
              type="button"
              className="w-sebha-btn"
              onClick={tap}
              disabled={!selectedId}
              style={{ "--progress": `${pct}%` } as React.CSSProperties}
              aria-label="سبّح"
            >
              <span className="w-sebha-count">{n(target > 0 ? round : count)}</span>
              {target > 0 && <small>من {n(target)}</small>}
            </button>

            <div className="w-tasbeeh-stats">
              <span>المجموع: {n(count)}</span>
              {laps > 0 && <span>الدورات: {n(laps)}</span>}
              <span className={unsaved > 0 ? "w-unsaved" : ""}>
                {unsaved > 0 ? `مش متسجل: ${n(unsaved)}` : "✓ متسجل"}
              </span>
            </div>

            <div className="w-tasbeeh-actions">
              <button type="button" className="btn btn-primary" onClick={saveNow} disabled={saving || unsaved <= 0}>
                <Save size={16} /> حفظ
              </button>
              <button type="button" className="btn btn-secondary" onClick={reset} disabled={saving || count === 0}>
                <RotateCcw size={16} /> من الأول
              </button>
            </div>
          </section>
        </div>

        {/* قلت إيه وكام مرة */}
        <aside className="w-col-side">
          <section className="card">
            <h3 className="w-section-title">
              النهارده <span>{n(history?.totalCount ?? 0)} مرة</span>
            </h3>
            {!history || history.totals.length === 0 ? (
              <p className="muted">لسه مسجلتش أي ذكر النهارده.</p>
            ) : (
              <>
                <ul className="w-history-totals">
                  {history.totals.map((t) => (
                    <li key={t.azkarItemId}>
                      <span>{t.title ?? t.text}</span>
                      <strong>{n(t.count)}</strong>
                    </li>
                  ))}
                </ul>
                <h4 className="w-sub-title">السجل</h4>
                <ul className="w-history-logs">
                  {history.logs.slice(0, 30).map((l) => (
                    <li key={l.id}>
                      <span className="w-log-text">{l.title ?? l.text}</span>
                      {editLog?.id === l.id ? (
                        <span className="w-log-edit">
                          <input
                            type="number"
                            min={1}
                            max={100000}
                            autoFocus
                            value={editLog.count}
                            onChange={(e) => setEditLog({ id: l.id, count: Math.max(1, Number(e.target.value) || 1) })}
                            onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                          />
                          <button type="button" className="w-edit-btn" onClick={saveEdit} title="حفظ">
                            ✓
                          </button>
                          <button type="button" className="w-edit-btn" onClick={() => setEditLog(null)} title="إلغاء">
                            ✕
                          </button>
                        </span>
                      ) : (
                        <span className="w-log-meta">
                          ×{n(l.count)} · {time(l.createdAt)}{" "}
                          <button
                            type="button"
                            className="w-edit-btn"
                            onClick={() => setEditLog({ id: l.id, count: l.count })}
                            title="تعديل العدد"
                          >
                            ✎
                          </button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};

export default TasbeehPage;
