export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminStatsDto {
  totalUsers: number;
  activeUsers: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
  activeLastWeek: number;

  totalOpinions: number;
  pendingOpinions: number;
  repliedOpinions: number;
  closedOpinions: number;
  opinionsByType: Partial<Record<"Opinion" | "Suggestion" | "Complaint", number>>;
  averageRating: number | null;
  ratingsCount: number;
}

export interface AdminUserDto {
  id: string;
  name: string;
  email: string | null;
  profileImageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  opinionsCount: number;
}
