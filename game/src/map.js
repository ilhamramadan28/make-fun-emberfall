// The spire map: 8 floors of branching rooms, one road up, a Warden at the top.
export const NODE_ICON = { fight: "⚔️", elite: "👑", rest: "🔥", shop: "🛒", event: "❓", treasure: "💎", boss: "👹" };
export const NODE_LABEL = { fight: "Fight", elite: "Elite", rest: "Campfire", shop: "Merchant", event: "Mystery", treasure: "Relic", boss: "THE WARDEN" };
export function buildMap(rng) {
  const floors = [];
  const kinds = ["fight", "fight", "event", "fight", "elite", "rest", "shop", "treasure"];
  for (let f = 0; f < 8; f++) {
    const width = f === 0 ? 2 : 2 + Math.floor(rng() * 2);
    const row = [];
    for (let i = 0; i < width; i++) {
      let kind = "fight";
      if (f === 7) kind = "rest";
      else if (f >= 2) kind = kinds[Math.floor(rng() * kinds.length)];
      if (f === 4 && i === 0) kind = "elite";
      row.push({ floor: f, index: i, kind, done: false, x: 0, y: 0 });
    }
    floors.push(row);
  }
  floors.push([{ floor: 8, index: 0, kind: "boss", done: false, x: 0, y: 0 }]);
  for (const row of floors) {
    row.forEach((node, i) => {
      node.x = 640 + (i - (row.length - 1) / 2) * 300 + (rng() - 0.5) * 70;
      node.y = 622 - node.floor * 62;
    });
  }
  return floors;
}
export function reachable(map, floor, index) {
  if (floor < 0) return map[0];
  const next = map[floor + 1] || [];
  return next.filter((n) => Math.abs(n.index - index) <= 1 || next.length === 1);
}
export const RELICS = [
  { id: "ember_charm", art: "🔶", name: "Ember Charm", text: "+1 Energy on turn 1 of each fight." },
  { id: "iron_heart", art: "🫀", name: "Iron Heart", text: "+12 Max HP, heal 12." },
  { id: "swift_boots", art: "🥾", name: "Swift Boots", text: "Draw +1 card each turn." },
  { id: "gold_tooth", art: "🦷", name: "Gold Tooth", text: "Gain 25 extra gold after each fight." },
  { id: "ashen_ward", art: "🧿", name: "Ashen Ward", text: "Start each fight with 8 Block." },
  { id: "blood_ruby", art: "♦️", name: "Blood Ruby", text: "Heal 3 HP after each fight." },
];
