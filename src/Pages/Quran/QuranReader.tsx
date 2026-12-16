import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MushafPage from "../../Components/quran/MushafPage";
import { useSettings } from "../../Context/SettingsContext";
import { QuranPageText, QuranSurahDto } from "../../interfaces/Quran";
import { getPageText, QuranLogServices, QuranServices } from "../../Services/QuranServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { clampPage, TOTAL_PAGES } from "../../Utils/quran";
import { useToday } from "../../Utils/useToday";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";
import "../../assets/styles/quran.css";

const BOOKMARK_DELAY_MS = 1500;
const WIDE_QUERY = "(min-width: 900px)";

/** الشاشة عريضة (كمبيوتر/تابلت بالعرض) ولا لأ */
function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

const prefersReducedMotion = () =>
  document.documentElement.classList.contains("reduce-motion") ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** صفحتين متقابلتين: الفردي يمين والزوجي شمال (زي المصحف الورقي) */
const spreadOf = (p: number) => {
  const right = p % 2 === 1 ? p : p - 1;
  return { right, left: Math.min(TOTAL_PAGES, right + 1) };
};

type Turn = { dir: "next" | "prev"; target: number };

/**
 * المصحف:
 * - على الشاشة العريضة صفحتين جنب بعض، وعلى الموبايل صفحة واحدة
 * - تقليب الصفحة بأنيميشن: الورقة بتترفع من الركن اللي تحت وتتقلب على الكعب
 * - التقليب: ركن الورقة اللي تحت، الأسهم، الكيبورد (← الجاية)، أو السحب على الموبايل
 */
