/**
 * Mephisto scenario pack (mephisto-nep), by Neptune (Typhon00): every ability of the pack, each modeled on the
 * base-game card or DSL builder named in its comment. The pack's printed text is the authority
 * (docs/custom-content-packs.md section 6), then the RRG (v1.8) and FFG rulings for what the text does not override.
 *
 * Shared pieces:
 * - Damnation is the scenario area of that name (`createScenarioArea` in 1A's Setup). Cards go in facedown from the top
 *   of a deck (`moveCards(..., { scenarioArea }, undefined, { facedown: true })`) and keep their owner, so "shuffle it
 *   back into its owner's deck" is `"deckShuffle"`. "Look at N cards in Damnation" is a blind random pick
 *   (`scenarioArea(..., { random })`), the author's open question answered by default.
 * - Hidden Clause is a tagged special on each stage of the main scheme (`tagged("hiddenClause", ...)`), resolved by the
 *   stage's own Forced Response and by the encounter cards that name it (`resolveTagged`).
 * - Every Bargain attachment has no `attachesTo` in its record: its own When Revealed attaches it to your identity (the
 *   "you may" and the penalty), so the reveal's attach step does not decide for the player (RRG "Reveal", p. 38).
 */
import {
  action,
  activatingEnemy,
  activationIs,
  addAccelerationToken,
  addCounters,
  adjustBoostCount,
  after,
  allOf,
  attachCard,
  atEndOfActivation,
  attacksGainKeywords,
  blanksTextBox,
  boost,
  cancelBoostedActivation,
  cards,
  chooseCards,
  chooseOne,
  chooseTarget,
  chosen,
  constant,
  countOf,
  countersOn,
  createScenarioArea,
  dealEncounterCard,
  dealIndirectDamage,
  definePackAbilities,
  discard,
  discardDeckUntil,
  discardEncounterUntil,
  discardFromHand,
  discardThis,
  doubleStat,
  draw,
  drawUpTo,
  each,
  eachPlayer,
  encounterCards,
  encounterSetAside,
  endGame,
  enemyActivates,
  enemyAttack,
  enemyScheme,
  engage,
  eventPlayer,
  eventSource,
  eventAmount,
  eventTarget,
  exhaustCardsCost,
  exists,
  findCard,
  flipCard,
  forEachPlayer,
  forcedInterrupt,
  forcedResponse,
  gainsIcon,
  gainsKeyword,
  gainsKeywordX,
  gainsTrait,
  gets,
  giveTough,
  handCountOf,
  handSizeOf,
  heal,
  heroAction,
  heroInterrupt,
  heroResponse,
  identityOf,
  ifThen,
  ignores,
  instead,
  interrupt,
  isAlterEgo,
  isHero,
  lookAtAndRearrange,
  modifyAttack,
  modifyBasicPower,
  moveCards,
  named,
  not,
  preventDamage,
  on,
  option,
  placeCountersCost,
  placeThreat,
  product,
  putIntoPlay,
  putIntoPlayFacedown,
  query,
  ready,
  reduceDamage,
  refCount,
  removeStatus,
  repeatTimes,
  resetHitPoints,
  resolveTagged,
  response,
  resourcesGeneratedAsWild,
  revealCard,
  rule,
  scaled,
  scenarioArea,
  scenarioAreaCount,
  selectCards,
  self,
  setAsideDestination,
  shuffleEncounterDeck,
  spend,
  stateCheck,
  statOf,
  surge,
  tagged,
  theMainScheme,
  theVillain,
  thatPlayer,
  threatOn,
  topOfDeck,
  treatAttachedAllyAsMinion,
  valueAtLeast,
  valueEquals,
  varAtLeast,
  varOf,
  whenDefeated,
  whenRevealed,
  you,
  YOUR_IDENTITY,
  yourIdentity,
  alterEgoInterrupt,
  basicPowerIs,
  controllerOf,
  chooseTargetCost,
  hasStatus,
  perHero,
  setup,
  zone,
  chooseNumber,
  chooseOneBy,
  damageOn,
  defeatingPlayer,
  discardEncounterCards,
  eitherCost,
  enemyAttacksEnemy,
  exhaustYourHero,
  isAttached,
} from "@mc/mod-sdk";

// The content package's `trait()` is not part of the SDK; a trait is its upper-cased name (as the Carnage pack does).
type Trait = NonNullable<NonNullable<Parameters<typeof query>[1]>["trait"]>;
const trait = (name: string): Trait => name.toUpperCase() as Trait;
const BARGAIN = trait("Bargain");
const MYSTIC = trait("Mystic");
const ELITE = trait("Elite");

const DAMNATION = "Damnation";
/** The area a Bargain attachment's player pays into: "put N cards from the top of your deck facedown into Damnation". */
const intoDamnation = (n: Parameters<typeof topOfDeck>[0], player: Parameters<typeof topOfDeck>[1] = you) =>
  moveCards(topOfDeck(n, player), { scenarioArea: DAMNATION }, undefined, { facedown: true });
/** "Look at N card(s) in Damnation and shuffle each back into its owner's deck": a blind random pick (author's default). */
const lookAndShuffleBack = (n: Parameters<typeof topOfDeck>[0]) =>
  moveCards(scenarioArea(DAMNATION, undefined, { random: n }), "deckShuffle");

/** A Bargain attachment: on the identity of `player`, which is what "you control" means for an attachment on it. */
const bargainOf = (player: Parameters<typeof identityOf>[0]) =>
  query("attachment", { trait: BARGAIN, host: identityOf(player) });
/** "For each Bargain attachment in play". */
const BARGAINS_IN_PLAY = countOf(query("attachment", { trait: BARGAIN }));

/** "Resolve the 'Hidden Clause' ability on the main scheme" (for "you": the resolving player). */
const HIDDEN_CLAUSE = resolveTagged("hiddenClause", { cards: query("mainScheme") });
const LILIN = trait("Lilin");
const FACEDOWN_LILIN_ENGAGED = query("minion", { trait: LILIN, facedown: true, engagedWith: "any" });
const AS_LILIN = { kind: "minion", traits: [LILIN] } as const;
const LILIN_ARMY = query("environment", { name: "Lilin Army" });
const BLACKHEART = query("minion", { name: "Blackheart" });
const BLACK_HEARTED = query("attachment", { name: "Black-Hearted" });
const LILITH = query("minion", { name: "Lilith" });

/**
 * A Bargain's When Revealed (the 7 sins, Black-Hearted, the Corruptive Offers, Lilin Remaking): "You may attach this
 * card to your identity. If you do not, discard this card and [the villain] activates against you." The attachment has no
 * data host, so the reveal leaves it in front of the revealing player until this attaches it. `activator` is Mephisto by
 * name on the 7 sins and Blackheart-less "the villain" elsewhere; with one villain at a time both are the active villain.
 */
const bargainWhenRevealed = () =>
  whenRevealed(
    chooseOne(
      option("Attach this card to your identity", attachCard(self, yourIdentity)),
      option(
        "Do not attach it: discard it and the villain activates against you",
        moveCards(cards(self), "discard"),
        enemyActivates(theVillain, { against: you }),
      ),
    ),
  );

