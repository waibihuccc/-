// ===== Web Audio 合成器音效与双通道 BGM 滤镜混音（新增巨型激光炮、冲锋枪、空袭警报与疯狗号角） =====
import { state } from './state.js';

let audioCtx = null;
let effectsBus = null;

export const bgm = {
  ctx: null,
  filter: null,
  volume: null,
  tracks: {},
  source: null,
  current: '',
  muted: false,
  style: '',
  roundStarted: 0,
};

export function prepareMusic() {
  if (!audioCtx || bgm.ctx === audioCtx) return;
  const ac = audioCtx;
  bgm.ctx = ac;
  bgm.source = null;
  bgm.current = bgm.style = '';
  bgm.filter = ac.createBiquadFilter();
  bgm.filter.type = 'lowpass';
  bgm.filter.frequency.value = 19000;
  bgm.volume = ac.createGain();
  bgm.volume.gain.value = 0;
  bgm.filter.connect(bgm.volume);
  bgm.volume.connect(ac.destination);
  bgm.tracks = {};
  for (const name of ['select', 'battle']) {
    fetch('audio/' + name + '.mp3?v=urf135')
      .then(res => {
        if (!res.ok) throw new Error(res.statusText);
        return res.arrayBuffer();
      })
      .then(data => ac.decodeAudioData(data))
      .then(buffer => {
        if (ac === bgm.ctx) bgm.tracks[name] = buffer;
      })
      .catch(err => console.warn('BGM', name, err));
  }
}

export function syncMusic() {
  const ac = bgm.ctx;
  if (!ac || ac.state !== 'running') return;
  const name = state.phase === 'select' ? 'select' : state.phase === 'playing' ? 'battle' : '';
  const now = ac.currentTime;
  const newRound = name === 'battle' && bgm.roundStarted !== state.roundStarted;
  if (bgm.current !== name || newRound) {
    if (bgm.source) {
      const old = bgm.source;
      old.fade.gain.cancelScheduledValues(now);
      old.fade.gain.setTargetAtTime(0, now, 0.085);
      old.node.stop(now + 0.45);
      bgm.source = null;
    }
    bgm.current = '';
    if (name && bgm.tracks[name]) {
      const node = ac.createBufferSource();
      const fade = ac.createGain();
      node.buffer = bgm.tracks[name];
      node.loop = true;
      fade.gain.value = name === 'select' ? 1 : 0.15;
      if (name !== 'select') fade.gain.setTargetAtTime(1, now, 0.12);
      node.connect(fade);
      fade.connect(bgm.filter);
      node.onended = () => {
        node.disconnect();
        fade.disconnect();
      };
      node.start(now, 0);
      bgm.roundStarted = state.roundStarted;
      bgm.current = name;
      bgm.source = { node, fade };
    }
  }
  const duck = name === 'battle' && state.players.some(p => p.action === 'inflate' || p.action === 'drum');
  const stop = name === 'battle' && !!state.timeStop;
  const style = bgm.muted || document.hidden ? 'mute' : stop ? 'stop' : duck ? 'duck' : name || 'out';
  if (style === bgm.style) return;
  bgm.style = style;
  bgm.filter.frequency.setTargetAtTime(stop ? 630 : 19000, now, 0.075);
  const levels = { mute: 0, select: 0.23, battle: 0.19, duck: 0.065, stop: 0.12, out: 0 };
  if (style === 'select') bgm.volume.gain.setValueAtTime(levels.select, now);
  else bgm.volume.gain.setTargetAtTime(levels[style], now, 0.085);
}

export function ensureAudio() {
  try {
    if (!audioCtx || audioCtx.state === 'closed') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      const limiter = audioCtx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 6;
      effectsBus = audioCtx.createGain();
      effectsBus.gain.value = 1.65;
      effectsBus.connect(limiter);
      limiter.connect(audioCtx.destination);
    }
    if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  } catch {
    audioCtx = effectsBus = null;
  }
}

export function unlockMusic() {
  ensureAudio();
  prepareMusic();
}

export function initAudioListeners() {
  document.addEventListener('visibilitychange', syncMusic);
  window.addEventListener('pointerdown', unlockMusic, { passive: true });
}

