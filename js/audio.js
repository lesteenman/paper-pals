// All sounds are synthesised, so there is nothing to download and nothing to license.
let ac, out, noiseBuf;
export const audio = {
  muted: (() => { try { return localStorage.getItem('muted') === '1'; } catch { return false; } })(),
  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('muted', this.muted ? '1' : '0'); } catch { /* not remembered, that's fine */ }
    if (this.muted) globalThis.speechSynthesis?.cancel();
  },
};
export function unlockAudio() {
  if (!ac) {
    const A = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!A) return;
    ac = new A({ latencyHint: 'interactive' });
    const comp = ac.createDynamicsCompressor();
    out = ac.createGain(); out.gain.value = 0.6;
    out.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
const on = () => ac && ac.state === 'running' && !audio.muted;

function tone(f, { to = f, at = 0, dur = 0.3, vol = 0.3, type = 'sine', attack = 0.004 } = {}) {
  if (!on()) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function noise({ at = 0, dur = 0.2, vol = 0.3, f = 1200, to = f, q = 1, type = 'bandpass', attack = 0.005 } = {}) {
  if (!on()) return;
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true;
  b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
const SCALE = [0, 2, 4, 7, 9];
const step = (n) => 261.63 * 2 ** ((SCALE[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
const marimba = (f, at = 0, vol = 0.35) => {
  tone(f, { at, dur: 0.55, vol });
  tone(f * 4, { at, dur: 0.09, vol: vol * 0.35 });
};

export const sfx = {
  /** nth note of a scale in which every note sounds right after every other. */
  note: (n, vol = 0.3) => marimba(step(n), 0, vol),
  pick: () => { tone(420, { to: 760, dur: 0.1, vol: 0.22 }); },
  back: () => { tone(330, { to: 210, dur: 0.22, vol: 0.2, type: 'triangle' }); },
  pop: () => { tone(300, { to: 1100, dur: 0.08, vol: 0.35 }); noise({ dur: 0.05, vol: 0.3, f: 2500 }); },
  tap: () => marimba(step(5), 0, 0.25),
  yes: () => { marimba(step(5)); marimba(step(7), 0.09); },
  splash: () => { noise({ dur: 0.3, vol: 0.28, f: 900, to: 300 }); tone(260, { to: 620, at: 0.05, dur: 0.12, vol: 0.2 }); tone(340, { to: 800, at: 0.16, dur: 0.1, vol: 0.15 }); },
  snip: () => { noise({ dur: 0.045, vol: 0.32, f: 4200, q: 3 }); noise({ at: 0.06, dur: 0.05, vol: 0.26, f: 2900, q: 3 }); },
  brush: () => noise({ dur: 0.14, vol: 0.1, f: 1800, to: 2600, q: 0.8, attack: 0.05 }),
  squeak: () => tone(700, { to: 980, dur: 0.1, vol: 0.09 }),
  whoosh: () => noise({ dur: 0.45, vol: 0.14, f: 400, to: 1800, attack: 0.18 }),
  boing: () => { tone(180, { to: 420, dur: 0.16, vol: 0.25, type: 'triangle' }); tone(420, { to: 240, at: 0.15, dur: 0.18, vol: 0.18, type: 'triangle' }); },
  giggle: () => { for (let i = 0; i < 5; i++) tone(620 + (i % 2) * 90, { to: 820, at: i * 0.1, dur: 0.08, vol: 0.13, type: 'triangle' }); },
  sparkle: () => { for (let i = 0; i < 6; i++) marimba(step(10 + i), i * 0.055, 0.12); },
  win: () => { [0, 2, 3, 5].forEach((n, i) => marimba(step(n + 3), i * 0.1, 0.32)); },
  fanfare: () => { [0, 2, 3, 5, 3, 5, 7].forEach((n, i) => { marimba(step(n + 2), i * 0.13, 0.34); marimba(step(n - 3), i * 0.13, 0.18); }); },
  inhale: () => { noise({ dur: 0.35, vol: 0.1, f: 700, to: 1500, attack: 0.25 }); tone(420, { to: 560, dur: 0.3, vol: 0.08, type: 'triangle' }); noise({ at: 0.42, dur: 0.35, vol: 0.13, f: 900, to: 2000, attack: 0.25 }); tone(480, { to: 680, at: 0.42, dur: 0.3, vol: 0.1, type: 'triangle' }); },
  sneeze: () => { noise({ dur: 0.3, vol: 0.5, f: 3800, to: 900, q: 0.7 }); tone(620, { to: 190, dur: 0.32, vol: 0.28, type: 'triangle' }); },
  puff: () => noise({ dur: 0.22, vol: 0.12, f: 2600, to: 1500, q: 0.6, attack: 0.08 }),
  scrape: () => noise({ dur: 0.16, vol: 0.16, f: 3400, to: 2300, q: 1.6, attack: 0.03 }),
  scrub: () => { noise({ dur: 0.07, vol: 0.14, f: 2400, q: 1.2 }); noise({ at: 0.09, dur: 0.07, vol: 0.12, f: 1900, q: 1.2 }); },
  spritz: () => noise({ dur: 0.2, vol: 0.2, f: 5200, to: 3600, q: 0.8, attack: 0.02 }),
  bubble: () => tone(260 + Math.random() * 160, { to: 620, dur: 0.09, vol: 0.2 }),
  heartbeat: () => { tone(170, { to: 95, dur: 0.13, vol: 0.5, type: 'triangle' }); tone(140, { to: 80, at: 0.17, dur: 0.15, vol: 0.4, type: 'triangle' }); },
  beep: () => tone(1250, { dur: 0.12, vol: 0.12, type: 'triangle' }),
  glug: () => { tone(210, { to: 430, dur: 0.12, vol: 0.28 }); noise({ dur: 0.08, vol: 0.08, f: 700 }); },
  squirt: () => noise({ dur: 0.4, vol: 0.2, f: 1400, to: 3600, q: 2, attack: 0.03 }),
  poot: () => { for (let i = 0; i < 7; i++) tone(150 - i * 7, { to: 105 - i * 6, at: i * 0.045, dur: 0.05, vol: 0.3, type: 'sawtooth' }); tone(120, { to: 190, at: 0.33, dur: 0.12, vol: 0.2, type: 'sawtooth' }); },
  moo: () => { tone(165, { to: 205, dur: 0.25, vol: 0.2, type: 'sawtooth', attack: 0.08 }); tone(205, { to: 120, at: 0.2, dur: 0.75, vol: 0.2, type: 'sawtooth', attack: 0.05 }); },
  baa: () => { for (let i = 0; i < 9; i++) tone(430 - i * 6, { to: 380 - i * 6, at: i * 0.065, dur: 0.07, vol: 0.14, type: 'sawtooth' }); },
  oink: () => { for (const at of [0, 0.2]) { noise({ at, dur: 0.14, vol: 0.35, f: 420, to: 700, q: 4 }); tone(210, { to: 320, at, dur: 0.13, vol: 0.15, type: 'sawtooth' }); } },
  quack: () => { for (const at of [0, 0.19, 0.38]) tone(560, { to: 330, at, dur: 0.14, vol: 0.17, type: 'sawtooth' }); },
  neigh: () => { for (let i = 0; i < 11; i++) tone(980 - i * 45, { to: 860 - i * 45, at: i * 0.065, dur: 0.07, vol: 0.12, type: 'triangle' }); },
  putt: () => { for (let i = 0; i < 6; i++) tone(120, { to: 70, at: i * 0.1, dur: 0.07, vol: 0.4, type: 'triangle' }); },
  honk: () => { for (const at of [0, 0.22]) { tone(392, { at, dur: 0.16, vol: 0.14, type: 'triangle' }); tone(494, { at, dur: 0.16, vol: 0.14, type: 'triangle' }); } },
  munch: () => { for (const at of [0, 0.13, 0.27]) noise({ at, dur: 0.08, vol: 0.3, f: 1500 - at * 1500, to: 700, q: 1.3 }); },
  crack: () => { noise({ dur: 0.05, vol: 0.4, f: 3200, q: 1.5 }); noise({ at: 0.07, dur: 0.07, vol: 0.25, f: 1500, q: 1.2 }); },
  sizzle: () => noise({ dur: 0.5, vol: 0.06, f: 5200, to: 4300, q: 0.6, attack: 0.15 }),
  ding: () => { tone(1568, { dur: 1.1, vol: 0.3 }); tone(3136, { dur: 0.6, vol: 0.1 }); },
  toot: () => { tone(523, { dur: 0.3, vol: 0.12, type: 'triangle' }); tone(659, { dur: 0.3, vol: 0.12, type: 'triangle' }); },
};

/**
 * The voice speaks Dutch or English, as chosen on the home screen, whatever language the tablet is in.
 * Without a voice for the chosen language it stays silent: another one would teach it wrong.
 */
const REGION = { nl: 'nl-NL', en: 'en-GB' }, NAME = { nl: 'Nederlands', en: 'English' };
const tag = (v) => v.lang.replace('_', '-');
export const speech = {
  lang: (() => { try { return localStorage.getItem('voice') === 'en' ? 'en' : 'nl'; } catch { return 'nl'; } })(),
  voices: [],
  load() { try { this.voices = globalThis.speechSynthesis?.getVoices() ?? []; } catch { /* no voices, then */ } },
  /** The best voice for a language: the tablet's own choice first, then its region, then ours. */
  voice(lang) {
    const score = (v) => (v.default ? 4 : 0) + (tag(v) === globalThis.navigator?.language ? 2 : 0) + (tag(v) === REGION[lang] ? 1 : 0);
    return this.voices.filter((v) => tag(v).slice(0, 2).toLowerCase() === lang).sort((a, b) => score(b) - score(a))[0];
  },
  /** Is this language surely missing? Before the browser has loaded its list we can't know. */
  missing(lang) { return this.voices.length > 0 && !this.voice(lang); },
  choose(lang) {
    this.lang = lang;
    try { localStorage.setItem('voice', lang); } catch { /* not remembered, that's fine */ }
    sayWord(NAME[lang]);
  },
  say(text, { rate, pitch, now = false }) {
    const s = globalThis.speechSynthesis;
    if (audio.muted || !s) return;
    if (!this.voices.length) this.load();
    if (now) s.cancel();
    if (this.missing(this.lang)) return;
    try {
      const u = new SpeechSynthesisUtterance(text), v = this.voice(this.lang);
      if (v) u.voice = v;
      u.lang = v?.lang ?? REGION[this.lang]; u.rate = rate; u.pitch = pitch;
      s.speak(u);
    } catch { /* the picture says it too */ }
  },
};
/** Counts out loud. */
export const sayNumber = (n) => speech.say(String(n), { rate: 1.05, pitch: 1.35 });
/** Says a word, instead of whatever was being said. It has to be in the chosen language. */
export const sayWord = (word) => speech.say(word, { rate: 0.85, pitch: 1.2, now: true });
speech.load(); // asking early makes the browser load its voices
if (globalThis.speechSynthesis) speechSynthesis.onvoiceschanged = () => speech.load();
