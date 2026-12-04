/**
 * Invisible Woman (by DesignHacker; Hitch template): every ability of the pack, each modeled on the base-game card named
 * in its comment. The pack's printed text is the authority, then the RRG (v1.8) and FFG rulings for what the text does
 * not override. Our rules review is the handoff's `_handoff/RULINGS_REVIEW.md` (W1-W6, cited below).
 *
 * Ability ids are `<card code>.<slug>`.
 *
 * Two hero forms (W2): the identity is three-sided like Ant-Man (12001a/b/c): `01a` Invisible hero form (trait
 * Invisible), `01b` Sue Storm (alter-ego), `01c` Psionic hero form (trait Psionic), as `additionalHeroForms`. "If you are
 * in Invisible/Psionic hero form" reads the identity's current traits (`youHaveTrait`), as Ant-Man's kit does. "Play
 * only if you are in [X] hero form" is card data (`playRestrictions`), as Giant Stomp (12003).
 *
 * Two abilities wait for an engine primitive and are left unscripted (game repo issues, tracked on
 * quincarter/marvel-champions-mods#82):
 *   1. Forceful (10), "Discard any number of tough status cards from characters you control → deal 3 damage to the
 *      villain for each": a cost that discards a chosen number of status cards (#1172).
 *   2. Spectral Shift (12), "Change your form. Then, if you changed to: Invisible hero form, draw 2 cards; Psionic hero
 *      form, draw 1 card": the draw depends on a change that happened, and Emotional Masterplan (14) can stop it; reading
 *      the form afterwards would still draw when no change happened. Needs a bind on `changeForm` (#1173).
 */
import {
  action,
  after,
  atEndOfActivation,
  blankTextBoxUntil,
  eachPlayer,
  eventSource,
  playersWhere,
  rule,
  selectCards,
  thatPlayer,
  alterEgoAction,
  anAttackableEnemy,
  attack,
  attacksGainKeywords,
  boost,
  cards,
  changeForm,
  changeToOtherHeroForm,
  chooseOne,
  chooseTarget,
  chosen,
  confuse,
  constant,
  dealDamage,
  dealIndirectDamage,
  definePackAbilities,
  discardEncounterCards,
  discardFromHand,
  discardFromHandCost,
  discardThis,
  draw,
  each,
  encounterCards,
  exhaust,
  exhaustThis,
  exists,
  forcedResponse,
  gainsTrait,
  gainTraitUntil,
  generatesAmount,
  gets,
  giveTough,
  handCountOf,
  heroAction,
  heroResponse,
  ifElse,
  ifThen,
  inForm,
  inPlay,
  interrupt,
  lookAt,
  modifyStat,
  moveCards,
  not,
  on,
  oncePerRound,
  option,
  payingFor,
  placeThreat,
  query,
  ready,
  removeThreat,
  repeatTimes,
  resource,
  response,
  revealCard,
  self,
  spend,
  starIconsOn,
  statOf,
  stun,
  surge,
  theMainScheme,
  valueAtLeast,
  varOf,
  when,
  whenRevealed,
  you,
  YOUR_HERO,
  youHaveTrait,
  yourIdentity,
  zone,
} from "@mc/mod-sdk";

// The content package's `trait()` is not part of the SDK; a trait is its upper-cased name (night-thrasher-dh).
type Trait = NonNullable<Parameters<typeof gainTraitUntil>[0]>;
const trait = (name: string): Trait => name.toUpperCase() as Trait;
const INVISIBLE = trait("Invisible");
const PSIONIC = trait("Psionic");
const AERIAL = trait("Aerial");
const TECH = trait("Tech");

/** The Psycho-Man nemesis set: "Invisible Woman Nemesis cards". */
const NEMESIS_SET = "invisible-woman-dh-nemesis";

/** "If you cannot, this card gains surge" (Goblin Glider, 02033): the engine's `isAttached`, no SDK wrapper yet. */
type Predicate = Parameters<typeof ifThen>[0];
const isAttached = (of: typeof self): Predicate => ({ kind: "isAttached", of }) as Predicate;
const attachOrSurge = () => whenRevealed(ifThen(not(isAttached(self)), surge()));

