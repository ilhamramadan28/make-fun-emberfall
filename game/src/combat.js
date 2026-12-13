// Combat engine: energy, block, intents, statuses — the heart of every fight.
import { cardDef } from "./cards.js";
import { ENEMIES, encounterFor } from "./enemies.js";

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export function startCombat(G, kind) {
  const ids = encounterFor(G.floor, kind, G.rng);
  const scale = 1 + G.floor * 0.07;
  G.combat = {
    kind, turn: 0, energy: 3, block: G.relics.includes("ashen_ward") ? 8 : 0,
    strength: 0, thorns: 0, focus: 0, weak: 0, vuln: 0,
    draw: shuffle(G.deck.map((c) => ({ ...c })), G.rng), hand: [], discard: [], exhaust: [],
    enemies: ids.map((id) => {
      const def = ENEMIES[id];
      const hp = Math.round((def.hp[0] + G.rng() * (def.hp[1] - def.hp[0])) * (def.boss ? 1 : scale));
      return { id, name: def.name, art: def.art, hp, maxhp: hp, block: 0, strength: 0,
               burn: 0, poison: 0, vuln: 0, weak: 0, moveIdx: Math.floor(G.rng() * def.moves.length), moves: def.moves };
    }),
    log: [],
  };
  log(G, kind === "boss" ? "The Warden rises. End this." : "Enemies approach — read their intents!");
  beginTurn(G);
}
export function log(G, msg) {
  G.combat.log.unshift(msg);
  G.combat.log = G.combat.log.slice(0, 7);
}
export function drawCards(G, n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) { c.draw = shuffle(c.discard, G.rng); c.discard = []; }
    if (c.draw.length && c.hand.length < 10) c.hand.push(c.draw.pop());
  }
}
export function beginTurn(G) {
  const c = G.combat;
  c.turn++;
  c.block = c.turn === 1 ? c.block : 0;
  c.energy = 3 + (c.turn === 1 && G.relics.includes("ember_charm") ? 1 : 0);
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  drawCards(G, 5 + (G.relics.includes("swift_boots") ? 1 : 0));
}
function damageEnemy(G, e, raw, events) {
  let dmg = raw + G.combat.strength + G.combat.focus;
  G.combat.focus = 0;
  if (G.combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  e.hp -= dmg - blocked;
  events.push({ target: e, amount: dmg - blocked, blocked });
  log(G, `${e.name} takes ${dmg - blocked}${blocked ? ` (${blocked} blocked)` : ""}.`);
}
export function playCard(G, handIdx, targetIdx) {
  const c = G.combat;
  const card = c.hand[handIdx];
  if (!card) return null;
  const def = cardDef(card);
  if (def.cost > c.energy) return null;
  const alive = c.enemies.filter((e) => e.hp > 0);
  let target = c.enemies[targetIdx];
  if (def.type === "attack" && !def.all && (!target || target.hp <= 0)) target = alive[0];
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  const events = [];
  if (def.selfhp) { G.hp -= def.selfhp; log(G, `Blood pact: -${def.selfhp} HP.`); }
  if (def.energy) c.energy += def.energy;
  if (def.block) c.block += def.block;
  if (def.heal) G.hp = Math.min(G.maxhp, G.hp + def.heal);
  if (def.strength) c.strength += def.strength;
  if (def.thorns) c.thorns += def.thorns;
  if (def.focus) c.focus += def.focus;
  const targets = def.all ? alive : target ? [target] : [];
  for (const e of targets) {
    if (def.shieldbash) damageEnemy(G, e, c.block + (def.bonus || 0), events);
    else if (def.dmg) {
      const hits = def.hits || 1;
      for (let h = 0; h < hits && e.hp > 0; h++) {
        let d = def.dmg;
        if (def.execute && e.vuln > 0) d *= 2;
        damageEnemy(G, e, d, events);
      }
    }
    if (def.burn) e.burn += def.burn;
    if (def.poison) e.poison += def.poison;
    if (def.vuln) e.vuln += def.vuln;
    if (def.weak) e.weak += def.weak;
  }
  if (def.draw) drawCards(G, def.draw);
  (def.exhaust || def.type === "power" ? c.exhaust : c.discard).push(card);
  log(G, `You play ${def.name}.`);
  return events;
}
export function endTurn(G) {
  const c = G.combat;
  const events = [];
  c.discard.push(...c.hand); c.hand = [];
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.burn > 0) { e.hp -= e.burn; events.push({ target: e, amount: e.burn, burn: true }); log(G, `${e.name} burns for ${e.burn}.`); e.burn = Math.max(0, e.burn - 1); }
    if (e.poison > 0 && e.hp > 0) { e.hp -= e.poison; events.push({ target: e, amount: e.poison, poison: true }); log(G, `${e.name} suffers ${e.poison} poison.`); e.poison--; }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
  }
  for (const e of c.enemies) {
    if (e.hp <= 0 || G.hp <= 0) continue;
    const move = e.moves[e.moveIdx % e.moves.length];
    e.moveIdx++;
    if (move.kind === "attack") {
      const hits = move.hits || 1;
      for (let h = 0; h < hits; h++) {
        let dmg = move.dmg + e.strength;
        if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
        const blocked = Math.min(c.block, dmg);
        c.block -= blocked;
        G.hp -= dmg - blocked;
        events.push({ target: "hero", amount: dmg - blocked, blocked });
        log(G, `${e.name} hits you for ${dmg - blocked}${blocked ? ` (${blocked} blocked)` : ""}.`);
        if (c.thorns) { e.hp -= c.thorns; log(G, `Thorns sting ${e.name} for ${c.thorns}.`); }
      }
    } else if (move.kind === "buff") {
      if (move.str) e.strength += move.str;
      if (move.block) e.block += move.block;
      log(G, `${e.name}: ${move.label}.`);
    } else {
      if (move.weak) c.weak += move.weak;
      if (move.vuln) c.vuln += move.vuln;
      log(G, `${e.name}: ${move.label}.`);
    }
  }
  if (G.hp > 0 && c.enemies.some((e) => e.hp > 0)) beginTurn(G);
  return events;
}
export function combatWon(G) { return G.combat.enemies.every((e) => e.hp <= 0); }
