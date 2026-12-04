// The validate-and-fix skill's check script: --publish runs the registry's preflight (scripts/build-entry.sh) first, so
// a pack the registry refuses is never reported as ready, whatever mc-pack's own validate says.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { REPO_ROOT } from "./lib/pack-cards.mjs";

const SCRIPT = join(REPO_ROOT, ".agents", "skills", "validate-and-fix", "scripts", "check.mjs");

function copyOfPack(change) {
  const root = mkdtempSync(join(tmpdir(), "check-"));
  const pack = join(root, "lost-traits-bf");
  cpSync(join(REPO_ROOT, "packs", "lost-traits-bf"), pack, { recursive: true });
  change(pack);
  return { root, pack };
}
const check = (pack, ...args) =>
  spawnSync(process.execPath, [SCRIPT, "--pack", pack, "--no-test", "--json", ...args], { encoding: "utf8" });
const registryStep = (out) => JSON.parse(out.stdout).steps.find((s) => s.name === "registry");

test("--publish refuses a pack with a DRAFT file", () => {
  const f = copyOfPack((pack) => writeFileSync(join(pack, "DRAFT"), "unfinished\n"));
  try {
    const out = check(f.pack, "--publish");
    assert.equal(out.status, 1);
    const step = registryStep(out);
    assert.equal(step.status, "fail");
    assert.match(step.problems[0].message, /DRAFT file/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("--publish refuses a pack that requires other packs", () => {
  const f = copyOfPack((pack) => {
    const path = join(pack, "pack.json");
    const json = JSON.parse(readFileSync(path, "utf8"));
    json.requires = { ...json.requires, packs: ["ff-campaign-cards-dh"] };
    writeFileSync(path, JSON.stringify(json, null, 2));
  });
  try {
    const out = check(f.pack, "--publish");
    assert.equal(out.status, 1);
    assert.match(registryStep(out).problems[0].message, /requires other packs \(ff-campaign-cards-dh\)/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test("without --publish there is no registry step (a local authoring pass)", () => {
  const f = copyOfPack((pack) => writeFileSync(join(pack, "DRAFT"), "unfinished\n"));
  try {
    assert.equal(registryStep(check(f.pack)), undefined);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});
