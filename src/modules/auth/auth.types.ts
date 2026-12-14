
export type UserRole = "contributor" | "maintainer";

export interface SignupRequestBody {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  role?: unknown;
}

export interface LoginRequestBody {
  email?: unknown;
  password?: unknown;
}

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}


export interface AuthenticatedUser {
  id: number;
  name: string;
  role: UserRole;
}

