import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  END,
  START,
  entryFields,
  pickShowcase,
  pictureLanguage,
  readPacks,
  renderShowcase,
  replaceShowcase,
  run,
  slug,
} from "./readme-showcase.mjs";

const card = (id, type, name = id) => ({ id, type, name });

test("entryFields reads plain, double-quoted and single-quoted scalars and skips comments and nested keys", () => {
  const fields = entryFields(
    [
      "id: some-pack",
      "path: packs/some-pack # kept here",
      'creator: "Someone \\"Q\\""',
      "summary: 'It''s a pack: with a colon'",
      "permission:",
      "  by: Nobody",
      "tags: [hero]",
    ].join("\r\n"),
  );
  assert.equal(fields.id, "some-pack");
  assert.equal(fields.path, "packs/some-pack");
  assert.equal(fields.creator, 'Someone "Q"');
  assert.equal(fields.summary, "It's a pack: with a colon");
  assert.equal(fields.by, undefined);
  assert.equal(fields.permission, undefined);
});

test("pickShowcase leads a hero pack with its identity, then one card of each player card type", () => {
  const cards = [
    card("x.p.01a", "hero_identity", "Hero"),
    card("x.p.02", "ally", "Pal"),
    card("x.p.03", "event", "Bam"),
    card("x.p.04", "event", "Pow"),
    card("x.p.05", "upgrade", "Gear"),
    card("x.p.06", "obligation", "Rent"),
    card("x.p.07", "minion", "Goon"),
  ];
  const pictures = ["x.p.07.webp", "x.p.01b.webp", "x.p.05.webp", "x.p.04.webp", "x.p.03.webp", "x.p.02.webp", "x.p.01a.webp", "x.p.06.webp"];
  assert.deepEqual(
    pickShowcase("hero", cards, pictures).map((p) => p.name),
    ["Hero", "Pal", "Gear", "Bam"],
  );
});

test("pickShowcase skips back faces and later stages, which are not card ids", () => {
  const cards = [card("x.s.01", "villain", "Big Bad"), card("x.s.06a", "main_scheme", "Plan"), card("x.s.07", "minion", "Goon")];
  const pictures = ["x.s.01.webp", "x.s.01b.webp", "x.s.01c.webp", "x.s.06a.webp", "x.s.06b.webp", "x.s.07.webp"];
  assert.deepEqual(
    pickShowcase("scenario", cards, pictures).map((p) => p.file),
    ["x.s.01.webp", "x.s.06a.webp", "x.s.07.webp"],
  );
});

test("pickShowcase fills a second round when a pack has fewer types than the showcase holds", () => {
  const cards = [card("x.h.01", "upgrade", "A"), card("x.h.02", "upgrade", "B"), card("x.h.03", "upgrade", "C")];
  const pictures = ["x.h.01.webp", "x.h.02.webp", "x.h.03.webp"];
  assert.deepEqual(pickShowcase("house-rule", cards, pictures).map((p) => p.name), ["A", "B", "C"]);
});

test("pickShowcase shows the first pictures, in card-number order, when no picture is a card record", () => {
  const pictures = ["16107a.webp", "16070.webp", "16071.webp", "16106a.webp", "16072.webp"];
  assert.deepEqual(pickShowcase("house-rule", [], pictures), [
    { file: "16070.webp", name: null },
    { file: "16071.webp", name: null },
    { file: "16072.webp", name: null },
    { file: "16106a.webp", name: null },
  ]);
});

test("pictureLanguage prefers English, then the pack's base language", () => {
  assert.equal(pictureLanguage(["es", "en"], "es"), "en");
  assert.equal(pictureLanguage(["fr", "es"], "es"), "es");
  assert.equal(pictureLanguage(["fr", "de"], "es"), "de");
});

test("slug matches GitHub's heading anchors", () => {
  assert.equal(slug("Gwenpool (gwenpool-ptt)"), "gwenpool-gwenpool-ptt");
  assert.equal(slug("FF Campaign 3: Annihilus (+ Baxter Building modular) (ff-annihilus-dh)"), "ff-campaign-3-annihilus--baxter-building-modular-ff-annihilus-dh");
  assert.equal(slug("Don't Make Me Angry! (hulk-angry-bf)"), "dont-make-me-angry-hulk-angry-bf");
});

test("replaceShowcase swaps only what is between the markers, and refuses a README without them", () => {
  const readme = `# Title\n\nIntro.\n\n${START}\nold\n${END}\n\nAfter.\n`;
  assert.equal(replaceShowcase(readme, `${START}\nnew\n${END}`), `# Title\n\nIntro.\n\n${START}\nnew\n${END}\n\nAfter.\n`);
  assert.throws(() => replaceShowcase("# Title\n", "x"), /no showcase markers/);
});

