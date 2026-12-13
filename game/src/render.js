// Rendering: every screen of the spire, drawn as DOM the mouse can poke.
import { cardDef } from "./cards.js";
import { intentLabel } from "./enemies.js";
import { NODE_ICON, NODE_LABEL, RELICS } from "./map.js";

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
export function topBar(G) {
  const pct = Math.max(0, (G.hp / G.maxhp) * 100);
  const relics = G.relics.map((id) => {
    const r = RELICS.find((x) => x.id === id);
    return r ? `<div class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.art}</div>` : "";
  }).join("");
  return `<div id="topbar"><span class="logo">EMBERFALL</span>
    <span>🧙 The Ember Knight</span>
    <span class="hpbar"><span class="hpfill" style="width:${pct}%;display:block"></span><span class="hptext">❤ ${Math.max(0, G.hp)} / ${G.maxhp}</span></span>
    <span class="pill">🪙 ${G.gold} gold</span>
    <span class="pill">🂠 Deck ${G.deck.length}</span>
    <span class="pill">🏔 Floor ${Math.max(1, G.floor + 1)} / 9</span>
    <div id="relics">${relics}</div></div>`;
}
export function cardHtml(card, opts = {}) {
  const d = cardDef(card);
  const rot = opts.rot || 0, lift = opts.lift || 0;
  return `<div class="card ${d.type} ${opts.unplayable ? "unplayable" : ""}" data-act="${opts.act || ""}" data-i="${opts.i ?? ""}"
    style="transform:rotate(${rot}deg) translateY(${lift}px)" title="${esc(d.name)}">
    <div class="cost">${d.cost}</div>
    <div class="cname">${esc(d.name)}</div>
    <div class="art">${d.art}</div>
    <div class="ctype">${d.type}</div>
    <div class="ctext">${esc(d.text)}</div></div>`;
}
function statusLine(e) {
  const bits = [];
  if (e.block) bits.push(`🛡 ${e.block}`);
  if (e.strength) bits.push(`💪 +${e.strength}`);
  if (e.burn) bits.push(`🔥 Burn ${e.burn}`);
  if (e.poison) bits.push(`☠ Poison ${e.poison}`);
  if (e.vuln) bits.push(`🎯 Vuln ${e.vuln}`);
  if (e.weak) bits.push(`🌿 Weak ${e.weak}`);
  return bits.join(" · ");
}
export function combatView(G) {
  const c = G.combat;
  const alive = c.enemies;
  const spots = alive.length === 1 ? [820] : alive.length === 2 ? [660, 960] : [560, 810, 1060];
  const enemies = alive.map((e, i) => {
    const move = e.moves[e.moveIdx % e.moves.length];
    const intentCls = move.kind === "buff" ? "buff" : move.kind === "debuff" ? "debuff" : "";
    const pct = Math.max(0, (e.hp / e.maxhp) * 100);
    return `<div class="enemy ${e.hp <= 0 ? "dead" : ""}" data-enemy="${i}" style="left:${spots[i] - 105}px;top:${e.hp > 0 ? 118 : 150}px">
      ${e.hp > 0 ? `<span class="intent ${intentCls}" title="Intent: what it does next turn">${intentLabel(move, e.strength)}</span>` : ""}
      <span class="sprite">${e.art}</span>
      <div class="ename">${esc(e.name)}</div>
      <div class="ebar"><span class="hpfill" style="width:${pct}%;display:block"></span><span class="hptext">${Math.max(0, e.hp)} / ${e.maxhp}</span></div>
      <div class="statuses">${statusLine(e)}</div></div>`;
  }).join("");
  const n = c.hand.length;
  const hand = c.hand.map((card, i) => cardHtml(card, {
    act: "play", i, rot: (i - (n - 1) / 2) * 4.5, lift: Math.abs(i - (n - 1) / 2) * 9,
    unplayable: cardDef(card).cost > c.energy,
  })).join("");
  const heroStatus = [c.strength ? `💪 +${c.strength} Str` : "", c.thorns ? `🌵 Thorns ${c.thorns}` : "",
    c.weak ? `🌿 Weak ${c.weak}` : "", c.vuln ? `🎯 Vuln ${c.vuln}` : "", c.focus ? `🔮 Focus +${c.focus}` : ""].filter(Boolean).join(" · ");
  return `${topBar(G)}<div id="scene">
    <div id="log">${c.log.map((l) => `<div>${esc(l)}</div>`).join("")}</div>
    <div id="hero"><span class="sprite">🧙</span><div class="ename">Ember Knight</div>
      ${c.block ? `<span class="blockbadge">🛡 Block ${c.block}</span>` : ""}
      <div class="statuses">${heroStatus}</div></div>
    ${enemies}
    <div id="energy"><b>${c.energy}</b><span>ENERGY</span></div>
    <div class="pile" id="drawpile"><div class="box">🂠</div>Draw ${c.draw.length}</div>
    <div id="hand">${hand}</div>
    <div class="pile" id="discardpile"><div class="box">♻</div>Discard ${c.discard.length}</div>
    <button id="endturn" data-act="end">End Turn ⏎</button>
    <div style="position:absolute;right:40px;bottom:118px;font-size:15px;color:#ffd9a0;text-shadow:0 1px 3px #000">Turn ${c.turn} · click a card, then a foe</div>
  </div>`;
}
export function mapView(G, avail) {
  let lines = "";
  for (let f = 0; f < G.map.length - 1; f++)
    for (const a of G.map[f]) for (const b of G.map[f + 1])
      if (Math.abs(a.index - b.index) <= 1 || G.map[f + 1].length === 1)
        lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${a.done && b.done ? "#ffb35c" : "#6a4a8a"}" stroke-width="3" stroke-dasharray="7 6" opacity="0.75"/>`;
  const nodes = G.map.flat().map((node) => {
    const isAvail = avail.includes(node);
    return `<div class="node ${node.kind === "boss" ? "boss" : ""} ${isAvail ? "avail" : ""} ${node.done ? "done" : ""}"
      data-node="${node.floor}:${node.index}" style="left:${node.x}px;top:${node.y - 52}px" title="${NODE_LABEL[node.kind]}">${NODE_ICON[node.kind]}</div>
      <div class="maplabel" style="left:${node.x}px;top:${node.y - 52 + (node.kind === "boss" ? 46 : 32)}px">${NODE_LABEL[node.kind]}</div>`;
  }).join("");
  return `${topBar(G)}<div id="mapwrap">
    <svg width="1280" height="668" style="position:absolute;top:-52px;left:0">${lines}</svg>${nodes}
    <div style="position:absolute;top:8px;left:0;right:0;text-align:center;font-size:26px;color:#ffcf87;text-shadow:0 2px 6px #000">🗺 The Ashen Spire — choose your road up</div>
    <div style="position:absolute;bottom:10px;left:0;right:0;text-align:center;font-size:16px;color:#e8d9b8">⚔ Fight · 👑 Elite (relic) · 🔥 Campfire (heal / upgrade) · 🛒 Merchant · ❓ Mystery · 💎 Relic · 👹 The Warden ends the run</div>
  </div>`;
}
export function titleView() {
  return `<div class="overlay"><div style="font-size:92px">🌋</div><h1>EMBERFALL</h1>
    <p style="font-size:23px;color:#ffcf87;letter-spacing:3px">THE ASHEN SPIRE</p>
    <p>A roguelike deckbuilder. Climb 9 floors of a burning spire: read enemy <b>intents</b>, spend <b>energy</b> wisely,
    build a deck that combos — Burn, Vulnerable, Block, Strength — rest at campfires, bargain with the merchant,
    and face <b>The Spire Warden</b> at the top. Death is permanent; every run deals a new road.</p>
    <button class="bigbtn" data-act="start">⚔ Begin the Climb</button>
    <p style="margin-top:20px;font-size:16px">Mouse: click cards &amp; foes · <span class="kbd">1–9</span> play card · <span class="kbd">Enter</span> end turn</p></div>`;
}
export function rewardView(G) {
  const cards = G.reward.choices.map((card, i) => cardHtml(card, { act: "pick", i })).join("");
  return `${topBar(G)}<div class="overlay"><h2>🏆 Victory! +${G.reward.gold} gold</h2>
    <p>Add one card to your deck (${G.deck.length} cards) — or skip to keep it lean.</p>
    <div class="choices">${cards}</div>
    <button class="skipbtn" data-act="skip">Skip — keep my deck lean</button></div>`;
}
export function restView(G) {
  const upgradable = G.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up).slice(0, 5);
  return `${topBar(G)}<div class="overlay"><div style="font-size:80px">🔥</div><h2>Campfire</h2>
    <p>The ash settles. Rest to heal ${Math.round(G.maxhp * 0.3)} HP, or forge one card into its stronger form.</p>
    <div style="display:flex;gap:18px;margin-top:24px;align-items:flex-start">
      <button class="bigbtn" data-act="heal" style="margin:0">❤ Rest (+${Math.round(G.maxhp * 0.3)} HP)</button>
    </div>
    <div class="choices" style="margin-top:22px">${upgradable.map(({ c, i }) => cardHtml(c, { act: "upgrade", i })).join("")}</div>
    <p style="font-size:15px;margin-top:12px">Click a card above to upgrade it instead of resting.</p></div>`;
}
export function shopView(G) {
  const items = G.shop.map((it, i) => it.sold
    ? `<div class="card" style="opacity:.35"><div class="cname">SOLD</div><div class="art">✔</div></div>`
    : cardHtml(it.card, { act: "buy", i })).join("");
  const prices = G.shop.map((it) => `<div style="width:152px;text-align:center;font-size:18px;color:#ffcf87">${it.sold ? "" : `🪙 ${it.price}`}</div>`).join("");
  return `${topBar(G)}<div class="overlay"><div style="font-size:72px">🦉</div><h2>The Ash Merchant</h2>
    <p>"Cards for gold, climber. Your purse: <b>🪙 ${G.gold}</b>."</p>
    <div class="choices">${items}</div><div style="display:flex;gap:26px;margin-top:8px">${prices}</div>
    <button class="skipbtn" data-act="leave">Leave the shop →</button></div>`;
}
export function eventView(G) {
  return `${topBar(G)}<div class="overlay"><div style="font-size:80px">${G.event.art}</div><h2>${esc(G.event.title)}</h2>
    <p>${esc(G.event.text)}</p>
    <div style="display:flex;gap:20px;margin-top:26px">
      <button class="bigbtn" data-act="event-a" style="margin:0;font-size:19px">${esc(G.event.a)}</button>
      <button class="bigbtn" data-act="event-b" style="margin:0;font-size:19px">${esc(G.event.b)}</button>
    </div></div>`;
}
export function relicView(G) {
  const r = G.pendingRelic;
  return `${topBar(G)}<div class="overlay"><div style="font-size:88px">${r.art}</div><h2>Relic found: ${esc(r.name)}</h2>
    <p>${esc(r.text)}</p><button class="bigbtn" data-act="take-relic">Take it and climb on →</button></div>`;
}
export function endView(G, won) {
  return `<div class="overlay"><div style="font-size:96px">${won ? "👑" : "💀"}</div>
    <h1 style="font-size:52px">${won ? "THE SPIRE FALLS" : "THE ASH CLAIMS YOU"}</h1>
    <p>${won ? "The Warden crumbles into cinders. Dawn breaks over a quiet mountain — and your deck, legend, did it."
             : `You fell on floor ${G.floor + 1} of 9. The spire reshuffles its rooms and waits for the next climber.`}</p>
    <p style="margin-top:14px">Deck: ${G.deck.length} cards · Relics: ${G.relics.length} · Gold: 🪙 ${G.gold} · Fights won: ${G.wins}</p>
    <button class="bigbtn" data-act="start">↻ New Run</button></div>`;
}
export function banner(text) { return `<div id="banner">${esc(text)}</div>`; }
