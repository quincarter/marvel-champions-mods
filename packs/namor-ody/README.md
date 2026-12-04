# Namor (`namor-ody`)

A fan-made hero pack by Odysseus (Juri Krasko; Hitch template, "Cycle 1"; Spanish by Francisco Merchán). It has
Namor / Namor McKenzie, his 15 hero cards, The Deep reference card, the Atlantis in Peril obligation, and a nemesis set
(Attuma, Atlantis Attacks, Atlantean Traitor x2, Incited Conflict). See `CREDITS.md` and `PERMISSION.md`. Tracking
issue: quincarter/marvel-champions-mods#88.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`, with our errata
N4-N6 (`_handoff/RULINGS_REVIEW.md`). The pictures (`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`,
`PERMISSION.md` and `cover.webp` were copied as given. Then `abilities/index.ts` and the deck below were written by
hand, with each ability commented with the base card it copies.

- **Deep.** Deep abilities are active only while your deck has 15 or fewer cards. On the identity and on Atlantis
  they are constant abilities; on an event, the Deep line resolves together with the event when you play it.
- **Deck** `decks/namor-ody-protection.json`: the author's Protection starter deck. Four of its cards are Odysseus's
  own aspect cards (`ody-aspect-cards`), and a pack can't require another pack yet. So each one is replaced by a
  base-game card of the same type, cost and aspect:

  | Odysseus aspect card | Replaced by |
  | --- | --- |
  | Captain America (Protection ally, 4) | Luke Cage (01076) |
  | Invisible Woman (Protection ally, 3) | Black Widow (01075) |
  | Namora (Protection ally, 3) | Brother Voodoo (09012) |
  | The Long Game (Basic upgrade, 1) | Resourceful (10032) |

  Restore the originals once `requires.packs` is supported. The Deep (Permanent, Setup) is also in the deck: the game
  needs every card of the identity's set there, and it starts the game in play.

## Abilities waiting for the engine

Three abilities stay unscripted until a game release adds what they need:

| Ability | Needs |
| --- | --- |
| Arrogance (Namor, 01a) | a trigger for Namor being targeted by another friendly character's Action (game #1177) |
| Atlantis (07), Alter-Ego Action | the bottom 4 cards of the discard pile ("bottom-most 4 cards"; game #1176) |
| Neptune's Trident (09), Hero Response | a window after you pay for an event, and which resources paid for it (game #1175) |

Until then the pack doesn't pass `mc-pack validate --publish` and is not submitted. With those three left out, the
headless games pass (8 games, Rhino).
