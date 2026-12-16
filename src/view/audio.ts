type Bed = 'store' | 'woods' | 'attack' | 'none';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bedNodes: AudioNode[] = [];
let bedTimer: number | null = null;
let currentBed: Bed = 'none';
let muted = localStorage.getItem('sb-muted') === '1';

function ensure(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  localStorage.setItem('sb-muted', m ? '1' : '0');
  if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.8, ctx.currentTime, 0.05);
}

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function stopBed(): void {
  for (const n of bedNodes) {
    try { (n as AudioScheduledSourceNode).stop?.(); } catch { /* already stopped */ }
    n.disconnect();
  }
  bedNodes = [];
  if (bedTimer !== null) window.clearInterval(bedTimer);
  bedTimer = null;
}

/** A looping ambience. Starts only after a user gesture has created the context. */
export function bed(kind: Bed): void {
  if (kind === currentBed) return;
  currentBed = kind;
  const c = ensure();
  if (!c || !master) return;
  stopBed();
  if (kind === 'none') return;

  const out = c.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(1, c.currentTime + 1.5);
  out.connect(master);
  bedNodes.push(out);

  const rain = c.createBufferSource();
  rain.buffer = noiseBuffer(c, 3);
  rain.loop = true;
  const rf = c.createBiquadFilter();
  rf.type = 'bandpass';
  rf.frequency.value = kind === 'woods' ? 900 : 1800;
  rf.Q.value = 0.6;
  const rg = c.createGain();
  rg.gain.value = kind === 'attack' ? 0.05 : 0.12;
  rain.connect(rf).connect(rg).connect(out);
  rain.start();
  bedNodes.push(rain, rf, rg);

  const drone = c.createGain();
  drone.gain.value = kind === 'store' ? 0.025 : 0.05;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = kind === 'attack' ? 500 : 260;
  drone.connect(lp).connect(out);
  bedNodes.push(drone, lp);
  const freqs = kind === 'store' ? [60, 120.4] : kind === 'woods' ? [55, 82.6] : [49, 51.9, 73.4];
  for (const f of freqs) {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.connect(drone);
    o.start();
    bedNodes.push(o);
  }

  if (kind === 'attack') {
    bedTimer = window.setInterval(() => { thump(0); thump(0.22); }, 900);
  }
}

function thump(delay: number): void {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.15);
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.25);
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0): void {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function burst(dur: number, freq: number, vol: number, delay = 0): void {
  const c = ensure();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const s = c.createBufferSource();
  s.buffer = noiseBuffer(c, dur);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t);
}

export const sfx = {
  click: () => tone(880, 0.05, 'square', 0.05),
  confirm: () => { tone(520, 0.06, 'square', 0.06); tone(780, 0.08, 'square', 0.06, undefined, 0.06); },
  cancel: () => tone(300, 0.08, 'square', 0.05, 200),
  step: () => burst(0.05, 600, 0.12),
  search: () => { burst(0.12, 2400, 0.15); burst(0.1, 1800, 0.12, 0.15); },
  find: () => { tone(660, 0.1, 'triangle', 0.12); tone(990, 0.18, 'triangle', 0.12, undefined, 0.1); },
  nothing: () => tone(220, 0.25, 'triangle', 0.1, 160),
  recruit: () => { tone(440, 0.12, 'triangle', 0.1); tone(554, 0.12, 'triangle', 0.1, undefined, 0.1); tone(659, 0.2, 'triangle', 0.1, undefined, 0.2); },
  stinger: () => { tone(1400, 1.2, 'sawtooth', 0.12, 1320); tone(1480, 1.2, 'sawtooth', 0.1, 1400); burst(0.6, 300, 0.4); },
  strike: () => { burst(0.08, 900, 0.35); tone(180, 0.08, 'square', 0.1, 90); },
  slash: () => { burst(0.18, 3200, 0.3); tone(120, 0.2, 'sawtooth', 0.12, 50); },
  miss: () => burst(0.25, 5000, 0.12),
  heal: () => { tone(523, 0.12, 'sine', 0.12); tone(784, 0.2, 'sine', 0.12, undefined, 0.1); },
  burn: () => burst(0.3, 400, 0.2),
  down: () => { tone(200, 0.9, 'sawtooth', 0.15, 40); burst(0.5, 200, 0.3); },
  win: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, undefined, i * 0.18)),
  vcr: () => { tone(90, 0.3, 'square', 0.08, 140); burst(0.5, 1200, 0.15, 0.1); },
};

export function unlock(): void {
  ensure();
}
