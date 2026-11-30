import { createHash } from "node:crypto";
import { z } from "zod";
import { errorResponse, successResponse } from "@/lib/api-response";
import { setAdminSessionCookie, validateAccessCode } from "@/lib/admin-auth";
import { createAdminSession, CS_USERNAME_PATTERN, type AdminSession } from "@/lib/admin-session";
import { verifyPanelCsPassword } from "@/lib/panel-cs-password";
import { supabaseAdmin } from "@/lib/supabase-server";
import { visitorRequestIp } from "@/lib/visitor-ip-core";

const loginInput = z.union([
  z.object({ code: z.string().min(1).max(256) }).strict(),
  z.object({
    username: z.string().trim().toLowerCase().regex(CS_USERNAME_PATTERN),
    password: z.string().min(1).max(256),
  }).strict(),
]);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  if ((origin && origin !== `${url.protocol}//${host}`) ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return errorResponse("Origin not allowed", 403);
  }
  const input = loginInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return errorResponse("Enter your access code or username and password", 400);

  try {
    let session: AdminSession;
    if ("code" in input.data) {
      if (!validateAccessCode(input.data.code)) return errorResponse("Invalid access code", 401);
      session = { role: "root" };
    } else {
      const { username, password } = input.data;
      const ip = visitorRequestIp(request.headers, process.env.VERCEL === "1", process.env.NODE_ENV !== "production");
      const networkKey = createHash("sha256").update(ip || "unknown").digest("hex");
      const limit = await supabaseAdmin.rpc("claim_panel_cs_login", {
        p_network_key: networkKey,
        p_username: username,
      });
      if (limit.error) return errorResponse("Admin login is temporarily unavailable", 503);
      if (limit.data !== true) return errorResponse("Too many login attempts. Try again in 15 minutes.", 429);

      const { data: account, error } = await supabaseAdmin.from("panel_cs_accounts")
        .select("username,display_name,discord_user_id,password_hash")
        .eq("username", username)
        .maybeSingle();
      if (error) return errorResponse("Admin login is temporarily unavailable", 503);
      if (!(await verifyPanelCsPassword(password, account?.password_hash)) || !account) {
        return errorResponse("Invalid username or password", 401);
      }
      session = {
        role: "admin",
        username: account.username,
        displayName: account.display_name,
        discordUserId: account.discord_user_id,
      };
    }

    await setAdminSessionCookie(await createAdminSession(session));
    return successResponse({ role: session.role }, "Authenticated");
  } catch {
    return errorResponse("Panel login is temporarily unavailable", 503);
  }
}
