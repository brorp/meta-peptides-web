import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createWaWebVersionResolver } from "./wa-web-version.mjs";

const bundled = [2, 3000, 100];
const accepted = [2, 3000, 200];
const newVersion = [2, 3000, 300];

test("only an accepted revision survives a restart and a failed live lookup", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "wa-revision-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cacheFile = path.join(dir, "version.json");
  const log = () => {};
  let result = { isLatest: true, version: accepted };
  const fetchVersion = async () => result;
  const opts = { fetchVersion, bundledVersion: bundled, cacheFile, log };
  const tracker = createWaWebVersionResolver(opts);

  assert.deepEqual(await tracker.resolve(), accepted);
  assert.equal(existsSync(cacheFile), false);
  tracker.rememberAccepted(accepted);
  assert.deepEqual(JSON.parse(readFileSync(cacheFile, "utf8")), accepted);

  result = { isLatest: true, version: newVersion };
  assert.deepEqual(await tracker.resolve(), newVersion);
  result = { isLatest: false, version: bundled };
  const restarted = createWaWebVersionResolver(opts);
  assert.deepEqual(await restarted.resolve(), accepted);
});

test("a malformed live revision and cache fall back to the bundled revision", async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), "wa-revision-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cacheFile = path.join(dir, "version.json");
  writeFileSync(cacheFile, JSON.stringify([2, 3000, "invalid"]));
  const tracker = createWaWebVersionResolver({
    fetchVersion: async () => ({ isLatest: true, version: [2, 3000, -1] }),
    bundledVersion: bundled,
    cacheFile,
    log: () => {},
  });
  assert.deepEqual(await tracker.resolve(), bundled);
});
