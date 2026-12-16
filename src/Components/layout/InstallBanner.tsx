import React, { useState } from "react";
import { X } from "lucide-react";
import { promptInstall, useInstallState } from "../../pwa/install";

const DISMISS_KEY = "installBannerDismissedAt";
const SNOOZE_DAYS = 14;

function dismissedRecently() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return Date.now() - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/** اقتراح تثبيت التطبيق على الشاشة الرئيسية (بيظهر مرة كل أسبوعين لو قفله) */
const InstallBanner = () => {
  const { canPrompt, iosHint } = useInstallState();
  const [hidden, setHidden] = useState(dismissedRecently);

  if (hidden || (!canPrompt && !iosHint)) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* مش مهم */
    }
    setHidden(true);
  };

  return (
    <div className="install-banner" role="dialog" aria-label="تثبيت التطبيق">
      <img src="/icons/icon-192.png" alt="" />
      <div className="ib-text">
        <strong>ثبّت "يومي" على موبايلك</strong>
        <small>
          {iosHint ? "اضغط مشاركة ⬆︎ ثم «إضافة إلى الشاشة الرئيسية»" : "يفتح أسرع ويوصلك تذكير الأذان والأذكار"}
        </small>
      </div>
      {canPrompt && (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={async () => {
            const ok = await promptInstall();
            if (!ok) dismiss();
          }}
        >
          تثبيت
        </button>
      )}
      <button type="button" className="ib-close" onClick={dismiss} aria-label="إخفاء">
        <X size={16} />
      </button>
    </div>
  );
};

export default InstallBanner;
