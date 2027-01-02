// Recovered from archive/Bayside Island Garage Edition.html (production bundle). Edit freely: this is now the source of truth.
import { SOUND_URLS } from './sounds.js';
export var wx = (e, t, n) => (e < t ? t : e > n ? n : e);
export var Tx = (e, t, n) => e + (t - e) * n;
export var Ex = (e, t, n) => {
  let r = wx((n - e) / (t - e), 0, 1);
  return r * r * (3 - 2 * r);
};
export var e5 = (e, t) => 1 - Math.exp(-e * t);
export var t5 = (e) => Math.atan2(Math.sin(e), Math.cos(e));
export function seededRandom(e) {
  let t = e >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let e = t;
    return (
      (e = Math.imul(e ^ (e >>> 15), e | 1)),
      (((e ^= e + Math.imul(e ^ (e >>> 7), e | 61)) ^ (e >>> 14)) >>> 0) / 4294967296
    );
  };
}
function r5(e, t) {
  let n = Math.imul(e, 374761393) + Math.imul(t, 668265263);
  return (((n = Math.imul(n ^ (n >>> 13), 0x4bf19f61)) ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function i5(e, t) {
  let n = Math.floor(e),
    r = Math.floor(t),
    i = e - n,
    a = t - r,
    o = i * i * (3 - 2 * i),
    s = a * a * (3 - 2 * a),
    c = r5(n, r),
    l = r5(n + 1, r),
    u = r5(n, r + 1),
    d = r5(n + 1, r + 1);
  return Tx(Tx(c, l, o), Tx(u, d, o), s) * 2 - 1;
}
export function a5(e, t, n = 4) {
  let r = 0,
    i = 0.5,
    a = 1;
  for (let o = 0; o < n; o++) ((r += i5(e * a + o * 17.3, t * a - o * 9.1) * i), (a *= 2.03), (i *= 0.5));
  return r;
}
export var RADIO_STATIONS = [
  { name: `Neon Coast FM`, title: `Night Cruise`, sample: `cruise`, bpm: 0, wave: `sine`, chords: [] },
  { name: `Pursuit Radio`, title: `Redline`, sample: `pursuit`, bpm: 0, wave: `sine`, chords: [] },
  {
    name: `Bayside FM`,
    title: `Harbour Lights`,
    bpm: 92,
    wave: `triangle`,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
  },
  {
    name: `Coast Chill`,
    title: `Slow Tide`,
    bpm: 70,
    wave: `sine`,
    chords: [
      [50, 53, 57, 60],
      [55, 59, 62, 65],
      [48, 52, 55, 59],
      [57, 60, 64, 67],
    ],
  },
  {
    name: `Night Drive`,
    title: `Neon Mile`,
    bpm: 112,
    wave: `sawtooth`,
    chords: [
      [45, 52, 57],
      [41, 48, 53],
      [43, 50, 55],
      [40, 47, 52],
    ],
  },
];
export var AudioEngine = class {
  radioOn = !1;
  station = 0;
  music;
  nextNote = 0;
  beat = 0;
  ctx = null;
  master;
  engine;
  filter;
  oscA;
  oscB;
  buffers = new Map();
  loops = new Map();
  last = new Map();
  volume = 0.6;
  spec = null;
  start() {
    if (this.ctx) return;
    let e = (this.ctx = new AudioContext());
    ((this.master = e.createGain()),
      (this.master.gain.value = this.volume),
      this.master.connect(e.destination),
      (this.engine = e.createGain()),
      (this.engine.gain.value = 0),
      (this.filter = e.createBiquadFilter()),
      (this.filter.type = `lowpass`),
      this.filter.connect(this.engine).connect(this.master),
      (this.oscA = e.createOscillator()),
      (this.oscB = e.createOscillator()),
      this.oscA.connect(this.filter),
      this.oscB.connect(this.filter),
      this.oscA.start(),
      this.oscB.start(),
      (this.music = e.createGain()),
      (this.music.gain.value = 0.5),
      this.music.connect(this.master));
    for (let t of Object.keys(SOUND_URLS))
      fetch(SOUND_URLS[t])
        .then((r) => r.arrayBuffer())
        .then((b) => e.decodeAudioData(b))
        .then(
          (e) => this.buffers.set(t, e),
          () => {},
        );
  }
  loop(e, t, n = 1, r = this.master) {
    let i = this.ctx,
      a = this.loops.get(e);
    if (!a) {
      let n = this.buffers.get(e);
      if (!n || t <= 0.001) return;
      let o = i.createBufferSource(),
        s = i.createGain();
      ((o.buffer = n),
        (o.loop = !0),
        (s.gain.value = 0),
        o.connect(s).connect(r),
        o.start(),
        this.loops.set(e, (a = { src: o, gain: s })));
    }
    (a.gain.gain.setTargetAtTime(t, i.currentTime, 0.12), a.src.playbackRate.setTargetAtTime(n, i.currentTime, 0.12));
  }
  play(e, t = 1, n = 1, r = 0, i = 0.25) {
    let a = this.ctx,
      o = this.buffers.get(e);
    if (!a || !o || a.currentTime - (this.last.get(e) ?? -9) < i) return;
    this.last.set(e, a.currentTime);
    let s = a.createBufferSource(),
      c = a.createGain();
    ((s.buffer = o),
      (s.playbackRate.value = n),
      (c.gain.value = t),
      s.connect(c).connect(this.master),
      s.start(a.currentTime + r));
  }
  impact(e) {
    e > 6
      ? (this.play(`crash`, 0.9), this.play(`glass`, 0.7))
      : e > 2
        ? this.play(`crash`, wx(e / 6, 0.3, 0.8))
        : this.play(`knock`, wx(e / 2, 0.2, 0.6));
  }
  setVolume(e) {
    ((this.volume = e), this.ctx && (this.master.gain.value = e));
  }
  get radioProgress() {
    let e = RADIO_STATIONS[this.station].sample,
      t = e && this.buffers.get(e);
    return t && this.ctx ? (this.ctx.currentTime % t.duration) / t.duration : (this.beat % 64) / 64;
  }
  setVehicle(e) {
    this.spec = e;
  }
  get loaded() {
    return this.buffers.size;
  }
  horn() {
    let e = this.ctx;
    if (e) for (let t of [392, 494]) this.tone(t, e.currentTime, 0.45, `square`, 0.07, this.master);
  }
  tone(e, t, n, r, i, a) {
    let o = this.ctx,
      s = o.createOscillator(),
      c = o.createGain();
    ((s.type = r),
      (s.frequency.value = e),
      c.gain.setValueAtTime(0, t),
      c.gain.linearRampToValueAtTime(i, t + 0.02),
      c.gain.exponentialRampToValueAtTime(0.001, t + n),
      s.connect(c).connect(a),
      s.start(t),
      s.stop(t + n + 0.05));
  }
  playRadio(e) {
    let t = this.ctx,
      n = RADIO_STATIONS[this.station];
    for (let t of RADIO_STATIONS)
      t.sample && this.loop(t.sample, this.radioOn && !e && t === n ? 0.7 : 0, 1, this.music);
    if (!this.radioOn || e || n.sample) {
      this.nextNote = 0;
      return;
    }
    let r = 60 / n.bpm / 2;
    this.nextNote < t.currentTime && (this.nextNote = t.currentTime + 0.05);
    let i = (e) => 440 * 2 ** ((e - 69) / 12);
    for (; this.nextNote < t.currentTime + 0.25;) {
      let e = n.chords[Math.floor(this.beat / 8) % n.chords.length],
        t = n.wave === `sawtooth` ? 0.02 : 0.05;
      if (this.beat % 8 == 0) for (let t of e) this.tone(i(t), this.nextNote, r * 7.5, `sine`, 0.025, this.music);
      (this.beat % 4 == 0 && this.tone(i(e[0] - 12), this.nextNote, r * 1.8, `triangle`, 0.09, this.music),
        this.tone(i(e[(this.beat * 3) % e.length] + 12), this.nextNote, r * 0.9, n.wave, t, this.music),
        (this.nextNote += r),
        this.beat++);
    }
  }
  update(e) {
    let t = this.ctx;
    if (!t || !this.spec) return;
    this.playRadio(e.paused);
    let n = t.currentTime,
      r = +!e.paused,
      i = r * (e.engineOn || e.riding ? 1 : 0),
      a = Math.abs(e.speed),
      { cylinders: o, wave: s, tone: c } = this.spec.sound;
    this.oscA.type !== s && (this.oscA.type = s);
    let l = (e.rpm / 60) * (o / 2);
    (this.oscA.frequency.setTargetAtTime(l, n, 0.04),
      this.oscB.frequency.setTargetAtTime(l * 0.5 + 1.5, n, 0.04),
      this.filter.frequency.setTargetAtTime(c * (0.35 + 0.65 * e.throttle) + e.rpm * 0.12, n, 0.06));
    let u = e.electric || e.riding;
    this.engine.gain.setTargetAtTime(e.engineOn && !e.paused && !u ? 0.07 + 0.09 * e.throttle : 0, n, 0.08);
    let d = u ? i : 0;
    (this.loop(`hum`, d * (0.14 + 0.16 * (e.riding ? 0.5 : e.throttle)), 0.8 + a / 45),
      this.loop(`whine`, d * wx(a / 28, 0, 1) * 0.2, 0.55 + a / 28),
      this.loop(`regen`, d * (a > 4 && (e.braking || (!e.riding && e.throttle < 0.05)) ? 0.14 : 0), 0.7 + a / 40),
      this.loop(`tire`, i * wx(a / 24, 0, 1) * 0.3, 0.7 + a / 60),
      this.loop(
        `wind`,
        Math.max(i * wx(a / 65, 0, 1) ** 2 * 0.8, e.paused ? 0 : wx((e.weatherWind ?? 0) - 0.4, 0, 0.6) * (e.indoors ? 0.06 : 0.3)),
        0.9 + a / 160,
      ),
      this.loop(`brake`, i * (e.braking && !u && a > 9 ? 0.22 : 0)),
      this.loop(`drift`, i * wx(e.slip, 0, 1) * 0.45, 0.9 + a / 120));
    const sirenActive = !!e.siren && !e.paused;
    const sirenPhase = 0.5 + 0.5 * Math.sin(n * 2.8);
    this.loop(`sirenWail`, sirenActive ? 0.2 + sirenPhase * 0.11 : 0, 0.9 + sirenPhase * 0.12);
    this.loop(`sirenYelp`, sirenActive ? 0.08 + (1 - sirenPhase) * 0.18 : 0, 0.96 + (1 - sirenPhase) * 0.14);
    let f = e.indoors ? 0.25 : 1;
    (this.loop(`sea`, r * wx(1 - e.seaDistance / 180, 0, 1) * 0.55 * f),
      // Light rain patters, heavy rain roars: crossfade the two recordings.
      this.loop(`drizzle`, r * wx(e.rain / 0.35, 0, 1) * (1 - wx((e.rain - 0.35) / 0.5, 0, 1)) * 0.45 * (e.indoors ? 0.3 : 1)),
      this.loop(`downpour`, r * e.rain * wx((e.rain - 0.35) / 0.5, 0, 1) * 0.55 * (e.indoors ? 0.3 : 1)),
      this.loop(`lounge`, r * (e.indoors ? 0.3 : 0)));
  }
};
export var c5 = class {
  autopilot = !1;
  cab = `none`;
  job = ``;
  lift = 0;
  near = new Set();
  step(e, t) {
    t.impact > 0 && e.impact(t.impact);
    let n = Math.abs(t.lift - this.lift);
    ((this.lift = t.lift),
      t.driving &&
        t.impact === 0 &&
        n > 0.7 &&
        e.play(n > 1.6 ? `thumpHeavy` : `thumpLight`, Math.min(0.8, n * 0.45), 1, 0, 0.35),
      t.autopilot !== this.autopilot && e.play(t.autopilot ? `engage` : `disengage`, 0.6),
      (this.autopilot = t.autopilot),
      t.cab !== this.cab &&
        (t.cab === `waiting` && e.play(`pickup`, 0.8),
        t.cab === `riding` && e.play(`engage`, 0.5),
        t.cab === `arrived` && e.play(`dropoff`, 0.8),
        (this.cab = t.cab)),
      t.job !== this.job &&
        (t.job === `ride` && e.play(`pickup`, 0.7),
        t.job === `alighting` && e.play(`dropoff`, 0.7),
        (this.job = t.job)));
    for (let n of t.traffic) {
      let r = Math.hypot(n.x - t.player.x, n.z - t.player.z);
      if (r > 14) this.near.delete(n.id);
      else if (r < 8 && !this.near.has(n.id)) {
        this.near.add(n.id);
        let r = Math.hypot(Math.sin(n.heading) * n.v - t.player.vx, Math.cos(n.heading) * n.v - t.player.vz);
        r > 7 && e.play([`passSports`, `passSuv`, `passVan`][n.look % 3], Math.min(0.9, r / 28), 1, 0, 0.6);
      }
    }
  }
};