/**
 * "Response: After your turn begins, discard this card -> [the villain] activates against you. Apply this card's boost
 * icons for this activation as if it were a boost card." (the 7 sins). `enemyActivates.boostCards` is the engine's
 * primitive for it (`engine-only.activation-boost-card`).
 */
const bargainDiscardResponse = () =>
  response(on.yourTurnBegins(), { cost: discardThis }, enemyActivates(theVillain, { against: you, boostCards: self }));

/**
 * The Corruptive Offers' "Response: After your turn begins, discard this card -> set-aside X[per_hero] cards from the
 * top of your deck facedown, where X is equal to the number of corrupt counters here." (the timing is printed since
 * 1.2.6; before, it was the author's ruling of 2026-11-13, "After your turn begins", no exhaust cost). Set aside goes
 * through `"setAside"`, which Gateway to Corruption's rule turns into Damnation (facedown); outside that scenario they
 * are set aside as printed. The discard is the last effect, not a cost: a discarded card's counters are gone, and X
 * reads them here.
 */
const corruptDiscardResponse = () =>
  response(
    on.yourTurnBegins(),
    moveCards(topOfDeck(product(countersOn(self, "corrupt"), perHero(1))), "setAside"),
    discard(self),
  );

/** The Bargain attachments on the identity of the player who owns the card dealing the damage (Hell Lord). */
const SOURCE_BARGAINS = countOf(query("attachment", { trait: BARGAIN, host: identityOf(controllerOf(eventSource)) }));

/** "Shuffle each Bargain attachment from the encounter discard pile into the encounter deck." */
const shuffleBargainsBack = () =>
  moveCards(encounterCards(["discard"], query("attachment", { trait: BARGAIN })), "encounterDeckShuffle");

/** "If there are 10[per_hero] cards in Damnation, the players lose the game." (`stateCheck` + `endGame`.) */
const damnationLoss = () => stateCheck(valueAtLeast(scenarioAreaCount(DAMNATION), perHero(10)), endGame("loss"));

/**
 * "At the end of your turn, resolve the 'Hidden Clause' ability for each Bargain attachment you control." `turnEnding`
 * is the engine's "your turn ends" (Medical Emergency, `trors` 04164); on an encounter card its `playerIs: "controller"`
 * matches the player whose turn ends, who is "you".
 */
const hiddenClauseEachBargain = () =>
  forcedResponse({ on: "turnEnding", playerIs: "controller" }, repeatTimes(countOf(bargainOf(you)), HIDDEN_CLAUSE));

/**
 * Devil's Pacts: "When Mephisto would activate against you, if you control a Bargain attachment, Mephisto does not
 * activate and heals N[per_hero] damage instead. If no damage was healed this way, place 1 threat on the main scheme for
 * each Bargain attachment in play." A forced interrupt to `enemyActivating` (docs/phase7-wave5.md section 3.2; Shifting
 * Corridors, Shadowland 65037, is the shape), the player activated against being the event's player. "No damage healed"
 * reads `healed.amount` as Rhino's Hard to Keep Down (01104).
 */
// Author ruling, 2026-11-13 (Neptune): it catches EVERY activation against you, as printed (intended), as built.
const devilsPacts = (n: number) =>
  forcedInterrupt(
    on.enemyActivating("self"),
    ifThen(
      exists(bargainOf(eventPlayer)),
      instead(
        heal(perHero(n), self, { bind: "healed" }),
        ifThen(not(varAtLeast("healed.amount")), placeThreat(BARGAINS_IN_PLAY, theMainScheme)),
      ),
    ),
  );

