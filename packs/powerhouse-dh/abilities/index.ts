/**
 * Powerhouse (by DesignHacker, 3.0 Beta; Hitch template): every ability of the pack, each modeled on the base-game card
 * named in its comment. The pack's printed text is the authority, then the RRG (v1.8) and FFG rulings for what the text
 * does not override. Our rules review is the handoff's `_handoff/RULINGS_REVIEW.md` (P1-P6, cited below).
 *
 * Ability ids are `<card code>.<slug>`.
 *
 * Ten abilities wait for an engine primitive or a rules answer and are left unscripted (game repo issues, tracked on
 * quincarter/marvel-champions-mods#86):
 *   1. Empowerment (01a), "When an ability on an aspect or basic card you play would remove any amount of threat ...,
 *      deal any amount of damage ..., or heal any amount of damage ..., increase that amount by 1": nothing increases
 *      threat removed or damage healed, and no pattern filters by the card whose ability does it (#1171). "You play"
 *      means events and play-time effects only; player side schemes don't count (Quin, 2026-12-04, mods #86).
 *   2. Franklin Richards (01b), "During deck-building you may include up to 2 cards from each aspect other than your
 *      chosen aspect": `offAspectAllowance` has one total, not a cap per aspect (#1164).
 *   3. Franklin Richards (01b), "When you recover, reduce your REC by X → shuffle X Powerhouse cards ...": no cost
 *      lowers a stat by a chosen X for that recovery only (#1172).
 *   4-6. Matter / Quantum / Reality Manipulation (03-05, errata P1), "play ... from your hand, reducing its resource
 *      cost by 1. If you do, cancel ...": `playFromHandReducingCost` has no result to test "if you do" (#1173).
 *   7. Twice the Genius (09), "Deal X damage to a character you control, where X is ... →": damage costs take only a
 *      fixed number (#1172).
 *   8. The Maker (12), "When The Maker would take 3 or less damage from an attack, if he has a tough status card,
 *      prevent all of that damage": the engine uses the tough card before any "would take damage" interrupt (#1170).
 *   9. The Maker (12), "When The Maker would enter the encounter discard pile, shuffle him into the encounter deck
 *      instead": an open rules question (only from play, or from anywhere); see the comment at the card.
 *   10. Restrained Wild Side (15b), "You cannot spend cards with a printed [wild] resource": no rule forbids spending
 *      resource cards (#1174).
 */
import {
  action,
  alterEgoAction,
  andThen,
  attachCard,
  attackAnEnemy,
  cancelIt,
  cards,
  chooseCards,
  chooseOne,
  chooseOneBy,
  choosePlayer,
  chooseTarget,
  chosen,
  chosenPlayer,
  constant,
  costModifier,
  countOf,
  coveredByEngineRule,
  dealAsEncounterCard,
  dealDamage,
  dealEncounterCardsCost,
  dealtEncounterCount,
  definePackAbilities,
  discard,
  discardFromHand,
  discardFromHandCost,
  discardThis,
  draw,
  each,
  eachPlayer,
  eitherCost,
  encounterCards,
  eventAmount,
  exhaustThis,
  forcedInterrupt,
  forEachPlayer,
  gainTraitUntil,
  gets,
  giveTough,
  handCountOf,
  heroAction,
  heroInterrupt,
  ifElse,
  instead,
  isAlterEgo,
  moveCards,
  on,
  option,
  placeThreat,
  playableAttachments,
  query,
  ready,
  self,
  thatPlayer,
  valueAtLeast,
  when,
  whenRevealed,
  you,
  YOUR_IDENTITY,
  yourIdentity,
  zone,
} from "@mc/mod-sdk";

// The content package's `trait()` is not part of the SDK; a trait is its upper-cased name (night-thrasher-dh).
type Trait = NonNullable<Parameters<typeof gainTraitUntil>[0]>;
const trait = (name: string): Trait => name.toUpperCase() as Trait;
const PSIONIC = trait("Psionic");
const TACTIC = trait("Tactic");

/** "The Pocket Dimension support": the one you control (Pocket Dimension is Permanent and starts in play, Setup). */
const POCKET_DIMENSION = query("support", { name: "Pocket Dimension", controller: "you" });

/** "A basic or aspect card" (RRG 1.8 "Classification"): `classification` names one, so the two are an `anyOf`. */
const BASIC_OR_ASPECT_CARD = query([], { anyOf: [{ classification: "basic" }, { classification: "aspect" }] });

