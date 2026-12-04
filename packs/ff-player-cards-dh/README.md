# Fantastic Four: player cards (`ff-player-cards-dh`)

A fan-made player-card pack by DesignHacker (sealed; Hitch template, Spanish by Francisco Merchán). It has the
Fantastic Four's basic and aspect player cards, which any deck may use, campaign or not: six FF basic allies
(Brainstorm, Human Torch, Invisible Woman, Mister Fantastic, Powerhouse, The Thing), six Team-Up events, and seventeen
FF aspect cards (Aggression, Protection, Justice and Leadership, with the Ghost Rider, Hulk, Wolverine and Spider-Man
allies). It also has alternate art for the official Pitchback (28012). See `CREDITS.md` and `PERMISSION.md`. Tracking
issue: quincarter/marvel-champions-mods#91.

## Where these cards came from

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02), the pack
`ff-campaign-cards-dh`. This pack takes only its cards 01-29, the ones any deck may use, as the author's curator
(bluefireF5ran) split it on 2026-12-04. The campaign-only cards (30 and up: the Moloid supports, Namor, the Cosmic
Control Rod, the four double-sided Super-Skrull obligations and Franklin Richards) stay out. They will ship later in
`ff-campaign-cards-dh`, with the campaign.

Every card was re-keyed from `x.ff-campaign-cards-dh.NN` to `x.ff-player-cards-dh.NN` (same `NN`): ids, ability ids
and picture names. The hand-off's `_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted
to `cards/*.json`. The aspect of each card comes from the hand-off's rulings review and the card frame, and the
resource icon from the bottom-left corner of each picture. The pictures (`cards/<lang>/`, WebP), the Pitchback
alternate art (`alt-art/<lang>/28012.webp`), `cover.webp` and the credits and permission text were copied as given.
Then `abilities/index.ts` was written by hand, with each ability commented with the base card it copies.

- **Copies in a deck.** The hand-off lists one copy of each card. Unique allies and Team-Up events ("Max 1 per deck")
  allow 1 copy in a deck. Every other card allows 3 (RRG 1.8, deck building: up to 3 copies of a card by title).
- **Team-Up events** can only go in a deck whose identity is one of the two heroes named, so they need the FF hero
  packs to be played.

## The FF precons

The Mister Fantastic, Invisible Woman, Human Torch and The Thing packs (mods PRs #93, #94, #101 and #102) use some of
these cards in their starter decks. A pack can't require another pack yet, so for now those decks use base-game
cards in their place. They will switch back to these cards once a pack can require another pack.

## Abilities waiting for the engine

Four abilities stay unscripted until a game release adds what they need:

| Ability | Needs |
| --- | --- |
| Human Torch (02), Hero Action (attack) | an attack made by the ally himself (`attack`'s `attacker` option, DSL feature `effect:attack.attacker`, missing from the pinned SDK 1.3.0) |
| Mister Fantastic (04), Hero Response | a trigger for a card spent from your hand that names that card, so it can return to your hand (game #1176) |
| Afterburn (14), Hero Response (attack) | a trigger for "an event you play damages an enemy", its attack's damage included (game #1202) |
| Force Majeure (20), Hero Response | a result counting the schemes one event removed threat from (game #1203) |

The pack's kind, `player-cards`, is also not one (game #1189) the pinned SDK knows (it accepts `hero`, `scenario`, `modular`,
`campaign`, `art` and `house-rule`). Until a game release adds both, the pack doesn't pass
`mc-pack validate --publish` and is not submitted. With those four abilities left out and the kind set to `hero` in a
temporary copy, the headless games pass (3 games per deck, Rhino) with four test decks for Captain Marvel, one per
aspect.
