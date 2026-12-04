#!/usr/bin/env node
// Runs a kept pack's checks and prints one compact list of issues, each with a hint to the part of
// docs/validation-errors.md that explains it, instead of pages of raw output.
//
//   node .agents/skills/validate-and-fix/scripts/check.mjs --pack <id> [--publish] [--no-test] [--games 1] [--json]
//
// Steps: `mc-pack validate . [--publish]` (which also type-checks abilities/ since SDK 0.53), then
// `mc-pack test . --games <n>` (skipped with --no-test, and when validate fails, since a broken pack is not played),
// both run inside packs/<id>/ with the SDK the repo root pins. Exit 0 when all pass (unscripted abilities count as a
// failure), 1 otherwise.
//
// --publish is the registry-ready check, not just validate's flag: it first runs the registry's own preflight
// (scripts/build-entry.sh), which refuses a pack with a DRAFT file (mc-pack skips the permission check for one and
// would pass) or with `requires.packs`, and reports it as the "registry" step. Without --publish the result is a local
// authoring pass only, and the output says so.
//
// Coverage: the test step reads which of the pack's cards the games played or revealed (mc-pack test prints them) and
// lists every scripted card they never reached as `[untested]`. A smoke game proves a script loads and plays without
// breaking, not that it does what its card says: an untested card is reported as unverified, never as passing.
import { abilityIndex, clip, parseValidate, readCards, readJson, REPO_ROOT, run, unscriptedId, usePack } from "../../../../scripts/lib/pack-cards.mjs";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = usePack(process.argv.slice(2));
const publish = argv.includes("--publish");
const json = argv.includes("--json");
const noTest = argv.includes("--no-test");
const games = argv.includes("--games") ? argv[argv.indexOf("--games") + 1] : "1";

const DOC = join(REPO_ROOT, "docs", "validation-errors.md").replaceAll("\\", "/");
const HINTS = [
  [/card code must start with|card code must be|card code is used/, `${DOC}#card-and-id-errors`],
  [/ability id|names a card number/, `${DOC}#card-and-id-errors`],
  [/is in neither the pack nor the base game/, `${DOC}#card-and-id-errors`],
  [/keyword|uses keyword|hinder/, `${DOC}#card-and-id-errors (keyword table: docs/card-json.md)`],
  [/missing |must be |needs |must have/, `${DOC}#card-and-id-errors (fields: docs/card-json.md)`],
  [/DSL feature/, `${DOC}#uses-dsl-feature--which-this-game-version-lacks`],
  [/encounter set|nemesis|scenario id|deck id|packCode/, `${DOC}#encounter-sets-decks-scenarios`],
  [/pack\.json|permission|languages|altArt|pictures|CREDITS|PERMISSION|listed|sha256|unsafe file/, `${DOC}#packjson-art-and-permission`],
  [/could not be checked/, `${DOC}#card-and-id-errors (wrong shape: compare with docs/card-json.md)`],
];
const hintFor = (message) => HINTS.find(([re]) => re.test(message))?.[1] ?? DOC;

const report = { steps: [] };
const step = (name, status, extra = {}) => report.steps.push({ name, status, ...extra });

/**
 * The registry entry's fields, read strictly: entries are flat YAML (top-level `key: value`, a `permission:` block of
 * indented `key: value`, `[a, b]` lists). Scalars follow YAML's core schema as yq reads them: `null`, `~` and an empty
 * value are null, `true`/`false` booleans, numbers numbers, anything else (quoted or not) a string. A line in any other
 * shape (a tab, deeper nesting, a block list, an unclosed quote) makes the entry malformed, so it is refused rather
 * than guessed. Returns { entry } or { error }.
 */
