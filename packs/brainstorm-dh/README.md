# Brainstorm (`brainstorm-dh`)

A fan-made hero pack by DesignHacker (3.0 Beta; Hitch template, Spanish by Francisco Merchán). It has Brainstorm /
Valeria Richards, 15 more hero cards built on tough status cards and three player side schemes (her Theories), the
Strained Relationships obligation, and a nemesis set (The Maker, Mind Games, Mind Manipulation x3). See `CREDITS.md`
and `PERMISSION.md`. Tracking issue: quincarter/marvel-champions-mods#85.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`. The pictures
(`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` were copied as given. Then
`abilities/index.ts` was written by hand, with each ability commented with the base card it copies.

- **The Maker.** His printed "ignores attacks that deal 3 or less damage" is our erratum B1 (approved by Quin,
  2026-11-26): "When The Maker would take 3 or less damage from an attack, if he has a tough status card, prevent all
  of that damage. (He does not discard the tough status card.)"
- **Inspire** may search any deck, the encounter deck included. The side scheme is put into play, not revealed (no
  When Revealed), the player side scheme limit applies, and the searched deck is shuffled (Quin and the rules expert,
  2026-12-04).
- **String Theory (custom ruling, not rules as written).** "After you discard a tough status card from an enemy"
  would, as printed, mean only discards you cause. Following the author's rulings note B3, it triggers after a tough
  status card is discarded from an enemy by any means (damage, piercing, direct discards, other players' abilities)
  (Quin, 2026-12-04).
- **The Theories.** Broad Theory and Dangerous Theory's Victory display bonuses are read by String Theory itself.
- **Not shipped:** the hand-off's `card-variants/` (other art for extra copies of the same card).
- **Deck** `decks/brainstorm-dh-protection.json`: the author's Protection starter deck. It has no FF campaign cards,
  so nothing is replaced.
- **The Maker's return.** "When The Maker would enter the encounter discard pile, shuffle him into the encounter deck instead" applies while he is in play: when he is defeated or discarded from play (Quin, 2026-12-04; RRG "In Play and Out of Play"), not when he is discarded from the encounter deck, used as a boost card or removed from the game. Read it as "When The Maker would be discarded from play, shuffle him into the encounter deck instead."

## Abilities waiting for the engine

Six abilities stay unscripted until a game release adds what they need (the header of `abilities/index.ts` has the
details):

| Ability | Needs |
| --- | --- |
| Obviate (01b side) | a trigger for "after you exhaust Valeria Richards" (game #1166) |
| Broad Theory (08) | threat that only String Theory can remove (game #1168) |
| Dangerous Theory (09) | threat that only String Theory can remove (game #1168) |
| Brainstorming (11) | the Focus keyword and its cost reduction (game #1169) |
| The Maker (12), first Forced Interrupt | preventing an attack of 3 or less damage before his tough card is used (game #1170) |
| Strained Relationships (15b) | a "spend 3 Focus resources" cost (game #1169) |

Until then the pack doesn't pass `mc-pack validate --publish` and is not submitted. With those seven left out, the
headless games pass (10 games, Rhino). Mind Games and Mind Manipulation were never revealed in those games, so their
scripts are unverified.
