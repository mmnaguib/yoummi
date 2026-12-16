import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Search } from "lucide-react";
import Modal from "../../Components/common/Modal";
import NoteCard from "../../Components/notes/NoteCard";
import NoteEditor from "../../Components/notes/NoteEditor";
import { useSettings } from "../../Context/SettingsContext";
import { NoteCountsDto, NoteDto, NoteInputDto, NoteType } from "../../interfaces/Note";
import { NoteServices } from "../../Services/NoteServices";
import { getErrorMessage } from "../../Utils/apiError";
import { NOTE_TYPES } from "../../Utils/planner";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";
import "../../assets/styles/planner.css";

const SEARCH_DELAY_MS = 350;

/** ملاحظاتي: كروت ملونة، تثبيت، أرشيف، بحث، وفلترة بالنوع */
const NotesPage = () => {
  const { format } = useSettings();
  const n = format.number;
  const [params, setParams] = useSearchParams();
  const type = (params.get("type") as NoteType) || undefined;
  const archived = params.get("archived") === "1";

  const [notes, setNotes] = useState<NoteDto[]>([]);
  const [counts, setCounts] = useState<NoteCountsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [composing, setComposing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<NoteDto | null>(null);

  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(search), SEARCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const [list, c] = await Promise.all([
        NoteServices.getAll({ type, archived, search: debounced }),
        NoteServices.getCounts(),
      ]);
      setNotes(list);
      setCounts(c);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الملاحظات"));
    } finally {
      setLoading(false);
    }
  }, [type, archived, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<{ message: string }>, quiet = false) => {
    try {
      const res = await fn();
      if (!quiet) toast.success(res.message);
      await load();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, "حصلت مشكلة"));
      return false;
    }
  };

  const add = async (dto: NoteInputDto) => {
    setSaving(true);
    if (await run(() => NoteServices.add(dto))) setComposing(false);
    setSaving(false);
  };

  const update = async (dto: NoteInputDto) => {
    if (!editing) return;
    setSaving(true);
    if (await run(() => NoteServices.update(editing.id, dto))) setEditing(null);
    setSaving(false);
  };

  const remove = (note: NoteDto) => {
    if (!window.confirm(`حذف "${note.title || "الملاحظة دي"}"؟`)) return;
    run(() => NoteServices.remove(note.id));
  };

  const pinned = notes.filter((x) => x.isPinned);
  const others = notes.filter((x) => !x.isPinned);

  const grid = (list: NoteDto[]) => (
    <div className="n-grid">
      {list.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onOpen={setEditing}
          onPin={(x) => run(() => NoteServices.togglePin(x.id), true)}
          onArchive={(x) => run(() => NoteServices.toggleArchive(x.id))}
          onDelete={remove}
        />
      ))}
    </div>
  );

  return (
    <div className="page w-page p-page">
      <header className="page-header">
        <div>
          <h1>📝 ملاحظاتي</h1>
          <p className="muted">
            {counts ? `${n(counts.total)} ملاحظة${counts.archived ? ` · ${n(counts.archived)} في الأرشيف` : ""}` : " "}
          </p>
        </div>
        <label className="n-search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="دوّر في ملاحظاتك" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </header>

      {/* الفلاتر */}
      <div className="p-filters">
        <div className="filter-chips">
          <button type="button" className={`chip ${!type ? "selected" : ""}`} onClick={() => setParam("type")}>
            الكل
          </button>
          {NOTE_TYPES.filter((t) => counts?.byType[t.value] || type === t.value).map((t) => (
            <button
              key={t.value}
              type="button"
              className={`chip ${type === t.value ? "selected" : ""}`}
              onClick={() => setParam("type", t.value)}
            >
              {t.icon} {t.label}
              {!!counts?.byType[t.value] && <span className="p-count">{n(counts.byType[t.value]!)}</span>}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`chip ${archived ? "selected" : ""}`}
          onClick={() => setParam("archived", archived ? undefined : "1")}
        >
          🗄️ الأرشيف
        </button>
      </div>

      {/* إضافة سريعة */}
      {!archived && (
        <div className="n-composer">
          {composing ? (
            <NoteEditor
              autoFocus
              defaultType={type}
              saving={saving}
              submitLabel="حفظ"
              onSubmit={add}
              onCancel={() => setComposing(false)}
            />
          ) : (
            <button type="button" className="n-composer-collapsed" onClick={() => setComposing(true)}>
              ✍️ اكتب ملاحظة...
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="muted">جاري التحميل...</p>
      ) : notes.length === 0 ? (
        <div className="card p-empty">
          <span aria-hidden>{archived ? "🗄️" : "📝"}</span>
          <p>
            {debounced
              ? "مفيش نتايج للبحث ده."
              : archived
                ? "الأرشيف فاضي."
                : "لسه مفيش ملاحظات هنا."}
          </p>
        </div>
      ) : (
        <>
          {pinned.length > 0 && (
            <>
              <h2 className="n-section">📌 مثبتة</h2>
              {grid(pinned)}
              {others.length > 0 && <h2 className="n-section">الباقي</h2>}
            </>
          )}
          {grid(others)}
        </>
      )}

      {editing && (
        <Modal
          title={editing.isArchived ? "ملاحظة مؤرشفة" : "تعديل الملاحظة"}
          icon="📝"
          onClose={() => setEditing(null)}
          wide
        >
          <NoteEditor
            note={editing}
            autoFocus
            saving={saving}
            submitLabel="حفظ التعديل"
            onSubmit={update}
            onCancel={() => setEditing(null)}
          />
          <p className="n-meta muted">
            اتعملت {format.dateTime(editing.createdAt)} · آخر تعديل {format.dateTime(editing.updatedAt)}
          </p>
        </Modal>
      )}
    </div>
  );
};

export default NotesPage;
