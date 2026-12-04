# The Thing (`the-thing-dh`)

A fan-made hero pack by DesignHacker (sealed; Hitch template, Spanish by Francisco Merchán): The Thing / Ben Grimm,
14 more hero cards around his tough status cards, the Annual Shedding obligation and a 5-card nemesis set (Puppet
Master, Pulling The Strings, Hulk, Friendly Fire x2). See `CREDITS.md` and `PERMISSION.md`. Tracking issue:
quincarter/marvel-champions-mods#84.

## How it was made

From batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02): `_handoff/cards.source.json`
(marvelsdb markup, English and Spanish) converted to `cards/*.json`, with the pictures (`cards/<lang>/`, 900 px WebP),
`pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` copied as given. Then by hand: `abilities/index.ts`, each
ability commented with the base card it copies, and the deck below.

- **Guardian printing not shipped yet.** The author's Guardian printing of the identity (`01c` hero, `01d` alter-ego)
  reads Fantastic Four. Guardian. Stone. instead of Avenger. Fantastic Four. Stone. Different traits make it a
  different printing, not alternate art, so it needs a per-deck printing choice (game #1186). Until then only the
  main printing ships (Quin, 2026-12-04, mods #84).
- **Not shipped:** the hand-off's `card-variants/` (other art for extra copies of the same card).
- **Deck** `decks/the-thing-dh-protection.json`: the author's Protection starter deck. Three of its cards are FF
  campaign basics (`ff-campaign-cards-dh`), and a pack cannot require another yet, so they are replaced by Core Set
  Protection cards of the same type and cost range: Invisible Woman (ally) by Luke Cage (01076), Light it Up by
  Counter-Punch (01077), Shields Up! by Get Behind Me! (01078). Restore them once `requires.packs` is supported.

## Abilities waiting for the engine

Four abilities are left unscripted until a game release adds what they need (the header of `abilities/index.ts` has
the details):

| Ability | Needs |
| --- | --- |
| Take That! (01a) | "your attacks deal 1 additional damage until the end of the phase" (game #1182) |
| Ever-Lovin' Blue-Eyed Thing (01b side) | a healing trigger that hears a recovery (game #1165) |
| Yancy Street Gang (04) | piercing on non-attack damage, and whether it discarded a tough card (game #1167) |
| Pulling The Strings (12) | a constant on "the minion with the lowest SCH" (game #1181) |

Until then the pack does not pass `mc-pack validate --publish` and is not submitted.
