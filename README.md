# Mod store registry

This repo lists the community content packs approved for the mod store in the
[Marvel Champions digital game](https://github.com/quincarter/marvel-champions-digital-game). The game's **Extras ▸ Mod
Store** screen reads a catalog built from this repo, and only packs listed here appear in it.

This is a fan-made, non-commercial project. Marvel Champions, its card text, artwork and characters are the
intellectual property of Fantasy Flight Games and Marvel.

**See what is in the store:** [Packs in the store](#packs-in-the-store) shows every pack with a few of its cards.

## How a pack gets into the store

**Submitting a pack: read [CONTRIBUTING.md](CONTRIBUTING.md).** Making one: the pack template's step-by-step guide,
[SUBMITTING.md](https://github.com/quincarter/marvel-champions-mod-template/blob/main/SUBMITTING.md). Reviewing one:
[REVIEWING.md](REVIEWING.md). AI assistants: [AGENTS.md](AGENTS.md).

In short:

1. **Make the pack** in your own repo, made from the
   [pack template](https://github.com/quincarter/marvel-champions-mod-template) ("Use this template"). Its CI
   validates the pack and plays headless smoke games with it; on a `v<version>` tag it attaches the pack's zip to a
   release.
2. **Record permission** in the pack's `pack.json`: the creator granted the store permission to distribute it, with
   the evidence. If you didn't make the pack, you need its creator's permission; a post or message where they grant
   it is enough. Packs without permission evidence are never approved.
3. **Open a pull request** here that adds `packs/<pack-id>.yaml`:

   ```yaml
   id: fan-example-hero # the pack's id from its pack.json
   repo: https://github.com/<you>/<pack-repo>
   tag: v1.0.0
   commit: <the full commit sha that tag points at>
   creator: <the pack's creator>
   permission:
     by: <who granted permission: the creator, or who granted it for them>
     evidence: <a link to where permission was given>
     date: YYYY-MM-DD
   tags: [hero]
   summary: One line for the store list. # optional; defaults to the first line of the pack's description
   ```

4. **CI checks it.** It builds the pack from `commit`, validates it with `mc-pack validate --publish` (which also
   requires `pack.json` to record the creator's grant), plays the smoke games, requires the release's zip to match
   its build byte for byte, and writes the pack's size, the engine features it uses and the oldest game version that
   can load it on the run's Summary page.
5. **Review.** The maintainer checks the permission evidence, reads the cards and plays the pack. Merging the pull
   request approves it, and the publish workflow uploads it to the store.

To **update** a pack, open a pull request that changes `tag` and `commit`. Published versions are immutable, and
older ones stay available, so games saved with them still load.

To **withdraw** a pack, open a pull request that deletes its file. Players who already installed it keep their copy,
but the store stops offering it.

**Packs that need other packs.** A pack kept in this repo may list other packs kept here in `pack.json`'s
`requires.packs` (for example a campaign that uses another pack's scenario, or a scenario that uses a campaign's
cards). Each required pack, and each pack those require, needs its own `path` entry and folder here, with no `DRAFT`
file, and no pack may lead back to itself. The check and the publish build hand them to `mc-pack` with `--with` (mod
SDK 1.4.0 or later), so validation sees their cards and the smoke games install them; each required pack is still
checked as its own entry. A pack in its creator's own repo (a `repo` entry) can't require other packs yet: the check
refuses it before building it. Ask in the custom content discussion if you need that.

## Packs kept in this repo

Some packs are curated here rather than in a creator's own repo: community packs the maintainer brought in with
their authors' permission. Their source is a folder in this repo, `packs/<pack-id>/` (the same layout as the pack
template: `pack.json`, `cards/`, `abilities/index.ts`, `decks/`, the pictures, `CREDITS.md`, `PERMISSION.md`), and
their entry gives `path` instead of `repo`, `tag` and `commit`: To add or change one with an AI assistant, see
[AGENTS.md](AGENTS.md), "Authoring packs kept in this repo" (skills, subagents and docs from the pack template).

```yaml
id: carnage-nep
path: packs/carnage-nep
creator: Neptune
permission:
  by: Neptune
  evidence: <a link, or where the message is kept>
  date: 2026-11-05
tags: [hero]
```

They build with this repo's own SDK version (the root `package.json` and `package-lock.json`), so bumping the SDK
there rebuilds and re-checks every pack kept here. The game's release workflow opens that bump as a pull request
(its Registry SDK bump workflow, on the branch `feature/mod-sdk-bump`) as soon as a release has published a new SDK
to npm, and moves that same pull request to a newer version published before it is merged. Merge it on its own and
let its publish finish before merging the next change. A change to a pack's folder is checked and, once merged,
published like any other entry: bump the pack's `version` in its `pack.json`, since published versions are
immutable. A folder with a `DRAFT` file in it is not built or published; leave its entry out until it is ready.

**The README's showcase.** [Packs in the store](#packs-in-the-store) is generated from the entries and the kept
packs' folders by `npm run readme`. A maintainer's pull request that adds or changes a pack runs it and commits
README.md too; Script tests fails until it does. A submission or an editor's pull request can't change README.md, so
there Script tests only warns, and the maintainer refreshes it in a pull request of its own after the merge. To choose
the cards shown after the hero or villain, list their ids in the entry as `showcase: [<card id>, ...]`, in order. A
change to an entry rebuilds its pack on merge; the publish skips a version whose files are unchanged, so a
`showcase:`-only change needs no version bump.

**Editors.** A `path` entry may list GitHub logins under `editors:` (`editors: [someone]`): people who curate that
pack without write access to this repo. The check's gate (`scripts/pr-gate.mjs`) lets an editor's fork pull request
change files inside `packs/<id>/` and nothing else, and requires `pack.json`'s `version` to go up. It reads the list
from `main`, so only the maintainer adds or removes an editor, by changing the entry. Prefer this to making someone a
collaborator: write access would let them change the scripts and workflows in a pull request the gate treats as a
maintainer's, and push branches whose workflows run in this repo.

**Packs the game repo used to publish.** The community packs that started in the game repo (its
`content-packs/community/` and publish-packs workflow) move here as packs kept in this repo, with the same ids and
versions. Their entries add `adopt: game`, which takes the id over from the game repo: the publish lets the id
through, keeps every version the game repo published exactly as it is (it builds and checks a version already listed,
but doesn't upload it again, so a rebuild with other bytes can't break it), and makes the entry `source: "registry"`.
Saves and decks that used those versions keep loading. Only a `path` entry may adopt, so only the maintainer can.
Remove the pack from the game repo in the same release, since the game repo's publish then refuses the id.

## What a pack can and can't do

Packs are data: card records, abilities written with the game's ability DSL, scenarios, decks and images. A pack
never ships code. A card that needs a rule the game's engine doesn't have yet can't be approved until a game release
adds it. Ask in the game's
[custom content discussion](https://github.com/quincarter/marvel-champions-digital-game/issues/488) first.

The full design is in
[docs/custom-content-packs.md](https://github.com/quincarter/marvel-champions-digital-game/blob/feature/custom-content-packs/docs/custom-content-packs.md)
§11 in the game's repo.

## Maintainer setup

- `check.yml` runs on every pull request, as `pull_request_target`: the workflow and every script it runs come from
  `main`, never from the pull request, so a pull request that changes `scripts/` or `.github/` can't change what checks
  it. Its `gate` job reads the pull request through the GitHub API (the changed files, each entry's YAML, the
  creator's release zip, with a read-only token) and fails a submission from anyone without write access that touches
  anything but one `packs/<id>.yaml`. It fails closed: a changed entry or pack folder that yields nothing to check
  fails the gate. Each entry is then rebuilt from `commit` in a job with `permissions: {}`, no checkout and no token
  (the pack's code runs there), from `main`'s scripts handed on by the gate. A repo entry's tagged release must carry
  the zip `mc-pack build` wrote, byte for byte. Its last job, **All checks**, is the one the branch ruleset requires;
  it fails unless the gate passed and every entry it listed was checked.
- `script-tests.yml` runs a pull request's own copy of the scripts' tests and `check-workflow-secrets.mjs`, with no
  token. It is not required (a pull request controls it), so read it on a maintainer pull request that changes
  `scripts/` or `.github/`: those changes only take effect in `check.yml` once merged.
- `publish.yml` runs on a merge to `main`. A job without secrets builds the changed packs. A second job, in the
  `store` environment, uploads each version to R2 under `<id>/<version>/` (the zip, `pack.json`, and the
  `preview.json`, `thumb.webp` and card pictures the store shows before an install), makes a release here as the
  fallback download, and regenerates `index.json`. Published versions are immutable: a version already in the bucket
  with any file different (the zip, `pack.json`, the preview or a picture) fails the run, while one with the same
  files is skipped, so a failed run can simply be re-run. Every upload is conditional, so it never overwrites a file
  another publisher wrote first. A
  push that only deletes entries still updates `index.json`.
- A pack id is published either here or by the game repo's own publish, never both. Entries this repo publishes carry
  `source: "registry"` in `index.json`; an id already listed by the game repo is refused before anything is uploaded,
  and deleting a `packs/<id>.yaml` only withdraws this repo's own entries.
- Before the first publish, set these on this repo:
  - Actions secrets: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`;
  - Actions variable `PACKS_BASE_URL`, for example `https://packs.<domain>`;
  - optionally, the variable `R2_BUCKET`, which defaults to `mc-packs`.

## Repository settings

Merging to `main` approves a pack and publishes it, so `main` takes changes only through a reviewed pull request.
These are repository settings, not files, and have to be set by the owner:

- **Branch ruleset on `main`** (Settings > Rules > Rulesets), active, with no bypass list:
  - require a pull request before merging, with review from Code Owners ([`.github/CODEOWNERS`](.github/CODEOWNERS))
    and stale approvals dismissed on a new push;
  - require the status check **All checks** (`check.yml`), with the branch up to date. A pull request can add a
    workflow with a job of the same name, so the required Code Owners review is what stops a submission that touches
    `.github/`; the gate fails such a submission, and reviewers check that **All checks** comes from the
    **Check submission** workflow;
  - block force pushes and deletion.
- **`store` environment** (Settings > Environments), which holds the R2 secrets: deployment branches limited to
  `main`, so no other branch's workflow can reach them. Keep the R2 secrets in that environment only, never as
  repository secrets: anyone with write access can push a branch whose workflow reads repository secrets. Even so,
  give contributors who curate packs kept here an `editors:` entry ("Packs kept in this repo"), not write access.
- **Fork pull requests** (Settings > Actions > General): this repo is private, so allow workflows to run from fork
  pull requests (without sending write tokens or secrets to them), or submissions from forks get no check. Require
  approval for outside contributors' runs.

<!-- pack-showcase:start (generated by scripts/readme-showcase.mjs; run `npm run readme`) -->

## Packs in the store

33 packs, each with a few of the cards it brings in. Click a card for the full picture. This section is generated from each pack's data (`npm run readme`; see Packs kept in this repo).

- **Heroes:** [Alicia Masters](#alicia-masters-alicia-masters-est) · [Brainstorm](#brainstorm-brainstorm-dh) · [Carnage](#carnage-carnage-nep) · [Gwenpool](#gwenpool-gwenpool-ptt) · [Human Torch](#human-torch-human-torch-dh) · [Infamous Iron Man](#infamous-iron-man-infamous-iron-man-aqt) · [Invisible Woman](#invisible-woman-invisible-woman-dh) · [Mister Fantastic](#mister-fantastic-mister-fantastic-dh) · [Namor](#namor-namor-ody) · [Night Thrasher](#night-thrasher-night-thrasher-dh) · [Powerhouse](#powerhouse-powerhouse-dh) · [Sentinel](#sentinel-sentinel-tw) · [Silver Surfer](#silver-surfer-silver-surfer-dh) · [Spider-Punisher](#spider-punisher-spider-punisher-tw) · [The Punisher](#the-punisher-punisher-msp) · [The Thing](#the-thing-the-thing-dh) · [Throg](#throg-throg-ptt) · [Yondu](#yondu-yondu-dh)
- **Scenarios:** [FF Campaign 1: Namor](#ff-campaign-1-namor-ff-namor-dh) · [FF Campaign 2: Mole Man](#ff-campaign-2-mole-man-ff-mole-man-dh) · [FF Campaign 3: Annihilus (+ Baxter Building modular)](#ff-campaign-3-annihilus--baxter-building-modular-ff-annihilus-dh) · [FF Campaign 4: Super-Skrull](#ff-campaign-4-super-skrull-ff-super-skrull-dh) · [FF Campaign 5: Doctor Doom (+ Doom Mode and 4 modulars)](#ff-campaign-5-doctor-doom--doom-mode-and-4-modulars-ff-doctor-doom-dh) · [Mephisto](#mephisto-mephisto-nep) · [The Punisher](#the-punisher-punisher-pk) · [The Rose](#the-rose-the-rose-bf)
- **Campaigns:** [Fantastic Four Campaign](#fantastic-four-campaign-ff-campaign-dh)
- **Player cards:** [Fantastic Four: player cards](#fantastic-four-player-cards-ff-player-cards-dh) · [FF Campaign: campaign cards](#ff-campaign-campaign-cards-ff-campaign-cards-dh) · [Odysseus: aspect cards for the Namor precon](#odysseus-aspect-cards-for-the-namor-precon-ody-aspect-cards)
- **House rules:** [Don't Make Me Angry!](#dont-make-me-angry-hulk-angry-bf) · [GMW Fixes](#gmw-fixes-gmw-fixes-gg) · [Lost Traits](#lost-traits-lost-traits-bf)

### Heroes

#### Alicia Masters (alicia-masters-est)

Hero · by Estwald · [source](packs/alicia-masters-est)

> She sees what others miss.

<p>
  <a href="packs/alicia-masters-est/cards/en/x.alicia-masters-est.01a.webp"><img src="packs/alicia-masters-est/cards/en/x.alicia-masters-est.01a.webp" alt="Alicia Masters" title="Alicia Masters" height="220"></a>
  <a href="packs/alicia-masters-est/cards/en/x.alicia-masters-est.02.webp"><img src="packs/alicia-masters-est/cards/en/x.alicia-masters-est.02.webp" alt="Jo-Venn" title="Jo-Venn" height="220"></a>
  <a href="packs/alicia-masters-est/cards/en/x.alicia-masters-est.09.webp"><img src="packs/alicia-masters-est/cards/en/x.alicia-masters-est.09.webp" alt="Alicia's Figurine" title="Alicia's Figurine" height="220"></a>
  <a href="packs/alicia-masters-est/cards/en/x.alicia-masters-est.05.webp"><img src="packs/alicia-masters-est/cards/en/x.alicia-masters-est.05.webp" alt="Reed's Care" title="Reed's Care" height="220"></a>
</p>

#### Brainstorm (brainstorm-dh)

Hero · by DesignHacker · [source](packs/brainstorm-dh)

> Every discarded tough card is a step in the proof.

<p>
  <a href="packs/brainstorm-dh/cards/en/x.brainstorm-dh.01a.webp"><img src="packs/brainstorm-dh/cards/en/x.brainstorm-dh.01a.webp" alt="Brainstorm" title="Brainstorm" height="220"></a>
  <a href="packs/brainstorm-dh/cards/en/x.brainstorm-dh.02.webp"><img src="packs/brainstorm-dh/cards/en/x.brainstorm-dh.02.webp" alt="Doctor Doom" title="Doctor Doom" height="220"></a>
  <a href="packs/brainstorm-dh/cards/en/x.brainstorm-dh.10.webp"><img src="packs/brainstorm-dh/cards/en/x.brainstorm-dh.10.webp" alt="Battle Tactics" title="Battle Tactics" height="220"></a>
  <a href="packs/brainstorm-dh/cards/en/x.brainstorm-dh.03.webp"><img src="packs/brainstorm-dh/cards/en/x.brainstorm-dh.03.webp" alt="Bolster" title="Bolster" height="220"></a>
</p>

#### Carnage (carnage-nep)

Hero · by Neptune · [source](packs/carnage-nep)

> The symbiote wants blood. Cletus obliges.

<p>
  <a href="packs/carnage-nep/cards/en/x.carnage-nep.01a.webp"><img src="packs/carnage-nep/cards/en/x.carnage-nep.01a.webp" alt="Carnage" title="Carnage" height="220"></a>
  <a href="packs/carnage-nep/cards/en/x.carnage-nep.02.webp"><img src="packs/carnage-nep/cards/en/x.carnage-nep.02.webp" alt="Spider-Man" title="Spider-Man" height="220"></a>
  <a href="packs/carnage-nep/cards/en/x.carnage-nep.04.webp"><img src="packs/carnage-nep/cards/en/x.carnage-nep.04.webp" alt="Lethal Restraint" title="Lethal Restraint" height="220"></a>
  <a href="packs/carnage-nep/cards/en/x.carnage-nep.10.webp"><img src="packs/carnage-nep/cards/en/x.carnage-nep.10.webp" alt="Sinister Flight" title="Sinister Flight" height="220"></a>
</p>

#### Gwenpool (gwenpool-ptt)

Hero · by Patatasaurio · [source](packs/gwenpool-ptt)

> She knows she's in a card game, and uses it.

<p>
  <a href="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.01a.webp"><img src="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.01a.webp" alt="Gwenpool" title="Gwenpool" height="220"></a>
  <a href="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.02.webp"><img src="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.02.webp" alt="Batroc" title="Batroc" height="220"></a>
  <a href="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.07.webp"><img src="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.07.webp" alt="Out Of The Game" title="Out Of The Game" height="220"></a>
  <a href="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.03.webp"><img src="packs/gwenpool-ptt/cards/en/x.gwenpool-ptt.03.webp" alt="Precise Cut" title="Precise Cut" height="220"></a>
</p>

#### Human Torch (human-torch-dh)

Hero · by DesignHacker · [source](packs/human-torch-dh)

> Flame on!

<p>
  <a href="packs/human-torch-dh/cards/en/x.human-torch-dh.01a.webp"><img src="packs/human-torch-dh/cards/en/x.human-torch-dh.01a.webp" alt="Human Torch" title="Human Torch" height="220"></a>
  <a href="packs/human-torch-dh/cards/en/x.human-torch-dh.02.webp"><img src="packs/human-torch-dh/cards/en/x.human-torch-dh.02.webp" alt="The Thing" title="The Thing" height="220"></a>
  <a href="packs/human-torch-dh/cards/en/x.human-torch-dh.04.webp"><img src="packs/human-torch-dh/cards/en/x.human-torch-dh.04.webp" alt="Unstable Uniform" title="Unstable Uniform" height="220"></a>
  <a href="packs/human-torch-dh/cards/en/x.human-torch-dh.07.webp"><img src="packs/human-torch-dh/cards/en/x.human-torch-dh.07.webp" alt="Fly-By" title="Fly-By" height="220"></a>
</p>

#### Infamous Iron Man (infamous-iron-man-aqt)

Hero · by AquaTama · [source](packs/infamous-iron-man-aqt)

> Victor von Doom tries to be the hero.

<p>
  <a href="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.01a.webp"><img src="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.01a.webp" alt="Iron Man" title="Iron Man" height="220"></a>
  <a href="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.07.webp"><img src="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.07.webp" alt="Doctor Strange" title="Doctor Strange" height="220"></a>
  <a href="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.02.webp"><img src="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.02.webp" alt="Arc Reactor" title="Arc Reactor" height="220"></a>
  <a href="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.11.webp"><img src="packs/infamous-iron-man-aqt/cards/en/x.infamous-iron-man-aqt.11.webp" alt="Recharge" title="Recharge" height="220"></a>
</p>

#### Invisible Woman (invisible-woman-dh)

Hero · by DesignHacker · [source](packs/invisible-woman-dh)

> Two heroes in one: protector and striker.

<p>
  <a href="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.01a.webp"><img src="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.01a.webp" alt="Invisible Woman" title="Invisible Woman" height="220"></a>
  <a href="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.02.webp"><img src="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.02.webp" alt="Mister Fantastic" title="Mister Fantastic" height="220"></a>
  <a href="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.04.webp"><img src="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.04.webp" alt="Unstable Uniform" title="Unstable Uniform" height="220"></a>
  <a href="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.08.webp"><img src="packs/invisible-woman-dh/cards/en/x.invisible-woman-dh.08.webp" alt="Incognito" title="Incognito" height="220"></a>
</p>

#### Mister Fantastic (mister-fantastic-dh)

Hero · by DesignHacker · [source](packs/mister-fantastic-dh)

> Stretch the plan to fit any problem.

<p>
  <a href="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.01a.webp"><img src="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.01a.webp" alt="Mister Fantastic" title="Mister Fantastic" height="220"></a>
  <a href="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.02.webp"><img src="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.02.webp" alt="Invisible Woman" title="Invisible Woman" height="220"></a>
  <a href="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.06.webp"><img src="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.06.webp" alt="Unstable Uniform" title="Unstable Uniform" height="220"></a>
  <a href="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.09.webp"><img src="packs/mister-fantastic-dh/cards/en/x.mister-fantastic-dh.09.webp" alt="Stretched Thin" title="Stretched Thin" height="220"></a>
</p>

#### Namor (namor-ody)

Hero · by Odysseus · [source](packs/namor-ody)

> Imperius Rex!

<p>
  <a href="packs/namor-ody/cards/en/x.namor-ody.01a.webp"><img src="packs/namor-ody/cards/en/x.namor-ody.01a.webp" alt="Namor" title="Namor" height="220"></a>
  <a href="packs/namor-ody/cards/en/x.namor-ody.08.webp"><img src="packs/namor-ody/cards/en/x.namor-ody.08.webp" alt="Ankle Wings" title="Ankle Wings" height="220"></a>
  <a href="packs/namor-ody/cards/en/x.namor-ody.02.webp"><img src="packs/namor-ody/cards/en/x.namor-ody.02.webp" alt="Atlantean Skin" title="Atlantean Skin" height="220"></a>
  <a href="packs/namor-ody/cards/en/x.namor-ody.07.webp"><img src="packs/namor-ody/cards/en/x.namor-ody.07.webp" alt="Atlantis" title="Atlantis" height="220"></a>
</p>

Plays with: [Odysseus: aspect cards for the Namor precon](#odysseus-aspect-cards-for-the-namor-precon-ody-aspect-cards).

#### Night Thrasher (night-thrasher-dh)

Hero · by DesignHacker · [source](packs/night-thrasher-dh)

> Skate tricks, a battle board and a war on crime.

<p>
  <a href="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.01a.webp"><img src="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.01a.webp" alt="Night Thrasher" title="Night Thrasher" height="220"></a>
  <a href="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.02a.webp"><img src="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.02a.webp" alt="Battle Board" title="Battle Board" height="220"></a>
  <a href="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.03.webp"><img src="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.03.webp" alt="Disaster" title="Disaster" height="220"></a>
  <a href="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.08.webp"><img src="packs/night-thrasher-dh/cards/en/x.night-thrasher-dh.08.webp" alt="The Mancave" title="The Mancave" height="220"></a>
</p>

#### Powerhouse (powerhouse-dh)

Hero · by DesignHacker · [source](packs/powerhouse-dh)

> A child who can bend reality.

<p>
  <a href="packs/powerhouse-dh/cards/en/x.powerhouse-dh.01a.webp"><img src="packs/powerhouse-dh/cards/en/x.powerhouse-dh.01a.webp" alt="Powerhouse" title="Powerhouse" height="220"></a>
  <a href="packs/powerhouse-dh/cards/en/x.powerhouse-dh.02.webp"><img src="packs/powerhouse-dh/cards/en/x.powerhouse-dh.02.webp" alt="Brainstorm" title="Brainstorm" height="220"></a>
  <a href="packs/powerhouse-dh/cards/en/x.powerhouse-dh.07.webp"><img src="packs/powerhouse-dh/cards/en/x.powerhouse-dh.07.webp" alt="Status Quo" title="Status Quo" height="220"></a>
  <a href="packs/powerhouse-dh/cards/en/x.powerhouse-dh.03.webp"><img src="packs/powerhouse-dh/cards/en/x.powerhouse-dh.03.webp" alt="Matter Manipulation" title="Matter Manipulation" height="220"></a>
</p>

#### Sentinel (sentinel-tw)

Hero · by T-Wrecks · [source](packs/sentinel-tw)

> A giant robot that breaks apart to protect a boy.

<p>
  <a href="packs/sentinel-tw/cards/en/x.sentinel-tw.01a.webp"><img src="packs/sentinel-tw/cards/en/x.sentinel-tw.01a.webp" alt="Sentinel" title="Sentinel" height="220"></a>
  <a href="packs/sentinel-tw/cards/en/x.sentinel-tw.02a.webp"><img src="packs/sentinel-tw/cards/en/x.sentinel-tw.02a.webp" alt="Head (Intact)" title="Head (Intact)" height="220"></a>
  <a href="packs/sentinel-tw/cards/en/x.sentinel-tw.06.webp"><img src="packs/sentinel-tw/cards/en/x.sentinel-tw.06.webp" alt="Exterminate" title="Exterminate" height="220"></a>
  <a href="packs/sentinel-tw/cards/en/x.sentinel-tw.10.webp"><img src="packs/sentinel-tw/cards/en/x.sentinel-tw.10.webp" alt="Juston Seyfert" title="Juston Seyfert" height="220"></a>
</p>

#### Silver Surfer (silver-surfer-dh)

Hero · by DesignHacker · [source](packs/silver-surfer-dh)

> The Herald of Galactus rides again.

<p>
  <a href="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.01a.webp"><img src="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.01a.webp" alt="Silver Surfer" title="Silver Surfer" height="220"></a>
  <a href="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.02.webp"><img src="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.02.webp" alt="Dawn Greenwood" title="Dawn Greenwood" height="220"></a>
  <a href="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.03.webp"><img src="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.03.webp" alt="The Silver Surfboard" title="The Silver Surfboard" height="220"></a>
  <a href="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.06.webp"><img src="packs/silver-surfer-dh/cards/en/x.silver-surfer-dh.06.webp" alt="Cosmic Speed" title="Cosmic Speed" height="220"></a>
</p>

#### Spider-Punisher (spider-punisher-tw)

Hero · by T-Wrecks · [source](packs/spider-punisher-tw)

> Peter Parker traded webs for bullets.

<p>
  <a href="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.01a.webp"><img src="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.01a.webp" alt="Spider-Punisher" title="Spider-Punisher" height="220"></a>
  <a href="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.05.webp"><img src="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.05.webp" alt="Neighborhood Watch" title="Neighborhood Watch" height="220"></a>
  <a href="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.02.webp"><img src="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.02.webp" alt="Enhanced Combat Sense" title="Enhanced Combat Sense" height="220"></a>
  <a href="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.07.webp"><img src="packs/spider-punisher-tw/cards/en/x.spider-punisher-tw.07.webp" alt="Concrete Perch" title="Concrete Perch" height="220"></a>
</p>

#### The Punisher (punisher-msp)

Hero · by MissSugarPink · [source](packs/punisher-msp)

> Pick a loadout. Load the guns. Make them stay down.

<p>
  <a href="packs/punisher-msp/cards/en/x.punisher-msp.01a.webp"><img src="packs/punisher-msp/cards/en/x.punisher-msp.01a.webp" alt="The Punisher" title="The Punisher" height="220"></a>
  <a href="packs/punisher-msp/cards/en/x.punisher-msp.06.webp"><img src="packs/punisher-msp/cards/en/x.punisher-msp.06.webp" alt="Uzi 9mm SMG" title="Uzi 9mm SMG" height="220"></a>
  <a href="packs/punisher-msp/cards/en/x.punisher-msp.02.webp"><img src="packs/punisher-msp/cards/en/x.punisher-msp.02.webp" alt="&quot;Knock, Knock. You're Dead.&quot;" title="&quot;Knock, Knock. You're Dead.&quot;" height="220"></a>
  <a href="packs/punisher-msp/cards/en/x.punisher-msp.09.webp"><img src="packs/punisher-msp/cards/en/x.punisher-msp.09.webp" alt="Stash House" title="Stash House" height="220"></a>
</p>

#### The Thing (the-thing-dh)

Hero · by DesignHacker · [source](packs/the-thing-dh)

> It's clobberin' time!

<p>
  <a href="packs/the-thing-dh/cards/en/x.the-thing-dh.01a.webp"><img src="packs/the-thing-dh/cards/en/x.the-thing-dh.01a.webp" alt="The Thing" title="The Thing" height="220"></a>
  <a href="packs/the-thing-dh/cards/en/x.the-thing-dh.02.webp"><img src="packs/the-thing-dh/cards/en/x.the-thing-dh.02.webp" alt="Human Torch" title="Human Torch" height="220"></a>
  <a href="packs/the-thing-dh/cards/en/x.the-thing-dh.05.webp"><img src="packs/the-thing-dh/cards/en/x.the-thing-dh.05.webp" alt="Unstable Uniform" title="Unstable Uniform" height="220"></a>
  <a href="packs/the-thing-dh/cards/en/x.the-thing-dh.06.webp"><img src="packs/the-thing-dh/cards/en/x.the-thing-dh.06.webp" alt="Rock 'Em" title="Rock 'Em" height="220"></a>
</p>

#### Throg (throg-ptt)

Hero · by Patatasaurio &amp; Caurel · [source](packs/throg-ptt)

> Small frog, mighty hammer: the Frog of Thunder.

<p>
  <a href="packs/throg-ptt/cards/en/x.throg-ptt.01a.webp"><img src="packs/throg-ptt/cards/en/x.throg-ptt.01a.webp" alt="Throg" title="Throg" height="220"></a>
  <a href="packs/throg-ptt/cards/en/x.throg-ptt.09.webp"><img src="packs/throg-ptt/cards/en/x.throg-ptt.09.webp" alt="Thor" title="Thor" height="220"></a>
  <a href="packs/throg-ptt/cards/en/x.throg-ptt.02.webp"><img src="packs/throg-ptt/cards/en/x.throg-ptt.02.webp" alt="Frogjolnir" title="Frogjolnir" height="220"></a>
  <a href="packs/throg-ptt/cards/en/x.throg-ptt.04.webp"><img src="packs/throg-ptt/cards/en/x.throg-ptt.04.webp" alt="Hammer Throw" title="Hammer Throw" height="220"></a>
</p>

#### Yondu (yondu-dh)

Hero · by DesignHacker &amp; BlueHG (nemesis set) · [source](packs/yondu-dh)

> Whistle, and the Yaka Arrow does the rest.

<p>
  <a href="packs/yondu-dh/cards/en/x.yondu-dh.01a.webp"><img src="packs/yondu-dh/cards/en/x.yondu-dh.01a.webp" alt="Yondu" title="Yondu" height="220"></a>
  <a href="packs/yondu-dh/cards/en/x.yondu-dh.09.webp"><img src="packs/yondu-dh/cards/en/x.yondu-dh.09.webp" alt="Invest" title="Invest" height="220"></a>
  <a href="packs/yondu-dh/cards/en/x.yondu-dh.02.webp"><img src="packs/yondu-dh/cards/en/x.yondu-dh.02.webp" alt="Cheap Shot" title="Cheap Shot" height="220"></a>
  <a href="packs/yondu-dh/cards/en/x.yondu-dh.08.webp"><img src="packs/yondu-dh/cards/en/x.yondu-dh.08.webp" alt="Ravager Redshirts" title="Ravager Redshirts" height="220"></a>
</p>

### Scenarios

#### FF Campaign 1: Namor (ff-namor-dh)

Scenario · by DesignHacker · [source](packs/ff-namor-dh)

> Fantastic Four campaign, scenario 1.

<p>
  <a href="packs/ff-namor-dh/cards/en/x.ff-namor-dh.01.webp"><img src="packs/ff-namor-dh/cards/en/x.ff-namor-dh.01.webp" alt="Namor" title="Namor" height="220"></a>
  <a href="packs/ff-namor-dh/cards/en/x.ff-namor-dh.04a.webp"><img src="packs/ff-namor-dh/cards/en/x.ff-namor-dh.04a.webp" alt="The Briny Deep" title="The Briny Deep" height="220"></a>
  <a href="packs/ff-namor-dh/cards/en/x.ff-namor-dh.07.webp"><img src="packs/ff-namor-dh/cards/en/x.ff-namor-dh.07.webp" alt="Imperius Rex!" title="Imperius Rex!" height="220"></a>
  <a href="packs/ff-namor-dh/cards/en/x.ff-namor-dh.05.webp"><img src="packs/ff-namor-dh/cards/en/x.ff-namor-dh.05.webp" alt="Atlantean Skin" title="Atlantean Skin" height="220"></a>
</p>

#### FF Campaign 2: Mole Man (ff-mole-man-dh)

Scenario · by DesignHacker · [source](packs/ff-mole-man-dh)

> Fantastic Four campaign, scenario 2.

<p>
  <a href="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.01.webp"><img src="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.01.webp" alt="Mole Man" title="Mole Man" height="220"></a>
  <a href="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.04a.webp"><img src="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.04a.webp" alt="Amassing the Moloids" title="Amassing the Moloids" height="220"></a>
  <a href="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.13.webp"><img src="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.13.webp" alt="Giganto" title="Giganto" height="220"></a>
  <a href="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.19.webp"><img src="packs/ff-mole-man-dh/cards/en/x.ff-mole-man-dh.19.webp" alt="Critical Mass" title="Critical Mass" height="220"></a>
</p>

#### FF Campaign 3: Annihilus (+ Baxter Building modular) (ff-annihilus-dh)

Scenario · by DesignHacker · [source](packs/ff-annihilus-dh)

> Fantastic Four campaign, scenario 3.

<p>
  <a href="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.01.webp"><img src="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.01.webp" alt="Annihilus" title="Annihilus" height="220"></a>
  <a href="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.06a.webp"><img src="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.06a.webp" alt="Insectoid Ambush!" title="Insectoid Ambush!" height="220"></a>
  <a href="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.11.webp"><img src="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.11.webp" alt="Admiral Salo" title="Admiral Salo" height="220"></a>
  <a href="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.17.webp"><img src="packs/ff-annihilus-dh/cards/en/x.ff-annihilus-dh.17.webp" alt="Evolved Blasting" title="Evolved Blasting" height="220"></a>
</p>

#### FF Campaign 4: Super-Skrull (ff-super-skrull-dh)

Scenario · by DesignHacker · [source](packs/ff-super-skrull-dh)

> Fantastic Four campaign, scenario 4.

<p>
  <a href="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.01.webp"><img src="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.01.webp" alt="Super-Skrull" title="Super-Skrull" height="220"></a>
  <a href="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.04a.webp"><img src="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.04a.webp" alt="Enraged Escapee" title="Enraged Escapee" height="220"></a>
  <a href="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.19.webp"><img src="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.19.webp" alt="R'kin" title="R'kin" height="220"></a>
  <a href="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.15.webp"><img src="packs/ff-super-skrull-dh/cards/en/x.ff-super-skrull-dh.15.webp" alt="Invisibility Stabilizing" title="Invisibility Stabilizing" height="220"></a>
</p>

#### FF Campaign 5: Doctor Doom (+ Doom Mode and 4 modulars) (ff-doctor-doom-dh)

Scenario · by DesignHacker · [source](packs/ff-doctor-doom-dh)

> Fantastic Four campaign, finale.

<p>
  <a href="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.01.webp"><img src="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.01.webp" alt="Doctor Doom" title="Doctor Doom" height="220"></a>
  <a href="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.05a.webp"><img src="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.05a.webp" alt="Mystic Portals" title="Mystic Portals" height="220"></a>
  <a href="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.33.webp"><img src="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.33.webp" alt="Doombot" title="Doombot" height="220"></a>
  <a href="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.26.webp"><img src="packs/ff-doctor-doom-dh/cards/en/x.ff-doctor-doom-dh.26.webp" alt="Protection Spell" title="Protection Spell" height="220"></a>
</p>

Plays with: [FF Campaign: campaign cards](#ff-campaign-campaign-cards-ff-campaign-cards-dh).

#### Mephisto (mephisto-nep)

Scenario · by Neptune (Typhon00) · [source](packs/mephisto-nep)

> Every bargain has a price. He wants your soul.

<p>
  <a href="packs/mephisto-nep/cards/en/x.mephisto-nep.01.webp"><img src="packs/mephisto-nep/cards/en/x.mephisto-nep.01.webp" alt="Mephisto" title="Mephisto" height="220"></a>
  <a href="packs/mephisto-nep/cards/en/x.mephisto-nep.02a.webp"><img src="packs/mephisto-nep/cards/en/x.mephisto-nep.02a.webp" alt="Battle for the Soul" title="Battle for the Soul" height="220"></a>
  <a href="packs/mephisto-nep/cards/en/x.mephisto-nep.12.webp"><img src="packs/mephisto-nep/cards/en/x.mephisto-nep.12.webp" alt="Aid the Condemned" title="Aid the Condemned" height="220"></a>
  <a href="packs/mephisto-nep/cards/en/x.mephisto-nep.16.webp"><img src="packs/mephisto-nep/cards/en/x.mephisto-nep.16.webp" alt="Alter the Deal" title="Alter the Deal" height="220"></a>
</p>

#### The Punisher (punisher-pk)

Scenario · by PermaKarma · [source](packs/punisher-pk)

> Frank Castle's war on crime, with you in the way.

<p>
  <a href="packs/punisher-pk/cards/en/x.punisher-pk.01.webp"><img src="packs/punisher-pk/cards/en/x.punisher-pk.01.webp" alt="The Punisher" title="The Punisher" height="220"></a>
  <a href="packs/punisher-pk/cards/en/x.punisher-pk.04a.webp"><img src="packs/punisher-pk/cards/en/x.punisher-pk.04a.webp" alt="Frank's War" title="Frank's War" height="220"></a>
  <a href="packs/punisher-pk/cards/en/x.punisher-pk.07.webp"><img src="packs/punisher-pk/cards/en/x.punisher-pk.07.webp" alt="Maggia Capo" title="Maggia Capo" height="220"></a>
  <a href="packs/punisher-pk/cards/en/x.punisher-pk.16.webp"><img src="packs/punisher-pk/cards/en/x.punisher-pk.16.webp" alt="Extreme Prejudice" title="Extreme Prejudice" height="220"></a>
</p>

#### The Rose (the-rose-bf)

Scenario · by BigDarsh &amp; Bluefire · [source](packs/the-rose-bf)

> Kingpin outlawed heroes. The Rose cashes in.

<p>
  <a href="packs/the-rose-bf/cards/en/x.the-rose-bf.01.webp"><img src="packs/the-rose-bf/cards/en/x.the-rose-bf.01.webp" alt="The Rose" title="The Rose" height="220"></a>
  <a href="packs/the-rose-bf/cards/en/x.the-rose-bf.04a.webp"><img src="packs/the-rose-bf/cards/en/x.the-rose-bf.04a.webp" alt="Public Enemy Number One" title="Public Enemy Number One" height="220"></a>
  <a href="packs/the-rose-bf/cards/en/x.the-rose-bf.13.webp"><img src="packs/the-rose-bf/cards/en/x.the-rose-bf.13.webp" alt="Silent Pruning" title="Silent Pruning" height="220"></a>
  <a href="packs/the-rose-bf/cards/en/x.the-rose-bf.10.webp"><img src="packs/the-rose-bf/cards/en/x.the-rose-bf.10.webp" alt="Twisted Allegiance" title="Twisted Allegiance" height="220"></a>
</p>

### Campaigns

#### Fantastic Four Campaign (ff-campaign-dh)

Campaign · by DesignHacker · [source](packs/ff-campaign-dh)

> The Fantastic Four campaign box.

<p>
  <a href="packs/ff-campaign-dh/cover.webp"><img src="packs/ff-campaign-dh/cover.webp" alt="Fantastic Four Campaign cover" title="Fantastic Four Campaign cover" height="220"></a>
</p>

Plays with: [FF Campaign 1: Namor](#ff-campaign-1-namor-ff-namor-dh), [FF Campaign 2: Mole Man](#ff-campaign-2-mole-man-ff-mole-man-dh), [FF Campaign 3: Annihilus (+ Baxter Building modular)](#ff-campaign-3-annihilus--baxter-building-modular-ff-annihilus-dh), [FF Campaign 4: Super-Skrull](#ff-campaign-4-super-skrull-ff-super-skrull-dh), [FF Campaign 5: Doctor Doom (+ Doom Mode and 4 modulars)](#ff-campaign-5-doctor-doom--doom-mode-and-4-modulars-ff-doctor-doom-dh), [FF Campaign: campaign cards](#ff-campaign-campaign-cards-ff-campaign-cards-dh), [Namor](#namor-namor-ody), [Mister Fantastic](#mister-fantastic-mister-fantastic-dh), [Invisible Woman](#invisible-woman-invisible-woman-dh), [Human Torch](#human-torch-human-torch-dh), [The Thing](#the-thing-the-thing-dh).

### Player cards

#### Fantastic Four: player cards (ff-player-cards-dh)

Player cards · by DesignHacker · [source](packs/ff-player-cards-dh)

> The Fantastic Four's basic and aspect player cards, for any deck.

<p>
  <a href="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.01.webp"><img src="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.01.webp" alt="Brainstorm" title="Brainstorm" height="220"></a>
  <a href="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.13.webp"><img src="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.13.webp" alt="Weenie Roast" title="Weenie Roast" height="220"></a>
  <a href="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.07.webp"><img src="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.07.webp" alt="Flaming Force" title="Flaming Force" height="220"></a>
  <a href="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.02.webp"><img src="packs/ff-player-cards-dh/cards/en/x.ff-player-cards-dh.02.webp" alt="Human Torch" title="Human Torch" height="220"></a>
</p>

#### FF Campaign: campaign cards (ff-campaign-cards-dh)

Player cards · by DesignHacker · [source](packs/ff-campaign-cards-dh)

> The Fantastic Four campaign's own cards, which the campaign hands to the players.

<p>
  <a href="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.34.webp"><img src="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.34.webp" alt="Namor" title="Namor" height="220"></a>
  <a href="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.35.webp"><img src="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.35.webp" alt="Cosmic Control Rod" title="Cosmic Control Rod" height="220"></a>
  <a href="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.30.webp"><img src="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.30.webp" alt="Korr" title="Korr" height="220"></a>
  <a href="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.36a.webp"><img src="packs/ff-campaign-cards-dh/cards/en/x.ff-campaign-cards-dh.36a.webp" alt="Extinguish Fires" title="Extinguish Fires" height="220"></a>
</p>

#### Odysseus: aspect cards for the Namor precon (ody-aspect-cards)

Player cards · by Odysseus · [source](packs/ody-aspect-cards)

> Odysseus's own aspect cards for his Namor starter deck.

<p>
  <a href="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.01.webp"><img src="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.01.webp" alt="Captain America" title="Captain America" height="220"></a>
  <a href="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.04.webp"><img src="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.04.webp" alt="The Long Game" title="The Long Game" height="220"></a>
  <a href="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.02.webp"><img src="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.02.webp" alt="Invisible Woman" title="Invisible Woman" height="220"></a>
  <a href="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.03.webp"><img src="packs/ody-aspect-cards/cards/en/x.ody-aspect-cards.03.webp" alt="Namora" title="Namora" height="220"></a>
</p>

### House rules

#### Don't Make Me Angry! (hulk-angry-bf)

House rules · by Abis Mal &amp; Bluefire · [source](packs/hulk-angry-bf)

> Hulk smashes, and his cards come back.

<p>
  <a href="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.01.webp"><img src="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.01.webp" alt="&quot;Don't Make Me Angry!&quot;" title="&quot;Don't Make Me Angry!&quot;" height="220"></a>
  <a href="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.02.webp"><img src="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.02.webp" alt="&quot;Don't Make Me Angry!&quot;" title="&quot;Don't Make Me Angry!&quot;" height="220"></a>
  <a href="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.03.webp"><img src="packs/hulk-angry-bf/cards/en/x.hulk-angry-bf.03.webp" alt="&quot;Don't Make Me Angry!&quot;" title="&quot;Don't Make Me Angry!&quot;" height="220"></a>
</p>

#### GMW Fixes (gmw-fixes-gg)

House rules · by Gideon's Gaming · [source](packs/gmw-fixes-gg)

> The Galaxy's Most Wanted, with the community fixes.

<p>
  <a href="packs/gmw-fixes-gg/cards/en/16070.webp"><img src="packs/gmw-fixes-gg/cards/en/16070.webp" alt="GMW Fixes: card 16070" title="GMW Fixes: card 16070" height="220"></a>
  <a href="packs/gmw-fixes-gg/cards/en/16071.webp"><img src="packs/gmw-fixes-gg/cards/en/16071.webp" alt="GMW Fixes: card 16071" title="GMW Fixes: card 16071" height="220"></a>
  <a href="packs/gmw-fixes-gg/cards/en/16072.webp"><img src="packs/gmw-fixes-gg/cards/en/16072.webp" alt="GMW Fixes: card 16072" title="GMW Fixes: card 16072" height="220"></a>
  <a href="packs/gmw-fixes-gg/cards/en/16073a.webp"><img src="packs/gmw-fixes-gg/cards/en/16073a.webp" alt="GMW Fixes: card 16073a" title="GMW Fixes: card 16073a" height="220"></a>
</p>

#### Lost Traits (lost-traits-bf)

House rules · by Bluefire · [source](packs/lost-traits-bf)

> 13 official heroes regain a trait they should have.

<p>
  <a href="packs/lost-traits-bf/cards/en/01001a.webp"><img src="packs/lost-traits-bf/cards/en/01001a.webp" alt="Lost Traits: card 01001a" title="Lost Traits: card 01001a" height="220"></a>
  <a href="packs/lost-traits-bf/cards/en/01019a.webp"><img src="packs/lost-traits-bf/cards/en/01019a.webp" alt="Lost Traits: card 01019a" title="Lost Traits: card 01019a" height="220"></a>
  <a href="packs/lost-traits-bf/cards/en/01040a.webp"><img src="packs/lost-traits-bf/cards/en/01040a.webp" alt="Lost Traits: card 01040a" title="Lost Traits: card 01040a" height="220"></a>
  <a href="packs/lost-traits-bf/cards/en/04031a.webp"><img src="packs/lost-traits-bf/cards/en/04031a.webp" alt="Lost Traits: card 04031a" title="Lost Traits: card 04031a" height="220"></a>
</p>

<!-- pack-showcase:end -->
