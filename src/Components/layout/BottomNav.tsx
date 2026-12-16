import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { CalendarCheck2, CheckSquare, Home, LayoutGrid, Moon } from "lucide-react";

const WORSHIP = ["/prayers", "/azkar", "/quran"];

/** شريط التنقل اللي تحت على الموبايل: أهم ٤ صفحات + "المزيد" بيفتح القائمة */
const BottomNav = ({ onMore, menuOpen }: { onMore: () => void; menuOpen: boolean }) => {
  const { pathname } = useLocation();
  const inWorship = WORSHIP.some((p) => pathname.startsWith(p));

  const items = [
    { to: "/dashboard", label: "الرئيسية", icon: <Home size={21} /> },
    { to: "/day", label: "يومي", icon: <CalendarCheck2 size={21} /> },
    { to: "/tasks", label: "مهامي", icon: <CheckSquare size={21} /> },
    { to: "/prayers", label: "عبادتي", icon: <Moon size={21} />, active: inWorship },
  ];

  return (
    <nav className="bottom-nav" aria-label="التنقل السريع">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) => ((item.active ?? isActive) && !menuOpen ? "active" : "")}
        >
          <span className="bn-icon">{item.icon}</span>
          {item.label}
        </NavLink>
      ))}
      <button type="button" onClick={onMore} className={menuOpen ? "active" : ""} aria-label="كل الصفحات">
        <span className="bn-icon">
          <LayoutGrid size={21} />
        </span>
        المزيد
      </button>
    </nav>
  );
};

export default BottomNav;
