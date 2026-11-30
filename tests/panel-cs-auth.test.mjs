import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT } from "jose";
import ts from "typescript";
import { z } from "zod";
import * as password from "../lib/panel-cs-password.ts";

const secret = "panel-cs-test-secret";
process.env.ADMIN_JWT_SECRET = secret;
const sessions = await import("../lib/admin-session.ts");
const accessCode = "test-director-code";
const staff = { role: "admin", username: "demo:meta", displayName: "Demo", discordUserId: "111111111111111111" };
const staffPassword = "test-staff-password";
const account = {
  username: staff.username,
  display_name: staff.displayName,
  discord_user_id: staff.discordUserId,
  password_hash: await password.hashPanelCsPassword(staffPassword),
};
const url = "https://example.test/api/admin/auth/login";

function load(path, dependencies) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  const compilerOptions = { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 };
  const { outputText } = ts.transpileModule(source, { compilerOptions });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports, URL, process: { env: { ADMIN_ACCESS_CODE: accessCode, ADMIN_STAFF_ACCESS_CODE: "old-shared-code" } },
    require(name) {
      assert.ok(name in dependencies, name);
      return dependencies[name];
    },
  });
  return exports;
}

function fixture({ allow = true } = {}) {
  let cookie;
  const lookups = [];
  const auth = load("../lib/admin-auth.ts", {
    "node:crypto": { createHash, timingSafeEqual },
    "next/headers": {
      cookies: async () => ({
        set: (_name, token) => { cookie = token; },
        get: () => cookie ? { value: cookie } : undefined,
      }),
    },
    "@/lib/admin-session": sessions,
  });
  const apiResponse = {
    errorResponse: (message, status) => ({ message, status }),
    successResponse: (data) => ({ status: 200, data }),
  };
  const login = load("../app/api/admin/auth/login/route.ts", {
    "node:crypto": { createHash },
    zod: { z },
    "@/lib/api-response": apiResponse,
    "@/lib/admin-auth": auth,
    "@/lib/admin-session": sessions,
    "@/lib/panel-cs-password": password,
    "@/lib/visitor-ip-core": { visitorRequestIp: () => "8.8.8.8" },
    "@/lib/supabase-server": { supabaseAdmin: {
      rpc: async () => ({ data: allow }),
      from: () => ({
        select() { return this; },
        eq(_field, username) { lookups.push(username); return this; },
        async maybeSingle() { return { data: lookups.at(-1) === account.username ? account : null }; },
      }),
    } },
  });
  const adminApi = load("../lib/admin-api.ts", {
    "@/lib/api-response": apiResponse,
    "@/lib/admin-auth": auth,
  });
  const post = (body, origin = new URL(url).origin) => login.POST(new Request(url, {
    method: "POST", headers: { origin }, body: JSON.stringify(body),
  }));
  return { post, adminApi, auth, lookups };
}

test("directors keep their code and the shared staff code cannot establish a session", async () => {
  const { post, auth, lookups } = fixture();
  assert.equal((await post({ code: "old-shared-code" })).status, 401);
  assert.equal(await auth.getPanelSession(), null);
  assert.equal((await post({ code: accessCode })).status, 200);
  assert.equal((await auth.getPanelSession()).role, "root");
  assert.equal(lookups.length, 0);
});

test("staff login attaches the verified CS identity and cannot authorize a directors-only API", async () => {
  const { post, auth, adminApi } = fixture();
  assert.equal((await post({ username: " Demo:Meta ", password: staffPassword })).status, 200);
  assert.deepEqual(await auth.getPanelSession(), staff);
  assert.deepEqual((await adminApi.requireAdminApiSession()).session, staff);
  assert.equal((await adminApi.requireAdminApiSession(["root"])).response.status, 403);
});

test("invalid, cross-origin or rate-limited staff attempts do not issue sessions", async () => {
  const { post, auth } = fixture();
  assert.equal((await post({ username: staff.username, password: staffPassword }, "https://other.test")).status, 403);
  assert.equal((await post({ username: staff.username, password: staffPassword, role: "root" })).status, 400);
  const wrong = await post({ username: staff.username, password: "wrong" });
  const unknown = await post({ username: "unknown:meta", password: "wrong" });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.message, unknown.message);
  assert.equal(await auth.getPanelSession(), null);
  const blocked = fixture({ allow: false });
  assert.equal((await blocked.post({ username: staff.username, password: staffPassword })).status, 429);
  assert.equal(blocked.lookups.length, 0);
});

test("legacy staff cookies without a CS identity are rejected", async () => {
  const token = await new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));
  assert.equal(await sessions.verifyAdminSession(token), null);
});
