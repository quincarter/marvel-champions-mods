# Human Torch (`human-torch-dh`)

A fan-made hero pack by DesignHacker (sealed; Hitch template, Spanish by Francisco Merchán): Human Torch / Johnny
Storm, 9 more hero cards around his flame counters, the Flame Off obligation and a nemesis set (Hydro-Man, Dam It,
Tidal Surge). See `CREDITS.md` and `PERMISSION.md`. Tracking issue: quincarter/marvel-champions-mods#83.

## How it was made

From batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02): `_handoff/cards.source.json`
(marvelsdb markup, English and Spanish) converted to `cards/*.json`, with the pictures (`cards/<lang>/`, 900 px WebP),
`pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` copied as given. Then by hand: `abilities/index.ts`, each
ability commented with the base card it copies, and the deck below.

- **Flame counters.** The identity's "An enemy cannot have more than 3 flame counters on them" is its own ability
  (`01a.flame-limit`), so counters past the cap are never placed and Flame On! deals no damage for them.
- **Deck** `decks/human-torch-dh-aggression.json`: the author's Aggression starter deck. Three of its cards are FF
  campaign basics (`ff-campaign-cards-dh`), and a pack cannot require another yet, so they are replaced by Aggression
  cards of the same type and cost: Mister Fantastic (ally) by Spider-Girl (04040), Fiery Projections by Press the
  Advantage (04043), Light it Up by Chase Them Down (01052). Restore them once `requires.packs` is supported.

## Abilities waiting for the engine

One ability is left unscripted until a game release adds what it needs:

| Ability | Needs |
| --- | --- |
| Radiate (09), the Action half | a cost that removes every flame counter from X chosen enemies (game #1172) |

Until then the pack does not pass `mc-pack validate --publish` and is not submitted.
