import { jwtVerify, SignJWT } from "jose";

const secret = process.env.ADMIN_JWT_SECRET;
if (!secret && process.env.NODE_ENV === "production") {
  throw new Error("ADMIN_JWT_SECRET is required in production");
}
const key = new TextEncoder().encode(secret || "development-admin-secret-change-me");

export const ADMIN_SESSION_COOKIE = "admin-session";
export const CS_USERNAME_PATTERN = /^[a-z0-9][a-z0-9:_-]{0,63}$/;
export const DISCORD_ID_PATTERN = /^[0-9]{17,20}$/;

export type AdminSession =
  | { role: "root" }
  | { role: "admin"; username: string; displayName: string; discordUserId: string };
export type AdminRole = AdminSession["role"];

export function createAdminSession(session: AdminSession) {
  return new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(key);
}

export async function verifyAdminSession(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"], requiredClaims: ["exp"] });
    if (payload.role === "root") return { role: "root" };
    const { username, displayName, discordUserId } = payload;
    if (payload.role === "admin"
      && typeof username === "string" && CS_USERNAME_PATTERN.test(username)
      && typeof displayName === "string" && displayName.length > 0 && displayName.length <= 100
      && typeof discordUserId === "string" && DISCORD_ID_PATTERN.test(discordUserId)) {
      return { role: "admin", username, displayName, discordUserId };
    }
  } catch {
    return null;
  }
  return null;
}