function readEntry(text) {
  const entry = {};
  let block;
  const scalar = (raw) => {
    const v = raw.replace(/\s+#.*$/, "").trim();
    if (/^"(?:[^"\\]|\\.)*"$/.test(v)) return JSON.parse(v);
    if (/^'(?:[^']|'')*'$/.test(v)) return v.slice(1, -1).replaceAll("''", "'");
    if (/^["']/.test(v)) throw new Error(`an unclosed quote: ${raw.trim()}`);
    if (v === "" || v === "~" || /^null$/i.test(v)) return null;
    if (/^(true|false)$/i.test(v)) return /^true$/i.test(v);
    if (/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(v)) return Number(v);
    if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean);
    if (/^[[{&*!|>%@`\-?:,\]}#]/.test(v) || /:(\s|$)|\s#|\t/.test(v))
      throw new Error(`a value this check does not read as YAML: ${raw.trim()}`);
    return v;
  };
  try {
    for (const [n, line] of text.split(/\r?\n/).entries()) {
      if (/^\s*(#.*)?$/.test(line)) continue;
      const top = /^([A-Za-z]\w*):(?:\s+(.*))?$/.exec(line);
      const sub = /^ {2}([A-Za-z]\w*):(?:\s+(.*))?$/.exec(line);
      if (top) {
        if (top[1] in entry) throw new Error(`${top[1]} is given twice`);
        if ((top[2] ?? "").replace(/\s+#.*$/, "").trim() === "" && top[1] === "permission") block = entry.permission = {};
        else {
          block = undefined;
          entry[top[1]] = scalar(top[2] ?? "");
        }
      } else if (sub && block) {
        if (sub[1] in block) throw new Error(`permission.${sub[1]} is given twice`);
        block[sub[1]] = scalar(sub[2] ?? "");
      } else throw new Error(`line ${n + 1} is not in the shape of an entry: ${line.trim()}`);
    }
  } catch (e) {
    return { error: e.message };
  }
  return { entry };
}

/**
 * The entry as the registry reads it: with mikefarah yq v4 (what build-entry.sh runs) when it is installed, else with
 * readEntry's strict reading. MC_ENTRY_PARSER=builtin forces the latter (tests).
 */
function parseEntry(path) {
  if (process.env.MC_ENTRY_PARSER !== "builtin") {
    const version = spawnSync("yq", ["--version"], { encoding: "utf8", shell: false });
    if (version.status === 0 && /mikefarah|version v?4\./i.test(`${version.stdout}${version.stderr}`)) {
      const parsed = spawnSync("yq", ["-o=json", ".", path], { encoding: "utf8", shell: false });
      if (parsed.status !== 0) return { error: `yq could not read it: ${(parsed.stderr || "").trim().split(/\r?\n/)[0]}` };
      try {
        const entry = JSON.parse(parsed.stdout || "null");
        return entry && typeof entry === "object" && !Array.isArray(entry) ? { entry } : { error: "it is not a mapping" };
      } catch {
        return { error: "yq gave no JSON" };
      }
    }
  }
  return readEntry(readFileSync(path, "utf8"));
}

/** build-entry.sh's `jq -e` test, made stricter: a non-empty string or a number (never null, false, a list or a map). */
const present = (v) => (typeof v === "string" && v.trim() !== "") || typeof v === "number";

// 0. registry preflight (--publish): what scripts/build-entry.sh refuses before it runs mc-pack, for a pack kept here
// (the `path:` entry packs/<id>.yaml).
if (publish) {
  const refusals = [];
  const where = { entry: "", pack: "pack.json" };
  const refuse = (path, message) => refusals.push({ path, message });
  if (existsSync("DRAFT")) refuse("pack.json", "the pack has a DRAFT file: it is not ready to publish (delete DRAFT once the pack is finished)");
  const packJson = readJson("pack.json");
  const required = packJson.requires?.packs ?? [];
  if (required.length > 0) refuse("pack.json", `pack.json requires other packs (${required.join(", ")}): not supported in the registry yet`);

  const id = packJson.id;
  const entryPath = join(REPO_ROOT, "packs", `${id}.yaml`);
  where.entry = `packs/${id}.yaml`;
  const fold = (p) => (process.platform === "win32" ? resolve(p).toLowerCase() : resolve(p));
  const inPacks = fold(process.cwd()) === fold(join(REPO_ROOT, "packs", String(id)));
  let noEntry = false;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(id))) refuse("pack.json", `pack.json's id ${id} must be lowercase letters, digits and single dashes`);
  else if (!inPacks) refuse("pack.json", `this folder is not packs/${id}/: pack.json's id and the folder must match`);
  else if (!existsSync(entryPath)) noEntry = true;
  else {
    const { entry = {}, error } = parseEntry(entryPath);
    if (error) refuse(where.entry, `the entry is malformed YAML for this check: ${error}`);
    if (entry.id !== id) refuse(where.entry, `the entry's id is ${entry.id ?? "missing"}, not ${id} (pack.json's id and the file name)`);
    for (const [key, v] of [["creator", entry.creator], ["permission.by", entry.permission?.by], ["permission.evidence", entry.permission?.evidence], ["permission.date", entry.permission?.date]])
      if (!present(v)) refuse(where.entry, `.${key} is missing`);
    if (entry.path !== `packs/${id}`) refuse(where.entry, `path must be packs/${id} (it is ${entry.path ?? "missing"}): a pack kept here is a path entry`);
    if (![undefined, null, false, "game"].includes(entry.adopt)) refuse(where.entry, "adopt can only be game");
    const other = ["repo", "tag", "commit"].filter((k) => present(entry[k]));
    if (other.length > 0) refuse(where.entry, `give either path or repo/tag/commit, not both (it has ${other.join(", ")})`);
  }
  step(
    "registry",
    refusals.length > 0 ? "fail" : noEntry ? "skipped" : "ok",
    {
      ...(noEntry && refusals.length === 0
        ? { reason: `no entry ${where.entry} yet (the describe-pack skill drafts it); not registry-ready` }
        : {}),
      problems: refusals.map(({ path, message }) => ({ path, message, hint: "README.md, Packs kept in this repo; scripts/build-entry.sh" })),
    },
  );
}

// A pack the registry refuses is never run: build-entry.sh refuses it before any of its code loads, and so does this.
// With no entry yet the registry would not build it either: nothing runs (check it locally, without --publish).
if (publish && report.steps[0].status !== "ok") {
  const why = report.steps[0].status === "fail" ? "the registry preflight failed" : "the pack has no registry entry yet";
  step("validate", "skipped", { reason: `${why}; the registry would not run this pack` });
  step("test", "skipped", { reason: why });
  printAndExit();
}

// 1. validate
const validated = run("mc-pack", ["validate", ".", ...(publish ? ["--publish"] : [])]);
const { defects, unscripted, summary } = parseValidate(`${validated.stdout}\n${validated.stderr}`);
const index = abilityIndex(readCards());
const unscriptedList = unscripted.map((issue) => {
  const id = unscriptedId(issue);
  const info = id ? index.get(id) : undefined;
  return { id, card: info?.card, name: info?.name, text: clip(info?.text ?? "", 160) };
});
const loadFailure = defects.length === 0 && unscripted.length === 0 && validated.status !== 0;
step("validate", validated.status === 0 ? "ok" : "fail", {
  summary,
  problems: defects.map((d) => ({ ...d, hint: hintFor(d.message) })),
  unscripted: unscriptedList,
  ...(loadFailure ? { raw: clip(`${validated.stdout}\n${validated.stderr}`, 600) } : {}),
});

// (Type errors in abilities/ come back from validate as problems on abilities/... paths: mc-pack runs tsc itself.)

// 3. test
if (noTest) step("test", "skipped", { reason: "--no-test" });
else if (validated.status !== 0) step("test", "skipped", { reason: "validate failed" });
else {
  const tested = run("mc-pack", ["test", ".", "--games", games]);
  const out = `${tested.stdout}\n${tested.stderr}`.split(/\r?\n/).filter(Boolean);
  const played = new Set(
    out.flatMap((l) => /pack cards played or revealed: (.+)$/.exec(l)?.[1].split(/,\s*/) ?? []).map((c) => c.trim()),
  );
  const scriptedCards = new Map();
  for (const [id, info] of index) if (!unscriptedList.some((u) => u.id === id)) scriptedCards.set(info.card, info.name);
  const untested = [...scriptedCards].filter(([card]) => !played.has(card)).map(([card, name]) => ({ card, name }));
  step("test", tested.status === 0 ? "ok" : "fail", {
    failures: out.filter((l) => /fail|error|stuck|illegal/i.test(l)).slice(0, 12).map((l) => clip(l, 300)),
    last: out.slice(-2),
    untested,
  });
}

printAndExit();

function printAndExit() {
const ok = report.steps.every((s) => s.status !== "fail");
// A registry-ready pass needs every step run: --publish with the games skipped is partial, and says so.
const partial = publish && ok && report.steps.some((s) => s.status === "skipped");
if (json) {
  report.result = !ok ? "fail" : partial ? "partial" : publish ? "registry-ready" : "local";
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const s of report.steps) {
    console.log(`${s.name}: ${s.status.toUpperCase()}${s.reason ? ` (${s.reason})` : ""}${s.summary ? ` - ${s.summary}` : ""}`);
    for (const p of s.problems ?? []) console.log(`  [problem] ${p.path}: ${p.message}\n      -> ${p.hint}`);
    for (const u of s.unscripted ?? []) console.log(`  [unscripted] ${u.id} (card ${u.card} "${u.name}"): ${u.text}`);
    for (const f of s.failures ?? []) console.log(`  [game] ${f}`);
    for (const u of s.untested ?? []) console.log(`  [untested] ${u.card} "${u.name}": no game played or revealed it`);
    if (s.untested?.length)
      console.log("  The games never reached these cards: their scripts are unverified. Check each against its precedent and report it as untested.");
    if (s.raw) console.log(`  raw: ${s.raw}`);
  }
  const pass = partial
    ? "Partial: the steps run pass, but a step was skipped, so the pack is NOT shown ready for its pull request. Rerun with --publish and without --no-test."
    : publish
      ? "All checks pass, including the registry's publish preflight."
      : "All checks pass (a local authoring pass; run with --publish for registry readiness).";
  console.log(ok ? `\n${pass}` :"\nFix the items above (mechanical ones yourself; DSL gaps and author questions are reported, not guessed).");
}
process.exit(ok && !partial ? 0 : 1);
}
