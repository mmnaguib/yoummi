import React, { useState } from "react";
import { Pin } from "lucide-react";
import { NoteColor, NoteDto, NoteInputDto, NoteType } from "../../interfaces/Note";
import { NOTE_COLORS, NOTE_TYPES } from "../../Utils/planner";

interface Props {
  note?: NoteDto | null;
  defaultType?: NoteType;
  saving?: boolean;
  submitLabel: string;
  onSubmit: (dto: NoteInputDto) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}

/** فورم الملاحظة (بيستخدم في الإضافة السريعة وفي التعديل) */
const NoteEditor = ({ note, defaultType = "Personal", saving, submitLabel, onSubmit, onCancel, autoFocus }: Props) => {
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [type, setType] = useState<NoteType>(note?.type ?? defaultType);
  const [color, setColor] = useState<NoteColor | null>(note?.color ?? null);
  const [pinned, setPinned] = useState(note?.isPinned ?? false);

  const empty = !title.trim() && !content.trim();

  const submit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (empty || saving) return;
    onSubmit({ title: title.trim() || null, content: content.trim() || null, type, color, isPinned: pinned });
  };

  return (
    <form className={`n-editor ${color ? `n-color-${color}` : ""}`} onSubmit={submit}>
      <div className="n-editor-top">
        <input
          className="n-title-input"
          placeholder="العنوان"
          value={title}
          maxLength={150}
          autoFocus={autoFocus && !note}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          type="button"
          className={`n-icon-btn ${pinned ? "active" : ""}`}
          onClick={() => setPinned((p) => !p)}
          title={pinned ? "شيل التثبيت" : "ثبّت فوق"}
          aria-pressed={pinned}
        >
          <Pin size={16} />
        </button>
      </div>

      <textarea
        className="n-content-input"
        placeholder="اكتب ملاحظتك..."
        value={content}
        maxLength={5000}
        rows={note ? 8 : 4}
        autoFocus={autoFocus && !!note}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter = حفظ
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
        }}
      />

      <div className="n-editor-bottom">
        <select value={type} onChange={(e) => setType(e.target.value as NoteType)} aria-label="النوع">
          {NOTE_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.icon} {t.label}
            </option>
          ))}
        </select>

        <div className="n-colors" role="radiogroup" aria-label="اللون">
          {NOTE_COLORS.map((c) => (
            <button
              key={c.value ?? "none"}
              type="button"
              role="radio"
              aria-checked={color === c.value}
              title={c.label}
              className={`n-swatch ${c.value ? `n-color-${c.value}` : "none"} ${color === c.value ? "selected" : ""}`}
              onClick={() => setColor(c.value)}
            />
          ))}
        </div>

        <div className="n-editor-actions">
          {onCancel && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
              إلغاء
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={empty || saving}>
            {saving ? "..." : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
};

export default NoteEditor;
