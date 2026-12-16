import React, { useEffect, useRef, useState } from "react";

/*
 * رسوم SVG خفيفة للإحصائيات (من غير مكتبات).
 * الوقت بيمشي من اليمين للشمال (RTL): أقدم حاجة على اليمين.
 * كل الرسوم ليها tooltip بالماوس/اللمس، والألوان من متغيرات CSS.
 */

/** عرض العنصر (بيتحدّث مع تغيير حجم الشاشة) */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

// ================== Tooltip ==================

export interface Tip {
  x: number;
  y: number;
  title: string;
  rows: { label: string; value: string; color?: string }[];
}

export const ChartTip = ({ tip, width }: { tip: Tip | null; width: number }) => {
  if (!tip) return null;
  // نخلي الـ tooltip جوه حدود الرسم
  const left = Math.min(Math.max(tip.x, 90), Math.max(90, width - 90));
  return (
    <div className="st-tip" style={{ left, top: tip.y }} role="status">
      <strong>{tip.title}</strong>
      {tip.rows.map((r) => (
        <span key={r.label}>
          {r.color && <i style={{ background: r.color }} />}
          {r.label}: <b>{r.value}</b>
        </span>
      ))}
    </div>
  );
};

// ================== خط (أكتر من سلسلة) ==================

export interface LineSeries {
  name: string;
  color: string;
  /** null = مفيش بيانات في النقطة دي */
  values: (number | null)[];
}

interface LineProps {
  labels: string[];
  titles: string[];
  series: LineSeries[];
  height?: number;
  /** أقصى قيمة على المحور (100 للنسب) */
  max?: number;
  unit?: string;
  format: (n: number) => string;
}

