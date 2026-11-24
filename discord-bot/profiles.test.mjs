import assert from "node:assert/strict";
import test from "node:test";
import { loadProfiles } from "./profiles.mjs";

const META = {
  DISCORD_GUILD_ID: "111",
  DISCORD_ALLOWED_CHANNEL_IDS: "1,2",
  DISCORD_DIRECTORS_CHANNEL_IDS: "3",
  DISCORD_BOT_API_SECRET: "meta-secret",
  METAWELLNESS_API_BASE_URL: "https://meta-peptides.com/",
};

test("loads only the Meta profile when TPC is not configured", () => {
  const { profiles, missing } = loadProfiles(META);
  assert.deepEqual(missing, []);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].key, "meta");
  assert.equal(profiles[0].api.baseUrl, "https://meta-peptides.com");
  assert.deepEqual([...profiles[0].allowedChannels].sort(), ["1", "2", "3"]);
  assert.equal(profiles[0].config.brandName, "MetaPeptides");
});

test("adds the TPC profile with its own API, secret and no WhatsApp listener", () => {
  const { profiles, missing } = loadProfiles({
    ...META,
    TPC_DISCORD_GUILD_ID: "1574329101844611183",
    TPC_DISCORD_ALLOWED_CHANNEL_IDS: "10",
    TPC_DISCORD_DIRECTORS_CHANNEL_IDS: "11",
    TPC_DISCORD_BOT_API_SECRET: "tpc-secret",
    TPC_API_BASE_URL: "https://thepeptidescompany.id",
  });
  assert.deepEqual(missing, []);
  const tpc = profiles.find((profile) => profile.key === "tpc");
  assert.equal(tpc.guildId, "1574329101844611183");
  assert.deepEqual(tpc.api, { baseUrl: "https://thepeptidescompany.id", secret: "tpc-secret", envHint: "TPC_API_BASE_URL" });
  assert.equal(tpc.config.brandName, "The Peptides Company");
  assert.equal(tpc.waSocketPath, null);
  assert.ok(!tpc.allowedChannels.has("1"));
});

test("reports missing TPC variables once TPC_DISCORD_GUILD_ID is set", () => {
  const { missing } = loadProfiles({ ...META, TPC_DISCORD_GUILD_ID: "1574329101844611183" });
  assert.deepEqual(missing, [
    "TPC_DISCORD_ALLOWED_CHANNEL_IDS",
    "TPC_DISCORD_DIRECTORS_CHANNEL_IDS",
    "TPC_DISCORD_BOT_API_SECRET",
    "TPC_API_BASE_URL",
  ]);
});