export default definePackAbilities({
  // =========================================================================
  // 01a Invisible Woman (Invisible hero) / 01b Sue Storm / 01c Invisible Woman (Psionic hero)
  // =========================================================================

  // Boo!: "Forced Response: After you attack an enemy, change to your other hero form." Jarnbjorn (06019) for "after
  // your hero attacks an enemy"; Resize (12005) for the hero-to-hero change, which is a card ability and so does not use
  // her one voluntary form change (W2; Ant-Man insert).
  "x.invisible-woman-dh.01a.boo": forcedResponse(
    after.attacks(YOUR_HERO, { target: query("enemy") }),
    changeToOtherHeroForm(),
  ),

  // Great Minds: "Resource: Exhaust Sue Storm → generate a [mental] resource ([mental] [mental] resources instead if
  // Reed Richards is in play). If you paid for a Tech card using resources from this ability, ready Sue Storm. (Limit
  // once per round.)" Scientist (01001b) for the limit; the amount as Hulkling's (`ifElse` in `generatesAmount`); the
  // Mister Fantastic ally in her deck is Reed Richards (W1, as Pietro/Wanda Maximoff 14001b/14002).
  "x.invisible-woman-dh.01b.great-minds": resource(
    generatesAmount("mental", ifElse(inPlay("Reed Richards"), 2, 1)),
    { cost: exhaustThis, limit: oncePerRound },
    ifThen(payingFor(query([], { trait: TECH })), ready(yourIdentity)),
  ),

  // Invisible Barrier: "Interrupt: When an enemy with 2 ATK or more initiates an attack against you, deal 1 damage to
  // that enemy." Nova (05012): the attacking enemy is the event's source.
  "x.invisible-woman-dh.01c.invisible-barrier": interrupt(
    when.enemyAttacks(query("enemy"), { againstYou: true }),
    { while: valueAtLeast(statOf(eventSource, "atk"), 2) },
    dealDamage(1, eventSource),
  ),

  // =========================================================================
  // 02 Mister Fantastic (ally)
  // =========================================================================

  // "Response: After Mister Fantastic enters play, remove 1 threat from each scheme or add the top card of your discard
  // pile to your hand." Quasar (21047) for the threat; Domino (next_evol) for the top of the discard pile.
  "x.invisible-woman-dh.02.mister-fantastic-response": response(
    on.entersPlay("self"),
    chooseOne(
      option("Remove 1 threat from each scheme", removeThreat(1, each(query("scheme")))),
      option(
        "Add the top card of your discard pile to your hand",
        { when: valueAtLeast(handCountOf(you), 0) },
        moveCards(zone("discard", you, { top: 1 }), "hand"),
      ),
    ),
  ),

  // =========================================================================
  // 03 Central City Estate (support)
  // =========================================================================

  // "You get +1 REC." (Avengers Mansion-style stat line on your identity.)
  "x.invisible-woman-dh.03.central-city-estate-constant": constant(gets("rec", 1, { controller: "you", categories: ["identity"] })),
  // "Alter-Ego Action: Exhaust Central City Estate → ready Sue Storm."
  "x.invisible-woman-dh.03.central-city-estate-action": alterEgoAction({ cost: exhaustThis }, ready(yourIdentity)),

  // =========================================================================
  // 04 Unstable Uniform (upgrade)
  // =========================================================================

  // "Invisible Woman gets +1 DEF." (Armored Vest, 01064.)
  "x.invisible-woman-dh.04.unstable-uniform-constant": constant(gets("def", 1, YOUR_HERO)),
  // "Hero Response: After you change to Invisible hero form, you get +1 THW until the end of this turn." / "... Psionic
  // hero form, ... +1 ATK ...". Giant Strength (12009): the new form is the trigger's `while`.
  "x.invisible-woman-dh.04.unstable-uniform-response": heroResponse(
    on.youChangeForm(),
    { while: youHaveTrait(INVISIBLE) },
    modifyStat("thw", 1, yourIdentity, "endOfTurn"),
  ),
  "x.invisible-woman-dh.04.unstable-uniform-response-2": heroResponse(
    on.youChangeForm(),
    { while: youHaveTrait(PSIONIC) },
    modifyStat("atk", 1, yourIdentity, "endOfTurn"),
  ),

  // =========================================================================
  // 05 Flying Disk (upgrade)
  // =========================================================================

  // "If you are in Psionic hero form, you gain the Aerial trait and your attacks gain ranged." Cosmic Flight (01017)
  // and Fukiya Ninja (65031), each under the form condition.
  "x.invisible-woman-dh.05.flying-disk-constant": constant(
    gainsTrait(AERIAL, YOUR_HERO, { while: youHaveTrait(PSIONIC) }),
    attacksGainKeywords(["ranged"], { attacker: YOUR_HERO, while: youHaveTrait(PSIONIC) }),
  ),
  // "Hero Action: Discard Flying Disk → deal 4 damage to an enemy." Not an attack (no label).
  "x.invisible-woman-dh.05.flying-disk-action": heroAction(
    { cost: discardThis },
    chooseTarget("enemy", query("enemy")),
    dealDamage(4, chosen("enemy")),
  ),

  // =========================================================================
  // 06 Vanishing Act (upgrade)
  // =========================================================================

  // "Hero Action: If you are in Invisible hero form, exhaust Vanishing Act and spend [mental] [energy] resources →
  // confuse an enemy." Wrist Gauntlets (12010): the form check before the cost.
  "x.invisible-woman-dh.06.vanishing-act-action": heroAction(
    { cost: [exhaustThis, spend({ mental: 1, energy: 1 })], while: youHaveTrait(INVISIBLE) },
    chooseTarget("enemy", query("enemy")),
    confuse(chosen("enemy")),
  ),

  // =========================================================================
  // 07 Force Shields (upgrade)
  // =========================================================================

  // "Hero Action: If you are in Psionic hero form, exhaust Force Shields and discard X cards with a printed [physical]
  // resource → give X friendly characters a tough status card." X is the number discarded (at least 1, or the action
  // does nothing); the characters are different ones (RRG 1.8 "Target", p. 44). Shield Toss (03006): the cost binds X.
  "x.invisible-woman-dh.07.force-shields-action": heroAction(
    {
      cost: [exhaustThis, discardFromHandCost(1, undefined, "shields", query([], { printedResource: "physical" }))],
      while: youHaveTrait(PSIONIC),
    },
    chooseTarget("friends", query("character", { controller: "you" }), { count: varOf("shields") }),
    giveTough(chosen("friends")),
  ),

  // =========================================================================
  // 08 Incognito (event; play only in Invisible hero form: data)
  // =========================================================================

  // "Hero Action: Look at the top 4 cards of the encounter deck. For each star icon looked at this way, draw 1 card."
  // The ★ of a boost ability (W4, the author 2026-11-25), `starIconsOn`; nothing moves (RRG 1.8 "Look", p. 27).
  "x.invisible-woman-dh.08.incognito-action": heroAction(
    lookAt(encounterCards(["deck"], undefined, 4), { bind: "seen" }),
    draw(starIconsOn(chosen("seen"))),
  ),

  // =========================================================================
  // 09 Infiltrate (event; play only in Invisible hero form: data)
  // =========================================================================

  // "Hero Action (thwart): Remove up to 4 threat from a scheme or remove up to 2 threat from each scheme." Hive Mind
  // (12004) for the thwart event.
  "x.invisible-woman-dh.09.infiltrate-action": heroAction(
    { label: "thwart" },
    chooseOne(
      option(
        "Remove up to 4 threat from a scheme",
        chooseTarget("scheme", query("scheme")),
        removeThreat(4, chosen("scheme")),
      ),
      option("Remove up to 2 threat from each scheme", removeThreat(2, each(query("scheme")))),
    ),
  ),

  // 10 Forceful: unscripted, waits for a status-card cost (#1172).

  // =========================================================================
  // 11 Psionic Fields (event; play only in Psionic hero form: data)
  // =========================================================================

  // "Hero Action (attack): Choose 2 of the following (you may choose the same option twice): Deal 4 damage to an enemy.
  // / Stun an enemy." The choice made twice (`repeatTimes`), each its own resolution.
  "x.invisible-woman-dh.11.psionic-fields-action": heroAction(
    { label: "attack" },
    repeatTimes(
      2,
      chooseOne(
        option("Deal 4 damage to an enemy", anAttackableEnemy("enemy"), attack(4, chosen("enemy"))),
        option("Stun an enemy", chooseTarget("stunned", query("enemy")), stun(chosen("stunned"))),
      ),
    ),
  ),

  // 12 Spectral Shift: unscripted, waits for a bind on `changeForm` (#1173).

  // =========================================================================
  // 13 Psycho-Man (minion, nemesis)
  // =========================================================================

  // "Forced Response: After Psycho-Man activates, discard 4 cards from the encounter deck. If any Invisible Woman
  // Nemesis cards were discarded this way, reveal them instead." Bo Staff Ninja (65030): discard, then reveal the
  // matching cards discarded this way. His stats come from the attachments (W6).
  "x.invisible-woman-dh.13.psycho-man-forced-response": forcedResponse(
    after.enemyActivates("self"),
    discardEncounterCards(4, { bind: "milled" }),
    selectCards("nemesis", cards(chosen("milled"), query([], { inEncounterSet: NEMESIS_SET }))),
    revealCard(chosen("nemesis")),
  ),

  // =========================================================================
  // 14 Emotional Masterplan (side scheme, nemesis)
  // =========================================================================

  // "Heroes cannot change form." All Tied Up (02048)'s `cannotChangeForm`, for each player in hero form: a player in
  // alter-ego form may still flip to hero form, and is then locked (rules expert, 2026-12-04: RRG 1.8 "Identity",
  // p. 24, a "hero" is an identity with its hero side faceup, as Shocker's "each hero"). The players are read live
  // (`playersWhere`, X-Mansion 32049).
  "x.invisible-woman-dh.14.emotional-masterplan-constant": constant(
    rule({ kind: "cannotChangeForm", player: playersWhere(inForm("hero", thatPlayer), eachPlayer) }),
  ),
  // "Action: Discard 2 cards from your hand → treat the printed text box of this card as if it were blank until the end
  // of your turn." `blankTextBoxUntil` (Pestilence, 45083): blank for every player, the card names none (rules expert,
  // 2026-12-04; FFG ruling Aug 2023 on Technovirus Purge).
  "x.invisible-woman-dh.14.emotional-masterplan-action": action(
    { cost: discardFromHandCost(2) },
    blankTextBoxUntil(self, "endOfTurn"),
  ),

  // =========================================================================
  // 15 Microversal Maneuvers / 16 Titanic Terror (attachments, nemesis)
  // =========================================================================

  // "Attach to Psycho-Man (data). If you cannot, this card gains surge." Goblin Glider (02033).
  "x.invisible-woman-dh.15.microversal-maneuvers-constant": attachOrSurge(),
  // "Forced Response: After Psycho-Man schemes against you, take 1 indirect damage." Wrecker (twc) for the host's
  // scheme.
  "x.invisible-woman-dh.15.microversal-maneuvers-forced-response": forcedResponse(
    after.enemySchemes("host"),
    dealIndirectDamage(you, 1),
  ),
  // "[star] Boost: Reveal this card." (Ninja Swarm 65035.)
  "x.invisible-woman-dh.15.boost": boost(atEndOfActivation(revealCard(self))),

  "x.invisible-woman-dh.16.titanic-terror-constant": attachOrSurge(),
  // "Forced Response: After Psycho-Man attacks, place 1 threat on the main scheme."
  "x.invisible-woman-dh.16.titanic-terror-forced-response": forcedResponse(
    after.enemyAttacks("host"),
    placeThreat(1, theMainScheme),
  ),
  "x.invisible-woman-dh.16.boost": boost(atEndOfActivation(revealCard(self))),

  // =========================================================================
  // 17 End Of The Line (treachery, nemesis)
  // =========================================================================

  // "When Revealed: Discard the top 8 cards from the encounter deck. If Microversal Maneuvers or Titanic Terror are
  // discarded this way, reveal them." Bo Staff Ninja (65030).
  "x.invisible-woman-dh.17.when-revealed": whenRevealed(
    discardEncounterCards(8, { bind: "milled" }),
    selectCards("tiny", cards(chosen("milled"), query([], { name: "Microversal Maneuvers" }))),
    revealCard(chosen("tiny")),
    selectCards("giant", cards(chosen("milled"), query([], { name: "Titanic Terror" }))),
    revealCard(chosen("giant")),
  ),

  // =========================================================================
  // 18b Family Time (obligation)
  // =========================================================================

  // "Give to the Sue Storm player. You may flip to alter-ego form. Choose: • Exhaust Sue Storm → remove Family Time from
  // the game. • Discard a card from your hand → discard this obligation." The base game's obligation shape (core
  // `obligation`), with the second option's discard as its cost (only with a card in hand).
  "x.invisible-woman-dh.18b.obligation": whenRevealed(
    chooseOne(
      option("Flip to alter-ego form", { when: inForm("hero") }, changeForm(you, "alterEgo")),
      option("Stay in hero form", { when: inForm("hero") }),
    ),
    chooseOne(
      option(
        "Exhaust Sue Storm → remove Family Time from the game",
        { when: exists(query("alterEgo", { controller: "you", exhausted: false })) },
        exhaust(yourIdentity),
        moveCards(cards(self), "removedFromGame"),
      ),
      option(
        "Discard a card from your hand → discard this obligation",
        { when: valueAtLeast(handCountOf(you), 1) },
        discardFromHand(1, you),
        moveCards(cards(self), "discard"),
      ),
    ),
  ),
});
