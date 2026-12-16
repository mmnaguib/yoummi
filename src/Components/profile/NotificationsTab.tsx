import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Bell, BellOff, Download, Play, RefreshCw, Send, Smartphone, Square } from "lucide-react";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  INotificationSettings,
  INotificationSettingsResponse,
  ITodayNotifications,
} from "../../interfaces/Notifications";
import NotificationServices from "../../Services/NotificationServices";
import { getErrorMessage } from "../../Utils/apiError";
import { fromTimeInput, toTimeInput } from "../../Utils/Habits";
import {
  currentSubscription,
  disablePush,
  enablePush,
  isIOS,
  isPushSupported,
  isStandalone,
  pushPermission,
  PushPermission,
} from "../../pwa/push";
import { promptInstall, useInstallState } from "../../pwa/install";
import { getSoundPrefs, playAdhan, playChime, setSoundPrefs, SoundPrefs, stopAdhan } from "../../pwa/sound";
import { Row, Section, Segmented } from "./SettingsTab";

const SAVE_DELAY_MS = 600;

const Switch = ({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
}) => (
  <label className="switch" aria-label={label}>
    <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span className="switch-track" aria-hidden />
  </label>
);

/** كارت تثبيت التطبيق على الشاشة الرئيسية */
export const InstallCard = () => {
  const { installed, canPrompt, iosHint } = useInstallState();

  if (installed) {
    return (
      <div className="notif-status ok">
        <Smartphone size={20} />
        <div>
          <strong>التطبيق متثبت على جهازك</strong>
          <p className="muted">بيفتح من الشاشة الرئيسية زي أي تطبيق.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="notif-status install">
      <Download size={20} />
      <div className="grow">
        <strong>ثبّت "يومي" على الشاشة الرئيسية</strong>
        {iosHint ? (
          <p className="muted">
            من Safari: اضغط زرار المشاركة <b>⬆︎</b> وبعدين <b>"إضافة إلى الشاشة الرئيسية"</b>. الإشعارات على الآيفون
            بتشتغل من التطبيق المتثبت بس.
          </p>
        ) : canPrompt ? (
          <p className="muted">بيفتح أسرع، ملء الشاشة، ومن غير شريط المتصفح.</p>
        ) : (
          <p className="muted">من قائمة المتصفح (⋮) اختار "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية".</p>
        )}
      </div>
      {canPrompt && (
        <button type="button" className="btn btn-primary btn-sm" onClick={() => promptInstall()}>
          تثبيت
        </button>
      )}
    </div>
  );
};

const STATUS_LABEL = { sent: "✓ اتبعت", pending: "مستني", missed: "ما اتبعتش" } as const;

/** إشعارات النهارده: الميعاد والحالة — عشان تتأكد إن التذكير متسجل صح */
const TodayCard = ({ refreshKey }: { refreshKey: number }) => {
  const [data, setData] = useState<ITodayNotifications | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    NotificationServices.today()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    const id = window.setInterval(load, 60_000);
    return () => window.clearInterval(id);
  }, [load, refreshKey]);

  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <section className="card profile-section">
      <header className="section-header notif-today-head">
        <div>
          <h2>
            <span aria-hidden>🗓️</span> إشعارات النهارده
          </h2>
          <p className="muted">
            {data ? (
              <>
                الساعة على السيرفر دلوقتي <b dir="ltr">{data.serverNow.slice(11, 16)}</b> (
                <span dir="ltr">{data.timeZone}</span>)
              </>
            ) : (
              "مواعيد الإشعارات اللي هتوصلك النهارده."
            )}
          </p>
        </div>
        <button type="button" className="icon-btn" onClick={load} disabled={loading} aria-label="تحديث">
          <RefreshCw size={16} className={loading ? "spin" : ""} />
        </button>
      </header>

      {data && data.timeZone !== deviceZone && (
        <div className="setting-tip">
          المنطقة الزمنية في إعداداتك (<span dir="ltr">{data.timeZone}</span>) مختلفة عن جهازك (
          <span dir="ltr">{deviceZone}</span>) — المواعيد بتتحسب على إعداداتك.
        </div>
      )}
      {data && data.devicesCount === 0 && (
        <div className="setting-tip">مفيش جهاز مفعّل — المواعيد دي مش هتوصل لحد ما تضغط "تفعيل" فوق.</div>
      )}
      {data && !data.enabled && <div className="setting-tip">الإشعارات مقفولة من المفتاح العام.</div>}

      {!data ? (
        <p className="muted">{loading ? "جاري التحميل..." : "تعذر تحميل المواعيد."}</p>
      ) : data.items.length === 0 ? (
        <p className="muted">مفيش إشعارات متجدولة النهارده.</p>
      ) : (
        <ul className="notif-today">
          {data.items.map((item, i) => (
            <li key={i} className={`st-${item.status}`}>
              <time dir="ltr">{item.at}</time>
              <div>
                <strong>{item.title}</strong>
                <small>{item.body}</small>
              </div>
              <span className="notif-today-status">{STATUS_LABEL[item.status]}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

/** أصوات الإشعارات (محفوظة على الجهاز ده) */
const SoundSection = () => {
  const [prefs, setPrefs] = useState<SoundPrefs>(getSoundPrefs);
  const [playing, setPlaying] = useState(false);

  const change = (patch: Partial<SoundPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    setSoundPrefs(next);
  };

  useEffect(() => () => stopAdhan(), []);

  return (
    <Section
      icon="🔊"
      title="الصوت"
      hint="والموقع مفتوح بنشغّل الصوت اللي تختاره. والموقع مقفول بيشتغل صوت الإشعارات العادي بتاع جهازك."
    >
      <Row title="صوت التنبيه" hint="نغمة هادية مع كل إشعار.">
        <div className="time-toggle">
          <button type="button" className="btn btn-secondary btn-sm" onClick={playChime}>
            <Play size={14} /> اسمع
          </button>
          <Switch label="صوت التنبيه" checked={prefs.chime} onChange={(chime) => change({ chime })} />
        </div>
      </Row>
      <Row
        title="صوت الأذان"
        hint={
          <>
            مع إشعار الأذان. حط ملف الأذان اللي تحبه باسم <code dir="ltr">adhan.mp3</code> في فولدر{" "}
            <code dir="ltr">public/sounds</code>.
          </>
        }
      >
        <div className="time-toggle">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (playing) {
                stopAdhan();
                setPlaying(false);
              } else {
                setPlaying(true);
                playAdhan(() => setPlaying(false));
              }
            }}
          >
            {playing ? <Square size={14} /> : <Play size={14} />} {playing ? "إيقاف" : "اسمع"}
          </button>
          <Switch label="صوت الأذان" checked={prefs.adhan} onChange={(adhan) => change({ adhan })} />
        </div>
      </Row>
    </Section>
  );
};

const NotificationsTab = () => {
  const [settings, setSettings] = useState<INotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [meta, setMeta] = useState<Pick<INotificationSettingsResponse, "devicesCount" | "missingLocation">>({
    devicesCount: 0,
    missingLocation: false,
  });
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [permission, setPermission] = useState<PushPermission>(pushPermission());
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const latest = useRef(settings);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    NotificationServices.getSettings()
      .then((res) => {
        const { devicesCount, missingLocation, isDefault, ...rest } = res;
        latest.current = rest;
        setSettings(rest);
        setMeta({ devicesCount, missingLocation });
      })
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل إعدادات الإشعارات")))
      .finally(() => setLoading(false));

    currentSubscription()
      .then((s) => setSubscribed(!!s))
      .catch(() => setSubscribed(false));

    return () => window.clearTimeout(timer.current);
  }, []);

  const update = useCallback((patch: Partial<INotificationSettings>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setSettings(next);
    setSaveState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      try {
        const res = await NotificationServices.saveSettings(latest.current);
        setMeta({ devicesCount: res.devicesCount, missingLocation: res.missingLocation });
        setSaveState("saved");
        setRefreshKey((k) => k + 1);
      } catch (err) {
        setSaveState("error");
        toast.error(getErrorMessage(err, "تعذر حفظ إعدادات الإشعارات"));
      }
    }, SAVE_DELAY_MS);
  }, []);

  const handleEnableDevice = async () => {
    setBusy(true);
    try {
      const res = await enablePush();
      setSubscribed(true);
      setMeta((m) => ({ ...m, devicesCount: res.devicesCount }));
      if (!latest.current.enabled) update({ enabled: true });
      setRefreshKey((k) => k + 1);
      toast.success("تمام! الإشعارات اتفعلت على الجهاز ده 🔔");
    } catch (err) {
      toast.error(err instanceof Error && !("isAxiosError" in err) ? err.message : getErrorMessage(err, "تعذر تفعيل الإشعارات"));
    } finally {
      setPermission(pushPermission());
      setBusy(false);
    }
  };

  const handleDisableDevice = async () => {
    setBusy(true);
    try {
      const res = await disablePush();
      setSubscribed(false);
      if (res) setMeta((m) => ({ ...m, devicesCount: res.devicesCount }));
      toast.info("اتلغت الإشعارات على الجهاز ده");
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    setBusy(true);
    try {
      const res = await NotificationServices.test();
      toast.success(
        `اتبعت إشعار تجريبي لـ ${res.sent} ${res.sent === 1 ? "جهاز" : "أجهزة"} — لو ماظهرش، اتأكد إن إشعارات المتصفح مسموحة من إعدادات الويندوز/الموبايل`,
      );
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إرسال الإشعار التجريبي"));
    } finally {
      setBusy(false);
    }
  };

  const off = !settings.enabled;
  const supported = isPushSupported();
  const needsInstallOnIOS = isIOS() && !isStandalone();

  return (
    <div className="settings-tab notifications-tab">
      <div className="settings-tab-head">
        <p className="muted">الإشعارات بتوصلك حتى لو الموقع مقفول — طالما الموبايل أو المتصفح شغال.</p>
        {saveState !== "idle" && (
          <span className={`save-status ${saveState}`} role="status">
            {{ saving: "جاري الحفظ...", saved: "✓ اتحفظت", error: "⚠ ما اتحفظتش" }[saveState]}
          </span>
        )}
      </div>

      {/* ===== الجهاز ده ===== */}
      <section className="card profile-section">
        <header className="section-header">
          <h2>
            <span aria-hidden>📲</span> الجهاز ده
          </h2>
          <p className="muted">
            {meta.devicesCount > 0
              ? `الإشعارات مفعّلة على ${meta.devicesCount} ${meta.devicesCount === 1 ? "جهاز" : "أجهزة"}.`
              : "مفيش أجهزة مفعّل عليها الإشعارات لسه."}
          </p>
        </header>

        {!supported || needsInstallOnIOS ? (
          <div className="notif-status warn">
            <BellOff size={20} />
            <div>
              <strong>{needsInstallOnIOS ? "ثبّت التطبيق الأول" : "المتصفح ده مش بيدعم الإشعارات"}</strong>
              <p className="muted">
                {needsInstallOnIOS
                  ? "على الآيفون (iOS 16.4 وأحدث) الإشعارات بتشتغل بس من التطبيق المتثبت على الشاشة الرئيسية."
                  : "جرّب Chrome أو Edge أو Firefox أو Safari بإصدار حديث."}
              </p>
            </div>
          </div>
        ) : subscribed && permission === "granted" ? (
          <div className="notif-status ok">
            <Bell size={20} />
            <div className="grow">
              <strong>الإشعارات شغالة على الجهاز ده</strong>
              <p className="muted">جرّب إشعار تجريبي تتأكد إنه بيوصل.</p>
            </div>
            <div className="notif-actions">
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleTest} disabled={busy}>
                <Send size={15} /> تجربة
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleDisableDevice} disabled={busy}>
                إيقاف
              </button>
            </div>
          </div>
        ) : (
          <div className={`notif-status ${permission === "denied" ? "warn" : "idle"}`}>
            {permission === "denied" ? <BellOff size={20} /> : <Bell size={20} />}
            <div className="grow">
              <strong>{permission === "denied" ? "الإشعارات مقفولة من المتصفح" : "فعّل الإشعارات على الجهاز ده"}</strong>
              <p className="muted">
                {permission === "denied"
                  ? "افتحها من علامة القفل 🔒 جنب عنوان الموقع ← الإشعارات ← سماح، وبعدين ارجع هنا."
                  : "هنطلب منك الإذن مرة واحدة بس."}
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleEnableDevice} disabled={busy}>
              {busy ? "..." : "تفعيل"}
            </button>
          </div>
        )}

        <InstallCard />
      </section>

      <TodayCard refreshKey={refreshKey} />

      <SoundSection />

      {/* ===== المفتاح العام ===== */}
      <Section icon="🔔" title="الإشعارات">
        <Row title="تشغيل الإشعارات" hint="لو قفلتها مش هيوصلك أي إشعار على أي جهاز.">
          <Switch label="تشغيل الإشعارات" checked={settings.enabled} disabled={loading} onChange={(enabled) => update({ enabled })} />
        </Row>
      </Section>

      <fieldset className="notif-groups" disabled={off || loading}>
        {/* ===== الصلاة ===== */}
        <Section icon="🕌" title="مواقيت الصلاة">
          {meta.missingLocation && (
            <div className="setting-tip">
              لازم تحدد مدينتك الأول عشان نحسب المواقيت —{" "}
              <Link to="/profile?tab=settings" className="link-btn">
                حدد مدينتك من الإعدادات
              </Link>
            </div>
          )}
          <Row title="إشعار الأذان" hint="مع دخول وقت كل صلاة من الخمس.">
            <Switch label="إشعار الأذان" checked={settings.prayerAdhan} onChange={(prayerAdhan) => update({ prayerAdhan })} />
          </Row>
          <Row title="تنبيه قبل الأذان" hint="عشان تلحق تتوضى وتستعد.">
            <Segmented
              label="تنبيه قبل الأذان"
              value={String(settings.prayerReminderMinutes)}
              onChange={(v) => update({ prayerReminderMinutes: Number(v) })}
              options={[
                { value: "0", label: "لأ" },
                { value: "5", label: "٥ د" },
                { value: "10", label: "١٠ د" },
                { value: "15", label: "١٥ د" },
              ]}
            />
          </Row>
          <Row title="الشروق" hint="تنبيه وقت الشروق (بداية الضحى).">
            <Switch label="الشروق" checked={settings.includeSunrise} onChange={(includeSunrise) => update({ includeSunrise })} />
          </Row>
        </Section>

        {/* ===== الأذكار ===== */}
        <Section icon="🤲" title="الأذكار" hint="بتوصلك في وقتها حسب مواقيت الصلاة، أو في الميعاد اللي تحدده.">
          <Row
            title="أذكار الصباح"
            hint={
              settings.morningAzkarTime ? (
                <button type="button" className="link-btn" onClick={() => update({ morningAzkarTime: null })}>
                  رجّعه تلقائي (بعد الفجر)
                </button>
              ) : (
                "تلقائي: بعد الفجر بـ ٢٠ دقيقة"
              )
            }
          >
            <div className="time-toggle">
              <input
                type="time"
                className="setting-input"
                aria-label="ميعاد أذكار الصباح"
                value={toTimeInput(settings.morningAzkarTime)}
                onChange={(e) => update({ morningAzkarTime: fromTimeInput(e.target.value) })}
                disabled={!settings.morningAzkar}
              />
              <Switch label="أذكار الصباح" checked={settings.morningAzkar} onChange={(morningAzkar) => update({ morningAzkar })} />
            </div>
          </Row>
          <Row
            title="أذكار المساء"
            hint={
              settings.eveningAzkarTime ? (
                <button type="button" className="link-btn" onClick={() => update({ eveningAzkarTime: null })}>
                  رجّعه تلقائي (بعد العصر)
                </button>
              ) : (
                "تلقائي: بعد العصر بـ ٢٠ دقيقة"
              )
            }
          >
            <div className="time-toggle">
              <input
                type="time"
                className="setting-input"
                aria-label="ميعاد أذكار المساء"
                value={toTimeInput(settings.eveningAzkarTime)}
                onChange={(e) => update({ eveningAzkarTime: fromTimeInput(e.target.value) })}
                disabled={!settings.eveningAzkar}
              />
              <Switch label="أذكار المساء" checked={settings.eveningAzkar} onChange={(eveningAzkar) => update({ eveningAzkar })} />
            </div>
          </Row>
          <Row title="أذكار النوم">
            <div className="time-toggle">
              <input
                type="time"
                className="setting-input"
                aria-label="ميعاد أذكار النوم"
                value={toTimeInput(settings.sleepAzkarTime)}
                onChange={(e) => e.target.value && update({ sleepAzkarTime: fromTimeInput(e.target.value)! })}
                disabled={!settings.sleepAzkar}
              />
              <Switch label="أذكار النوم" checked={settings.sleepAzkar} onChange={(sleepAzkar) => update({ sleepAzkar })} />
            </div>
          </Row>
        </Section>

        {/* ===== الورد ===== */}
        <Section icon="📖" title="الورد القرآني" hint="تذكير يومي لو لسه ما خلصتش وردك.">
          <Row title="تذكير الورد">
            <div className="time-toggle">
              <input
                type="time"
                className="setting-input"
                aria-label="ميعاد الورد"
                value={toTimeInput(settings.wirdTime)}
                onChange={(e) => e.target.value && update({ wirdTime: fromTimeInput(e.target.value)! })}
                disabled={!settings.wird}
              />
              <Switch label="تذكير الورد" checked={settings.wird} onChange={(wird) => update({ wird })} />
            </div>
          </Row>
        </Section>

        {/* ===== العادات والمهام ===== */}
        <Section icon="✅" title="العادات والمهام">
          <Row
            title="مواعيد العادات"
            hint={
              <>
                لكل عادة ليها "ميعاد تذكير" — حدده من <Link to="/habits">تعديل العادة</Link>. مش هيوصلك لو خلصتها.
              </>
            }
          >
            <Switch label="مواعيد العادات" checked={settings.habits} onChange={(habits) => update({ habits })} />
          </Row>
          <Row title="مواعيد المهام" hint="للمهام اللي ليها ساعة محددة في اليوم.">
            <Switch label="مواعيد المهام" checked={settings.tasks} onChange={(tasks) => update({ tasks })} />
          </Row>
          {settings.tasks && (
            <Row title="التنبيه قبل المهمة">
              <Segmented
                label="التنبيه قبل المهمة"
                value={String(settings.taskReminderMinutes)}
                onChange={(v) => update({ taskReminderMinutes: Number(v) })}
                options={[
                  { value: "0", label: "في ميعادها" },
                  { value: "10", label: "١٠ د" },
                  { value: "30", label: "٣٠ د" },
                  { value: "60", label: "ساعة" },
                ]}
              />
            </Row>
          )}
        </Section>
      </fieldset>
    </div>
  );
};

export default NotificationsTab;
