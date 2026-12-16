import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import BottomNav from "./BottomNav";
import InstallBanner from "./InstallBanner";
import { syncPushSubscription } from "../../pwa/push";

/**
 * الشكل العام للصفحات بعد تسجيل الدخول:
 * - ديسكتوب: سايدبار ثابت + شريط علوي + المحتوى
 * - موبايل: شريط علوي صغير + شريط تنقّل تحت + قائمة جانبية لباقي الصفحات
 */
const AppLayout = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMenuOpen(false), [location.pathname, location.search]);

  // كل صفحة جديدة تبدأ من فوق
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // لو الجهاز ده مشترك في الإشعارات نتأكد إنه متسجل للمستخدم الحالي
  useEffect(() => {
    syncPushSubscription();
  }, []);

  // نقفل الـ scroll ورا القائمة وهي مفتوحة
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <div className="app-layout">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="app-body">
        <Navbar onMenuClick={() => setMenuOpen(true)} />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
      <BottomNav onMore={() => setMenuOpen(true)} menuOpen={menuOpen} />
      <InstallBanner />
    </div>
  );
};

export default AppLayout;