const QuranReader = () => {
  const { format } = useSettings();
  const n = format.number;
  const today = useToday();
  const navigate = useNavigate();
  const params = useParams();
  const wide = useMediaQuery(WIDE_QUERY);

  const page = clampPage(Number(params.page));
  const spread = spreadOf(page);
  const first = wide ? spread.right : page;
  const last = wide ? spread.left : page;
  const step = wide ? 2 : 1;

  const [pages, setPages] = useState<Record<number, QuranPageText>>({});
  const [failed, setFailed] = useState(false);
  const [surahs, setSurahs] = useState<QuranSurahDto[]>([]);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [sessionStart, setSessionStart] = useState(page);
  const [saving, setSaving] = useState(false);
  const [jump, setJump] = useState("");

  useEffect(() => {
    QuranServices.getSurahs().then(setSurahs).catch(() => undefined);
  }, []);

  /** بيحمّل صفحات (من الكاش أو النت) ويحطها في الـ state */
  const ensure = useCallback(async (list: number[]) => {
    const wanted = list.filter((p) => p >= 1 && p <= TOTAL_PAGES);
    const loaded = await Promise.all(wanted.map((p) => getPageText(p)));
    setPages((prev) => {
      const next = { ...prev };
      loaded.forEach((d) => (next[d.page] = d));
      return next;
    });
  }, []);

  // الصفحات الظاهرة + اللي بعدها في الخلفية
  useEffect(() => {
    setFailed(false);
    ensure([first, last])
      .then(() => ensure([last + 1, last + 2]).catch(() => undefined))
      .catch(() => setFailed(true));
  }, [first, last, ensure]);

  // العلامة: نحفظ الصفحة بعد ما يستقر عليها شوية
  useEffect(() => {
    const id = window.setTimeout(() => {
      QuranServices.updateProgress({ lastPage: first }, today).catch(() => undefined);
    }, BOOKMARK_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [first, today]);

  // ============ التقليب ============

  const go = useCallback(
    async (target: number, animate = true) => {
      const t = clampPage(target);
      if (turn || t === first || (wide && spreadOf(t).right === spread.right)) return;

      const dir: Turn["dir"] = t > first ? "next" : "prev";
      // لو بنقفز بعيد (من الفهرس) أو المستخدم مقفل الحركة: من غير أنيميشن
      const far = Math.abs(t - first) > step;
      if (!animate || far || prefersReducedMotion()) {
        navigate(`/quran/page/${t}`);
        return;
      }

      // نحمّل الصفحة الجديدة الأول عشان ضهر الورقة مايبقاش فاضي
      const targetPages = wide ? [spreadOf(t).right, spreadOf(t).left] : [t];
      try {
        await ensure(targetPages);
      } catch {
        toast.error("تعذر تحميل الصفحة، اتأكد من النت");
        return;
      }
      setTurn({ dir, target: t });
    },
    [turn, first, wide, spread.right, step, navigate, ensure],
  );

  const next = () => go(first + step);
  const prev = () => go(first - step);

  const finishTurn = (e: React.AnimationEvent) => {
    // نتجاهل أنيميشن العناصر اللي جوه (الظل) — نستنى تقليب الورقة نفسها
    if (e.target !== e.currentTarget || e.pseudoElement || !turn) return;
    navigate(`/quran/page/${turn.target}`);
    setTurn(null);
  };

  // الكيبورد: ← الجاية ، → اللي قبلها (زي اتجاه المصحف)
  const keyRef = useRef({ next, prev });
  keyRef.current = { next, prev };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") keyRef.current.next();
      if (e.key === "ArrowRight") keyRef.current.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // السحب على الموبايل: يمين = الجاية (بتشد الورقة من الشمال لليمين زي المصحف)
  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 50) return;
    if (dx > 0) next();
    else prev();
  };

  // ============ التسجيل ============

  const logReading = async () => {
    const from = Math.min(sessionStart, first);
    const to = Math.max(sessionStart, last);
    setSaving(true);
    try {
      const res = await QuranLogServices.add({ date: formatDateOnly(today), type: "Reading", fromPage: from, toPage: to });
      toast.success(res.message);
      setSessionStart(Math.min(TOTAL_PAGES, to + 1));
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تسجيل القراءة"));
    } finally {
      setSaving(false);
    }
  };

  // ============ الرسم ============

  const P = (p: number, side: "right" | "left" | "single") => <MushafPage page={p} data={pages[p]} side={side} />;

  /** ركن الورقة اللي تحت: بيترفع شوية مع الـ hover وبيقلب لما تدوس */
  const Peel = ({ corner, onClick, label }: { corner: "left" | "right"; onClick: () => void; label: string }) => (
    <button type="button" className={`mushaf-peel ${corner}`} onClick={onClick} aria-label={label} title={label} />
  );

  let book: React.ReactNode;
  if (wide) {
    const target = turn ? spreadOf(turn.target) : null;
    // أثناء التقليب: تحت الورقة بيظهر نص الصفحة الجديدة من الناحية اللي الورقة سابتها
    const rightBelow = turn?.dir === "prev" ? target!.right : spread.right;
    const leftBelow = turn?.dir === "next" ? target!.left : spread.left;

    book = (
      <div className={`mushaf-book spread ${turn ? "turning" : ""}`}>
        <div className="mushaf-slot right">
          {P(rightBelow, "right")}
          {!turn && spread.right > 1 && <Peel corner="right" onClick={prev} label="الصفحة اللي قبلها" />}
        </div>
        <div className="mushaf-slot left">
          {P(leftBelow, "left")}
          {!turn && spread.left < TOTAL_PAGES && <Peel corner="left" onClick={next} label="الصفحة الجاية" />}
        </div>
        <div className="mushaf-spine" aria-hidden />

        {turn && (
          <div className={`mushaf-leaf ${turn.dir === "next" ? "from-left" : "from-right"}`} onAnimationEnd={finishTurn}>
            <div className="mushaf-face front">{turn.dir === "next" ? P(spread.left, "left") : P(spread.right, "right")}</div>
            <div className="mushaf-face back">{turn.dir === "next" ? P(target!.right, "right") : P(target!.left, "left")}</div>
          </div>
        )}
      </div>
    );
  } else {
    // صفحة واحدة: الكعب على اليمين
    const below = turn?.dir === "next" ? turn.target : page;
    const leafPage = turn ? (turn.dir === "next" ? page : turn.target) : null;

    book = (
      <div className={`mushaf-book single ${turn ? "turning" : ""}`} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="mushaf-slot">
          {P(below, "single")}
          {!turn && page < TOTAL_PAGES && <Peel corner="left" onClick={next} label="الصفحة الجاية" />}
        </div>
        {turn && leafPage != null && (
          <div className={`mushaf-leaf from-left single-leaf ${turn.dir}`} onAnimationEnd={finishTurn}>
            <div className="mushaf-face front">{P(leafPage, "single")}</div>
            <div className="mushaf-face back blank" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page w-page q-reader">
      <header className="q-reader-bar card">
        <Link to="/quran" className="btn btn-secondary btn-sm">
          الفهرس
        </Link>
        <div className="q-reader-title">
          <strong>{wide ? `صفحة ${n(spread.right)} - ${n(spread.left)}` : `صفحة ${n(page)}`}</strong>
          <small>من {n(TOTAL_PAGES)}</small>
        </div>
        <form
          className="q-jump"
          onSubmit={(e) => {
            e.preventDefault();
            if (jump) go(Number(jump), false);
            setJump("");
          }}
        >
          <input type="number" min={1} max={TOTAL_PAGES} placeholder="صفحة" value={jump} onChange={(e) => setJump(e.target.value)} />
          <select value="" onChange={(e) => e.target.value && go(Number(e.target.value), false)} aria-label="روح لسورة">
            <option value="">السورة…</option>
            {surahs.map((s) => (
              <option key={s.number} value={s.startPage}>
                {n(s.number)}. {s.name}
              </option>
            ))}
          </select>
        </form>
      </header>

      {failed && !pages[first] ? (
        <div className="card q-center">
          <p className="muted">تعذر تحميل الصفحة، اتأكد من النت.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate(0)}>
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <div className="mushaf-stage">{book}</div>
      )}

      <footer className="q-reader-foot">
        <button type="button" className="btn btn-secondary" onClick={prev} disabled={first <= 1 || !!turn}>
          <ChevronRight size={16} /> السابقة
        </button>

        <div className="q-reader-center">
          <button type="button" className="btn btn-primary" onClick={logReading} disabled={saving}>
            ✓ سجّل قراءتي
          </button>
          <small className="muted">
            من صفحة {n(Math.min(sessionStart, first))} لـ {n(Math.max(sessionStart, last))}
          </small>
        </div>

        <button type="button" className="btn btn-secondary" onClick={next} disabled={last >= TOTAL_PAGES || !!turn}>
          التالية <ChevronLeft size={16} />
        </button>
      </footer>
      <p className="q-credit muted">النص: رواية حفص بالرسم العثماني من alquran.cloud</p>
    </div>
  );
};

export default QuranReader;
