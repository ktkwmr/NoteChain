// Sound (Web Audio; no sound files): a note for each traced tile, a chord when a chain clears, a buzz on
// a fake tile, and a short fanfare at the end. Everything the sound tells is also on screen.
//
// iPhone: from Note Namer's / NoteFlash's "音が出ないとき" (WEBAPP_BASELINE.md §9-19, 9-20, 9-22):
//  - the audio session is set to "playback" BEFORE the AudioContext is made, so the sound plays in
//    silent mode (older Safari: a silent looping <audio> instead)
//  - the context is made / resumed in a tap, and a silent sample is played at once
//  - a context that says "running" while its clock does not move for 1.5 s is frozen: it is closed and a
//    new one is made in the next tap (resume() does nothing then); iPhone / iPad also play a short
//    silent <audio> when a context is made, which brings the page's audio back
//  - an "interrupted" or closed context (a call, another app) is replaced in the next tap

let ctx = null, master = null, volume = 0.8, fails = 0;
let clockProbe = null, wakeEl = null, silentAudio = null;

export function isIOS() {
  return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function silentWav() {
  // 0.5 s of silence as an 8 kHz, 8-bit WAV
  const n = 4000, buf = new ArrayBuffer(44 + n), d = new DataView(buf);
  const str = (o, x) => { for (let i = 0; i < x.length; i++) d.setUint8(o + i, x.charCodeAt(i)); };
  str(0, "RIFF"); d.setUint32(4, 36 + n, true); str(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); str(36, "data"); d.setUint32(40, n, true);
  for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
function unmuteIOS() {
  try { if (navigator.audioSession && navigator.audioSession.type !== "playback") navigator.audioSession.type = "playback"; } catch (e) {}
  if (navigator.audioSession || !isIOS() || silentAudio) return;
  try {
    silentAudio = new Audio(silentWav());
    silentAudio.loop = true; silentAudio.setAttribute("playsinline", "");
    silentAudio.play().catch(() => { silentAudio = null; });
  } catch (e) { silentAudio = null; }
}
function wakeMedia() {
  if (!isIOS()) return;
  try {
    if (!wakeEl) { wakeEl = new Audio(silentWav()); wakeEl.setAttribute("playsinline", ""); }
    wakeEl.currentTime = 0;
    wakeEl.play().catch(() => {});
  } catch (e) {}
}
function probeClock() {
  if (!ctx) { clockProbe = null; return; }
  if (!clockProbe || clockProbe.c !== ctx || ctx.currentTime !== clockProbe.t || ctx.state !== "running") clockProbe = { c: ctx, t: ctx.currentTime, at: performance.now() };
}
if (typeof window !== "undefined") setInterval(probeClock, 500);
function clockFrozen() {
  probeClock();
  return !!(ctx && clockProbe && clockProbe.c === ctx && ctx.state === "running" && performance.now() - clockProbe.at > 1500);
}

// Call in every tap that may make a sound (stage buttons, the board). At volume 0 nothing is started at all
// (no context, no "playback" audio session), so the game stays silent and music in other apps goes on.
export function ensureAudio() {
  if (volume <= 0) return false;
  unmuteIOS();
  if (fails && navigator.audioSession) {
    try { navigator.audioSession.type = "auto"; navigator.audioSession.type = "playback"; } catch (e) {}
  }
  if (ctx && (clockFrozen() || ctx.state === "interrupted" || ctx.state === "closed")) {
    const old = ctx; ctx = null; master = null; fails++;
    try { old.close().catch(() => {}); } catch (e) {}
  }
  if (!ctx) {
    try {
      wakeMedia();
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      master = ctx.createGain(); master.gain.value = volume;
      master.connect(comp); comp.connect(ctx.destination);
      const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    } catch (e) { ctx = null; master = null; fails++; return false; }
  }
  if (ctx.state !== "running") { try { ctx.resume().catch(() => {}); } catch (e) {} }
  else fails = 0;
  probeClock();
  return true;
}
export function setVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (master) master.gain.value = volume;
  if (volume > 0) return;
  // Sound off: let go of the audio (the next tap after turning it up starts it again)
  try { if (ctx && ctx.state === "running") ctx.suspend().catch(() => {}); } catch (e) {}
  try { if (silentAudio) { silentAudio.pause(); silentAudio = null; } } catch (e) {}
  try { if (navigator.audioSession && navigator.audioSession.type === "playback") navigator.audioSession.type = "auto"; } catch (e) {}
}
// For the error line: why there is no sound ("ctx running t=12.3 · fails 1")
export function audioState() { return ctx ? `ctx ${ctx.state} t=${ctx.currentTime.toFixed(2)} · fails ${fails}` : `no ctx · fails ${fails}`; }

// A note: a triangle wave with a sine an octave above, fading out over about dur seconds
export function tone(f, when = 0, dur = 0.45, vol = 0.22) {
  if (!ctx || !master || volume <= 0) return;
  const t = ctx.currentTime + 0.005 + when;
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
  o.type = "triangle"; o.frequency.value = f;
  o2.type = "sine"; o2.frequency.value = f * 2; g2.gain.value = 0.25;
  o2.connect(g2); g2.connect(g); o.connect(g); g.connect(master);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
}
// A low buzz (about 98 Hz) for a fake tile
export function buzz() {
  if (!ctx || !master || volume <= 0) return;
  const t = ctx.currentTime + 0.005;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "square"; o.frequency.value = 98;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.27);
}
// A referee's whistle for "Time up!": two short blasts and a long one (a high tone with a fast trill)
export function whistle() {
  if (!ctx || !master || volume <= 0) return;
  const t0 = ctx.currentTime + 0.005;
  [[0, 0.11], [0.17, 0.11], [0.34, 0.6]].forEach(([at, dur]) => {
    const t = t0 + at, o = ctx.createOscillator(), lfo = ctx.createOscillator(), depth = ctx.createGain(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = 2300;
    lfo.type = "sine"; lfo.frequency.value = 32; depth.gain.value = 90;
    lfo.connect(depth); depth.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.015);
    g.gain.setValueAtTime(0.07, t + dur - 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  });
}
// Several notes one after another (the chord of a clear, the fanfare): [[freq, delay], …]
export function notes(list, dur = 0.7, vol = 0.12) { list.forEach(([f, when]) => tone(f, when, dur, vol)); }
