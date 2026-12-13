// Bestiary of the Ashen Spire: each foe telegraphs its intent, so every turn is a plan.
export const ENEMIES = {
  soot_imp:    { name: "Soot Imp", art: "👺", hp: [24, 30], moves: [{ kind: "attack", dmg: 6 }, { kind: "attack", dmg: 8 }, { kind: "debuff", weak: 1, label: "Weakens you" }] },
  ash_hound:   { name: "Ash Hound", art: "🐺", hp: [30, 38], moves: [{ kind: "attack", dmg: 7 }, { kind: "attack", dmg: 5, hits: 2 }, { kind: "buff", str: 2, label: "Howls +2 Str" }] },
  cinder_witch:{ name: "Cinder Witch", art: "🧛‍♀️", hp: [36, 44], moves: [{ kind: "attack", dmg: 9 }, { kind: "debuff", vuln: 2, label: "Curses: Vulnerable" }, { kind: "attack", dmg: 12 }] },
  stone_golem: { name: "Stone Golem", art: "🗿", hp: [52, 62], moves: [{ kind: "attack", dmg: 11 }, { kind: "buff", block: 10, label: "Hardens +10 Block" }, { kind: "attack", dmg: 16 }] },
  ember_bat:   { name: "Ember Bat", art: "🦇", hp: [20, 26], moves: [{ kind: "attack", dmg: 5, hits: 2 }, { kind: "attack", dmg: 9 }] },
  grave_knight:{ name: "Grave Knight", art: "💀", hp: [58, 68], moves: [{ kind: "attack", dmg: 13 }, { kind: "buff", str: 3, label: "Rises +3 Str" }, { kind: "attack", dmg: 8, hits: 2 }] },
  magma_slug:  { name: "Magma Slug", art: "🐌", hp: [44, 54], moves: [{ kind: "attack", dmg: 8 }, { kind: "debuff", weak: 2, label: "Slimes: Weak" }, { kind: "attack", dmg: 14 }] },
  spire_warden:{ name: "THE SPIRE WARDEN", art: "👹", hp: [150, 150], boss: true,
    moves: [{ kind: "attack", dmg: 14 }, { kind: "attack", dmg: 7, hits: 3 }, { kind: "buff", str: 3, label: "Stokes the flame +3 Str" }, { kind: "attack", dmg: 22 }, { kind: "debuff", vuln: 2, weak: 1, label: "Ashen curse" }] },
};
export const ELITE = ["grave_knight", "stone_golem"];
export function encounterFor(floor, kind, rng) {
  if (kind === "boss") return ["spire_warden"];
  if (kind === "elite") return [ELITE[Math.floor(rng() * ELITE.length)]];
  const early = ["soot_imp", "ember_bat", "ash_hound"];
  const late = ["ash_hound", "cinder_witch", "magma_slug", "soot_imp", "ember_bat"];
  const pool = floor <= 3 ? early : late;
  const count = floor <= 1 ? 1 : rng() < 0.55 ? 2 : 1;
  return Array.from({ length: count }, () => pool[Math.floor(rng() * pool.length)]);
}
export function intentLabel(move, strength) {
  if (move.kind === "attack") {
    const dmg = move.dmg + strength;
    return move.hits ? `⚔ ${dmg}×${move.hits}` : `⚔ ${dmg}`;
  }
  return (move.kind === "buff" ? "⬆ " : "☠ ") + move.label;
}
