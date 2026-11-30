import { createClient } from "@supabase/supabase-js";
import { hashPanelCsPassword, verifyPanelCsPassword } from "../lib/panel-cs-password.ts";

const accounts = [
  { username: "jovan:meta", display_name: "Jovan", discord_user_id: "878614467217330188", password: process.env.PANEL_CS_JOVAN_PASSWORD },
  { username: "oliv:meta", display_name: "Olivia", discord_user_id: "1241619301299912707", password: process.env.PANEL_CS_OLIV_PASSWORD },
];

if (accounts.some(({ password }) => !password)) {
  console.error("Set PANEL_CS_JOVAN_PASSWORD and PANEL_CS_OLIV_PASSWORD in a private environment file.");
  process.exit(1);
}

const db = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
try {
  const rows = [];
  for (const { password, ...account } of accounts) {
    rows.push({ ...account, password_hash: await hashPanelCsPassword(password) });
  }
  const result = await db.from("panel_cs_accounts").upsert(rows, {
    onConflict: "username",
    ignoreDuplicates: true,
  });
  if (result.error) throw new Error(`Account seed failed (${result.error.code}).`);

  const { data, error } = await db.from("panel_cs_accounts")
    .select("username,discord_user_id,password_hash")
    .in("username", accounts.map(({ username }) => username));
  if (error) throw new Error(`Account verification failed (${error.code}).`);
  for (const account of accounts) {
    const saved = data.find(({ username }) => username === account.username);
    if (saved?.discord_user_id !== account.discord_user_id ||
        !(await verifyPanelCsPassword(account.password, saved.password_hash))) {
      throw new Error(`Existing credentials or Discord ID for ${account.username} differ. No existing account was overwritten.`);
    }
    console.log(`Verified ${account.username}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
