export type NoteType =
  | "Personal"
  | "Work"
  | "Study"
  | "Ideas"
  | "Projects"
  | "Meetings"
  | "Reminders"
  | "Important"
  | "Quotes"
  | "Other";

export type NoteColor = "yellow" | "green" | "blue" | "pink" | "purple" | "orange" | "gray";

export interface NoteDto {
  id: number;
  title: string;
  content: string;
  type: NoteType;
  color: NoteColor | null;
  isPinned: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NoteInputDto {
  title?: string | null;
  content?: string | null;
  type: NoteType;
  color?: NoteColor | null;
  isPinned: boolean;
  /** في التعديل بس */
  isArchived?: boolean | null;
}

export interface NoteCountsDto {
  total: number;
  archived: number;
  byType: Partial<Record<NoteType, number>>;
}

export interface NotesFilter {
  type?: NoteType;
  archived?: boolean;
  search?: string;
}
