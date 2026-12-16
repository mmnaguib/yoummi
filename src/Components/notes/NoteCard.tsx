import React from "react";
import { Archive, ArchiveRestore, Pin, PinOff, Trash2 } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { NoteDto } from "../../interfaces/Note";
import { noteType } from "../../Utils/planner";

interface Props {
  note: NoteDto;
  onOpen: (note: NoteDto) => void;
  onPin: (note: NoteDto) => void;
  onArchive: (note: NoteDto) => void;
  onDelete: (note: NoteDto) => void;
}

/** كارت ملاحظة زي ورق اللاصق — الضغط عليه بيفتح التعديل */
const NoteCard = ({ note, onOpen, onPin, onArchive, onDelete }: Props) => {
  const { format } = useSettings();
  const t = noteType(note.type);

  // الأزرار جوه الكارت مايفتحوش التعديل
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <article
      className={`n-card ${note.color ? `n-color-${note.color}` : ""} ${note.isPinned ? "pinned" : ""}`}
      onClick={() => onOpen(note)}
      onKeyDown={(e) => e.key === "Enter" && onOpen(note)}
      tabIndex={0}
      role="button"
      aria-label={note.title || "ملاحظة"}
    >
      {note.title && <h3 className="n-card-title">{note.title}</h3>}
      {note.content && <p className="n-card-content">{note.content}</p>}

      <footer className="n-card-foot">
        <span className="n-type">
          {t.icon} {t.label}
        </span>
        <small className="n-date" title={format.dateTime(note.updatedAt)}>
          {format.date(note.updatedAt)}
        </small>
      </footer>

      <div className="n-card-actions">
        {!note.isArchived && (
          <button type="button" className="n-icon-btn" onClick={stop(() => onPin(note))} title={note.isPinned ? "شيل التثبيت" : "ثبّت"}>
            {note.isPinned ? <PinOff size={15} /> : <Pin size={15} />}
          </button>
        )}
        <button
          type="button"
          className="n-icon-btn"
          onClick={stop(() => onArchive(note))}
          title={note.isArchived ? "رجّعها من الأرشيف" : "أرشفة"}
        >
          {note.isArchived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
        </button>
        <button type="button" className="n-icon-btn danger" onClick={stop(() => onDelete(note))} title="حذف">
          <Trash2 size={15} />
        </button>
      </div>

      {note.isPinned && <span className="n-pin-badge" aria-hidden>📌</span>}
    </article>
  );
};

export default NoteCard;
