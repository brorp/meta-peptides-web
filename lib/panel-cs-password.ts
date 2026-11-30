import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const hashPattern = /^scrypt-v1:([0-9a-f]{32}):([0-9a-f]{64})$/;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 }, (error, hash) => {
      if (error) reject(error);
      else resolve(hash);
    });
  });
}

export async function hashPanelCsPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await derive(password, salt);
  return `scrypt-v1:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPanelCsPassword(password: string, stored?: string) {
  const parts = stored?.match(hashPattern);
  const salt = parts ? Buffer.from(parts[1], "hex") : Buffer.alloc(16);
  const expected = parts ? Buffer.from(parts[2], "hex") : Buffer.alloc(32);
  const matches = timingSafeEqual(await derive(password, salt), expected);
  return Boolean(parts) && matches;
}
