import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";

interface Props {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** أزرار السابق/التالي (الاتجاه RTL: السابق يمين) */
const Pagination = ({ page, totalPages, onChange }: Props) => {
  const { format } = useSettings();
  if (totalPages <= 1) return null;

  return (
    <nav className="adm-pager" aria-label="الصفحات">
      <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronRight size={16} /> السابق
      </button>
      <span className="muted">
        صفحة {format.number(page)} من {format.number(totalPages)}
      </span>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        التالي <ChevronLeft size={16} />
      </button>
    </nav>
  );
};

export default Pagination;
