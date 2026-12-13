// EMBERFALL — run state, screen flow, and input. The climb starts here.
import { CARDS, REWARD_POOL, starterDeck, cardDef } from "./cards.js";
import { startCombat, playCard, endTurn, combatWon, shuffle } from "./combat.js";
import { buildMap, reachable, RELICS } from "./map.js";
import * as view from "./render.js";
import { sfx } from "./audio.js";

const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);
function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let G = null;
let selectedCard = -1;
function newRun(seed) {
  const rng = mulberry(seed ?? Math.floor(Math.random() * 1e9));
  G = { rng, screen: "map", hp: 72, maxhp: 72, gold: 60, deck: starterDeck(), relics: [],
        map: buildMap(rng), floor: -1, index: 0, wins: 0, combat: null, reward: null, shop: [], event: null, pendingRelic: null };
  draw();
}
function availNodes() { return reachable(G.map, G.floor, G.index); }
function draw(extra = "") {
  selectedCard = -1;
  if (!G || G.screen === "title") { stage.innerHTML = view.titleView() + extra; return; }
  if (G.screen === "map") stage.innerHTML = view.mapView(G, availNodes()) + extra;
  else if (G.screen === "combat") stage.innerHTML = view.combatView(G) + extra;
  else if (G.screen === "reward") stage.innerHTML = view.rewardView(G) + extra;
  else if (G.screen === "rest") stage.innerHTML = view.restView(G) + extra;
  else if (G.screen === "shop") stage.innerHTML = view.shopView(G) + extra;
  else if (G.screen === "event") stage.innerHTML = view.eventView(G) + extra;
  else if (G.screen === "relic") stage.innerHTML = view.relicView(G) + extra;
  else if (G.screen === "won") stage.innerHTML = view.endView(G, true) + extra;
  else if (G.screen === "lost") stage.innerHTML = view.endView(G, false) + extra;
}
function floatNums(events) {
  for (const ev of events || []) {
    const el = document.createElement("div");
    el.className = "floatnum";
    el.textContent = ev.amount > 0 ? `-${ev.amount}` : "Blocked";
    if (ev.burn) el.textContent = `🔥-${ev.amount}`;
    if (ev.poison) el.textContent = `☠-${ev.amount}`;
    if (ev.target === "hero") { el.style.left = "150px"; el.style.top = "300px"; el.style.color = "#ff8a7a"; }
    else {
      const i = G.combat.enemies.indexOf(ev.target);
      const node = stage.querySelector(`[data-enemy="${i}"]`);
      if (!node) continue;
      el.style.left = node.offsetLeft + 70 + "px"; el.style.top = "210px";
      node.classList.add("hit");
    }
    stage.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
}
function afterCombatCheck() {
  if (G.hp <= 0) { G.screen = "lost"; sfx.lose(); draw(); return true; }
  if (combatWon(G)) {
    G.wins++;
    if (G.combat.kind === "boss") { G.screen = "won"; sfx.win(); draw(); return true; }
    const gold = 18 + Math.floor(G.rng() * 16) + (G.relics.includes("gold_tooth") ? 25 : 0) + (G.combat.kind === "elite" ? 30 : 0);
    G.gold += gold;
    if (G.relics.includes("blood_ruby")) G.hp = Math.min(G.maxhp, G.hp + 3);
    const pool = shuffle([...REWARD_POOL], G.rng).slice(0, 3);
    G.reward = { gold, choices: pool.map((id) => ({ id, up: G.rng() < 0.18 })) };
    G.screen = "reward"; sfx.win(); draw(view.banner("VICTORY"));
    setTimeout(() => G.screen === "reward" && draw(), 1100);
    return true;
  }
  return false;
}
function tryPlay(handIdx, targetIdx) {
  const card = G.combat.hand[handIdx];
  if (!card) return;
  const def = cardDef(card);
  if (def.cost > G.combat.energy) { draw(view.banner("NOT ENOUGH ENERGY")); setTimeout(() => draw(), 650); return; }
  if (def.type === "attack" && !def.all && targetIdx === undefined && G.combat.enemies.filter((e) => e.hp > 0).length > 1) {
    selectedCard = handIdx;
    draw(view.banner("CHOOSE A FOE →"));
    return;
  }
  const events = playCard(G, handIdx, targetIdx ?? 0);
  if (events) { sfx.play(); if (events.length) sfx.hit(); draw(); floatNums(events); }
  setTimeout(() => { if (G.screen === "combat") afterCombatCheck(); }, 350);
}
function enterNode(node) {
  node.done = true;
  G.floor = node.floor; G.index = node.index;
  if (node.kind === "fight" || node.kind === "elite" || node.kind === "boss") {
    G.screen = "combat"; startCombat(G, node.kind); sfx.draw(); draw();
  } else if (node.kind === "rest") { G.screen = "rest"; draw(); }
  else if (node.kind === "shop") {
    G.shop = shuffle([...REWARD_POOL], G.rng).slice(0, 3).map((id) => ({
      card: { id, up: G.rng() < 0.25 }, price: 45 + Math.floor(G.rng() * 45), sold: false }));
    G.screen = "shop"; draw();
  } else if (node.kind === "treasure" || (node.kind === "event" && G.rng() < 0.4)) {
    giveRelic();
  } else {
    const events = [
      { art: "🗿", title: "The Weeping Statue", text: "A stone knight weeps molten gold. Offer blood, or take what pools at its feet?",
        a: "🩸 Offer 8 HP → gain a relic", b: "🪙 Take 45 gold" },
      { art: "🍄", title: "Embercap Grove", text: "Glowing mushrooms hum a warm tune. Eat one, or bottle the spores for your deck?",
        a: "🍄 Eat: heal 14 HP", b: "🎐 Bottle: add Venom Dart+" },
      { art: "📜", title: "The Burned Library", text: "One page survived the fire, still smoldering with power. Read it, or sell the ash-glass?",
        a: "📖 Read: add a random card+", b: "🪙 Sell: gain 40 gold" },
    ];
    G.event = events[Math.floor(G.rng() * events.length)];
    G.screen = "event"; draw();
  }
}
function giveRelic() {
  const left = RELICS.filter((r) => !G.relics.includes(r.id));
  if (!left.length) { G.gold += 50; G.screen = "map"; draw(view.banner("+50 GOLD")); return; }
  G.pendingRelic = left[Math.floor(G.rng() * left.length)];
  G.screen = "relic"; draw();
}
function takeRelic() {
  const r = G.pendingRelic;
  G.relics.push(r.id);
  if (r.id === "iron_heart") { G.maxhp += 12; G.hp += 12; }
  G.pendingRelic = null; G.screen = "map"; sfx.coin(); draw();
}
stage.addEventListener("click", (ev) => {
  const nodeEl = ev.target.closest("[data-node]");
  if (nodeEl && G && G.screen === "map") {
    const [f, i] = nodeEl.dataset.node.split(":").map(Number);
    const node = G.map[f][i];
    if (availNodes().includes(node)) enterNode(node);
    return;
  }
  const enemyEl = ev.target.closest("[data-enemy]");
  if (enemyEl && G && G.screen === "combat" && selectedCard >= 0) { tryPlay(selectedCard, Number(enemyEl.dataset.enemy)); return; }
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act, i = Number(el.dataset.i);
  if (act === "start") newRun();
  else if (!G) return;
  else if (act === "play") tryPlay(i);
  else if (act === "end" && G.screen === "combat") {
    const events = endTurn(G);
    if (events.some((e) => e.target === "hero" && e.amount > 0)) sfx.hurt(); else sfx.block();
    draw(); floatNums(events);
    setTimeout(() => { if (G.screen === "combat" && !afterCombatCheck()) draw(); }, 400);
  }
  else if (act === "pick") { G.deck.push(G.reward.choices[i]); G.screen = "map"; sfx.coin(); draw(); }
  else if (act === "skip") { G.screen = "map"; draw(); }
  else if (act === "heal") { G.hp = Math.min(G.maxhp, G.hp + Math.round(G.maxhp * 0.3)); G.screen = "map"; draw(); }
  else if (act === "upgrade") { G.deck[i].up = true; G.screen = "map"; sfx.win(); draw(); }
  else if (act === "buy") {
    const it = G.shop[i];
    if (!it.sold && G.gold >= it.price) { G.gold -= it.price; it.sold = true; G.deck.push(it.card); sfx.coin(); draw(); }
    else draw(view.banner("NOT ENOUGH GOLD"));
  }
  else if (act === "leave") { G.screen = "map"; draw(); }
  else if (act === "take-relic") takeRelic();
  else if (act === "event-a" || act === "event-b") {
    const a = act === "event-a";
    if (G.event.title.includes("Statue")) { if (a) { G.hp -= 8; if (G.hp <= 0) { G.screen = "lost"; draw(); return; } giveRelic(); return; } G.gold += 45; }
    else if (G.event.title.includes("Grove")) { if (a) G.hp = Math.min(G.maxhp, G.hp + 14); else G.deck.push({ id: "venom_dart", up: true }); }
    else { if (a) G.deck.push({ id: REWARD_POOL[Math.floor(G.rng() * REWARD_POOL.length)], up: true }); else G.gold += 40; }
    G.screen = "map"; sfx.coin(); draw();
  }
});
document.addEventListener("keydown", (ev) => {
  if (!G) { if (ev.key === "Enter") newRun(); return; }
  if (G.screen === "combat") {
    if (ev.key === "Enter") stage.querySelector("#endturn")?.click();
    const n = Number(ev.key);
    if (n >= 1 && n <= G.combat.hand.length) tryPlay(n - 1);
  }
});
// Screenshot presets: real game states, seeded, for the dossier cover shots.
function shotPreset(name) {
  newRun(20261213);
  G.relics = ["ember_charm", "ashen_ward"];
  G.deck.push({ id: "whirlwind", up: false }, { id: "expose", up: true }, { id: "ember_heart", up: false }, { id: "twin_fangs", up: true });
  G.gold = 137; G.hp = 58;
  if (name === "map") {
    G.map[0][0].done = true; G.map[1][0].done = true; G.map[2][1].done = true;
    G.floor = 2; G.index = 1; G.screen = "map"; draw();
  } else if (name === "reward") {
    G.reward = { gold: 34, choices: [{ id: "inferno", up: false }, { id: "flame_dance", up: true }, { id: "stone_skin", up: false }] };
    G.screen = "reward"; draw();
  } else if (name === "boss") {
    G.floor = 8; G.screen = "combat"; startCombat(G, "boss");
    G.combat.enemies[0].hp = 96; G.combat.enemies[0].burn = 4; G.combat.enemies[0].vuln = 2;
    G.combat.block = 11; G.combat.strength = 2;
    G.combat.hand = [{ id: "execution", up: true }, { id: "ash_guard", up: true }, { id: "cinder_bolt", up: false }, { id: "second_wind", up: false }, { id: "heavy_maul", up: false }];
    draw();
  } else {
    G.floor = 3; G.screen = "combat"; startCombat(G, "fight");
    G.combat.enemies = [
      { id: "cinder_witch", name: "Cinder Witch", art: "🧛‍♀️", hp: 31, maxhp: 42, block: 0, strength: 0, burn: 3, poison: 0, vuln: 2, weak: 0, moveIdx: 2,
        moves: [{ kind: "attack", dmg: 9 }, { kind: "debuff", vuln: 2, label: "Curses: Vulnerable" }, { kind: "attack", dmg: 12 }] },
      { id: "ash_hound", name: "Ash Hound", art: "🐺", hp: 24, maxhp: 35, block: 0, strength: 2, burn: 0, poison: 2, vuln: 0, weak: 1, moveIdx: 1,
        moves: [{ kind: "attack", dmg: 7 }, { kind: "attack", dmg: 5, hits: 2 }, { kind: "buff", str: 2, label: "Howls +2 Str" }] },
    ];
    G.combat.block = 8;
    G.combat.hand = [{ id: "ember_strike", up: true }, { id: "whirlwind", up: false }, { id: "ash_guard", up: false }, { id: "expose", up: true }, { id: "quickstep", up: false }];
    G.combat.log = ["Cinder Witch takes 9 (Vulnerable!).", "You play Expose+.", "Ash Hound intends ⚔ 7 — block or burn it down."];
    draw();
  }
}
const shot = params.get("shot");
if (shot) shotPreset(shot);
else { G = null; draw(); }
