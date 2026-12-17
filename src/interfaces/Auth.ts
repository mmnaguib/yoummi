export interface ILogin {
  email: string;
  password: string;
}

export interface IRegister {
  name: string;
  email: string;
  password: string;
  birthDate?: string | null; // yyyy-MM-dd
}

export type Role = "User" | "Admin" | "SuperAdmin";

export interface IUser {
  id: string;
  name: string;
  userName: string | null;
  email: string | null;
  birthDate: string | null;
  isActive: boolean;
  profileImageUrl: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  roles: Role[];
}

export interface IAuthResponse {
  message: string;
  token: string;
  expiresAtUtc: string;
  /** بيتبعت لـ auth/refresh لما الـ token يخلص */
  refreshToken: string;
  refreshExpiresAtUtc: string;
  user: IUser;
}

export interface IRegisterResponse {
  message: string;
  user: IUser;
}

export interface IUpdateProfile {
  name: string;
  userName: string | null;
  birthDate: string | null; // yyyy-MM-dd
}

export interface IChangePassword {
  currentPassword: string;
  newPassword: string;
}

export interface IUserResponse {
  message: string;
  user: IUser;
}
