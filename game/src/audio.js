// Tiny WebAudio synth: every sound is made here, nothing is loaded.
let ctx = null;
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, vol, slideTo) {
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}
export const sfx = {
  play: () => tone(520, 0.12, "triangle", 0.12, 780),
  hit: () => tone(160, 0.16, "sawtooth", 0.16, 60),
  block: () => tone(300, 0.14, "square", 0.08, 220),
  hurt: () => tone(110, 0.25, "sawtooth", 0.18, 55),
  draw: () => tone(700, 0.07, "sine", 0.06, 950),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.12), i * 120)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, "triangle", 0.12), i * 170)),
  coin: () => tone(1180, 0.14, "sine", 0.1, 1560),
};
