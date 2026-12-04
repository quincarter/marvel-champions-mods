// The script-card skill's stub script: --review lists a named card's scripted abilities, so a script that does not
// match its card text or a ruling can be checked and corrected; without a card or ability it refuses.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { REPO_ROOT } from "./lib/pack-cards.mjs";

const SCRIPT = join(REPO_ROOT, ".agents", "skills", "script-card", "scripts", "stub.mjs");
const run = (...args) => spawnSync(process.execPath, [SCRIPT, "--pack", "carnage-nep", ...args], { encoding: "utf8" });

test("--review lists a card's scripted abilities with their text", () => {
  const out = run("--review", "--card", "x.carnage-nep.10");
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /scripted ability\(ies\) to review/);
  assert.match(out.stdout, /ids to review: x\.carnage-nep\.10\.sinister-flight-action/);
  assert.match(out.stdout, /Remove 2 threat from a scheme/);
});

test("--review --ability names one ability", () => {
  const out = run("--review", "--ability", "x.carnage-nep.10.sinister-flight-action");
  assert.equal(out.status, 0, out.stderr);
  assert.match(out.stdout, /^1 scripted ability/m);
});

test("--review without a card or ability refuses", () => {
  const out = run("--review");
  assert.equal(out.status, 2);
  assert.match(out.stderr, /--review needs --card/);
});
