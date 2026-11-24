// One bot process can serve several Discord servers. Each server (profile)
// has its own channels, API website and API secret, so the same commands
// write to that company's own database:
//   * meta: DISCORD_GUILD_ID + METAWELLNESS_API_BASE_URL (meta-peptides.com)
//   * tpc:  TPC_DISCORD_GUILD_ID + TPC_API_BASE_URL (The Peptides Company)
// The TPC profile is optional: it is only loaded when TPC_DISCORD_GUILD_ID is set.

const parseIds = (value) =>
  new Set(String(value || "").split(",").map((item) => item.trim()).filter(Boolean));

const text = (value) => String(value || "").trim();

const PROFILE_DEFS = [
  {
    key: "meta",
    label: "Meta Wellness",
    prefix: "",
    baseUrlVar: "METAWELLNESS_API_BASE_URL",
    defaultBrand: "MetaPeptides",
    required: true,
    // The WhatsApp listener on this VPS belongs to Meta Wellness.
    waSocketVar: "WA_CONTROL_SOCKET",
    waDefaultSocket: true,
  },
  {
    key: "tpc",
    label: "The Peptides Company",
    prefix: "TPC_",
    baseUrlVar: "TPC_API_BASE_URL",
    defaultBrand: "The Peptides Company",
    required: false,
    waSocketVar: "TPC_WA_CONTROL_SOCKET",
    waDefaultSocket: false,
  },
];

export function loadProfiles(env = process.env) {
  const profiles = [];
  const missing = [];

  for (const def of PROFILE_DEFS) {
    const name = (key) => `${def.prefix}${key}`;
    const guildId = text(env[name("DISCORD_GUILD_ID")]);
    if (!guildId && !def.required) continue;

    const required = [
      name("DISCORD_GUILD_ID"),
      name("DISCORD_ALLOWED_CHANNEL_IDS"),
      name("DISCORD_DIRECTORS_CHANNEL_IDS"),
      name("DISCORD_BOT_API_SECRET"),
      def.baseUrlVar,
    ];
    const absent = required.filter((key) => !text(env[key]));
    if (absent.length) {
      missing.push(...absent);
      continue;
    }

    const directorChannels = parseIds(env[name("DISCORD_DIRECTORS_CHANNEL_IDS")]);
    const waSettingsChannels = parseIds(env[name("DISCORD_WA_SETTINGS_CHANNEL_IDS")]);
    const waSocket = text(env[def.waSocketVar]);

    profiles.push({
      key: def.key,
      label: def.label,
      guildId,
      directorChannels,
      waSettingsChannels,
      // Director and WhatsApp settings channels are always allowed.
      allowedChannels: new Set([
        ...parseIds(env[name("DISCORD_ALLOWED_CHANNEL_IDS")]),
        ...directorChannels,
        ...waSettingsChannels,
      ]),
      api: {
        baseUrl: text(env[def.baseUrlVar]).replace(/\/+$/, ""),
        secret: text(env[name("DISCORD_BOT_API_SECRET")]),
        envHint: def.baseUrlVar,
      },
      config: {
        brandName: text(env[name("INVOICE_BRAND_NAME")]) || def.defaultBrand,
        paymentInfo: String(env[name("INVOICE_PAYMENT_INFO")] || "").replace(/\\n/g, "\n").trim(),
      },
      // null = this server has no WhatsApp listener to control.
      waSocketPath: waSocket || (def.waDefaultSocket ? undefined : null),
    });
  }

  const guilds = new Set();
  for (const profile of profiles) {
    if (guilds.has(profile.guildId)) {
      missing.push(`${profile.key}: guild ${profile.guildId} dipakai dua profil`);
    }
    guilds.add(profile.guildId);
  }

  return { profiles, missing };
}
