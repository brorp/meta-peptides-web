import { readFileSync, renameSync, writeFileSync } from "node:fs";

const isVersion = (value) =>
  Array.isArray(value) && value.length === 3 &&
  value.every((part) => Number.isSafeInteger(part) && part > 0);

export function createWaWebVersionResolver({ fetchVersion, bundledVersion, cacheFile, log }) {
  let acceptedVersion;
  try {
    const saved = JSON.parse(readFileSync(cacheFile, "utf8"));
    if (isVersion(saved)) acceptedVersion = saved;
  } catch (error) {
    if (error.code !== "ENOENT") log("Cache versi WhatsApp Web tidak bisa dibaca.");
  }
  let savedVersion = acceptedVersion?.join(".");

  return {
    async resolve() {
      // Resolve the live WA Web revision at every connection. The bundled
      // version can be too old to reach the QR or session restore step.
      const latest = await fetchVersion({
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
      }).catch(() => null);
      if (latest?.isLatest && isVersion(latest.version)) return latest.version;
      const fallback = acceptedVersion || bundledVersion;
      log(`Gagal mengecek versi WhatsApp Web, memakai ${fallback.join(".")}`);
      return fallback;
    },
    rememberAccepted(version) {
      acceptedVersion = version;
      const revision = version.join(".");
      if (revision === savedVersion) return;
      try {
        const temp = `${cacheFile}.tmp`;
        writeFileSync(temp, JSON.stringify(version), { mode: 0o600 });
        renameSync(temp, cacheFile);
        savedVersion = revision;
      } catch {
        log("Versi WhatsApp Web tersimpan di memori. Cache file tidak bisa ditulis.");
      }
    },
  };
}
