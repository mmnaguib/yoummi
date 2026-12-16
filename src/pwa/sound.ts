/**
 * أصوات الإشعارات وقت ما الموقع مفتوح.
 * (والموقع مقفول، الجهاز بيشغّل صوت الإشعارات العادي بتاعه — المتصفحات مابتسمحش بصوت مخصوص)
 * الإعداد محفوظ على الجهاز نفسه، عشان ممكن تحب الصوت على اللابتوب ومش على الموبايل.
 */

const KEY = "notifSoundPrefs";
/** حط ملف الأذان هنا: public/sounds/adhan.mp3 */
export const ADHAN_URL = `${process.env.PUBLIC_URL || ""}/sounds/adhan.mp3`;

export interface SoundPrefs {
  /** صوت تنبيه للإشعارات */
  chime: boolean;
  /** صوت الأذان مع إشعار الصلاة */
  adhan: boolean;
}

const DEFAULTS: SoundPrefs = { chime: true, adhan: true };

export function getSoundPrefs(): SoundPrefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export function setSoundPrefs(prefs: SoundPrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* مش مهم */
  }
}

let ctx: AudioContext | null = null;
let adhanAudio: HTMLAudioElement | null = null;

/** المتصفح مش بيشغّل صوت غير بعد أول ضغطة من المستخدم، فبنجهّز الصوت مع أول تفاعل */
export function unlockAudioOnFirstTap() {
  const unlock = () => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC && !ctx) ctx = new AC();
      ctx?.resume();
    } catch {
      /* مفيش صوت */
    }
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });
}

/** صوت تنبيه هادي (نغمتين) معمول بالكود — مش محتاج ملف */
export function playChime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    ctx.resume();
    const now = ctx.currentTime;
    [
      { f: 880, t: 0 },
      { f: 1318.5, t: 0.16 },
    ].forEach(({ f, t }) => {
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, now + t);
      gain.gain.exponentialRampToValueAtTime(0.25, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.9);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(now + t);
      osc.stop(now + t + 1);
    });
  } catch {
    /* مفيش صوت */
  }
}

/** الأذان: من public/sounds/adhan.mp3 — ولو الملف مش موجود بنشغّل صوت التنبيه */
export async function playAdhan(onEnd?: () => void) {
  try {
    stopAdhan();
    adhanAudio = new Audio(ADHAN_URL);
    if (onEnd) adhanAudio.onended = onEnd;
    await adhanAudio.play();
  } catch {
    playChime();
    onEnd?.();
  }
}

export function stopAdhan() {
  if (adhanAudio) {
    adhanAudio.pause();
    adhanAudio = null;
  }
}

/** الصوت المناسب لنوع الإشعار (حسب الـ tag اللي السيرفر بيبعته) */
export function playForTag(tag?: string) {
  const prefs = getSoundPrefs();
  const isAdhan = !!tag && tag.startsWith("prayer-") && !tag.startsWith("prayer-pre") && tag !== "prayer-sunrise";
  if (isAdhan && prefs.adhan) {
    playAdhan();
    return;
  }
  if (prefs.chime) playChime();
}
