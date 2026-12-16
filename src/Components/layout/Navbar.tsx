import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Maximize2, Menu } from "lucide-react";
import Avatar from "../common/Avatar";
import { useAuth } from "../../Context/AuthContext";
import { pushPermission } from "../../pwa/push";

/** تحية حسب الوقت */
function greeting(hour: number) {
  if (hour < 5) return "ليلة هادية";
  if (hour < 12) return "صباح الخير";
  if (hour < 17) return "نهارك سعيد";
  return "مساء الخير";
}

interface NavbarProps {
  onMenuClick: () => void;
}

const Navbar = ({ onMenuClick }: NavbarProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const firstName = user?.name?.trim().split(/\s+/)[0];
  // نقطة على الجرس لو الإشعارات لسه مش متفعلة
  const notifOff = pushPermission() === "default";

  return (
    <header className={`topbar ${scrolled ? "scrolled" : ""}`}>
      <div className="topbar-start">
        <Link to="/profile" className="user-welcome">
          <Avatar name={user?.name} imageUrl={user?.profileImageUrl} size={42} />
          <div>
            <p>{greeting(new Date().getHours())} 👋</p>
            <h3>{firstName || "حسابي"}</h3>
          </div>
        </Link>
      </div>

      <div className="topbar-actions">
        <button type="button" className="icon-btn desktop-only" title="ملء الشاشة" onClick={toggleFullscreen}>
          <Maximize2 size={17} />
        </button>
        <Link to="/profile?tab=notifications" className="icon-btn" title="الإشعارات" aria-label="إعدادات الإشعارات">
          <Bell size={18} />
          {notifOff && <span className="dot" aria-hidden />}
        </Link>
        <button type="button" className="icon-btn logout-btn desktop-only" title="تسجيل الخروج" onClick={handleLogout}>
          <LogOut size={17} />
        </button>
        <button type="button" className="icon-btn menu-btn" onClick={onMenuClick} aria-label="فتح القائمة">
          <Menu size={19} />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
