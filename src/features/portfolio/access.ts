import type { SessionPayload } from "@/lib/auth/session";

export function canAccessPortfolio(session: Pick<SessionPayload, "role">) {
  return session.role === "OWNER";
}
