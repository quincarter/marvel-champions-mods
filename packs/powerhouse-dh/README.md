# Powerhouse (`powerhouse-dh`)

A fan-made hero pack by DesignHacker (3.0 Beta; Hitch template, Spanish by Francisco Merchán). It has Powerhouse /
Franklin Richards, 10 more hero cards in 16 copies (Brainstorm, the three Manipulation events, "What's in my Pocket?",
Status Quo, the three Twice the ... upgrades and the Pocket Dimension support), the Restrained Wild Side obligation,
and a nemesis set (The Maker, Mind Games, Mind Manipulation). See `CREDITS.md` and `PERMISSION.md`. Tracking issue:
quincarter/marvel-champions-mods#86.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`. The pictures
(`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` were copied as given. Then
`abilities/index.ts` was written by hand, with each ability commented with the base card it copies.

- **Manipulation events (errata P1).** Matter, Quantum and Reality Manipulation use our curated text, approved by Quin:
  "play an aspect or basic [type] from your hand, reducing its resource cost by 1. If you do, cancel all of that
  card's effects and discard it."
- **Empowerment.** "An aspect or basic card you play" means events and the effects of a card as it is played; player
  side schemes such as Lay the Trap don't count (Quin, 2026-12-04, on #86).
- **Brainstorm's hand size** names Franklin Richards, so it holds only in alter-ego form (P2).
- **Restrained Wild Side** lists two abilities, its constant and its Alter-Ego Action, so each can be scripted on its
  own.
- **Deck** `decks/powerhouse-dh-aggression.json`: the author's Aggression starter deck ("The Karate Kid", 43 cards).
  It has no FF campaign cards (`ff-campaign-cards-dh`), so nothing had to be substituted.
- **The Maker's return.** "When The Maker would enter the encounter discard pile, shuffle him into the encounter deck instead" applies while he is in play: when he is defeated or discarded from play (Quin, 2026-12-04; RRG "In Play and Out of Play"), not when he is discarded from the encounter deck, used as a boost card or removed from the game. Read it as "When The Maker would be discarded from play, shuffle him into the encounter deck instead."

## Abilities waiting for the engine

Nine abilities stay unscripted until a game release adds what they need:

| Ability | Needs |
| --- | --- |
| Empowerment (01a) | increase threat removed and damage healed, filtered by the card whose ability does it (game #1171) |
| Franklin Richards, deck-building (01b) | up to 2 cards from each other aspect: a per-aspect off-aspect cap (game #1164) |
| Franklin Richards, "reduce your REC by X →" (01b) | a cost that lowers a stat by a chosen X for this recovery only (game #1172) |
| Matter Manipulation (03) | a result on playing a card from hand, to test "If you do" (game #1173) |
| Quantum Manipulation (04) | the same (game #1173) |
| Reality Manipulation (05) | the same (game #1173) |
| Twice the Genius (09) | a damage cost of a variable amount, "deal X damage to a character you control →" (game #1172) |
| The Maker (12), first Forced Interrupt | preventing 3 or less attack damage before a tough card is used (game #1170) |
| Restrained Wild Side (15b), "You cannot spend cards with a printed [wild] resource" | a rule against spending some resource cards (game #1174) |

Until then the pack doesn't pass `mc-pack validate --publish` and is not submitted. With those ten left out, the
headless games pass (3 games, Rhino).