const roots = [];
after(() => {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "showcase-"));
  roots.push(root);
  const pack = (id, json, cards = [], pictures = {}) => {
    const dir = join(root, "packs", id);
    mkdirSync(join(dir, "cards"), { recursive: true });
    writeFileSync(join(dir, "pack.json"), JSON.stringify({ id, ...json }));
    for (const c of cards) writeFileSync(join(dir, "cards", `${c.id}.json`), JSON.stringify(c));
    for (const [lang, files] of Object.entries(pictures)) {
      mkdirSync(join(dir, "cards", lang), { recursive: true });
      for (const f of files) writeFileSync(join(dir, "cards", lang, f), "");
    }
    writeFileSync(join(root, "packs", `${id}.yaml`), `id: ${id}\npath: packs/${id}\ncreator: Maker\ntags: [hero]\n`);
    return dir;
  };
  pack("zed-hero", { kind: "hero", name: "Zed", description: "First line.\nMore." }, [card("x.z.01a", "hero_identity", "Zed")], {
    en: ["x.z.01a.webp", "x.z.01b.webp"],
    es: ["x.z.01a.webp"],
  });
  pack("box", { kind: "campaign", name: "Box <One>", cover: "cover.webp", requires: { packs: ["zed-hero", "elsewhere"] } });
  writeFileSync(join(root, "packs", "box", "cover.webp"), "");
  const draft = pack("half-done", { kind: "hero", name: "Half" });
  writeFileSync(join(draft, "DRAFT"), "");
  writeFileSync(
    join(root, "packs", "theirs.yaml"),
    'id: theirs\nrepo: https://github.com/someone/theirs\ntag: v1.0.0\ncreator: "Some_one"\nsummary: Their pack.\ntags: [scenario]\n',
  );
  return root;
}

