import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { useSettings } from "../../Context/SettingsContext";
import { deviceTimeZone, IUserSettings } from "../../interfaces/Settings";
import {
  ASR_METHODS,
  CALCULATION_METHODS,
  CALENDARS,
  COUNTRIES,
  DATE_FORMATS,
  findCountry,
  getTimeZones,
  NUMERALS,
  timeZoneLabel,
  WEEK_STARTS,
} from "../../Utils/settingsOptions";

/* ================== عناصر صغيرة ================== */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? "selected" : ""}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Row = ({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) => (
  <div className="setting-row">
    <div className="setting-text">
      <strong>{title}</strong>
      {hint && <p className="muted">{hint}</p>}
    </div>
    <div className="setting-control">{children}</div>
  </div>
);

export const Section = ({ icon, title, hint, children }: { icon: string; title: string; hint?: string; children: React.ReactNode }) => (
  <section className="card profile-section">
    <header className="section-header">
      <h2>
        <span aria-hidden>{icon}</span> {title}
      </h2>
      {hint && <p className="muted">{hint}</p>}
    </header>
    <div className="settings-list">{children}</div>
  </section>
);

const SaveIndicator = () => {
  const { saveStatus } = useSettings();
  if (saveStatus === "idle") return null;
  const text = { saving: "جاري الحفظ...", saved: "✓ اتحفظت", error: "⚠ ما اتحفظتش" }[saveStatus];
  return (
    <span className={`save-status ${saveStatus}`} role="status">
      {text}
    </span>
  );
};

/* ================== قسم الصلاة ================== */

const CUSTOM = "__custom";

const PrayerSection = () => {
  const { settings, updateSettings } = useSettings();
  const country = findCountry(settings.country);
  const cityInList = country?.cities.find((c) => c.name === settings.city) ?? null;
  const customLocation = !cityInList && (settings.latitude != null || !country);

  // الإحداثيات اليدوي: بنحفظها لما الاتنين يبقوا صح
  const [lat, setLat] = useState(settings.latitude?.toString() ?? "");
  const [lng, setLng] = useState(settings.longitude?.toString() ?? "");
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    setLat(settings.latitude?.toString() ?? "");
    setLng(settings.longitude?.toString() ?? "");
  }, [settings.latitude, settings.longitude]);

  const suggestedZone = cityInList?.timeZone ?? country?.timeZone;

  const handleCountry = (code: string) => {
    if (code === "") {
      updateSettings({ country: null, city: null, latitude: null, longitude: null });
      return;
    }
    const next = findCountry(code);
    if (!next) return;
    const first = next.cities[0];
    updateSettings({
      country: next.code,
      city: first.name,
      latitude: first.lat,
      longitude: first.lng,
      calculationMethod: next.method, // الطريقة المعتمدة في البلد (تقدر تغيرها)
    });
  };

  const handleCity = (name: string) => {
    if (name === CUSTOM) {
      updateSettings({ city: null });
      return;
    }
    const city = country?.cities.find((c) => c.name === name);
    if (city) updateSettings({ city: city.name, latitude: city.lat, longitude: city.lng });
  };

  const commitCoords = (latText: string, lngText: string) => {
    const la = Number(latText);
    const lo = Number(lngText);
    if (latText.trim() === "" && lngText.trim() === "") {
      updateSettings({ latitude: null, longitude: null });
      return;
    }
    if (latText.trim() === "" || lngText.trim() === "" || isNaN(la) || isNaN(lo)) return;
    if (Math.abs(la) > 90 || Math.abs(lo) > 180) {
      toast.error("الإحداثيات مش صحيحة");
      return;
    }
    updateSettings({ latitude: la, longitude: lo });
  };

  const locateMe = () => {
    if (!navigator.geolocation) {
      toast.error("المتصفح مش بيدعم تحديد الموقع");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        updateSettings({
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          city: settings.city && !cityInList ? settings.city : "موقعي الحالي",
        });
        toast.success("تم تحديد موقعك");
      },
      () => {
        setLocating(false);
        toast.error("تعذر تحديد الموقع، اسمح للمتصفح بالوصول للموقع أو اكتب الإحداثيات");
      },
      { enableHighAccuracy: false, timeout: 10_000 },
    );
  };

  const method = CALCULATION_METHODS.find((m) => m.value === settings.calculationMethod);

  return (
    <Section icon="🕌" title="الصلاة" hint="بتستخدم في حساب مواقيت الصلاة واتجاه القبلة.">
      <Row title="الدولة">
        <select className="setting-select" value={settings.country ?? ""} onChange={(e) => handleCountry(e.target.value)}>
          <option value="">— اختار الدولة —</option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </Row>

      {country && (
        <Row title="المدينة">
          <select
            className="setting-select"
            value={cityInList ? cityInList.name : CUSTOM}
            onChange={(e) => handleCity(e.target.value)}
          >
            {country.cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
            <option value={CUSTOM}>مدينة تانية / موقعي...</option>
          </select>
        </Row>
      )}

      {(customLocation || !country) && (
        <Row title="الموقع بالإحداثيات" hint="لو مدينتك مش في القائمة، حدد موقعك أو اكتب الإحداثيات.">
          <div className="coords">
            {country && (
              <input
                type="text"
                className="setting-input"
                placeholder="اسم المدينة"
                value={settings.city ?? ""}
                maxLength={100}
                onChange={(e) => updateSettings({ city: e.target.value || null })}
              />
            )}
            <div className="coords-pair">
              <input
                type="number"
                step="0.0001"
                dir="ltr"
                className="setting-input"
                placeholder="خط العرض"
                aria-label="خط العرض"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                onBlur={() => commitCoords(lat, lng)}
              />
              <input
                type="number"
                step="0.0001"
                dir="ltr"
                className="setting-input"
                placeholder="خط الطول"
                aria-label="خط الطول"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                onBlur={() => commitCoords(lat, lng)}
              />
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={locateMe} disabled={locating}>
              {locating ? "جاري التحديد..." : "📍 حدد موقعي"}
            </button>
          </div>
        </Row>
      )}

      <Row title="طريقة الحساب" hint={method?.hint}>
        <select
          className="setting-select wide"
          value={settings.calculationMethod}
          onChange={(e) => updateSettings({ calculationMethod: e.target.value as IUserSettings["calculationMethod"] })}
        >
          {CALCULATION_METHODS.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </Row>

      <Row title="حساب صلاة العصر" hint={ASR_METHODS.find((a) => a.value === settings.asrMethod)?.hint}>
        <Segmented
          label="حساب العصر"
          value={settings.asrMethod}
          onChange={(asrMethod) => updateSettings({ asrMethod })}
          options={ASR_METHODS}
        />
      </Row>

      {suggestedZone && suggestedZone !== settings.timeZone && (
        <div className="setting-tip">
          المنطقة الزمنية الحالية <b dir="ltr">{settings.timeZone}</b> مختلفة عن منطقة{" "}
          {settings.city ?? country?.name}.
          <button type="button" className="link-btn" onClick={() => updateSettings({ timeZone: suggestedZone })}>
            غيّرها لـ <span dir="ltr">{suggestedZone}</span>
          </button>
        </div>
      )}

      <p className="settings-note">
        🕌 مواقيت الصلاة والمتبقي على الصلاة الجاية بتظهر في{" "}
        <Link to="/prayers">صفحة صلاتي</Link> وفي الصفحة الرئيسية.
      </p>
    </Section>
  );
};

/* ================== التاب كله ================== */

const SettingsTab = () => {
  const { settings, updateSettings, resetSettings, format } = useSettings();
  const zones = useMemo(() => getTimeZones(settings.timeZone), [settings.timeZone]);
  const [resetting, setResetting] = useState(false);

  // معاينة حية للتاريخ والوقت بالإعدادات الحالية
  const now = new Date();
  const today = format.today();

  const handleReset = async () => {
    if (!window.confirm("ترجع كل الإعدادات للوضع الافتراضي؟")) return;
    setResetting(true);
    await resetSettings();
    setResetting(false);
    toast.info("رجعت الإعدادات للوضع الافتراضي");
  };

  return (
    <div className="settings-tab">
      <div className="settings-tab-head">
        <p className="muted">الإعدادات مربوطة بحسابك وبتتحفظ تلقائي، وهتلاقيها على أي جهاز تدخل منه.</p>
        <SaveIndicator />
      </div>

      <Section icon="🎨" title="المظهر">
        <Row title="الثيم" hint="فاتح أو داكن، أو حسب إعدادات جهازك.">
          <Segmented
            label="الثيم"
            value={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
            options={[
              { value: "Light", label: "☀️ فاتح" },
              { value: "Dark", label: "🌙 داكن" },
              { value: "System", label: "💻 الجهاز" },
            ]}
          />
        </Row>

        <Row title="حجم الخط" hint="كبّر أو صغّر حجم المحتوى في الصفحات.">
          <Segmented
            label="حجم الخط"
            value={settings.fontScale}
            onChange={(fontScale) => updateSettings({ fontScale })}
            options={[
              { value: "Small", label: "صغير" },
              { value: "Normal", label: "عادي" },
              { value: "Large", label: "كبير" },
            ]}
          />
        </Row>

        <Row title="تقليل الحركة" hint="إيقاف الأنيميشن والانتقالات في الموقع.">
          <label className="switch">
            <input
              type="checkbox"
              checked={settings.reduceMotion}
              onChange={(e) => updateSettings({ reduceMotion: e.target.checked })}
            />
            <span className="switch-track" aria-hidden />
          </label>
        </Row>
      </Section>

      <Section icon="🌍" title="اللغة والمنطقة">
        <Row
          title="اللغة"
          hint={
            settings.language === "En"
              ? "ترجمة الواجهة للإنجليزي لسه مش جاهزة؛ حالياً بتأثر على أسماء الشهور والأيام."
              : "لغة الشهور والأيام في التواريخ."
          }
        >
          <Segmented
            label="اللغة"
            value={settings.language}
            onChange={(language) => updateSettings({ language })}
            options={[
              { value: "Ar", label: "العربية" },
              { value: "En", label: "English" },
            ]}
          />
        </Row>

        <Row
          title="المنطقة الزمنية"
          hint={
            settings.timeZone !== deviceTimeZone() ? (
              <button type="button" className="link-btn" onClick={() => updateSettings({ timeZone: deviceTimeZone() })}>
                استخدم منطقة جهازي (<span dir="ltr">{deviceTimeZone()}</span>)
              </button>
            ) : (
              "بتحدد \"النهارده\" إمتى بيبدأ، ومواعيد الصلاة."
            )
          }
        >
          <select
            className="setting-select wide"
            dir="ltr"
            value={settings.timeZone}
            onChange={(e) => updateSettings({ timeZone: e.target.value })}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {timeZoneLabel(z)}
              </option>
            ))}
          </select>
        </Row>

        <Row title="شكل التاريخ" hint={<span className="preview">{format.date(today, { weekday: true })}</span>}>
          <Segmented
            label="شكل التاريخ"
            value={settings.dateFormat}
            onChange={(dateFormat) => updateSettings({ dateFormat })}
            options={DATE_FORMATS}
          />
        </Row>

        <Row title="التقويم" hint="التقويم اللي بيظهر في التواريخ.">
          <Segmented
            label="التقويم"
            value={settings.calendar}
            onChange={(calendar) => updateSettings({ calendar })}
            options={CALENDARS}
          />
        </Row>

        {settings.calendar !== "Gregorian" && (
          <Row title="تصحيح التاريخ الهجري" hint="لو الهجري متقدم أو متأخر يوم عن رؤية الهلال في بلدك.">
            <div className="stepper">
              <button
                type="button"
                aria-label="ناقص يوم"
                disabled={settings.hijriAdjustment <= -2}
                onClick={() => updateSettings({ hijriAdjustment: settings.hijriAdjustment - 1 })}
              >
                −
              </button>
              <span dir="ltr">
                {settings.hijriAdjustment > 0 ? "+" : ""}
                {format.number(settings.hijriAdjustment)}
              </span>
              <button
                type="button"
                aria-label="زيادة يوم"
                disabled={settings.hijriAdjustment >= 2}
                onClick={() => updateSettings({ hijriAdjustment: settings.hijriAdjustment + 1 })}
              >
                +
              </button>
            </div>
          </Row>
        )}

        <Row title="شكل الساعة" hint={<span className="preview">{format.time(now)}</span>}>
          <Segmented
            label="شكل الساعة"
            value={settings.timeFormat}
            onChange={(timeFormat) => updateSettings({ timeFormat })}
            options={[
              { value: "H12", label: "١٢ ساعة" },
              { value: "H24", label: "٢٤ ساعة" },
            ]}
          />
        </Row>

        <Row title="أول يوم في الأسبوع" hint="ترتيب الأيام في اختيار أيام العادة.">
          <Segmented
            label="أول يوم في الأسبوع"
            value={settings.weekStart}
            onChange={(weekStart) => updateSettings({ weekStart })}
            options={WEEK_STARTS}
          />
        </Row>

        <Row title="شكل الأرقام" hint="أرقام عربية أو إنجليزية في التواريخ والمواعيد.">
          <Segmented
            label="شكل الأرقام"
            value={settings.numerals}
            onChange={(numerals) => updateSettings({ numerals })}
            options={NUMERALS}
          />
        </Row>
      </Section>

      <PrayerSection />

      <Section icon="⚙️" title="عام">
        <Row title="صفحة البداية" hint="الصفحة اللي بتفتح بعد تسجيل الدخول.">
          <select
            className="setting-select"
            value={settings.startPage}
            onChange={(e) => updateSettings({ startPage: e.target.value as IUserSettings["startPage"] })}
          >
            <option value="/dashboard">🏠 عادات اليوم</option>
            <option value="/habits">📋 كل العادات</option>
          </select>
        </Row>
      </Section>

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={handleReset} disabled={resetting}>
          {resetting ? "جاري الاسترجاع..." : "استرجاع الإعدادات الافتراضية"}
        </button>
      </div>
    </div>
  );
};

export default SettingsTab;