export const LineChart = ({ labels, titles, series, height = 240, max = 100, unit = "%", format }: LineProps) => {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const pad = { top: 14, right: 14, bottom: 26, left: 34 };
  const w = Math.max(0, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const n = labels.length;
  const step = n > 1 ? w / (n - 1) : 0;
  // RTL: أول نقطة على اليمين
  const x = (i: number) => pad.left + (n > 1 ? w - i * step : w / 2);
  const y = (v: number) => pad.top + h - (Math.min(v, max) / max) * h;
  const ticks = [0, 25, 50, 75, 100].map((t) => (t / 100) * max);
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / 46))));

  const path = (values: (number | null)[]) => {
    let d = "";
    let open = false;
    values.forEach((v, i) => {
      if (v == null) {
        open = false;
        return;
      }
      d += `${open ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      open = true;
    });
    return d;
  };

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = n > 1 ? Math.round((w - px) / step) : 0;
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const tip: Tip | null =
    hover == null
      ? null
      : {
          x: x(hover),
          y: pad.top,
          title: titles[hover],
          rows: series.map((s) => ({
            label: s.name,
            value: s.values[hover] == null ? "—" : `${format(s.values[hover]!)}${unit}`,
            color: s.color,
          })),
        };

  return (
    <div className="st-chart" ref={ref}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={series.map((s) => s.name).join("، ")}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={pad.left + w} y1={y(t)} y2={y(t)} className="st-grid" />
              <text x={pad.left - 6} y={y(t) + 4} className="st-axis" textAnchor="end">
                {format(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            i % labelEvery === 0 ? (
              <text key={i} x={x(i)} y={height - 6} className="st-axis" textAnchor="middle">
                {l}
              </text>
            ) : null,
          )}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + h} className="st-cross" />}
          {series.map((s) => (
            <path key={s.name} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {/* نقط: لو النقط قليلة أو عند الـ hover */}
          {series.map((s) =>
            s.values.map((v, i) =>
              v != null && (n <= 14 || i === hover) ? (
                <circle key={`${s.name}-${i}`} cx={x(i)} cy={y(v)} r={i === hover ? 5 : 3.5} fill={s.color} className="st-dot" />
              ) : null,
            ),
          )}
          <rect
            x={pad.left - step / 2}
            y={pad.top}
            width={w + step}
            height={h}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
          />
        </svg>
      )}
      <ChartTip tip={tip} width={width} />
    </div>
  );
};

// ================== أعمدة (عمود متقسم: المتعمل + الباقي) ==================

export interface ColumnDatum {
  label: string;
  title: string;
  /** الجزء الملون */
  value: number;
  /** المجموع (الجزء الرمادي = total - value). من غيره العمود كله ملون */
  total?: number;
}

interface ColumnProps {
  data: ColumnDatum[];
  color: string;
  height?: number;
  valueLabel: string;
  restLabel?: string;
  /** خط مرجعي (زي الورد اليومي) */
  target?: { value: number; label: string };
  format: (n: number) => string;
}

export const ColumnChart = ({ data, color, height = 220, valueLabel, restLabel, target, format }: ColumnProps) => {
  const { ref, width } = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const pad = { top: 12, right: 8, bottom: 26, left: 34 };
  const w = Math.max(0, width - pad.left - pad.right);
  const h = height - pad.top - pad.bottom;
  const n = data.length;
  const maxVal = Math.max(1, target?.value ?? 0, ...data.map((d) => d.total ?? d.value));
  const niceMax = Math.ceil(maxVal / 5) * 5 || 5;
  const slot = n ? w / n : 0;
  const barW = Math.max(3, Math.min(34, slot * 0.62));
  const cx = (i: number) => pad.left + w - (i + 0.5) * slot; // RTL
  const y = (v: number) => pad.top + h - (v / niceMax) * h;
  const ticks = [0, 0.5, 1].map((t) => Math.round(t * niceMax));
  const labelEvery = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / 40))));
  const r = Math.min(4, barW / 2);

  /** عمود بأركان مدورة فوق بس، لازق في خط الصفر */
  const bar = (x: number, top: number, bottom: number) => {
    const hh = bottom - top;
    if (hh <= 0) return "";
    const rr = Math.min(r, hh);
    return `M${x},${bottom} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + barW - rr} Q${x + barW},${top} ${x + barW},${top + rr} V${bottom} Z`;
  };

  const d = hover == null ? null : data[hover];
  const tip: Tip | null = d
    ? {
        x: cx(hover!),
        y: pad.top,
        title: d.title,
        rows: [
          { label: valueLabel, value: format(d.value), color },
          ...(d.total != null && restLabel ? [{ label: restLabel, value: format(Math.max(0, d.total - d.value)) }] : []),
        ],
      }
    : null;

  return (
    <div className="st-chart" ref={ref}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={valueLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={pad.left + w} y1={y(t)} y2={y(t)} className="st-grid" />
              <text x={pad.left - 6} y={y(t) + 4} className="st-axis" textAnchor="end">
                {format(t)}
              </text>
            </g>
          ))}
          {data.map((item, i) => {
            const x = cx(i) - barW / 2;
            const base = y(0);
            const total = item.total ?? item.value;
            return (
              <g key={i} className={hover != null && hover !== i ? "st-dim" : ""}>
                {item.total != null && total > item.value && (
                  // الباقي فوق المتعمل بفاصل 2px
                  <path d={bar(x, y(total), y(item.value) - (item.value > 0 ? 2 : 0))} className="st-rest" />
                )}
                <path d={bar(x, y(item.value), base)} fill={color} />
                {i % labelEvery === 0 && (
                  <text x={cx(i)} y={height - 6} className="st-axis" textAnchor="middle">
                    {item.label}
                  </text>
                )}
                <rect
                  x={cx(i) - slot / 2}
                  y={pad.top}
                  width={slot}
                  height={h}
                  fill="transparent"
                  onPointerEnter={() => setHover(i)}
                  onPointerDown={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                />
              </g>
            );
          })}
          {target && target.value > 0 && (
            <g>
              <line x1={pad.left} x2={pad.left + w} y1={y(target.value)} y2={y(target.value)} className="st-target" />
              <text x={pad.left + 4} y={y(target.value) - 5} className="st-axis st-target-label">
                {target.label}
              </text>
            </g>
          )}
        </svg>
      )}
      <ChartTip tip={tip} width={width} />
    </div>
  );
};

// ================== أشرطة أفقية (ترتيب / مقارنة) ==================

export interface BarRow {
  key: string;
  label: React.ReactNode;
  /** 0 - 100 */
  value: number;
  /** النص على الشمال */
  valueText: string;
  sub?: string;
  highlight?: boolean;
  color?: string;
}

export const BarList = ({ rows, color = "var(--primary-green)" }: { rows: BarRow[]; color?: string }) => (
  <ul className="st-barlist">
    {rows.map((r) => (
      <li key={r.key} className={r.highlight ? "highlight" : ""} title={`${typeof r.label === "string" ? r.label : ""} ${r.valueText}`}>
        <div className="st-barlist-top">
          <span className="st-barlist-label">{r.label}</span>
          <span className="st-barlist-value">{r.valueText}</span>
        </div>
        <div className="st-barlist-track">
          <span style={{ width: `${Math.max(0, Math.min(100, r.value))}%`, background: r.color ?? color }} />
        </div>
        {r.sub && <small>{r.sub}</small>}
      </li>
    ))}
  </ul>
);

// ================== خريطة الالتزام (Calendar Heatmap) ==================

export interface HeatDay {
  date: string;
  /** 0 - 100 أو null لو مفيش حاجة مجدولة */
  value: number | null;
  title: string;
}

const LEVELS = [0, 25, 50, 75, 100];
const levelOf = (v: number | null) => (v == null ? -1 : v === 0 ? 0 : v < 34 ? 1 : v < 67 ? 2 : v < 100 ? 3 : 4);

/** أعمدة = أسابيع (من اليمين للشمال)، صفوف = أيام الأسبوع (السبت فوق) */
export const Heatmap = ({ days, weekdayLabels }: { days: HeatDay[]; weekdayLabels: string[] }) => {
  const [tip, setTip] = useState<{ x: number; y: number; d: HeatDay } | null>(null);
  const { ref, width } = useWidth<HTMLDivElement>();

  // لو مش واخدة كلها: نبدأ عند آخر أسابيع (على الشمال في RTL)
  useEffect(() => {
    const el = ref.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollTo({ left: -el.scrollWidth });
  }, [ref, width, days.length]);

  if (days.length === 0) return null;

  // السبت = 0
  const dow = (s: string) => (new Date(`${s}T00:00:00`).getDay() + 1) % 7;
  const offset = dow(days[0].date);
  const cells = [...Array(offset).fill(null), ...days] as (HeatDay | null)[];
  const weeks: (HeatDay | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const gap = weeks.length > 30 ? 2 : 3;
  const labelW = 34;
  const maxCell = days.length <= 31 ? 26 : 16;
  const cell = Math.max(7, Math.min(maxCell, Math.floor((width - labelW) / weeks.length) - gap));

  return (
    <div className="st-heat" ref={ref}>
      <div className="st-heat-grid" style={{ gridTemplateRows: `repeat(7, ${cell}px)`, gap }}>
        {weekdayLabels.map((l, i) => (
          <span key={l} className="st-heat-day" style={{ gridRow: i + 1, gridColumn: 1, width: labelW, lineHeight: `${cell}px` }}>
            {i % 2 === 0 ? l : ""}
          </span>
        ))}
        {weeks.map((week, wi) =>
          week.map((d, di) =>
            d ? (
              <span
                key={d.date}
                className={`st-heat-cell lv${levelOf(d.value)}`}
                style={{ gridRow: di + 1, gridColumn: wi + 2, width: cell, height: cell }}
                onPointerEnter={(e) => {
                  const box = (e.currentTarget.parentElement as HTMLElement).getBoundingClientRect();
                  const c = e.currentTarget.getBoundingClientRect();
                  setTip({ x: c.left - box.left + cell / 2, y: c.top - box.top, d });
                }}
                onPointerLeave={() => setTip(null)}
                aria-label={d.title}
              />
            ) : (
              <span key={`e-${wi}-${di}`} style={{ gridRow: di + 1, gridColumn: wi + 2 }} />
            ),
          ),
        )}
        {tip && (
          <div className="st-tip" style={{ left: tip.x, top: tip.y }}>
            <strong>{tip.d.title}</strong>
          </div>
        )}
      </div>
      <div className="st-heat-legend">
        <span>أقل</span>
        {LEVELS.map((l, i) => (
          <span key={l} className={`st-heat-cell lv${i}`} />
        ))}
        <span>أكتر</span>
        <span className="st-heat-cell lv-1" /> <span>مفيش عادات</span>
      </div>
    </div>
  );
};