export default definePackAbilities({
  // =========================================================================
  // 01a Powerhouse (hero) / Franklin Richards (alter-ego)
  // =========================================================================

  // Empowerment (01a): unscripted, waits for increased threat removal / healing filtered by source (#1171).
  // Franklin Richards' deck-building line (01b): unscripted, waits for a per-aspect off-aspect cap (#1164).
  // Franklin Richards' "[star] Interrupt: When you recover, reduce your REC by X →" (01b): unscripted, waits for a
  // variable stat-lowering cost (#1172). The [star] is the "REC 5[star]" marker, not a boost (P4).

  // =========================================================================
  // 02 Brainstorm (ally)
  // =========================================================================

  // "Hero Interrupt: When Brainstorm would take damage, deal that damage to Powerhouse instead."
  // Modeled on Elektra (60007): "When Elektra would take consequential damage, Daredevil takes that damage instead",
  // `when.damage("self")` replaced by `instead(dealDamage(eventAmount, ...))`; any damage here, not only
  // consequential (Scarlet Spider 52013 for "any amount"). "Powerhouse" is your hero: the Hero Interrupt only exists in
  // hero form, where your identity is Powerhouse.
  "x.powerhouse-dh.02.brainstorm-interrupt": heroInterrupt(
    when.damage("self"),
    instead(dealDamage(eventAmount, yourIdentity, { sourceFromEvent: true })),
  ),
  // "Franklin Richards gets +1 hand size (+2 hand size instead while you have a facedown encounter card)."
  // Modeled on Helpful Bystander (64013): "Your hero gets +1 hand size", `gets("handSize", ...)`. "Franklin Richards"
  // names the alter-ego by title, so the bonus holds only in alter-ego form (P2, RRG 1.8 "Identity"). "N (M instead
  // if ...)" is `ifElse`; facedown encounter cards in front of you are `dealtEncounterCount` (Gutsy Move 17004).
  "x.powerhouse-dh.02.brainstorm-constant": constant(
    gets("handSize", ifElse(valueAtLeast(dealtEncounterCount(you), 1), 2, 1), YOUR_IDENTITY, { while: isAlterEgo() }),
  ),

  // 03 Matter Manipulation, 04 Quantum Manipulation, 05 Reality Manipulation: unscripted, wait for a result on
  // `playFromHand` to test "If you do" (#1173). The text is our errata P1, approved by Quin (2026-11-26).

  // =========================================================================
  // 06 "What's in my Pocket?" (event)
  // =========================================================================

  // Two abilities on one event: the player plays it for one of them (P3; Radiate in human-torch-dh, RRG 1.8 "Event").
  // "Action: Choose a player → ready a support or upgrade that player controls."
  // Modeled on Avengers Mansion (01091): "choose a player" is `choosePlayer()` / `chosenPlayer()`; the ready of a chosen
  // upgrade is Spider-Man's (31022, "ready an upgrade you control"), here among the chosen player's supports and
  // upgrades (`controlledBy`).
  "x.powerhouse-dh.06.whats-in-my-pocket-action": action(
    choosePlayer(),
    chooseTarget("card", query(["support", "upgrade"], { controlledBy: chosenPlayer() })),
    ready(chosen("card")),
  ),
  // "Hero Action (attack): Deal X damage to an enemy, where X is the number of events attached to Pocket Dimension."
  // Modeled on Swinging Web Kick (01005): `heroAction({ label: "attack" }, attackAnEnemy(n))`, with X counted as
  // Gutsy Move (17004) counts: `countOf` the events whose host is your Pocket Dimension.
  "x.powerhouse-dh.06.whats-in-my-pocket-action-2": heroAction(
    { label: "attack" },
    attackAnEnemy(countOf(query("event", { host: each(POCKET_DIMENSION) }))),
  ),

  // =========================================================================
  // 07 Status Quo (upgrade)
  // =========================================================================

  // "Hero Interrupt: When Powerhouse is stunned or confused, choose to either deal yourself a facedown encounter card
  // or discard Status Quo → give him a tough status card instead."
  // Modeled on Contaminant Immunity (56175): "When Spider-Woman would be stunned or confused, discard this card
  // instead. Give her a tough status card." (`on.wouldGainStatus` with `{ would: true }` and `instead(...)`). "Instead"
  // makes it a replacement of the status card being given (RRG 1.8 "Replacement Effects"). The either-or cost is The
  // Grand Collection 1B's / Appeal to Athena's (59035) `eitherCost`; the encounter card is Daring Escape's (17003)
  // `dealEncounterCardsCost(1)`.
  "x.powerhouse-dh.07.status-quo-interrupt": heroInterrupt(
    on.wouldGainStatus(YOUR_IDENTITY, ["stunned", "confused"]),
    { would: true, cost: eitherCost(dealEncounterCardsCost(1), discardThis) },
    instead(giveTough(yourIdentity)),
  ),

  // =========================================================================
  // 08 Twice the Energy (upgrade)
  // =========================================================================

  // "Hero Action: Exhaust Twice the Energy and deal yourself a facedown encounter card → you may ready both Powerhouse
  // and the Pocket Dimension support."
  // Modeled on Daring Escape (17003): "Deal yourself 1 facedown encounter card → ready your hero", with this card's
  // exhaust added to the cost. "You may ... both" is one choice: both or neither (`chooseOne`).
  "x.powerhouse-dh.08.twice-the-energy-action": heroAction(
    { cost: [exhaustThis, dealEncounterCardsCost(1)] },
    chooseOne(
      option("Ready Powerhouse and Pocket Dimension", ready(yourIdentity), ready(each(POCKET_DIMENSION))),
      option("Do not ready them"),
    ),
  ),

  // 09 Twice the Genius: unscripted, waits for a damage cost of a variable amount (#1172).

  // =========================================================================
  // 10 Twice the Power (upgrade)
  // =========================================================================

  // "Hero Action: Exhaust Twice the Power → look at the top 2 cards of the encounter deck and choose one to deal to
  // yourself as a facedown encounter card. Draw 2 cards."
  // Modeled on Blindfold (33014): "look at the top 5 cards of the encounter deck ... discard 1 of them" is
  // `chooseCards(..., encounterCards(["deck"], undefined, 5), { min: 1, max: 1 })`; the chosen card is dealt as You Dare
  // Oppose Me? (90005) deals one, `dealAsEncounterCard`. The other card stays on top of the deck (the text moves only
  // the chosen one).
  "x.powerhouse-dh.10.twice-the-power-action": heroAction(
    { cost: exhaustThis },
    chooseCards("dealt", encounterCards(["deck"], undefined, 2), { min: 1, max: 1 }),
    dealAsEncounterCard(chosen("dealt"), you),
    draw(2),
  ),

  // =========================================================================
  // 11 Pocket Dimension (support)
  // =========================================================================

  // "Permanent. Setup." are keywords (data). "Events attached to Pocket Dimension may be played as if they were in your
  // hand." Modeled on Hawkeye's Quiver (04003): `playableAttachments(query("event", { host: self }))`.
  "x.powerhouse-dh.11.pocket-dimension-constant": constant(playableAttachments(query("event", { host: self }))),
  // "Action: Exhaust Pocket Dimension → attach 1 Powerhouse event from your hand faceup here."
  // Modeled on George Stacy (27007): "Exhaust George Stacy → attach 1 event from your hand facedown here", faceup and
  // with no maximum here; "Powerhouse event" is an event of your identity's set (`identitySetOf`).
  "x.powerhouse-dh.11.pocket-dimension-action": action(
    { cost: exhaustThis },
    chooseCards("event", zone("hand", you, { filter: query("event", { identitySetOf: you }) }), { min: 1, max: 1 }),
    attachCard(chosen("event"), self),
  ),

  // =========================================================================
  // 12 The Maker (minion, nemesis)
  // =========================================================================

  // Toughness is data.
  // First Forced Interrupt (prevent 3 or less attack damage while he has a tough card): unscripted, waits for a
  // prevention read before tough (#1170).
  //
  // Second Forced Interrupt, "When The Maker would enter the encounter discard pile, shuffle him into the encounter
  // deck instead": UNSCRIPTED, an open rules question. Reading A: only while he is in play (defeated or discarded
  // from play; a card's abilities are active in play, RRG 1.8 "In Play and Out of Play"). Reading B: from anywhere
  // (also milled from the encounter deck, discarded as a boost card, or discarded after a cancelled reveal), which
  // needs a new trigger. Recommended default A. The script for A, ready, modeled on Across the Mojoverse 1B (39015b,
  // "When a SHOW environment would be discarded, place it on the bottom of the show deck instead") and Machete
  // (50098, "Shuffle Machete into the encounter deck"):
  //   "x.powerhouse-dh.12.the-maker-forced-interrupt-2": forcedInterrupt(
  //     on.encounterCardDiscardedFromPlay("self"),
  //     instead(moveCards(cards(self), "encounterDeckShuffle")),
  //   ),

  // =========================================================================
  // 13 Mind Games (side scheme, nemesis)
  // =========================================================================

  // "Psionic and Tactic cards cost 1 additional resource to play."
  // Modeled on Disavowed (50180): "Increase the resource cost to play each S.H.I.E.L.D. card by 1",
  // `costModifier({ delta: 1, appliesTo })`, here for a card with either trait.
  "x.powerhouse-dh.13.mind-games-constant": constant(
    costModifier({ delta: 1, appliesTo: query([], { anyTrait: [PSIONIC, TACTIC] }) }),
  ),
  // "When Revealed: Each player must choose to either discard a basic or aspect card from their hand or place 2 threat
  // here." Modeled on Corrupted Timestream (11022): "Each player must either discard 1 random card from hand, or place
  // 2 threat here", each player's own `chooseOneBy`. The discard is chosen, not random, and needs a basic or aspect
  // card in hand (an option that cannot happen is not offered, RRG 1.8 "Choose").
  "x.powerhouse-dh.13.when-revealed": whenRevealed(
    forEachPlayer(
      eachPlayer,
      chooseOneBy(
        thatPlayer,
        option(
          "Discard a basic or aspect card from your hand",
          { when: valueAtLeast(handCountOf(thatPlayer, BASIC_OR_ASPECT_CARD), 1) },
          discardFromHand(1, thatPlayer, { filter: BASIC_OR_ASPECT_CARD }),
        ),
        option("Place 2 threat here", placeThreat(2, self)),
      ),
    ),
  ),

  // =========================================================================
  // 14 Mind Manipulation (attachment, nemesis)
  // =========================================================================

  // "Attach to your identity." is card data (`attachesTo: yourIdentity`), which the engine applies.
  "x.powerhouse-dh.14.mind-manipulation-constant": coveredByEngineRule(),
  // "Forced Interrupt: When you would resolve the effects of an event you just played, choose:
  //  • Cancel those effects → discard this card.
  //  • Cancel those effects and discard 2 cards from your hand → remove this card from the game."
  // Modeled on Counterspell (09030): "When you play an event, cancel its effects and discard it. Then, discard this
  // card" (its `cardBeingPlayed` trigger is `when.youPlay`; `cancelIt()`, then `andThen(...)` so nothing follows a
  // cancel that did not happen). Each bullet's text before the arrow is its cost, so the card leaves only once the
  // cancel (and the discard) is paid. The second bullet needs 2 cards in hand (a cost that cannot be paid is not
  // chosen, RRG 1.8 "Cost").
  "x.powerhouse-dh.14.mind-manipulation-forced-interrupt": forcedInterrupt(
    when.youPlay(query("event")),
    chooseOne(
      option("Cancel those effects, then discard Mind Manipulation", cancelIt(), andThen(discard(self))),
      option(
        "Cancel those effects and discard 2 cards from your hand, then remove Mind Manipulation from the game",
        { when: valueAtLeast(handCountOf(you), 2) },
        cancelIt(),
        discardFromHand(2),
        andThen(moveCards(cards(self), "removedFromGame")),
      ),
    ),
  ),

  // =========================================================================
  // 15b Restrained Wild Side (obligation)
  // =========================================================================

  // "Give to the Franklin Richards player." is how an obligation is dealt (engine).
  // "You cannot spend cards with a printed [wild] resource.": unscripted, waits for a spending restriction (#1174).
  // "Alter-Ego Action: Discard 2 Powerhouse cards from your hand → remove Restrained Wild Side from the game."
  // Modeled on Appeal to Athena (59035): "Alter-Ego Action: [cost] → remove this card from the game", with a discard
  // cost of 2 cards of your identity's set (`discardFromHandCost` with a filter, Gwenpool's That's Not Fair shape).
  "x.powerhouse-dh.15b.restrained-wild-side-action": alterEgoAction(
    { cost: discardFromHandCost(2, 2, undefined, query([], { identitySetOf: you })) },
    moveCards(cards(self), "removedFromGame"),
  ),
});
