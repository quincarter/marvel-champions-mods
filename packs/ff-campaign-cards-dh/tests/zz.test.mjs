import test from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import * as sdk from "@champions-digital-game/mod-sdk";
import { loadPackSource, assemblePack } from "@champions-digital-game/mod-sdk/build";
import { abilityTest } from "@champions-digital-game/mod-sdk/testing";
const importModule = (p) => createJiti(p, { virtualModules: { "@mc/mod-sdk": sdk, "@champions-digital-game/mod-sdk": sdk }, fsCache: false, moduleCache: false, interopDefault: false }).import(p);
const pack = assemblePack(await loadPackSource(fileURLToPath(new URL("../", import.meta.url)), { importModule }));
test("z", () => {
  const t = abilityTest(pack, { form: "hero", players: [{ form: "hero" }] });
  const herbie = t.inPlay("39b");
  const p2 = t.as("p2");
  p2.hand("01087"); p2.hand("01093");
  t.useAbility(herbie, "39b.herbie-mk-ii-action");
  t.answer("p2");
  console.log(JSON.stringify(t.prompt)?.slice(0, 800));
  console.log(JSON.stringify(t.events.slice(-6)).slice(0, 1500));
});
