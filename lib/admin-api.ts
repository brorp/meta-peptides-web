import { errorResponse } from "@/lib/api-response";
import {
  getPanelSession,
  type AdminRole,
} from "@/lib/admin-auth";

export async function requireAdminApiSession(
  allowedRoles: AdminRole[] = ["root", "admin"],
) {
  const session = await getPanelSession();

  if (!session) {
    return {
      role: null,
      session: null,
      response: errorResponse("Unauthorized", 401),
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      role: session.role,
      session: null,
      response: errorResponse("Forbidden", 403),
    };
  }

  return {
    role: session.role,
    session,
    response: null,
  };
}
