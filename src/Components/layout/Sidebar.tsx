import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart2,
  Bell,
  BookOpen,
  Calendar,
  CircleDot,
  HandHeart,
  LayoutDashboard,
  MessageSquareHeart,
  MessagesSquare,
  MoonStar,
  CheckSquare,
  FileText,
  Home,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Target,
  User,
  X,
} from "lucide-react";
import { useAuth } from "../../Context/AuthContext";
import Avatar from "../common/Avatar";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  /** صفحة لسه ما اتعملتش: بتظهر بس مش قابلة للضغط */
  soon?: boolean;
  /** بتظهر للسوبر أدمن بس */
  superAdmin?: boolean;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    items: [
      { to: "/day", label: "يومي", icon: <Calendar size={18} /> },
      { to: "/dashboard", label: "الرئيسية", icon: <Home size={18} /> },
    ],
  },
  {
    title: "تنظيم حياتي",
    items: [
      { to: "/tasks", label: "مهامي", icon: <CheckSquare size={18} /> },
      { to: "/habits", label: "عاداتي", icon: <RotateCcw size={18} /> },
      { to: "/goals", label: "أهدافي", icon: <Target size={18} /> },
      { to: "/notes", label: "ملاحظاتي", icon: <FileText size={18} /> },
    ],
  },
  {
    title: "عبادتي",
    items: [
      { to: "/prayers", label: "صلاتي", icon: <MoonStar size={18} /> },
      { to: "/azkar", label: "أذكاري", icon: <HandHeart size={18} /> },
      { to: "/azkar/tasbeeh", label: "السبحة", icon: <CircleDot size={18} /> },
      { to: "/quran", label: "القرآن الكريم", icon: <BookOpen size={18} /> },
    ],
  },
  {
    title: "متابعة",
    items: [
      { to: "/stats", label: "إحصائياتي", icon: <BarChart2 size={18} /> },
      { to: "/profile", label: "حسابي", icon: <User size={18} /> },
      { to: "/profile?tab=notifications", label: "الإشعارات", icon: <Bell size={18} /> },
      { to: "/profile?tab=settings", label: "الإعدادات", icon: <Settings size={18} /> },
      { to: "/feedback", label: "رايك يهمنا", icon: <MessageSquareHeart size={18} /> },
    ],
  },
  {
    title: "الإدارة",
    items: [
      { to: "/admin", label: "لوحة الإدارة", icon: <LayoutDashboard size={18} />, superAdmin: true },
      { to: "/admin/opinions", label: "آراء المستخدمين", icon: <MessagesSquare size={18} />, superAdmin: true },
      { to: "/admin/worship", label: "الصلوات والأذكار", icon: <Shield size={18} />, superAdmin: true },
    ],
  },
];

/** اللينك active لما المسار والـ query يطابقوا بالظبط (عشان /habits مايبقاش active مع ?category) */
function isActive(to: string, pathname: string, search: string) {
  const [path, query = ""] = to.split("?");
  if (path !== pathname) return false;
  const current = new URLSearchParams(search);
  const wanted = new URLSearchParams(query);
  // /habits لوحدها: active بس لو مفيش تصنيف
  if (!query) return !current.get("category") && !current.get("tab");
  return Array.from(wanted.entries()).every(([k, v]) => current.get(k) === v);
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const Sidebar = ({ open, onClose }: SidebarProps) => {
  const { pathname, search } = useLocation();
  const { user, logout, hasRole } = useAuth();
  const isSuperAdmin = hasRole("SuperAdmin");

  // نخفي اللينكات (والأقسام اللي فضيت) اللي مش من صلاحيته
  const sections = SECTIONS.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.superAdmin || isSuperAdmin),
  })).filter((s) => s.items.length > 0);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <div className={`sidebar-backdrop ${open ? "show" : ""}`} onClick={onClose} aria-hidden />

      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-head">
          <Link to="/dashboard" className="brand-logo" onClick={onClose}>
            <img src="/icons/icon-192.png" alt="" />
            <div>
              <h2>يومي</h2>
              <small>نظّم يومك وعبادتك</small>
            </div>
          </Link>
          <button type="button" className="sidebar-close" onClick={onClose} aria-label="قفل القائمة">
            <X size={18} />
          </button>
        </div>

        {/* الجزء ده بس اللي بيعمل scroll لو اللينكات كترت */}
        <nav className="sidebar-nav">
          {sections.map((section, i) => (
            <div key={section.title ?? i} className="nav-section">
              {section.title && <div className="nav-section-title">{section.title}</div>}
              {section.items.map((item) =>
                item.soon ? (
                  <span key={item.to} className="nav-item disabled" title="قريباً">
                    <span className="nav-icon">{item.icon}</span>
                    <span>{item.label}</span>
                    <small className="soon-badge">قريباً</small>
                  </span>
                ) : (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={`nav-item ${isActive(item.to, pathname, search) ? "active" : ""}`}
                    aria-current={isActive(item.to, pathname, search) ? "page" : undefined}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                ),
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <Link to="/profile" className="sidebar-user" onClick={onClose}>
            <Avatar name={user?.name} imageUrl={user?.profileImageUrl} size={40} />
            <div style={{ minWidth: 0 }}>
              <strong>{user?.name || "حسابي"}</strong>
              <small dir="ltr">{user?.email}</small>
            </div>
          </Link>
          <button type="button" className="nav-item logout" onClick={handleLogout}>
            <span className="nav-icon">
              <LogOut size={17} />
            </span>
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