export function playTone(type, f0, f1, duration, gainVal = 0.12, delay = 0) {
  ensureAudio();
  if (!audioCtx) return;
  const now = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, f0), now);
  if (f1 && f1 !== f0) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + duration);
  }
  gain.gain.setValueAtTime(gainVal, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(effectsBus || audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playNoise(duration, gainVal = 0.12, filterFreq = 800) {
  ensureAudio();
  if (!audioCtx) return;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(effectsBus || audioCtx.destination);
  src.start();
}

const cues = {
  prime: ['sawtooth', 0.075, 0.18, [165, 220, 330, 440], 1.15],
  kite: ['sine', 0.055, 0.28, [392, 587, 784, 1175], 1.24],
  echo: ['triangle', 0.06, 0.17, [1046, 784, 587, 440], 0.85],
  baitu: ['sine', 0.09, 0.24, [311, 233], 0.56],
  phase: ['sine', 0.08, 0.28, [370, 554, 740], 1.12],
  counter: ['sawtooth', 0.1, 0.26, [98, 98, 196], 0.78],
  ritual: ['sine', 0.19, 0.55, [147, 155, 110], 0.68],
  steal: ['triangle', 0.075, 0.19, [1318, 659, 988], 0.72],
  gust: ['sine', 0.038, 0.11, [1245, 830], 0.36],
  flurry: ['triangle', 0.126, 0.18, [784, 988, 1175, 1568, 392], 0.45],
  drum: ['triangle', 0.18, 0.24, [165, 220, 330, 440], 1.05],
  starDive: ['sine', 0.11, 0.22, [262, 392, 523, 784], 1.14],
  inflate: ['sawtooth', 0.21, 0.36, [82, 110, 165, 220, 330], 0.72],
};

export function skillCue(id) {
  if (!cues[id]) return;
  const [wave, interval, duration, notes, slide] = cues[id];
  notes.forEach((note, i) =>
    playTone(
      wave,
      note,
      note * slide,
      duration,
      wave === 'square' || wave === 'sawtooth' ? 0.055 : 0.115,
      i * interval
    )
  );
}

export const sfx = {
  uiTick: () => playTone('sine', 520, 620, 0.06, 0.06),
  uiConfirm: () => playTone('triangle', 660, 990, 0.1, 0.08),
  punch: () => playTone('triangle', 230, 78, 0.085, 0.1),
  heavy: () => {
    playTone('sawtooth', 180, 50, 0.17, 0.12);
    playNoise(0.11, 0.09, 560);
  },
  grab: () => playTone('sine', 420, 260, 0.11, 0.09),
  hit: () => {
    playTone('square', 175, 58, 0.1, 0.095);
    playNoise(0.08, 0.085, 650);
  },
  block: () => playTone('triangle', 320, 180, 0.08, 0.09),
  jump: () => playTone('sine', 240, 460, 0.085, 0.055),
  doubleJump: () => {
    playTone('triangle', 420, 860, 0.11, 0.075);
    playNoise(0.09, 0.05, 1400);
  },
  fastFall: () => playTone('sine', 520, 210, 0.07, 0.045),
  koBlast: () => {
    playNoise(0.52, 0.24, 920);
    playTone('sawtooth', 240, 34, 0.48, 0.16);
    playTone('triangle', 620, 110, 0.34, 0.12, 0.04);
  },
  respawn: () => {
    playTone('sine', 440, 880, 0.18, 0.08);
    playTone('triangle', 660, 1180, 0.2, 0.07, 0.07);
  },
  cratePickup: () => {
    playTone('triangle', 523, 784, 0.09, 0.08);
    playTone('triangle', 784, 1175, 0.15, 0.1, 0.06);
  },
  laserStart: () => {
    playTone('sawtooth', 140, 880, 0.26, 0.16);
    playTone('sine', 1220, 420, 0.45, 0.13, 0.08);
    playNoise(0.55, 0.22, 1800);
  },
  laserHum: () => {
    playTone('sawtooth', 105, 138, 0.12, 0.07);
    playNoise(0.09, 0.06, 1500);
  },
  smgShot: () => {
    playNoise(0.055, 0.09, 2400);
    playTone('square', 460, 165, 0.048, 0.075);
  },
  hyperPickup: () => {
    playTone('sine', 440, 1320, 0.18, 0.1);
    playTone('triangle', 880, 1760, 0.22, 0.09, 0.06);
  },
  airstrikeSiren: () => {
    playTone('sawtooth', 420, 840, 0.32, 0.11);
    playTone('sawtooth', 840, 420, 0.32, 0.11, 0.32);
    playTone('sawtooth', 420, 920, 0.34, 0.11, 0.64);
  },
  berserkAlert: () => {
    playTone('sawtooth', 196, 392, 0.32, 0.14);
    playTone('sawtooth', 262, 523, 0.38, 0.14, 0.16);
    playNoise(0.38, 0.15, 950);
  },
  madDogAlert: () => {
    playTone('sawtooth', 147, 587, 0.35, 0.16);
    playTone('sawtooth', 220, 880, 0.42, 0.16, 0.18);
    playTone('square', 440, 1175, 0.45, 0.13, 0.35);
    playNoise(0.55, 0.2, 1400);
  },
  rocketFire: () => {
    playNoise(0.18, 0.12, 1300);
    playTone('sawtooth', 320, 120, 0.18, 0.1);
  },
  rocketBoom: () => {
    playNoise(0.38, 0.2, 680);
    playTone('sawtooth', 165, 36, 0.3, 0.15);
  },
  skillNail: () => {
    playTone('sawtooth', 140, 82, 0.25, 0.08);
    playNoise(0.14, 0.06, 300);
  },
  skillKite: () => {
    playNoise(0.32, 0.08, 700);
    playTone('sine', 420, 880, 0.22, 0.06);
  },
  skillEcho: () => {
    playTone('sine', 980, 320, 0.22, 0.1);
    playTone('triangle', 340, 860, 0.18, 0.08);
    playNoise(0.2, 0.09, 900);
  },
  skillBaitu: () => {
    playNoise(0.22, 0.07, 1100);
    playTone('sine', 460, 210, 0.18, 0.07);
  },
  perfectPhase: () => {
    playTone('sine', 720, 1480, 0.18, 0.1);
    playTone('sawtooth', 160, 110, 0.2, 0.08);
  },
  kiteSlamImpact: () => {
    playNoise(0.28, 0.14, 480);
    playTone('sawtooth', 150, 36, 0.24, 0.12);
  },
  chargeDing: () => playTone('sine', 780, 1180, 0.16, 0.08),
  throwWhoosh: () => playNoise(0.22, 0.095, 520),
  crack: () => {
    playNoise(0.22, 0.11, 900);
    playTone('sawtooth', 120, 42, 0.18, 0.07);
  },
};
