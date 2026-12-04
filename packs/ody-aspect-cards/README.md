# Odysseus: aspect cards for the Namor precon (`ody-aspect-cards`)

A fan-made player-card pack by Odysseus (Juri Krasko; Hitch template, Spanish by Francisco Merchán). It has the four
aspect cards of his Namor starter deck: Captain America, Invisible Woman and Namora (Protection allies) and The Long
Game (Basic upgrade). They are his own cards, not the official cards of the same name. There is no hero and no deck.
See `CREDITS.md` and `PERMISSION.md`.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json` by hand (four
cards; the hero converter assumes a hero), with our errata A1 (`_handoff/RULINGS_REVIEW.md`). The card ids are the
source's (`x.ody-aspect-cards.01` to `04`). The pictures (`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`,
`PERMISSION.md` and `cover.webp` were copied as given. Then `abilities/index.ts` was written by hand, with each
ability commented with the base card it copies.

- **Aspects.** The source has none, so they were read from the pictures: Protection for the three allies, Basic for
  The Long Game.
- **Resource icons.** The source has no resource icons, so they were read from the pictures: [energy] on the three
  allies, [wild] on The Long Game.
- **The Long Game** uses our errata A1: its second ability is a Response ("After your player deck empties and you
  reshuffle it, ..."), not the printed Interrupt.
- **Captain America.** Retaliate 1 is card data. "Halve the damage taken (rounded up)" lowers the damage he takes from
  the villain's attack to half, rounded up; a minion's attack is not covered.
- **Namora** heals 3 instead of 2 when an [energy] resource paid for her.
- **The Namor precon.** The Namor pack's starter deck (`namor-ody`, mods PR #98) uses these four cards, and a pack
  can't require another pack yet. So that deck replaced each one with a base-game card of the same type, cost and
  aspect:

  | Odysseus aspect card | Replaced by |
  | --- | --- |
  | Captain America (Protection ally, 4) | Luke Cage (01076) |
  | Invisible Woman (Protection ally, 3) | Black Widow (01075) |
  | Namora (Protection ally, 3) | Brother Voodoo (09012) |
  | The Long Game (Basic upgrade, 1) | Resourceful (10032) |

  The Namor deck switches back to these cards once a pack can require another pack.

## Waiting for the engine

Every ability is scripted. The pack kind is not supported yet: `pack.json` says `"kind": "player-cards"`, and the SDK
(1.3.0) knows only `hero`, `scenario`, `modular`, `campaign`, `art` and `house-rule`. Until a game release adds a kind (game #1189)
for a pack of loose player cards (or the pack is given one of those kinds), the pack doesn't pass
`mc-pack validate --publish` and is not submitted. With the kind set to `modular` in a temporary copy, it validates,
and a smoke deck (Black Panther's Protection starter deck with these four cards in) passed 10 headless games against
Rhino, which played all four cards.
