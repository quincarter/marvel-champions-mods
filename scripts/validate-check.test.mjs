// The validate-and-fix skill's check script: --publish runs the registry's preflight (scripts/build-entry.sh) first, so
// a pack the registry refuses is never reported as ready, whatever mc-pack's own validate says.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

/** Runs check.mjs with a stand-in mc-pack that only records that it was called, so a test sees whether pack code ran. */
let parser;
function checkWithSentinel(root, pack, ...args) {
  const cli = join(root, "fake-mc-pack.mjs");
  const marker = join(root, "mc-pack-was-run");
  writeFileSync(cli, `import { appendFileSync } from "node:fs";
appendFileSync(${JSON.stringify(marker)}, process.argv[2] + "\\n");
console.log("@x: valid");
`);
  const out = spawnSync(process.execPath, [SCRIPT, "--pack", pack, "--json", ...args], {
    encoding: "utf8",
    env: { ...process.env, MC_PACK_CLI: cli, ...(parser ? { MC_ENTRY_PARSER: parser } : {}) },
  });
  return { out, ran: existsSync(marker) ? readFileSync(marker, "utf8").trim().split(/\r?\n/) : [] };
}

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

test("--publish never runs a refused pack: validate and test are skipped", () => {
  for (const change of [
    (pack) => writeFileSync(join(pack, "DRAFT"), "unfinished\n"),
    (pack) => {
      const path = join(pack, "pack.json");
      writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, "utf8")), requires: { packs: ["other"] } }));
    },
  ]) {
    const f = copyOfPack(change);
    try {
      const { out, ran } = checkWithSentinel(f.root, f.pack, "--publish");
      assert.equal(out.status, 1);
      assert.deepEqual(ran, []);
      const steps = JSON.parse(out.stdout).steps;
      assert.deepEqual(steps.map((s) => `${s.name}:${s.status}`), ["registry:fail", "validate:skipped", "test:skipped"]);
    } finally {
      rmSync(f.root, { recursive: true, force: true });
    }
  }
});

/** A kept pack as packs/<id>/ with its entry packs/<id>.yaml (from lost-traits-bf), for the entry checks. */
function keptPack(id, entryChange = (e) => e, packChange = () => {}) {
  const pack = join(REPO_ROOT, "packs", id);
  const entry = join(REPO_ROOT, "packs", `${id}.yaml`);
  cpSync(join(REPO_ROOT, "packs", "lost-traits-bf"), pack, { recursive: true });
  const path = join(pack, "pack.json");
  writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, "utf8")), id }, null, 2));
  packChange(pack);
  const text = readFileSync(join(REPO_ROOT, "packs", "lost-traits-bf.yaml"), "utf8").replaceAll("lost-traits-bf", id);
  writeFileSync(entry, entryChange(text));
  const root = mkdtempSync(join(tmpdir(), "check-"));
  return {
    root,
    pack,
    cleanup: () => [pack, entry, root].forEach((p) => rmSync(p, { recursive: true, force: true })),
  };
}

test("--publish --no-test is partial, never registry-ready", () => {
  const f = keptPack("zz-check-partial");
  try {
    const { out, ran } = checkWithSentinel(f.root, f.pack, "--publish", "--no-test");
    assert.deepEqual(ran, ["validate"]);
    assert.equal(out.status, 1);
    assert.equal(JSON.parse(out.stdout).result, "partial");
    const full = checkWithSentinel(f.root, f.pack, "--publish");
    assert.equal(JSON.parse(full.out.stdout).result, "registry-ready", full.out.stdout);
    assert.equal(full.out.status, 0);
  } finally {
    f.cleanup();
  }
});

test("--publish refuses, without running it, a pack whose entry the registry would refuse", () => {
  const cases = [
    ["zz-check-entryid", (e) => e.replace(/^id: .*$/m, "id: some-other-pack"), /the entry's id is some-other-pack/],
    ["zz-check-entrypath", (e) => e.replace(/^path: .*$/m, "path: packs/elsewhere"), /path must be packs\/zz-check-entrypath/],
    ["zz-check-entryrepo", (e) => `${e}repo: https://github.com/someone/pack\ntag: v1.0.0\n`, /either path or repo\/tag\/commit, not both \(it has repo, tag\)/],
    ["zz-check-entrynull", (e) => e.replace(/^creator: .*$/m, "creator: null"), /\.creator is missing/],
    ["zz-check-entrytilde", (e) => e.replace(/^ {2}by: .*$/m, "  by: ~"), /\.permission\.by is missing/],
    ["zz-check-entryquote", (e) => e.replace(/^ {2}date: .*$/m, '  date: "2026-11-13'), /malformed YAML/],
    ["zz-check-entrynest", (e) => e.replace(/^ {2}by: .*$/m, "  by:\n    name: Bluefire"), /malformed YAML|\.permission\.by is missing/],
    ["zz-check-entryplain", (e) => e.replace(/^creator: .*$/m, "creator: Alice: Bob"), /malformed YAML/],
    ["zz-check-entrydate", (e) => e.replace(/^ {2}date: .*$/m, ""), /\.permission\.date is missing/],
  ];
  // Both readings: yq when it is installed (as the registry), and the built-in strict reader.
  for (const [id, change, message] of cases.flatMap((c) => [c, [`${c[0]}-b`, c[1], c[2], "builtin"]])) {
    parser = cases.find((c) => c[0] === id) ? undefined : "builtin";
    const f = keptPack(id, change);
    try {
      const { out, ran } = checkWithSentinel(f.root, f.pack, "--publish");
      assert.equal(out.status, 1);
      assert.deepEqual(ran, [], id);
      const step = registryStep(out);
      assert.equal(step.status, "fail");
      assert.match(step.problems.map((p) => p.message).join("\n"), message);
    } finally {
      parser = undefined;
      f.cleanup();
    }
  }
});

test("--publish refuses a folder whose pack.json id is not its own, and a pack with no entry is partial", () => {
  const f = copyOfPack(() => {});
  try {
    const { out, ran } = checkWithSentinel(f.root, f.pack, "--publish");
    assert.deepEqual(ran, []);
    assert.match(registryStep(out).problems[0].message, /this folder is not packs\/lost-traits-bf\//);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
  const g = keptPack("zz-check-noentry");
  try {
    rmSync(join(REPO_ROOT, "packs", "zz-check-noentry.yaml"));
    const { out, ran } = checkWithSentinel(g.root, g.pack, "--publish");
    assert.deepEqual(ran, []);
    assert.equal(registryStep(out).status, "skipped");
    assert.equal(JSON.parse(out.stdout).result, "partial");
    assert.equal(out.status, 1);
  } finally {
    g.cleanup();
  }
});
