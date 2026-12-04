# Silver Surfer (`silver-surfer-dh`)

A fan-made hero pack by DesignHacker (sealed, MC4; Hitch template, Spanish by Francisco Merchán). It has Silver Surfer /
Norrin Radd, 14 more hero cards (Dawn Greenwood, The Silver Surfboard and the Cosmic events), the Silver Down
obligation, and a nemesis set (Galactus, The World Eater, The Life Stealer, Cosmic Power). See `CREDITS.md` and
`PERMISSION.md`. Tracking issue: quincarter/marvel-champions-mods#87.

## How it was made

The source is batch 3 of the curated hand-off ("lote 3", the Fantastic Four cycle, 2026-12-02). Its
`_handoff/cards.source.json` (marvelsdb markup, English and Spanish) was converted to `cards/*.json`. The pictures
(`cards/<lang>/`, 900 px WebP), `pack.json`, `CREDITS.md`, `PERMISSION.md` and `cover.webp` were copied as given. Then
`abilities/index.ts` was written by hand, with each ability commented with the base card it copies.

- **Resource icons.** The source has no resource icons, so they were read from the pictures: Dawn Greenwood
  [mental], The Silver Surfboard [wild], Rage of Retribution [physical], every other hero card [energy], and The
  Power Cosmic produces two [energy].
- **Compunction and Rage of Retribution.** Silver Surfer changes form after each basic attack. Rage of Retribution
  replaces a change of Silver Surfer to Norrin Radd only, not Norrin Radd's flip to hero form (rules expert,
  2026-12-04).
- **Galactus** uses our errata S1: "When Revealed: Find The World Eater and put it into play engaged with you."
- **Cosmic Power.** Its "[star]" marks the ATK line, not a Boost ability (S3), so the overkill is a constant. "Attach
  to Galactus. If you cannot, attach to the villain." is card data.
- **Silver Down.** "Summon Dawn Greenwood" finds her anywhere a find reaches; the option is not offered once she has
  been removed from the game (rules expert, 2026-12-04).
- **Deck** `decks/silver-surfer-dh-justice.json`: the author's Justice starter deck. It has no card from another
  custom pack, so nothing was replaced.

## Abilities waiting for the engine

One ability stays unscripted until a game release adds what it needs:

| Ability | Needs |
| --- | --- |
| The Silver Surfboard (03), "Interrupt: When you discard The Silver Surfboard ..." | a trigger for a card discarded by you, costs included, and not by an encounter card (game #1176) |

Until then the pack doesn't pass `mc-pack validate --publish` and is not submitted. With that ability left out, the
headless games pass (10 games each against Rhino, Klaw and Ultron).
