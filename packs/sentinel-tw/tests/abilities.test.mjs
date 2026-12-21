/**
 * Targeted ability tests for the Sentinel pack (the mod SDK's `abilityTest`). Each test stages a situation and runs real
 * engine commands. Run: `node --test "packs/sentinel-tw/tests/*.test.mjs"`.
 *
 * Juston Seyfert (#137): these check what a player is offered. From app and mod SDK 1.7.0 the game itself leaves out an
 * option or a target that would ready nothing (game #1473), so they pass on the script before #137's gates too; the
 * gates are for apps older than that. They still fail if either option or its pick offers a card that is already ready.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import * as sdk from "@champions-digital-game/mod-sdk";
import { loadPackSource, assemblePack } from "@champions-digital-game/mod-sdk/build";
import { abilityTest } from "@champions-digital-game/mod-sdk/testing";

const importModule = (p) =>
  createJiti(p, {
    virtualModules: { "@mc/mod-sdk": sdk, "@champions-digital-game/mod-sdk": sdk },
    fsCache: false,
    moduleCache: false,
    interopDefault: false,
  }).import(p);
const pack = assemblePack(await loadPackSource(fileURLToPath(new URL("../", import.meta.url)), { importModule }));

// The side scheme Juston attaches to: the pack's own Rogue Asset (16), put into play by surgery (no When Revealed). Its
// constant only adds the Hacked trait, which no card in these tests reads.
const SIDE_SCHEME = "16";
const JUSTON = "10";
const COMPONENTS = ["02a", "03a", "04a", "05a"];

const READY_SENTINEL = "Ready Sentinel";
const READY_COMPONENTS = "Ready up to 2 Component upgrades";

/**
 * Sentinel in hero form with his four Components in play and Juston attached to a 1-threat side scheme. `sentinel`
 * says whether Sentinel is exhausted, `components` which Components (by index) are.
 */
function justonOnScheme({ sentinel = false, components = [] } = {}) {
  const t = abilityTest(pack);
  const parts = COMPONENTS.map((code) => t.inPlay(code));
  const scheme = t.encounterInPlay(SIDE_SCHEME, 1);
  const juston = t.inPlay(JUSTON);
  t.useAbility(juston, "10.juston-seyfert-action");
  if (t.prompt) t.answer(scheme);
  assert.equal(t.hostOf(juston), scheme, "Juston is attached to the side scheme");
  t.setExhausted(t.identity, sentinel);
  for (const i of components) t.setExhausted(parts[i], true);
  return { t, parts, scheme, juston };
}

/** Defeats the side scheme with Juston's own Hero Action (it exhausts Juston, never Sentinel or a Component). */
function defeatScheme({ t, juston }) {
  t.useAbility(juston, "10.juston-seyfert-hero-action");
}

/**
 * The prompt left after the scheme falls: the choose-one's labels, or the Components offered, or neither when nothing
 * is asked. Any other prompt fails the test: nothing else should be asked here.
 */
function afterDefeat(t) {
  if (!t.prompt) return { labels: null, components: null };
  const labels = t.options();
  if (labels.some((l) => l === READY_SENTINEL || l === READY_COMPONENTS)) return { labels, components: null };
  if (t.prompt.prompt.kind === "chooseTarget" && t.prompt.prompt.slot === "readied")
    return { labels: null, components: t.prompt.options.map((o) => o.ref?.instanceId) };
  assert.fail(`unexpected prompt: ${JSON.stringify(t.prompt.prompt).slice(0, 200)}`);
}

test("10 Juston forced response: with Sentinel and every Component ready, nothing is offered to ready", () => {
  const ctx = justonOnScheme();
  const { t, juston } = ctx;
  defeatScheme(ctx);
  assert.deepEqual(afterDefeat(t), { labels: null, components: null }, "no Ready option and no Component pick");
  assert.equal(t.zoneKind(juston), "playArea", "Juston still comes back under your control");
  assert.equal(t.hostOf(juston), null);
});

test("10 Juston forced response: an exhausted Sentinel is readied; ready Components are never offered", () => {
  const ctx = justonOnScheme({ sentinel: true });
  const { t } = ctx;
  defeatScheme(ctx);
  assert.deepEqual(afterDefeat(t), { labels: null, components: null }, "Ready Sentinel is the only option left");
  assert.equal(t.exhausted(t.identity), false, "Sentinel is readied");
});

test("10 Juston forced response: only exhausted Components are offered to ready", () => {
  const ctx = justonOnScheme({ components: [0, 2] });
  const { t, parts } = ctx;
  defeatScheme(ctx);
  const { labels, components } = afterDefeat(t);
  assert.equal(labels, null, "Sentinel is ready, so Ready Sentinel is not offered");
  assert.deepEqual(new Set(components), new Set([parts[0], parts[2]]), "only the two exhausted Components");
  t.answer(parts[0], parts[2]);
  assert.equal(t.exhausted(parts[0]), false);
  assert.equal(t.exhausted(parts[2]), false);
});

test("10 Juston forced response: with both exhausted, both options are offered", () => {
  const ctx = justonOnScheme({ sentinel: true, components: [1] });
  const { t, parts } = ctx;
  defeatScheme(ctx);
  const { labels } = afterDefeat(t);
  assert.ok(labels?.includes(READY_SENTINEL) && labels.includes(READY_COMPONENTS), `offered: ${labels}`);
  t.answer(READY_COMPONENTS);
  const { components } = afterDefeat(t);
  assert.deepEqual(components, [parts[1]], "only the exhausted Component");
  t.answer(parts[1]);
  assert.equal(t.prompt, null, "nothing more is asked");
  assert.equal(t.exhausted(parts[1]), false, "the Component is readied");
  assert.equal(t.exhausted(t.identity), true, "Sentinel is not, since the other option was chosen");
});
