# Alicia Masters (`alicia-masters-est`)

A fan-made hero pack by Estwald (Spanish original; English translation by Francisco Merchán; Hitch template). It has
Alicia Masters, 13 more hero cards (the Future Foundation allies Jo-Venn and N'Kalla, Sculpture Studio, her Clay
events, resources and figurines), the Controlled obligation, and a nemesis set (Puppet Master, Family Distraction,
Bound, Phillip's Clay). See `CREDITS.md` and `PERMISSION.md`. Tracking issue: quincarter/marvel-champions-mods#89.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`. The pictures
(`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` were copied as given. Then
`abilities/index.ts` was written by hand, with each ability commented with the base card it copies. Our rules review
is the handoff's `RULINGS_REVIEW.md`; its readings A1-A3 were approved by the maintainer and confirmed by the author.

- **Alicia's Figurine** is Phoenix's Mind Control without the non-Elite limit (A3): the minion becomes a Clay ally you
  control, counts toward your ally limit, and goes back to the villain's side if the Figurine leaves play.
- **Puppet Master** stops upgrades on minions, so the Figurine can't be played while he is in play.
- **Phillip's Clay** makes the ally it finds a minion engaged with you, as FFG's errata to Manipulated Mind and
  Possessed reads for the same wording.
- **Card data, not scripts:** "Attach to a minion. Max 1 per player." (Figurine) and "Attach to your identity."
  (Bound) are `attachesTo` and `playRestrictions`, so those two ability entries were removed from the cards.
  Phillip's Clay prints no "Attach to" line (its When Revealed attaches it), so it has no `attachesTo`.
- **Deck** `decks/alicia-masters-est-leadership.json`: the author's Leadership starter deck (42 cards). Every
  non-Alicia card is from the base game, so nothing had to be replaced.

## Abilities waiting for the engine

Four abilities stay unscripted until a game release adds what they need:

| Ability | Needs |
| --- | --- |
| Family Clay (Alicia Masters, alter-ego) | a deck-building rule: all non-identity-specific allies must share a trait (game #1164) |
| Change of Plans (6) | redirecting a minion's attack to another enemy, which the review allows (A1; game #1179). The card is one "choose one", so its cancel option waits too |
| Clay (8) | an ally using a basic power with no consequential damage (game #1178) |
| Bound (12), "Attached character cannot use basic powers or play events" | a basic-only `cannotThwart` (game #1174) |

Until then the pack doesn't pass `mc-pack validate --publish` and is not submitted. With those four left out, the
headless games pass (10 games, Rhino).
