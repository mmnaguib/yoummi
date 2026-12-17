export type OpinionType = "Opinion" | "Suggestion" | "Complaint";
export type OpinionStatus = "Pending" | "Replied" | "Closed";

export interface OpinionDto {
  id: number;
  title: string;
  description: string;
  type: OpinionType;
  status: OpinionStatus;
  rating: number | null;
  imageUrl: string | null;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface CreateOpinionInput {
  title: string;
  description: string;
  type: OpinionType;
  rating?: number | null;
  image?: File | null;
}

export interface OpinionResponse {
  message: string;
  opinion: OpinionDto;
}

// ================== السوبر أدمن ==================

export interface AdminOpinionDto extends OpinionDto {
  userId: string;
  userName: string;
  userEmail: string | null;
  userImageUrl: string | null;
  repliedByName: string | null;
  updatedAt: string;
}

export interface AdminOpinionsFilter {
  type?: OpinionType;
  status?: OpinionStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}
