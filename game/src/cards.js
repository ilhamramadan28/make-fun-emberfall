// The card pool: every card the Ashen Spire can deal you, with its upgraded form.
export const CARDS = {
  ember_strike: { name: "Ember Strike", cost: 1, type: "attack", art: "🗡️", text: "Deal 6 damage.", dmg: 6, up: { dmg: 9, text: "Deal 9 damage." } },
  ash_guard:    { name: "Ash Guard", cost: 1, type: "skill", art: "🛡️", text: "Gain 5 Block.", block: 5, up: { block: 8, text: "Gain 8 Block." } },
  cinder_bolt:  { name: "Cinder Bolt", cost: 1, type: "attack", art: "🔥", text: "Deal 4 damage. Apply 2 Burn.", dmg: 4, burn: 2, up: { dmg: 6, burn: 3, text: "Deal 6 damage. Apply 3 Burn." } },
  twin_fangs:   { name: "Twin Fangs", cost: 1, type: "attack", art: "🐺", text: "Deal 4 damage twice.", dmg: 4, hits: 2, up: { dmg: 5, text: "Deal 5 damage twice." } },
  heavy_maul:   { name: "Heavy Maul", cost: 2, type: "attack", art: "🔨", text: "Deal 14 damage.", dmg: 14, up: { dmg: 19, text: "Deal 19 damage." } },
  stone_skin:   { name: "Stone Skin", cost: 2, type: "skill", art: "🪨", text: "Gain 12 Block.", block: 12, up: { block: 16, text: "Gain 16 Block." } },
  quickstep:    { name: "Quickstep", cost: 0, type: "skill", art: "💨", text: "Draw 1 card.", draw: 1, up: { draw: 2, text: "Draw 2 cards." } },
  second_wind:  { name: "Second Wind", cost: 1, type: "skill", art: "🌬️", text: "Gain 1 Energy. Draw 1 card.", energy: 1, draw: 1, up: { energy: 2, text: "Gain 2 Energy. Draw 1 card." } },
  expose:       { name: "Expose", cost: 1, type: "skill", art: "🎯", text: "Apply 2 Vulnerable.", vuln: 2, up: { vuln: 3, text: "Apply 3 Vulnerable." } },
  sap_strength: { name: "Sap Strength", cost: 1, type: "skill", art: "🌿", text: "Apply 2 Weak.", weak: 2, up: { weak: 3, text: "Apply 3 Weak." } },
  whirlwind:    { name: "Whirlwind", cost: 2, type: "attack", art: "🌀", text: "Deal 7 damage to ALL enemies.", dmg: 7, all: true, up: { dmg: 10, text: "Deal 10 damage to ALL enemies." } },
  iron_wall:    { name: "Iron Wall", cost: 1, type: "skill", art: "🧱", text: "Gain 7 Block. Exhaust.", block: 7, exhaust: true, up: { block: 11, text: "Gain 11 Block. Exhaust." } },
  blood_pact:   { name: "Blood Pact", cost: 0, type: "skill", art: "🩸", text: "Lose 3 HP. Gain 2 Energy.", selfhp: 3, energy: 2, up: { energy: 3, text: "Lose 3 HP. Gain 3 Energy." } },
  execution:    { name: "Execution", cost: 2, type: "attack", art: "🪓", text: "Deal 10 damage. Double vs Vulnerable.", dmg: 10, execute: true, up: { dmg: 14, text: "Deal 14 damage. Double vs Vulnerable." } },
  flame_dance:  { name: "Flame Dance", cost: 1, type: "attack", art: "💃", text: "Deal 3 damage 3 times.", dmg: 3, hits: 3, up: { dmg: 4, text: "Deal 4 damage 3 times." } },
  ember_heart:  { name: "Ember Heart", cost: 1, type: "power", art: "❤️‍🔥", text: "Power: +1 Strength.", strength: 1, up: { strength: 2, text: "Power: +2 Strength." } },
  thorn_mail:   { name: "Thorn Mail", cost: 1, type: "power", art: "🌵", text: "Power: attackers take 3.", thorns: 3, up: { thorns: 5, text: "Power: attackers take 5." } },
  battle_trance:{ name: "Battle Trance", cost: 1, type: "skill", art: "🧘", text: "Draw 3 cards. Exhaust.", draw: 3, exhaust: true, up: { draw: 4, text: "Draw 4 cards. Exhaust." } },
  shatter:      { name: "Shatter", cost: 1, type: "attack", art: "💥", text: "Deal 5 damage. Apply 1 Vulnerable.", dmg: 5, vuln: 1, up: { dmg: 8, vuln: 2, text: "Deal 8 damage. Apply 2 Vulnerable." } },
  mend:         { name: "Mend", cost: 1, type: "skill", art: "✨", text: "Heal 4 HP. Exhaust.", heal: 4, exhaust: true, up: { heal: 7, text: "Heal 7 HP. Exhaust." } },
  inferno:      { name: "Inferno", cost: 3, type: "attack", art: "🌋", text: "Deal 16 damage to ALL. Apply 2 Burn to ALL.", dmg: 16, all: true, burn: 2, up: { dmg: 22, burn: 3, text: "Deal 22 damage to ALL. Apply 3 Burn to ALL." } },
  focus:        { name: "Focus", cost: 0, type: "skill", art: "🔮", text: "Next attack deals +6. Exhaust.", focus: 6, exhaust: true, up: { focus: 10, text: "Next attack deals +10. Exhaust." } },
  shield_bash:  { name: "Shield Bash", cost: 1, type: "attack", art: "⚔️", text: "Deal damage equal to your Block.", shieldbash: true, up: { bonus: 4, text: "Deal damage equal to your Block +4." } },
  venom_dart:   { name: "Venom Dart", cost: 0, type: "attack", art: "🎐", text: "Deal 2 damage. Apply 3 Poison.", dmg: 2, poison: 3, up: { poison: 5, text: "Deal 2 damage. Apply 5 Poison." } },
};
export const REWARD_POOL = Object.keys(CARDS).filter((id) => id !== "ember_strike" && id !== "ash_guard");
export function starterDeck() {
  return [
    ...Array(5).fill("ember_strike"),
    ...Array(4).fill("ash_guard"),
    "cinder_bolt",
  ].map((id) => ({ id, up: false }));
}
export function cardDef(card) {
  const base = CARDS[card.id];
  return card.up ? { ...base, ...base.up, name: base.name + "+" } : base;
}
