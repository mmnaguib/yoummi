import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Search } from "lucide-react";
import Avatar from "../../Components/common/Avatar";
import Pagination from "../../Components/common/Pagination";
import { useSettings } from "../../Context/SettingsContext";
import { AdminStatsDto, AdminUserDto, PagedResult } from "../../interfaces/Admin";
import { AdminServices } from "../../Services/AdminServices";
import { getErrorMessage } from "../../Utils/apiError";
import { OPINION_TYPES } from "../../Utils/opinions";
import "../../assets/styles/worship.css";
import "../../assets/styles/planner.css";
import "../../assets/styles/admin.css";

const PAGE_SIZE = 15;
const SEARCH_DELAY_MS = 350;

/** لوحة السوبر أدمن: أرقام عامة + المستخدمين */
const AdminDashboardPage = () => {
  const { format } = useSettings();
  const n = format.number;

  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [users, setUsers] = useState<PagedResult<AdminUserDto> | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    AdminServices.getStats()
      .then(setStats)
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل الأرقام")));
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [search]);

  useEffect(() => {
    setLoadingUsers(true);
    AdminServices.getUsers({ search: debounced, page, pageSize: PAGE_SIZE })
      .then(setUsers)
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل المستخدمين")))
      .finally(() => setLoadingUsers(false));
  }, [debounced, page]);

  const cards = stats
    ? [
        { icon: "👥", label: "كل المستخدمين", value: n(stats.totalUsers), sub: `${n(stats.activeUsers)} حساب مفعّل` },
        { icon: "🆕", label: "جداد الأسبوع ده", value: n(stats.newUsersThisWeek), sub: `${n(stats.newUsersThisMonth)} آخر ٣٠ يوم` },
        { icon: "🔥", label: "دخلوا آخر ٧ أيام", value: n(stats.activeLastWeek), sub: "مستخدم نشط" },
        {
          icon: "⭐",
          label: "متوسط التقييم",
          value: stats.averageRating != null ? n(stats.averageRating, 1) : "—",
          sub: `من ${n(stats.ratingsCount)} تقييم`,
        },
      ]
    : [];

  return (
    <div className="page w-page p-page adm-page">
      <header className="page-header">
        <div>
          <h1>🛡️ لوحة الإدارة</h1>
          <p className="muted">نظرة سريعة على المستخدمين وآرائهم</p>
        </div>
        <Link to="/admin/opinions" className="btn btn-primary">
          💬 رايك يهمنا
          {!!stats?.pendingOpinions && <span className="adm-pill">{n(stats.pendingOpinions)} جديد</span>}
        </Link>
      </header>

      {/* ===== الأرقام ===== */}
      <div className="adm-stats">
        {stats
          ? cards.map((c) => (
              <div key={c.label} className="card adm-stat">
                <span className="adm-stat-icon" aria-hidden>
                  {c.icon}
                </span>
                <div>
                  <small className="muted">{c.label}</small>
                  <strong>{c.value}</strong>
                  <small className="muted">{c.sub}</small>
                </div>
              </div>
            ))
          : Array.from({ length: 4 }).map((_, i) => <div key={i} className="card adm-stat adm-skeleton" />)}
      </div>

      {/* ===== ملخص الآراء ===== */}
      {stats && (
        <section className="card adm-opinions-summary">
          <h3 className="w-section-title">
            الآراء <span>{n(stats.totalOpinions)}</span>
          </h3>
          <div className="adm-summary-grid">
            <Link to="/admin/opinions?status=Pending" className="adm-summary-item warn">
              <strong>{n(stats.pendingOpinions)}</strong>
              <small>⏳ مستنية رد</small>
            </Link>
            <Link to="/admin/opinions?status=Replied" className="adm-summary-item ok">
              <strong>{n(stats.repliedOpinions)}</strong>
              <small>✅ تم الرد</small>
            </Link>
            <Link to="/admin/opinions?status=Closed" className="adm-summary-item">
              <strong>{n(stats.closedOpinions)}</strong>
              <small>🔒 مقفولة</small>
            </Link>
            {OPINION_TYPES.map((t) => (
              <Link key={t.value} to={`/admin/opinions?type=${t.value}`} className="adm-summary-item">
                <strong>{n(stats.opinionsByType[t.value] ?? 0)}</strong>
                <small>
                  {t.icon} {t.label}
                </small>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ===== المستخدمين ===== */}
      <section className="card">
        <div className="adm-section-head">
          <h3 className="w-section-title">
            المستخدمين <span>{users ? n(users.total) : "…"}</span>
          </h3>
          <label className="n-search">
            <Search size={16} aria-hidden />
            <input type="search" placeholder="اسم أو إيميل" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>

        {loadingUsers && !users ? (
          <p className="muted">جاري التحميل...</p>
        ) : !users || users.items.length === 0 ? (
          <p className="muted">{debounced ? "مفيش نتايج للبحث ده." : "مفيش مستخدمين."}</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>الحالة</th>
                  <th>التسجيل</th>
                  <th>آخر دخول</th>
                  <th>آراء</th>
                </tr>
              </thead>
              <tbody>
                {users.items.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="adm-user">
                        <Avatar name={u.name} imageUrl={u.profileImageUrl} size={34} />
                        <div>
                          <strong>{u.name || "—"}</strong>
                          <small dir="ltr">{u.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${u.isActive ? "" : "badge-muted"}`}>{u.isActive ? "مفعّل" : "موقوف"}</span>
                    </td>
                    <td>{format.date(u.createdAt)}</td>
                    <td>{u.lastLoginAt ? format.dateTime(u.lastLoginAt) : "—"}</td>
                    <td>{n(u.opinionsCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {users && <Pagination page={users.page} totalPages={users.totalPages} onChange={setPage} />}
      </section>
    </div>
  );
};

export default AdminDashboardPage;