export default definePackAbilities({
  // =========================================================================
  // 01 Mephisto (villain)
  // =========================================================================

  // Devil's Pacts (I, II, III): "When Mephisto would activate against you, if you control a Bargain attachment, Mephisto
  // does not activate and heals N[per_hero] damage instead. If no damage was healed this way, place 1 threat on the
  // main scheme for each Bargain attachment in play." A forced interrupt to `enemyActivating` (docs/phase7-wave5.md
  // §3.2; Shifting Corridors, Shadowland 65037, is the shape) with the replacement conditional on the activated-against
  // player's Bargain. "No damage healed" reads `healed.amount` as Rhino's Hard to Keep Down (01104).
  "x.mephisto-nep.01.devils-pacts-i": devilsPacts(1),
  "x.mephisto-nep.01.devils-pacts-ii": devilsPacts(2),
  "x.mephisto-nep.01.devils-pacts-iii": devilsPacts(3),

  // When Revealed (II): "Find and attach the Hell Lord attachment to Mephisto." The Hell Lord is set aside by the
  // scenario (`setAsideCardIds`), so it is found there. Read in every mode as printed (author's open question).
  // Author ruling, 2026-11-13 (Neptune): Hell Lord arrives in every mode, as the card says (his insert is outdated).
  "x.mephisto-nep.01.when-revealed-ii": whenRevealed(
    selectCards("hellLord", encounterSetAside(query("attachment", { name: "Hell Lord" }))),
    attachCard(chosen("hellLord"), theVillain),
  ),

  // =========================================================================
  // 02a Battle for the Soul (main scheme)
  // =========================================================================

  // 1A Setup: "Create the 'Damnation' game area." The Hell Lord is set aside by the scenario record and the Gateway
  // enters play through its Setup keyword; only the area is left.
  "x.mephisto-nep.02a.setup": setup(createScenarioArea(DAMNATION)),

  // Stage 1B / 2B / 3B Forced Response: "At the end of your turn, resolve the 'Hidden Clause' ability for each Bargain
  // attachment you control." `turnEnding` is the engine's "your turn ends" (Medical Emergency, `trors` 04164); on an
  // encounter card "you" is the player whose turn ends. One resolution per Bargain attachment they control.
  "x.mephisto-nep.02a.forced-response": hiddenClauseEachBargain(),
  "x.mephisto-nep.02a.forced-response-2": hiddenClauseEachBargain(),
  "x.mephisto-nep.02a.forced-response-3": hiddenClauseEachBargain(),
  // Hidden Clause: N[per_hero] cards from the top of the resolving player's deck, facedown, into Damnation.
  "x.mephisto-nep.02a.hidden-clause": tagged("hiddenClause", intoDamnation(perHero(1))),
  "x.mephisto-nep.02a.hidden-clause-2": tagged("hiddenClause", intoDamnation(perHero(2))),
  "x.mephisto-nep.02a.hidden-clause-3": tagged("hiddenClause", intoDamnation(perHero(3))),

  // 2A When Revealed: "Shuffle each Bargain attachment from the encounter discard pile into the encounter deck. In player
  // order, each player must search the encounter deck for a Bargain attachment and reveal it. (Shuffle.)"
  "x.mephisto-nep.02a.when-revealed-2": whenRevealed(
    shuffleBargainsBack(),
    forEachPlayer(
      eachPlayer,
      chooseCards("found", encounterCards(["deck"], query("attachment", { trait: BARGAIN })), {
        min: 1,
        max: 1,
        chooser: thatPlayer,
      }),
      revealCard(chosen("found"), thatPlayer),
    ),
    shuffleEncounterDeck(),
  ),

  // 3A When Revealed: shuffle the Bargains back, then "Flip the Gateway to Corruption environment to reveal the Hell
  // environment."
  "x.mephisto-nep.02a.when-revealed-3": whenRevealed(shuffleBargainsBack(), flipCard(named("Gateway to Corruption"))),

  // 3B: "If there is no threat here, the players win the game." (Risky Business / Protection Racket: `stateCheck` +
  // `endGame`.) "If this stage is completed, the players lose the game" is data (`completionLoses`).
  "x.mephisto-nep.02a.win-condition": stateCheck(valueEquals(threatOn(theMainScheme), 0), endGame("win")),

  // =========================================================================
  // 03 Gateway to Corruption / Hell (environment)
  // =========================================================================

  // Forced Interrupt: "When a card is set aside from a player's deck, put it facedown into Damnation instead."
  // (`setAsideDestination`; a replacement of the set-aside, which moves nothing else.)
  "x.mephisto-nep.03a.forced-interrupt": constant(setAsideDestination(DAMNATION, { facedown: true, from: ["deck"] })),
  "x.mephisto-nep.03b.forced-interrupt": constant(setAsideDestination(DAMNATION, { facedown: true, from: ["deck"] })),
  // "If there are 10[per_hero] cards in Damnation, the players lose the game."
  "x.mephisto-nep.03a.damnation-loss": damnationLoss(),
  "x.mephisto-nep.03b.damnation-loss": damnationLoss(),
  // Hell, Forced Interrupt (1.2.6; a [star] Forced Response before): "At the end of the round (after the first player
  // token is passed), place 1 acceleration token here." The round ends after step 5 passes the token (RRG "Villain
  // Phase", p. 47); as an interrupt the token is placed before any "after the round ends" response. RRG "Acceleration
  // Token" (p. 5): a token on an environment adds threat to the main scheme in step 1.
  "x.mephisto-nep.03b.forced-interrupt-end-of-round": forcedInterrupt(on.roundEnding(), addAccelerationToken(self)),

  // =========================================================================
  // 04 Hell Lord (attachment, attached to Mephisto)
  // =========================================================================

  // "Reduce the amount of damage Mephisto takes from identities by 1 for each Bargain attachment they control." A
  // forced interrupt to the damage about to be dealt (before a tough status card, `wouldBeDealt`), one per source
  // identity: the identity of the player who owns the damaging card, and the Bargains hosted on it.
  "x.mephisto-nep.04.hell-lord-constant": forcedInterrupt(
    {
      on: "dealDamage",
      targetIs: { hostOfSelf: true },
      sourceIs: { categories: ["identity", "event", "resource", "upgrade"] },
    },
    { wouldBeDealt: true },
    ifThen(valueAtLeast(SOURCE_BARGAINS, 1), reduceDamage(SOURCE_BARGAINS)),
  ),
  // Forced Response: "After an identity with a Bargain attachment attacks Mephisto, for each Bargain attachment they
  // control, look at 1 card in Damnation -> shuffle each card looked at this way back into its owner's deck."
  "x.mephisto-nep.04.forced-response": forcedResponse(
    on.attacks(query("identity", { hasAttachment: query("attachment", { trait: BARGAIN }) }), {
      target: { hostOfSelf: true },
    }),
    repeatTimes(countOf(query("attachment", { trait: BARGAIN, host: eventSource })), lookAndShuffleBack(1)),
  ),

  // =========================================================================
  // 05-11 The seven Bargain sins (attachments)
  // =========================================================================

  "x.mephisto-nep.05.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.05.endless-greed-constant": constant(gets("handSize", 2, { hostOfSelf: true })),
  "x.mephisto-nep.05.response": bargainDiscardResponse(),

  "x.mephisto-nep.06.when-revealed": bargainWhenRevealed(),
  // Alter-Ego Interrupt: "When you make a basic recovery, restore your identity to its printed hit point value and you
  // may discard any number of status cards from it." (`resetHitPoints`: Death Factor's basic-recovery window,
  // `on.basicRecovery`.) The status cards are a "may" each.
  "x.mephisto-nep.06.alter-ego-interrupt": alterEgoInterrupt(
    on.basicRecovery(YOUR_IDENTITY),
    resetHitPoints(yourIdentity),
    ...(["stunned", "confused", "tough"] as const).map((status) =>
      ifThen(
        hasStatus(yourIdentity, status),
        chooseOne(
          option(`Discard your ${status} status card`, removeStatus(yourIdentity, status)),
          option(`Keep your ${status} status card`),
        ),
      ),
    ),
  ),
  "x.mephisto-nep.06.response": bargainDiscardResponse(),

  "x.mephisto-nep.07.when-revealed": bargainWhenRevealed(),
  // Action: "Exhaust an identity-specific card you control -> ready your identity." (Classification: RRG "Classifications",
  // p. 12.) The card may be any card in play of yours, the identity included.
  "x.mephisto-nep.07.action": action(
    {
      cost: exhaustCardsCost(
        query(["identity", "ally", "upgrade", "support"], { controller: "you", classification: "identitySpecific" }),
      ),
    },
    ready(yourIdentity),
  ),
  "x.mephisto-nep.07.response": bargainDiscardResponse(),

  "x.mephisto-nep.08.when-revealed": bargainWhenRevealed(),
  // "Your identity ignores the patrol keyword and any crisis icons in play. Double the THW value of your identity."
  // Precedent: Evasive Maneuvering (`nebu` 22005) and `multiplyStat` (RRG "Modifiers", p. 29: doubled after additions).
  "x.mephisto-nep.08.prideful-ambitions-constant": constant(
    ignores({ hostOfSelf: true }, ["patrol", "crisis"]),
    doubleStat("thw", { hostOfSelf: true }),
  ),
  "x.mephisto-nep.08.response": bargainDiscardResponse(),

  "x.mephisto-nep.09.when-revealed": bargainWhenRevealed(),
  // "Your identity's attacks gain overkill. Double the ATK value of your identity."
  "x.mephisto-nep.09.shackled-wrath-constant": constant(
    attacksGainKeywords(["overkill"], { attacker: { hostOfSelf: true } }),
    doubleStat("atk", { hostOfSelf: true }),
  ),
  "x.mephisto-nep.09.response": bargainDiscardResponse(),

  "x.mephisto-nep.10.when-revealed": bargainWhenRevealed(),
  // "Your identity cannot take damage less than its DEF from each attack. Double the DEF value of your identity."
  // Author ruling, 2026-11-13 (Neptune): "attacks that would deal less than that DEF deal no damage (all prevented)".
  // This replaces the engine's `minDamageTaken` floor (which raised such damage UP to the DEF, 1.0.x/1.1.0). Read as
  // a forced interrupt to the attack's damage, before a tough status card (`wouldBeDealt`), over the amount about to
  // be dealt: damage of at least the doubled DEF goes through as it is, any smaller (positive) damage is prevented in
  // full. Damage that is not an attack's (a treachery's) is not touched.
  // TODO(engine): the rule is a constant of the card in the printed text; as a trigger it reads the pending amount
  // (before later damage modifiers), where a `RuleSpec` threshold (a `minDamageTaken` variant that prevents instead of
  // raises, read after every modifier like the floor) would read the final amount. Say so to game-rules-architect if
  // the two ever differ in play.
  "x.mephisto-nep.10.slothful-endurance-forced-interrupt": forcedInterrupt(
    on.damage({ hostOfSelf: true }, { fromAttack: true }),
    { wouldBeDealt: true },
    ifThen(
      allOf(valueAtLeast(eventAmount, 1), not(valueAtLeast(eventAmount, statOf(eventTarget, "def")))),
      preventDamage(),
    ),
  ),
  "x.mephisto-nep.10.slothful-endurance-constant": constant(doubleStat("def", { hostOfSelf: true })),
  "x.mephisto-nep.10.response": bargainDiscardResponse(),

  "x.mephisto-nep.11.when-revealed": bargainWhenRevealed(),
  // "Each resource you generate is considered a wild resource instead of its current resource."
  "x.mephisto-nep.11.unquenchable-envy-constant": constant(resourcesGeneratedAsWild(you)),
  "x.mephisto-nep.11.response": bargainDiscardResponse(),

  // =========================================================================
  // 12-15 Side schemes
  // =========================================================================

  // Aid the Condemned. When Defeated: "Each player looks at 1[per_hero] card in Damnation and shuffles it back into
  // their owner's deck." Hinder 2[per_hero] and crisis are data.
  "x.mephisto-nep.12.when-defeated": whenDefeated(forEachPlayer(eachPlayer, lookAndShuffleBack(perHero(1)))),

  // Culling the Damned. "Forced Response: After a Mystic minion is defeated, place one scorned counter here." (Printed
  // "Forced Interrupt: After" before 1.2.6, already read as a response.) The id keeps its old "forced-interrupt" name
  // on purpose: renaming an ability id breaks saved games.
  "x.mephisto-nep.13.forced-interrupt": forcedResponse(
    on.defeated(query("minion", { trait: MYSTIC })),
    addCounters("scorned", 1),
  ),
  // When Defeated: "The player who defeated this side scheme looks at X cards in Damnation, where X is equal to the
  // number of scorned counters here. Shuffle each card looked at this way back into its owner's deck."
  "x.mephisto-nep.13.when-defeated": whenDefeated(lookAndShuffleBack(countersOn(self, "scorned"))),

  // Exposing Intentions (1.2.6). "Forced Interrupt: When 1 or more cards are put into Damnation from a player's deck, put
  // 1 additional card from the top of that player's deck into Damnation. (Limit once per round per player.)" One extra
  // card per batch now, not one per card. The engine announces `cardPutIntoScenarioArea` once the card has moved, so it
  // is heard as a forced response; the first card of a batch uses the round's limit of the player whose deck it came
  // from (the "that player" of the text, RRG 1.8 "Limit", p. 27), and `notFromSelf` keeps the extra card from using it.
  "x.mephisto-nep.14.forced-interrupt": forcedResponse(
    on.cardPutIntoScenarioArea(DAMNATION, { from: "deck", notFromSelf: true }),
    { limit: { count: 1, period: "round", per: "eventPlayer" } },
    intoDamnation(1, eventPlayer),
  ),
  // When Defeated: "Each player looks at each card in Damnation, then shuffles 1[per_hero] card looked at this way back
  // into their owner's deck. Shuffle the Damnation area." Each pass the player sees the cards and picks one. The area is
  // facedown and picked by identity, so "shuffle the Damnation area" has nothing to reorder.
  "x.mephisto-nep.14.when-defeated": whenDefeated(
    forEachPlayer(
      eachPlayer,
      repeatTimes(
        perHero(1),
        chooseCards("back", scenarioArea(DAMNATION), { min: 1, max: 1, chooser: thatPlayer }),
        moveCards(cards(chosen("back")), "deckShuffle"),
      ),
    ),
  ),

  // Author ruling, 2026-11-13 (Neptune): 6 threat per 6 cards in Damnation, as printed (a 666 pun), as built.
  // Hotel Inferno. When Revealed: "Place 6 threat on the main scheme for every 6 cards in Damnation."
  "x.mephisto-nep.15.when-revealed": whenRevealed(
    placeThreat(scaled(scenarioAreaCount(DAMNATION), { divide: { by: 6, round: "down" }, times: 6 }), theMainScheme),
  ),
  // When Defeated: "looks at up to 6 cards in Damnation. Shuffle each card looked at this way back": always the 6 (a blind
  // pick has nothing to gain from fewer).
  "x.mephisto-nep.15.when-defeated": whenDefeated(lookAndShuffleBack(6)),

  // =========================================================================
  // 16-21 Treacheries
  // =========================================================================

  // Alter the Deal. "Shuffle each Bargain attachment you control into the encounter deck. For each Bargain attachment
  // shuffled this way, resolve the 'Hidden Clause' ability on the main scheme. Then, discard cards from the top of the
  // encounter deck until a Bargain attachment is discarded. Attach that card to your identity. Otherwise, shuffle this
  // card into the encounter deck."
  // Author ruling, 2026-11-13 (Neptune): "Otherwise" is "if you do not control a Bargain attachment": the card then just
  // shuffles itself back into the encounter deck (no search). With a Bargain attachment the whole text resolves, and the
  // search always finds one (the one shuffled in at least), so no other fallback is printed.
  "x.mephisto-nep.16.when-revealed": whenRevealed(
    ifThen(
      exists(bargainOf(you)),
      [
        selectCards("mine", cards(each(bargainOf(you)))),
        moveCards(cards(chosen("mine")), "encounterDeckShuffle", "shuffled"),
        repeatTimes(varOf("shuffled.count"), HIDDEN_CLAUSE),
        discardEncounterUntil(query("attachment", { trait: BARGAIN }), "found"),
        attachCard(chosen("found"), yourIdentity),
      ],
      moveCards(cards(self), "encounterDeckShuffle"),
    ),
  ),

  // Dark Compulsions. "Each player resolves the 'Hidden Clause' ability on the main scheme if they control a Bargain
  // attachment. If no player controls a Bargain attachment, you may look at 1[per_hero] card in Damnation and shuffle it
  // back into its owner's deck."
  "x.mephisto-nep.17.when-revealed": whenRevealed(
    ifThen(
      exists(query("attachment", { trait: BARGAIN })),
      forEachPlayer(
        eachPlayer,
        ifThen(
          exists(bargainOf(thatPlayer)),
          resolveTagged("hiddenClause", { cards: query("mainScheme"), player: thatPlayer }),
        ),
      ),
      chooseOne(
        option("Look at the cards in Damnation and shuffle them back", lookAndShuffleBack(perHero(1))),
        option("Do not look"),
      ),
    ),
  ),
  // [star] Boost: "This card gains boost icons equal to the number of Bargain attachments in play."
  "x.mephisto-nep.17.boost": boost(adjustBoostCount(BARGAINS_IN_PLAY)),

  // Demonic Fury. Peril. "Choose: Search the encounter deck and discard pile for a Bargain attachment. Attach it to your
  // identity. / Mephisto attacks you. Give him an additional boost card for this activation. This attack gains overkill
  // and piercing."
  "x.mephisto-nep.18.when-revealed": whenRevealed(
    chooseOne(
      option(
        "Search for a Bargain attachment and attach it to your identity",
        chooseCards("found", encounterCards(["deck", "discard"], query("attachment", { trait: BARGAIN })), {
          min: 1,
          max: 1,
        }),
        attachCard(chosen("found"), yourIdentity),
        shuffleEncounterDeck(),
      ),
      option(
        "Mephisto attacks you with an additional boost card, overkill and piercing",
        enemyAttack(theVillain, { against: you, extraBoostCards: 1, keywords: ["overkill", "piercing"] }),
      ),
    ),
  ),

  // Infernal Temper. "(Alter-Ego) Mephisto schemes with +X SCH ... (Hero) Mephisto attacks you with +X ATK, where X is
  // equal to the number of Bargain attachments in play."
  "x.mephisto-nep.19.when-revealed-alter-ego": whenRevealed(
    ifThen(isAlterEgo(), enemyScheme(theVillain, { against: you, schBonus: BARGAINS_IN_PLAY })),
  ),
  "x.mephisto-nep.19.when-revealed-hero": whenRevealed(
    ifThen(isHero(), enemyAttack(theVillain, { against: you, atkBonus: BARGAINS_IN_PLAY })),
  ),

  // Meager Request. "You may ready your identity, draw 1 card, and heal 4 damage from your identity. If you do, resolve the
  // 'Hidden Clause' ability on the main scheme. Otherwise, this card gains surge."
  "x.mephisto-nep.20.when-revealed": whenRevealed(
    chooseOne(
      option(
        "Ready your identity, draw 1 card and heal 4 damage; resolve Hidden Clause",
        ready(yourIdentity),
        draw(1),
        heal(4, yourIdentity),
        HIDDEN_CLAUSE,
      ),
      option("Decline: this card gains surge", surge()),
    ),
  ),
  // [star] Boost: "After this activation, discard cards from the top of the encounter deck until a Bargain attachment is
  // discarded. Reveal that card."
  "x.mephisto-nep.20.boost": boost(
    atEndOfActivation(
      discardEncounterUntil(query("attachment", { trait: BARGAIN }), "found"),
      revealCard(chosen("found"), you),
    ),
  ),

  // Rewrite History. Peril. "Choose: Discard your hand, shuffle your discard pile into your deck, draw up to your hand
  // size, and ready your identity. Search the encounter deck and discard pile for a Bargain attachment. Attach it to your
  // identity. / Mephisto schemes against you. Give him 2 additional boost cards for this activation."
  "x.mephisto-nep.21.when-revealed": whenRevealed(
    chooseOne(
      option(
        "Reset your hand and deck, ready your identity and attach a Bargain attachment",
        discardFromHand(handCountOf()),
        moveCards(zone("discard", you), "deckShuffle"),
        drawUpTo(handSizeOf()),
        ready(yourIdentity),
        chooseCards("found", encounterCards(["deck", "discard"], query("attachment", { trait: BARGAIN })), {
          min: 1,
          max: 1,
        }),
        attachCard(chosen("found"), yourIdentity),
        shuffleEncounterDeck(),
      ),
      option(
        "Mephisto schemes against you with 2 additional boost cards",
        enemyScheme(theVillain, { against: you, extraBoostCards: 2 }),
      ),
    ),
  ),

  // =========================================================================
  // 22-25 Blackheart
  // =========================================================================

  // Blackheart (minion). Toughness. Villainous (data). Action: "Discard a Bargain attachment you control -> heal 3 damage
  // from Blackheart. If no damage was healed this way, give him a tough status card." An encounter attachment on your
  // identity is controlled by no player (RRG "Attachment", p. 8), so a cost that discards "a card you control" could never
  // be paid with it: the pick is the cost (`chooseTargetCost`) and the discard its first effect.
  "x.mephisto-nep.22.action": action(
    { cost: chooseTargetCost(bargainOf(you), "sacrifice") },
    discard(chosen("sacrifice")),
    heal(3, self, { bind: "healed" }),
    ifThen(not(varAtLeast("healed.amount")), giveTough(self)),
  ),
  // [star] Boost: "You may discard a Bargain attachment to cancel this activation. If you do, put Blackheart into play
  // engaged with you."
  // A Boost ability has no triggering event, so "cancel this activation" is `cancelBoostedActivation()`: the attack or
  // scheme Blackheart is a boost card for ends once this ability has resolved, with no damage or threat, its other boost
  // cards discarded unturned, and no "after ... attacks / schemes" responses (RRG 1.8 "Cancel", p. 11). Blackheart has
  // left the boost area by then, so he is not discarded with them.
  "x.mephisto-nep.22.boost": boost(
    ifThen(
      exists(bargainOf(you)),
      chooseOne(
        option(
          "Discard a Bargain attachment: cancel this activation and put Blackheart into play engaged with you",
          chooseTarget("sacrifice", bargainOf(you)),
          discard(chosen("sacrifice")),
          cancelBoostedActivation(),
          putIntoPlay(self, you),
        ),
        option("Do not discard"),
      ),
    ),
  ),

  // Prince's Offer (side scheme; 1.2.6: not unique). Incite 1 (data). When Defeated: "Each player may shuffle 1 Bargain
  // attachment they control into the encounter deck. The player who defeated this scheme chooses to either find and
  // attach the Black-Hearted attachment to their identity or find and reveal Blackheart." "Find and attach" puts
  // Black-Hearted on their identity without its When Revealed (no accept-or-refuse), as Hell Lord's "find and attach".
  "x.mephisto-nep.23.when-defeated": whenDefeated(
    forEachPlayer(
      eachPlayer,
      chooseCards("offered", cards(each(bargainOf(thatPlayer))), { min: 0, max: 1, chooser: thatPlayer }),
      moveCards(cards(chosen("offered")), "encounterDeckShuffle"),
    ),
    chooseOneBy(
      defeatingPlayer,
      option(
        "Find the Black-Hearted attachment and attach it to your identity",
        findCard(BLACK_HEARTED, { attachTo: identityOf(defeatingPlayer) }),
      ),
      option("Find Blackheart and reveal him", findCard(BLACKHEART, "reveal")),
    ),
  ),

  // Black-Hearted (attachment).
  "x.mephisto-nep.24.when-revealed": bargainWhenRevealed(),
  // Forced Interrupt (1.2.6; an optional Interrupt that needed it to be your only Bargain before): "When the villain
  // phase begins, look at the top 3 cards of the encounter deck -> discard any of them and put the rest back in any
  // order. If Blackheart is in play, heal all damage from him." Built as: you order the 3 cards (the ones to discard
  // on top), then choose how many to discard from the top. Any set of discards and any order of the rest can be made
  // this way, and the discards are real discards from the top of the encounter deck (Lilin Army hears them).
  "x.mephisto-nep.24.forced-interrupt": forcedInterrupt(
    on.phaseBeginning("villain"),
    lookAtAndRearrange(encounterCards(["deck"], undefined, 3), { bind: "seen" }),
    chooseNumber("tossed", varOf("seen.count")),
    discardEncounterCards(varOf("tossed.amount")),
    ifThen(exists(BLACKHEART), heal(damageOn(each(BLACKHEART)), each(BLACKHEART))),
  ),
  // Response: "After your turn begins, discard this card -> find Blackheart and reveal him. (If he is already in play, he
  // engages you.) Blackheart activates against you."
  "x.mephisto-nep.24.response": response(
    on.yourTurnBegins(),
    { cost: discardThis },
    findCard(BLACKHEART, "reveal"),
    enemyActivates(each(BLACKHEART), { against: you }),
  ),

  // Sinful Ambitions (1.2.6 wording). Incite 2 (data). When Revealed: "If Blackheart is in play, you may shuffle a
  // Bargain attachment you control into the encounter deck and give Blackheart a tough status card. Otherwise, this card
  // gains surge." Declining, or Blackheart out of play, is surge (RRG 1.8 "Otherwise", p. 31). The two effects are
  // joined by "and" (RRG 1.8 "And", p. 7: resolve as much as possible), so with no Bargain you may still take the "may"
  // and give him the tough status card, and then there is no surge: a change from the old "If you do" text.
  "x.mephisto-nep.25.when-revealed": whenRevealed(
    ifThen(
      exists(BLACKHEART),
      chooseOne(
        option(
          "Shuffle a Bargain attachment into the encounter deck and give Blackheart a tough status card",
          ifThen(exists(bargainOf(you)), [
            chooseTarget("sacrifice", bargainOf(you)),
            moveCards(cards(chosen("sacrifice")), "encounterDeckShuffle"),
          ]),
          giveTough(each(BLACKHEART)),
        ),
        option("Decline: this card gains surge", surge()),
      ),
      surge(),
    ),
  ),

  // Treacherous Heir (attachment, Title, +1 SCH: data). "Attach to Blackheart. Otherwise, this card gains surge."
  // (Goblin Glider, 02033: the reveal attaches it by its `attachesTo`; surge when it could not.)
  "x.mephisto-nep.45.when-revealed": whenRevealed(ifThen(not(isAttached(self)), surge())),
  // "[star] Blackheart's attacks gain piercing." Its host is Blackheart.
  "x.mephisto-nep.45.treacherous-heir-constant": constant(
    attacksGainKeywords(["piercing"], { attacker: { hostOfSelf: true } }),
  ),
  // Forced Interrupt: "When Blackheart activates against you, if you control Black-Hearted, Blackheart attacks the
  // villain instead. Blackheart gets +1 ATK for that attack. At the end of that attack, discard Treacherous Heir and the
  // villain attacks Blackheart." An attack or a scheme alike (RRG 1.8 "Activation", p. 6: either is an activation), the
  // activation replaced (Devil's Pacts' shape). "You" is the player activated against; "control" is "attached to your
  // identity" (README item 9). The villain's attack is an activation of its own and is given a boost card (RRG 1.8
  // "Activation", p. 6; "Attack (Enemy Activation)", p. 8), against the same player.
  "x.mephisto-nep.45.forced-interrupt": forcedInterrupt(
    on.enemyActivating(BLACKHEART),
    ifThen(
      exists(query("attachment", { name: "Black-Hearted", host: identityOf(eventPlayer) })),
      instead(
        enemyAttacksEnemy(each(BLACKHEART), theVillain, { atkBonus: 1 }),
        discard(self),
        enemyAttacksEnemy(theVillain, each(BLACKHEART), { boost: true }),
      ),
    ),
  ),
  // Hero Action: "Choose to either discard a Bargain attachment you control or exhaust your identity -> discard this
  // card." (The Grand Collection 1B, `gmw` 16073b: `eitherCost`.) The Bargain is picked as the cost and discarded as the
  // first effect, as Blackheart's Action (README item 9).
  "x.mephisto-nep.45.hero-action": heroAction(
    { cost: eitherCost(chooseTargetCost(bargainOf(you), "sacrifice"), exhaustYourHero) },
    discard(chosen("sacrifice")),
    discard(self),
  ),

  // =========================================================================
  // 26-30 Corruptive Offers
  // =========================================================================

  // Deathless Persistence. Interrupt: "When a character you control would be defeated, place 1 corrupt counter here ->
  // heal 1 damage from that character instead." (Captain America's Helmet, 03008: `would` + `instead`.)
  "x.mephisto-nep.26.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.26.interrupt": interrupt(
    on.defeated(query("character", { controller: "you" })),
    { would: true, cost: placeCountersCost("corrupt") },
    instead(heal(1, eventTarget)),
  ),
  "x.mephisto-nep.26.response": corruptDiscardResponse(),

  // Famished Power. Interrupt: "When you use a basic power, place 1 corrupt counter here -> combine the values of 2 basic
  // powers of your hero for this use." The power in use takes the value of another basic power added to it
  // (`modifyBasicPower`, an additive modifier); with Shackled Wrath the doubling comes after the sum (RRG "Modifiers",
  // p. 29), as the engine orders them.
  // Author ruling, 2026-11-13 (Neptune): the basic power used plus 1 different basic power of your choice, the values
  // added, for that use only: as built (the option for the power in use is not offered).
  "x.mephisto-nep.27.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.27.interrupt": heroInterrupt(
    on.basicPowerUsing(YOUR_IDENTITY),
    { cost: placeCountersCost("corrupt") },
    chooseOne(
      option("Add your THW", modifyBasicPower(statOf(yourIdentity, "thw")), { when: not(basicPowerIs("thwart")) }),
      option("Add your ATK", modifyBasicPower(statOf(yourIdentity, "atk")), { when: not(basicPowerIs("attack")) }),
      option("Add your DEF", modifyBasicPower(statOf(yourIdentity, "def")), { when: not(basicPowerIs("defense")) }),
    ),
  ),
  "x.mephisto-nep.27.response": corruptDiscardResponse(),

  // Pestilent Nature. Interrupt: "When a card you control leaves play, place 1 corrupt counter here -> shuffle that card
  // into your deck instead."
  "x.mephisto-nep.28.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.28.interrupt": interrupt(
    on.leavesPlay(query(["ally", "upgrade", "support"], { controller: "you" })),
    { cost: placeCountersCost("corrupt") },
    instead(moveCards(cards(eventTarget), "deckShuffle")),
  ),
  "x.mephisto-nep.28.response": corruptDiscardResponse(),

  // Warring Rage. Hero Response: "After you attack and defeat an enemy, place 1 corrupt counter here -> ready your hero,
  // heal 1 damage, and draw 1 card." (Prince of Power, `hercules` 59017, for the attack-and-defeat window.)
  "x.mephisto-nep.29.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.29.hero-response": heroResponse(
    after.attacks(YOUR_IDENTITY, { defeats: true }),
    { cost: placeCountersCost("corrupt") },
    ready(yourIdentity),
    heal(1, yourIdentity),
    draw(1),
  ),
  "x.mephisto-nep.29.response": corruptDiscardResponse(),

  // Soul Gambling. When Revealed: "Each player sets aside the top X[per_hero] cards of their deck, where X is equal to the
  // number of corrupt counters on each Bargain attachment under their control. If no cards were set aside this way, this
  // card gains surge." (Set aside is Damnation under Gateway to Corruption.) No counters on any Bargain attachment is
  // no card set aside, so surge (1.2.6 prints the condition the script already read, README item 17).
  "x.mephisto-nep.30.when-revealed": whenRevealed(
    forEachPlayer(
      eachPlayer,
      moveCards(
        topOfDeck(product(countersOn(each(bargainOf(thatPlayer)), "corrupt"), perHero(1)), thatPlayer),
        "setAside",
      ),
    ),
    ifThen(not(valueAtLeast(countersOn(each(query("attachment", { trait: BARGAIN })), "corrupt"), 1)), surge()),
  ),
  // [star] Boost: "Place 1 corrupt counter on each Bargain attachment you control. If no counters were placed this way,
  // shuffle this card into the encounter deck."
  "x.mephisto-nep.30.boost": boost(
    addCounters("corrupt", 1, each(bargainOf(you)), { bind: "placed" }),
    ifThen(not(varAtLeast("placed.amount")), moveCards(cards(self), "encounterDeckShuffle")),
  ),

  // =========================================================================
  // 31-40 Damned
  // =========================================================================

  // Demon Amalgam. "[star] Demon Amalgam gets +1 hit point for each damned counter on it."
  "x.mephisto-nep.31.demon-amalgam-constant": constant(gets("hp", countersOn(self, "damned"), { self: true })),
  // When Revealed: "Place X damned counters on Demon Amalgam, where X is equal to the number of Mystic minions in the
  // encounter discard pile."
  "x.mephisto-nep.31.when-revealed": whenRevealed(
    selectCards("discarded", encounterCards(["discard"], query("minion", { trait: MYSTIC }))),
    addCounters("damned", refCount(chosen("discarded")), self),
  ),

  // Demon Lieutenant. "[star] Demon Lieutenant's attacks gain overkill."
  "x.mephisto-nep.32.demon-lieutenant-constant": constant(
    attacksGainKeywords(["overkill"], { attacker: { self: true } }),
  ),
  // [star] Boost: "If this activation is an attack, this attack gains overkill and this card gets +1 boost icon for this
  // activation."
  "x.mephisto-nep.32.boost": boost(
    ifThen(activationIs("attack"), [modifyAttack({ keywords: ["overkill"] }), adjustBoostCount(1)]),
  ),

  // Demon Soldier. When Revealed: "Take 1 indirect damage." [star] Boost: "After this activation, put this minion into play
  // engaged with you."
  "x.mephisto-nep.33.when-revealed": whenRevealed(dealIndirectDamage(you, 1)),
  "x.mephisto-nep.33.boost": boost(atEndOfActivation(putIntoPlay(self, you))),

  // Dweller Demon. When Revealed: "Place X threat on a scheme, where X is equal to the number of other Mystic minions in
  // play." [star] Forced Response: "After Dweller Demon attacks you, if there are no other minions engaged with you,
  // deal yourself 1 facedown encounter card."
  "x.mephisto-nep.34.when-revealed": whenRevealed(
    chooseTarget("scheme", query("scheme")),
    placeThreat(countOf(query("minion", { trait: MYSTIC, excluding: self })), chosen("scheme")),
  ),
  "x.mephisto-nep.34.forced-response": forcedResponse(
    on.enemyAttacks("self", { againstYou: true }),
    ifThen(not(exists(query("minion", { engagedWith: "you", excluding: self }))), dealEncounterCard(you)),
  ),

  // Harmony Demon. [star] Forced Response: "After Harmony Demon activates, heal 1 damage from each other Mystic minion in
  // play." [star] Boost: "If this activation is a scheme, give the activating enemy a tough status card and this card gets
  // +1 boost icon for this activation."
  "x.mephisto-nep.35.forced-response": forcedResponse(
    on.enemyActivates("self"),
    heal(1, each(query("minion", { trait: MYSTIC, excluding: self }))),
  ),
  "x.mephisto-nep.35.boost": boost(ifThen(activationIs("scheme"), [giveTough(activatingEnemy), adjustBoostCount(1)])),

  // Human Demon. When Revealed: "Place 1 threat on the main scheme." [star] Boost: "Put Human Demon into play against you."
  "x.mephisto-nep.36.when-revealed": whenRevealed(placeThreat(1, theMainScheme)),
  "x.mephisto-nep.36.boost": boost(putIntoPlay(self, you)),

  // Demonized (attachment). "Treat attached ally as a Mystic minion with a blank text box. Attached minion's SCH is equal to
  // its printed THW, and it does not take consequential damage. It gains the toughness keyword and 1 acceleration icon."
  // (Fallen Warrior, `mts` 21153: `treatAttachedAllyAsMinion`.)
  "x.mephisto-nep.37.demonized-constant": constant(
    treatAttachedAllyAsMinion([MYSTIC], { schFromThw: "printed" }),
    gainsKeyword({ name: "toughness" }, { hostOfSelf: true }),
    gainsIcon("acceleration", { hostOfSelf: true }),
  ),
  // When Revealed: "Discard cards from the top of your deck until you discard an ally. Put that ally into play engaged with
  // you with Demonized attached to it." With no ally the card is left unattached and discarded by its reveal.
  "x.mephisto-nep.37.when-revealed": whenRevealed(
    discardDeckUntil(query("ally"), "found"),
    putIntoPlay(chosen("found"), you),
    attachCard(self, chosen("found")),
    engage(chosen("found"), you),
  ),

  // Dark Lord's Tactics. "Each Mystic minion gains guard and patrol."
  "x.mephisto-nep.38.dark-lords-tactics-constant": constant(
    gainsKeyword({ name: "guard" }, query("minion", { trait: MYSTIC })),
    gainsKeyword({ name: "patrol" }, query("minion", { trait: MYSTIC })),
  ),

  // Hell's Legions. Assault (data). "Each Mystic minion gains toughness." [star] Boost: "Reveal this card."
  "x.mephisto-nep.39.hells-legions-constant": constant(
    gainsKeyword({ name: "toughness" }, query("minion", { trait: MYSTIC })),
  ),
  "x.mephisto-nep.39.boost": boost(revealCard(self, you)),

  // Condemned Soul Portal (environment). When Revealed: "Discard a non-Elite minion in play. If no minion was discarded
  // this way, this card gains surge." (1.2.6 wording; no non-Elite minion in play is the only way none is discarded.)
  "x.mephisto-nep.40.when-revealed": whenRevealed(
    ifThen(
      exists(query("minion", { withoutTrait: ELITE })),
      [chooseTarget("minion", query("minion", { withoutTrait: ELITE })), discard(chosen("minion"))],
      surge(),
    ),
  ),
  // Forced Response: "After a printed non-Elite Mystic minion is defeated, shuffle that minion into the encounter deck." A
  // facedown player card or an ally treated as a minion is no printed minion: only an encounter card faceup.
  "x.mephisto-nep.40.forced-response": forcedResponse(
    on.defeated(query("minion", { trait: MYSTIC, withoutTrait: ELITE, controller: "encounter", facedown: false })),
    moveCards(cards(eventTarget), "encounterDeckShuffle"),
  ),
  // Hero Action: "If there are no Mystic minions in play, spend 2 resources of any type -> discard this card."
  "x.mephisto-nep.40.hero-action": heroAction(
    { while: not(exists(query("minion", { trait: MYSTIC }))), cost: spend(2) },
    discard(self),
  ),

  // =========================================================================
  // 41-46 Mother of Demons (1.2.6: Lilith's army is facedown Lilin minions from the encounter discard pile)
  // =========================================================================

  // Lilith (minion). Villainous (data; 1.2.6 drops steady). "Lilith cannot be defeated while a Lilin character is in
  // play." (Proxima Midnight, `mts` 21092: `cannotBeDefeated` with `while`.) A Lilin character is a facedown Lilin minion
  // or an identity with Lilin Remaking (the price of the deal, as the issue's submitter reads it).
  "x.mephisto-nep.41.lilith-constant": constant(
    rule({ kind: "cannotBeDefeated", target: { self: true }, while: exists(query("character", { trait: LILIN })) }),
  ),
  // [star] Forced Interrupt: "When Lilith would activate against you, if Lilin Army is in play, cancel that activation
  // and put the top card of the encounter discard pile into play facedown, engaged with you as a Lilin minion instead."
  // (Devil's Pacts' shape: a forced interrupt to `enemyActivating` with a replacement; "you" is the player activated
  // against.)
  "x.mephisto-nep.41.forced-interrupt": forcedInterrupt(
    on.enemyActivating("self"),
    ifThen(
      exists(LILIN_ARMY),
      instead(putIntoPlayFacedown(eventPlayer, AS_LILIN, 1, { from: "encounterDiscard" })),
    ),
  ),

  // Call of the Demoness (side scheme, 3 threat, hazard: data). When Revealed: "Find Lilith and reveal her. (If she is
  // already in play, she engages you.) Find Lilin Army and put it into play. (Shuffle.) Lilith activates against you."
  // With Lilin Army in play, her activation is replaced by her own Forced Interrupt: a Lilin minion engages you.
  "x.mephisto-nep.42.when-revealed": whenRevealed(
    findCard(LILITH, "reveal"),
    findCard(LILIN_ARMY, "play"),
    enemyActivates(each(LILITH), { against: you }),
  ),

  // Lilin Army (environment). "Each facedown Lilin minion engaged with a player has a base SCH of 1, a base ATK of 1, and
  // a base hit points of 1." (Ultron's facedown Drones: `gets(..., { setBase: true })`.)
  "x.mephisto-nep.46.lilin-army-constant": constant(
    gets("sch", 1, FACEDOWN_LILIN_ENGAGED, { setBase: true }),
    gets("atk", 1, FACEDOWN_LILIN_ENGAGED, { setBase: true }),
    gets("hp", 1, FACEDOWN_LILIN_ENGAGED, { setBase: true }),
  ),
  // Forced Interrupt: "When a card is discarded from the top of the encounter deck, put that card into play facedown,
  // engaged with you as a Lilin minion. (Limit once per player per round.)" Printed "Interrupt" in Neptune's file, a
  // Forced Interrupt on bluefireF5ran's image and here (the owner's call until the author answers, #1552). It replaces
  // the discard: the card goes from the top of the encounter deck into play and is never discarded (RRG 1.8
  // "Replacement Effect", p. 37), so a "discard until a Bargain attachment is discarded" that it takes keeps searching
  // for the next one (#1552, reading A). "You" is the player resolving the effect that discards it, else the first
  // player (RRG 1.8 "First Player", p. 19; "You, Your", p. 49), and the limit is theirs. A used boost card is discarded
  // from the enemy, not from the deck (RRG 1.8 "Boost", p. 11), and a cost is not interrupted (RRG 1.8 "Cost", p. 13).
  "x.mephisto-nep.46.forced-interrupt": forcedInterrupt(
    on.wouldBeDiscardedFromEncounterDeck(),
    { limit: { count: 1, period: "round", per: "eventPlayer" } },
    instead(putIntoPlayFacedown(you, AS_LILIN, 1, { cards: cards(eventTarget) })),
  ),
  // Forced Response: "After a facedown Lilin minion is defeated, place that card at the bottom of the encounter discard
  // pile." A defeated facedown encounter card goes to the encounter discard pile; this moves it to the bottom, so the
  // next Lilin is another card.
  "x.mephisto-nep.46.forced-response": forcedResponse(
    on.defeated(query("minion", { trait: LILIN, facedown: true })),
    moveCards(cards(eventTarget), "encounterDiscardBottom"),
  ),

  // Lilin Remaking (attachment). "Treat your identity's printed text box as blank (except for Traits). You gain the Mystic
  // and Lilin trait, retaliate 2, and villainous." (1.2.6 drops "You cannot attack Lilith and she cannot activate against
  // you" and adds Lilin.)
  // Author ruling, 2026-11-13 (Neptune): "villainous" on your identity is an intended buff, as built.
  "x.mephisto-nep.43.when-revealed": bargainWhenRevealed(),
  "x.mephisto-nep.43.lilin-remaking-constant": constant(
    blanksTextBox(query("identity", { hostOfSelf: true })),
    gainsTrait(MYSTIC, { hostOfSelf: true }),
    gainsTrait(LILIN, { hostOfSelf: true }),
    gainsKeywordX("retaliate", 2, { hostOfSelf: true }),
    gainsKeyword({ name: "villainous" }, { hostOfSelf: true }),
  ),
  // Response: "After your turn begins, discard this card -> find Lilith and reveal her. (If she is already in play, she
  // engages you.) Lilith activates against you."
  "x.mephisto-nep.43.response": response(
    on.yourTurnBegins(),
    { cost: discardThis },
    findCard(LILITH, "reveal"),
    enemyActivates(each(LILITH), { against: you }),
  ),

  // Spawn Magic (1.2.6: no Boost). When Revealed: "If Lilin Army is in play, put the top 2 cards of the encounter discard
  // pile into play facedown, engaged with you as Lilin minions. Otherwise, deal yourself 1 facedown encounter card."
  "x.mephisto-nep.44.when-revealed": whenRevealed(
    ifThen(
      exists(LILIN_ARMY),
      putIntoPlayFacedown(you, AS_LILIN, 2, { from: "encounterDiscard" }),
      dealEncounterCard(you),
    ),
  ),
});
