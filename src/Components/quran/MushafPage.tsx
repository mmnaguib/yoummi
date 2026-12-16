import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useSettings } from "../../Context/SettingsContext";
import { QuranAyah, QuranPageText } from "../../interfaces/Quran";
import { ayahMarker, cleanSurahName, splitBasmala } from "../../Utils/quran";

interface Props {
  page: number;
  data: QuranPageText | undefined;
  /** يمين الكتاب ولا شماله (عشان الظل ناحية الكعب) */
  side: "right" | "left" | "single";
}

const MIN_FONT = 11;
const MAX_FONT = 40;

/**
 * صفحة واحدة من المصحف بمقاس ثابت.
 * حجم الخط بيتظبط لوحده (binary search) عشان نص الصفحة كله يدخل في الورقة زي المصحف الورقي.
 */
const MushafPage = ({ page, data, side }: Props) => {
  const { format } = useSettings();
  const bodyRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    const out: { surah: QuranAyah["surah"]; starts: boolean; ayahs: QuranAyah[] }[] = [];
    for (const a of data?.ayahs ?? []) {
      const last = out[out.length - 1];
      if (last && last.surah.number === a.surah.number) last.ayahs.push(a);
      else out.push({ surah: a.surah, starts: a.numberInSurah === 1, ayahs: [a] });
    }
    return out;
  }, [data]);

  // نكبّر الخط لأقصى حجم يخلّي الصفحة كلها تدخل في الورقة
  useLayoutEffect(() => {
    const body = bodyRef.current;
    const text = textRef.current;
    if (!body || !text || !data) return;

    const fit = () => {
      let lo = MIN_FONT;
      let hi = MAX_FONT;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        text.style.fontSize = `${mid}px`;
        if (text.scrollHeight <= body.clientHeight) lo = mid;
        else hi = mid;
      }
      text.style.fontSize = `${lo}px`;
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(body);
    // الخط العثماني بيتحمّل متأخر وبيغيّر المقاسات
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => ro.disconnect();
  }, [data]);

  const first = data?.ayahs[0];
  const n = format.number;

  return (
    <div className={`mushaf-page ${side}`}>
      <div className="mushaf-frame">
        <header className="mushaf-head">
          <span>{first ? `سورة ${cleanSurahName(first.surah.name)}` : ""}</span>
          <span>{first ? `الجزء ${n(first.juz)}` : ""}</span>
        </header>

        <div className="mushaf-body" ref={bodyRef}>
          {!data ? (
            <p className="mushaf-loading">جاري تحميل الصفحة…</p>
          ) : (
            <div className="mushaf-text" ref={textRef}>
              {groups.map((g) => (
                <section key={g.surah.number} className="mushaf-surah">
                  {g.starts && (
                    <>
                      <div className="mushaf-surah-title">
                        <span>سورة {cleanSurahName(g.surah.name)}</span>
                      </div>
                      {g.surah.number !== 1 && g.surah.number !== 9 && (
                        <p className="mushaf-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
                      )}
                    </>
                  )}
                  <p className="mushaf-ayat">
                    {g.ayahs.map((a) => (
                      <span key={a.number}>
                        {splitBasmala(a.text, a.surah.number, a.numberInSurah).text}{" "}
                        <span className="mushaf-marker">{ayahMarker(a.numberInSurah)}</span>{" "}
                      </span>
                    ))}
                  </p>
                </section>
              ))}
            </div>
          )}
        </div>

        <footer className="mushaf-num">
          <span>{n(page)}</span>
        </footer>
      </div>
    </div>
  );
};

export default MushafPage;
