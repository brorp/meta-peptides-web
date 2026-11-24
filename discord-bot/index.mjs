import { Client, Events, GatewayIntentBits } from "discord.js";
import { BotApiError, requestFile, requestJson } from "./api-client.mjs";
import { COMMAND_SPECS, getCommandSpec } from "./commands.mjs";
import { splitMessage } from "./format.mjs";
import { CommandInputError, parseCommandMessage } from "./parser.mjs";
import { loadProfiles } from "./profiles.mjs";
import { WaControlError, createWaControl } from "./wa-control.mjs";

// One process serves every configured Discord server (profiles.mjs): Meta
// Wellness (DISCORD_*) and, when TPC_DISCORD_GUILD_ID is set, The Peptides
// Company (TPC_*). Same commands; each server writes to its own database.
const { profiles, missing } = loadProfiles();
if (!String(process.env.DISCORD_BOT_TOKEN || "").trim()) missing.unshift("DISCORD_BOT_TOKEN");
if (missing.length) {
  console.error(`[bot] Env belum diisi: ${missing.join(", ")}. Lihat discord-bot/env.example.`);
  process.exit(1);
}

// Servers without a WhatsApp listener on this VPS answer !wa* commands with
// a clear message instead of controlling another company's listener.
const noWaListener = () =>
  Promise.reject(new WaControlError("Server Discord ini belum punya WhatsApp listener."));
const NO_WA_LISTENER = Object.fromEntries(
  ["status", "login", "logout", "restart", "run", "contacts"].map((method) => [method, noWaListener]),
);
const profilesByGuild = new Map(
  profiles.map((profile) => {
    const wa =
      profile.waSocketPath === null
        ? NO_WA_LISTENER
        : createWaControl(profile.waSocketPath ? { socketPath: profile.waSocketPath } : {});
    return [profile.guildId, { ...profile, wa }];
  }),
);

function createContext(message, parsed, name, spec, profile) {
  const command = name.slice(1);
  const { api: apiTarget, config, wa: waControl } = profile;
  const request = (method, path, { json, query } = {}) =>
    requestJson(path, { method, json, query, message, command, api: apiTarget });
  const quiet = { allowedMentions: { parse: [], repliedUser: false } };

  const reply = async (content, files = []) => {
    const chunks = splitMessage(content);
    for (let index = 0; index < chunks.length; index += 1) {
      const isLast = index === chunks.length - 1;
      const payload = { content: chunks[index], ...quiet, ...(isLast && files.length ? { files } : {}) };
      if (index === 0) await message.reply(payload);
      else await message.channel.send(payload);
    }
  };

  return {
    message,
    parsed,
    name,
    spec,
    profile: profile.key,
    config,
    reply,
    send: reply,
    // Separate message with only the text, so "Copy Text" copies just this.
    sendPlain: async (content) => {
      for (const chunk of splitMessage(content)) {
        await message.channel.send({ content: chunk, ...quiet });
      }
    },
    // One message that the handler can edit or delete later (QR for !walogin).
    post: (payload) => message.channel.send({ ...quiet, ...payload }),
    wa: waControl,
    api: {
      get: (path, options = {}) => request("GET", path, { query: options.query }),
      post: (path, json) => request("POST", path, { json }),
      patch: (path, json) => request("PATCH", path, { json }),
      file: (path, options = {}) =>
        requestFile(path, { method: "GET", query: options.query, message, command, api: apiTarget }),
    },
  };
}

function formatError(error, name) {
  if (error instanceof CommandInputError || error instanceof WaControlError) {
    return `❌ ${error.message}`;
  }
  if (error instanceof BotApiError) {
    const candidates = Array.isArray(error.details?.candidates) ? error.details.candidates : [];
    const hint = error.status === 400 ? `\nKetik \`!help ${name.slice(1)}\` untuk format lengkap.` : "";
    return [
      `❌ ${error.message}`,
      candidates.length ? `Mungkin maksudnya:\n${candidates.slice(0, 8).map((item) => `• ${item}`).join("\n")}` : null,
    ].filter(Boolean).join("\n") + hint;
  }
  console.error(`[bot] ${name} gagal:`, error);
  return "❌ Terjadi error di bot. Coba lagi, kalau masih gagal hubungi admin.";
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(`[bot] Online sebagai ${readyClient.user.tag}.`);
  for (const profile of profilesByGuild.values()) {
    const joined = readyClient.guilds.cache.has(profile.guildId) ? "" : " ⚠️ bot belum ada di server ini";
    console.log(`[bot] ${profile.label} (guild ${profile.guildId}) → ${profile.api.baseUrl}. Channel aktif: ${profile.allowedChannels.size}, channel direksi: ${profile.directorChannels.size}, channel WhatsApp settings: ${profile.waSettingsChannels.size}.${joined}`);
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  const profile = profilesByGuild.get(message.guildId);
  if (!profile) return;
  const { allowedChannels, directorChannels, waSettingsChannels } = profile;
  if (!message.content.trimStart().startsWith("!")) return;

  const firstWord = message.content.trim().split(/\s+/)[0].toLowerCase();
  const spec = COMMAND_SPECS[firstWord];
  if (!spec || !allowedChannels.has(message.channelId)) return;

  const quiet = { allowedMentions: { parse: [], repliedUser: false } };
  if (spec.directorsOnly && !directorChannels.has(message.channelId)) {
    await message.reply({ content: `🔒 ${firstWord} hanya bisa dipakai di channel direksi.`, ...quiet });
    return;
  }
  if (spec.waSettingsOnly && !waSettingsChannels.has(message.channelId)) {
    const envName = profile.key === "meta" ? "DISCORD_WA_SETTINGS_CHANNEL_IDS" : `${profile.key.toUpperCase()}_DISCORD_WA_SETTINGS_CHANNEL_IDS`;
    const hint = waSettingsChannels.size ? "" : ` Isi \`${envName}\` di discord-bot/.env dulu.`;
    await message.reply({ content: `🔒 ${firstWord} hanya bisa dipakai di channel whatsapp-settings.${hint}`, ...quiet });
    return;
  }

  try {
    const parsed = parseCommandMessage(message.content, getCommandSpec);
    const context = createContext(message, parsed, firstWord, spec, profile);
    await message.channel.sendTyping().catch(() => {});
    console.log(`[bot] [${profile.key}] ${message.author.username} #${message.channelId}: ${firstWord}`);
    await spec.handler(context);
  } catch (error) {
    const text = formatError(error, firstWord);
    for (const chunk of splitMessage(text)) {
      await message.reply({ content: chunk, ...quiet }).catch((replyError) => {
        console.error("[bot] Gagal membalas pesan:", replyError);
      });
    }
  }
});

client.on(Events.Error, (error) => console.error("[bot] Discord client error:", error));
process.on("unhandledRejection", (error) => console.error("[bot] Unhandled rejection:", error));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    console.log(`[bot] ${signal} diterima, bot dimatikan.`);
    await client.destroy();
    process.exit(0);
  });
}

client.login(process.env.DISCORD_BOT_TOKEN).catch((error) => {
  console.error("[bot] Login Discord gagal. Cek DISCORD_BOT_TOKEN dan Message Content Intent:", error.message);
  process.exit(1);
});