test("renderShowcase gives every published entry a section, with pictures, links between packs and escaped text", () => {
  const out = renderShowcase(readPacks(fixture()));
  assert.ok(out.startsWith(START) && out.endsWith(END));
  assert.match(out, /^3 packs, each/m, "the draft is left out");
  assert.doesNotMatch(out, /Half/);
  assert.match(out, /#### Zed \(zed-hero\)\n\nHero · by Maker · \[source\]\(packs\/zed-hero\)\n\n> First line\.\n/);
  assert.match(out, /<img src="packs\/zed-hero\/cards\/en\/x\.z\.01a\.webp" alt="Zed"/);
  assert.doesNotMatch(out, /01b\.webp|cards\/es\//);
  assert.match(out, /#### Box &lt;One&gt; \(box\)/);
  assert.match(out, /<img src="packs\/box\/cover\.webp" alt="Box &lt;One&gt; cover"/);
  assert.match(out, /Plays with: \[Zed\]\(#zed-zed-hero\)\./, "a required pack that is not listed here gets no link");
  assert.match(out, /### Scenarios\n\n#### theirs \(theirs\)\n\nScenario · by Some\\_one · \[source\]\(https:\/\/github\.com\/someone\/theirs\)\n/);
  assert.doesNotMatch(out, /v1\.0\.0/, "a repo entry's tag is left out, so an update doesn't change the README");
  assert.match(out, /- \*\*Heroes:\*\* \[Zed\]\(#zed-zed-hero\)\n- \*\*Scenarios:\*\* \[theirs\]\(#theirs-theirs\)\n- \*\*Campaigns:\*\* /);
  assert.doesNotMatch(out, /### Other packs/);
  const odd = { id: "odd", kind: "odd", name: "Odd", path: "packs/odd", creator: "c", summary: "", related: [], pictures: [] };
  assert.match(renderShowcase([odd]), /### Other packs\n\n#### Odd \(odd\)\n\nodd · by c/, "a kind it doesn't know gets its own group");
});

test("pickShowcase leads with the hero, then only the hero's own cards while there are enough", () => {
  const hero = "x.h.01a";
  const sig = (id, type, name) => ({ ...card(id, type, name), aspect: `hero:${hero}` });
  const cards = [
    card(hero, "hero_identity", "Hero"),
    card("x.h.02", "minion", "Nemesis Goon"),
    card("x.h.03", "ally", "Basic Pal"),
    sig("x.h.04", "event", "Signature Bam"),
    sig("x.h.05", "upgrade", "Signature Gear"),
    sig("x.h.06", "support", "Signature Base"),
  ];
  const pictures = cards.map((c) => `${c.id}.webp`);
  assert.deepEqual(
    pickShowcase("hero", cards, pictures).map((p) => p.name),
    ["Hero", "Signature Gear", "Signature Bam", "Signature Base"],
  );
  // With fewer signature cards than the showcase holds, the rest come from the other cards.
  assert.deepEqual(
    pickShowcase("hero", cards.slice(0, 4), pictures).map((p) => p.name),
    ["Hero", "Signature Bam", "Basic Pal", "Nemesis Goon"],
  );
});

test("pickShowcase leads with the villain, then the villain's own encounter set before its modular sets", () => {
  const set = (id, type, sets) => ({ ...card(id, type), encounterSetIds: sets });
  const cards = [
    set("x.v.01", "villain", ["main"]),
    set("x.v.02a", "main_scheme", ["main"]),
    set("x.v.03", "minion", ["modular"]),
    set("x.v.04", "treachery", ["main"]),
    set("x.v.05", "side_scheme", ["modular"]),
    set("x.v.06", "minion", ["main"]),
  ];
  assert.deepEqual(
    pickShowcase("scenario", cards, cards.map((c) => `${c.id}.webp`)).map((p) => p.file),
    ["x.v.01.webp", "x.v.02a.webp", "x.v.06.webp", "x.v.04.webp"],
  );
});

test("pickShowcase shows the entry's showcase cards after the lead, in order, and refuses one it can't show", () => {
  const cards = [card("x.p.01a", "hero_identity", "Hero"), card("x.p.02", "ally", "A"), card("x.p.03", "event", "B"), card("x.p.04", "event", "C")];
  const pictures = cards.map((c) => `${c.id}.webp`);
  assert.deepEqual(
    pickShowcase("hero", cards, pictures, { spotlight: ["x.p.04", "x.p.03"] }).map((p) => p.name),
    ["Hero", "C", "B", "A"],
  );
  assert.throws(() => pickShowcase("hero", cards, pictures, { spotlight: ["x.p.99"] }), /x\.p\.99 is not a card of this pack/);
});

test("entryFields reads a one-line flow list as an array", () => {
  assert.deepEqual(entryFields('showcase: [x.p.04, "x.p.03"] # spotlight\n').showcase, ["x.p.04", "x.p.03"]);
  assert.deepEqual(entryFields("tags: [hero]\n").tags, ["hero"]);
});

test("entryFields reads YAML's own double-quoted escapes and block scalars", () => {
  const fields = entryFields(
    ['summary: "Tab\\there \\x41 \\"q\\" \\u00e9"', "creator: >-", "  Folded", "  over lines", "", "note: |", "  one", "  two", "id: x"].join("\n"),
  );
  assert.equal(fields.summary, 'Tab\there A "q" é');
  assert.equal(fields.creator, "Folded over lines");
  assert.equal(fields.note, "one\ntwo");
  assert.equal(fields.id, "x");
});

test("run rewrites a CRLF README as CRLF, and --check fails only when it is stale (--warn only warns)", () => {
  const root = fixture();
  const file = join(root, "README.md");
  writeFileSync(file, `# Title\r\n\r\n${START}\r\nold\r\n${END}\r\n\r\nAfter.\r\n`);
  const logs = [];
  const log = (line) => logs.push(line);
  assert.equal(run(root, ["--check"], log), 1);
  assert.match(logs.at(-1), /out of date\. A maintainer runs/);
  assert.equal(run(root, ["--check", "--warn"], log), 0);
  assert.match(logs.at(-1), /^::warning file=README\.md::/);
  assert.equal(run(root, [], log), 0);
  const text = readFileSync(file, "utf8");
  assert.ok(text.includes("## Packs in the store\r\n") && !/[^\r]\n/.test(text), "every line still ends in CRLF");
  assert.equal(run(root, ["--check"], log), 0);
  assert.equal(run(root, [], log), 0);
  assert.equal(readFileSync(file, "utf8"), text, "a current README is left as it is");
});

test("run reports an entry it can't show as a failure, or a warning with --warn", () => {
  const root = fixture();
  writeFileSync(join(root, "README.md"), `${START}\n${END}\n`);
  writeFileSync(join(root, "packs", "zed-hero.yaml"), "id: zed-hero\npath: packs/zed-hero\ncreator: Maker\nshowcase: [x.z.99]\n");
  const logs = [];
  assert.equal(run(root, ["--check"], (l) => logs.push(l)), 1);
  assert.match(logs.at(-1), /packs\/zed-hero\.yaml: showcase: x\.z\.99/);
  assert.equal(run(root, ["--check", "--warn"], (l) => logs.push(l)), 0);
});

test("entryFields reads a block list, so a showcase: written that way isn't ignored", () => {
  const fields = entryFields("showcase:\n  - x.p.04 # spotlight\n  - 'x.p.03'\npermission:\n  by: Someone\nid: x\n");
  assert.deepEqual(fields.showcase, ["x.p.04", "x.p.03"]);
  assert.equal(fields.permission, undefined);
  assert.equal(fields.id, "x");
});
