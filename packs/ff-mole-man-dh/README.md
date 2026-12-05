# FF Campaign 2: Mole Man (`ff-mole-man-dh`)

A fan-made scenario pack by DesignHacker (sealed; Hitch template, Spanish by Francisco Merchán): scenario 2 of his
Fantastic Four campaign. It has Mole Man (I, II, III), the Amassing the Moloids main scheme, Monster Isle, four
Subterranean Exits (Vicious!, Quickened!, Protective!, Enraged! on their backs) and the Mole Man encounter set, plus
DesignHacker's alternate art for the 8 core Standard and Expert encounter cards (01186-01193; a player opts in). The
recommended modular set is the official State of Emergency (The Hood). See `CREDITS.md` and `PERMISSION.md`.
Tracking issue: quincarter/marvel-champions-mods#91.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`: Mole Man's three
stages are one villain record, the main scheme is one record (1A as its A side), and each Subterranean Exit is one
environment record with its back as `flipSide`. The pictures (`cards/<lang>/`, 900 px WebP; the villain stages renamed
01, 01b, 01c), `alt-art/`, `pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` were copied as given. Then
`abilities/index.ts` was written by hand, with each ability commented with the base card it copies. Our errata from
`_handoff/RULINGS_REVIEW.md` (C2 Cover of Darkness, C3 Tricephalous) are already in the card text.

- **Dig.** "Dig X" (the booklet's keyword: discard the top X cards of the encounter deck) is one helper, `dig(n)`.
  It adds 2 for each Cover of Darkness in play (so Cover of Darkness's interrupt is read there), stops when the
  encounter deck is empty (booklet Q&A), and raises a moment for each card it discards. Amassing the Moloids 1B and
  Surfacing Moloids answer that moment. Dark Dealings' "Dig 3. Dig 2. Dig 1." is three digs (review C8).
- **Fifth Moloid counter.** A Subterranean Exit keeps up to 4 counters of a placement; the fifth (and any after it)
  reveals Giganto instead, then 1[per_hero] threat goes on the main scheme.
- **Giganto, "(max once per phase)".** After a Giganto flips an Exit, no Exit can be flipped until the end of that
  phase, for every copy. A second Giganto revealed in the same phase is discarded and digs 4.
- **Campaign setup.** In campaign mode the main scheme's setup also attaches Mole Man's Stave (searched and revealed)
  and places 1 Moloid counter on each Subterranean Exit (booklet, scenario 2 setup). The rest of the campaign (the
  Namor ally for the player with the fewest remaining hit points, the campaign log, expert campaign hit points) belongs
  to the campaign box, a later pack.
- **Not shipped.** The hand-off's per-copy art variants of the Standard and Expert cards: the SDK has no per-copy
  art (card variants), so each official code keeps one alternate picture.

## Abilities and tests

42 of 43 abilities are scripted (mod SDK 1.4.0, game PR #1210). `tests/abilities.test.mjs` tests each scripted
ability in the Mole Man scenario with the SDK's `abilityTest`: `node --test "packs/ff-mole-man-dh/tests/*.test.mjs"`.

### Abilities waiting for the engine

| Card | Ability | Why it waits | Closest builder |
| --- | --- | --- | --- |
| Subterranean Packbeast (17) | "[star] When Revealed: Dig 3. Put each Moloid Digger minion discarded this way into play engaged with you. If no minions were put into play this way, Subterranean Packbeast gets +1 ATK and +1 SCH." | No lasting "gets +N [stat]" that holds while the card stays in play: `modifyStat`'s durations end at the end of a phase, round, turn or event. Searched `gets`, `modifyStat`, `applyRuleUntil`, `LastingDuration`. Game issue #1213. | `modifyStat(...)` until `"endOfRound"`; `putIntoPlay` for the Diggers |
| Giganto (13) | "This card cannot enter play unless it is revealed." (card text, no ability id) | No rule stops a card entering play by any means but a reveal: `cannotEnterPlay` also stops reveals. Today Giganto only enters play by a reveal in this scenario. Game issue #1214. | `rule({ kind: "cannotEnterPlay" })` |

### Rules readings

All six readings below were approved by the project owner on 2026-12-05, as custom-content rulings (the
scenario booklet could not be checked against an author ruling). For the move reading: RRG 1.8 treats moved threat
as placed and moved damage as dealt, but does not extend that to other counters.

- **Mole Man's Visor**, "After you move 2 or more Moloid counters from a copy of Subterranean Exit this turn": (a) 2
  or more in one use of Monster Isle's action; (b) a running total over the turn. Scripted: (a).
- **Moving counters onto an Exit** (Monster Isle may move counters to "other environments", other Exits included):
  (a) a move is not a placement, so it never triggers the fifth-counter interrupt (the engine's reading); (b) it is.
  Scripted: (a). An Exit can then hold more than 4 counters, and Giganto treats it as "with 4".
- **"Moloid Digger"** (Subterranean Packbeast, Surfacing Moloids) is read as the card Moloid Diggers.
- **The dig reactions** (1B, Surfacing Moloids) are Forced Interrupts "when … discarded while resolving the dig
  keyword": they resolve after that card is in the discard pile, before the next card is dug. Reading kept: the
  revealed Moloid comes from the discard pile.
- **Critical Mass**, "if each Subterranean Exit environment has 1 or more Moloid counters": with every Exit flipped,
  no Exit is without a counter, so it applies. Scripted that way.
- **Campaign setup** (Stave and 1 counter per Exit) is scripted under campaign mode only, as the booklet lists it with
  the campaign setup. The campaign box must not repeat it.

## Pictures

`art/villain.webp` is the scenario's villain picture (`pack.json` `pictures.villain`). The Game Over scenes
`art/villain-wins.webp` and `art/villain-loses.webp` are listed under `pictures` as `villain-wins` and `villain-loses`,
the base game's slot names; the game shows a pack's own scenes once game issue #1226 lands. Credits: `CREDITS.md`.
