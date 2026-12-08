export type UserRole = "user" | "admin" | "superadmin";

/** Signed-in panel user, as passed to the header / user menu. */
export interface AuthSessionData {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  expires_at: Date;
}
