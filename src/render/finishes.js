// ===== 全角色终结动画与领域斩杀演出库（100% 完整保留所有定制分镜与音效时间轴） =====
import { W, H, PAPER, INK, RED, song, RITUAL_KO } from '../config/constants.js';
import { state, camera, gridToScreenX, gridToScreenY } from '../core/state.js';
import { sfx, playTone, playNoise } from '../core/audio.js';
import { endRound } from '../core/matchFlow.js';
import { ctx, fiber, inkText, frame, paperBase, stamp } from './canvas.js';
import { goldenKunai, drawStick } from './stickman.js';
import { drawBackground, drawPlatform } from './stageView.js';
import { drawRitual, drawRedIris } from './effects.js';

export const blinkStops = [
  [1.53, 360, 365],
  [1.85, 34, 294],
  [2.12, 394, 461],
  [2.34, -74, 440],
  [3.07, 132, 177],
];

export function updateFinishCutscene(dt) {
  if (state.phase === 'ritualFinish') {
    const cut = state.ritualKO;
    const previous = cut.t;
    cut.t += dt;
    const crosses = t => previous < t && cut.t >= t;
    if (crosses(0.39)) sfx.throwWhoosh();
    if (crosses(0.61)) {
      playNoise(0.14, 0.12, 2200);
      sfx.hit();
    }
    if (crosses(1.04)) playTone('triangle', 315, 1060, 0.28, 0.08);
    if (crosses(1.36)) {
      sfx.crack();
      sfx.heavy();
    }
    if (cut.t >= 2.45) endRound(cut.winner);
    return true;
  }

  if (state.phase === 'finish') {
    const cut = state.finish;
    const before = cut.t;
    cut.t += dt;
    if (cut.giantPunch) {
      if (before < 2.62 && cut.t >= 2.62) sfx.throwWhoosh();
      if (before < 2.83 && cut.t >= 2.83) {
        sfx.heavy();
        sfx.crack();
      }
      if (cut.t >= 4.12) endRound(cut.winner);
      return true;
    }
    if (cut.blink) {
      for (const at of [1.12, ...blinkStops.map(stop => stop[0]), 2.64]) {
        if (before < at && cut.t >= at) sfx.throwWhoosh();
      }
      if (before < 3.91 && cut.t >= 3.91) {
        sfx.heavy();
        sfx.crack();
      }
      if (cut.t >= 5.05) endRound(cut.winner);
      return true;
    }
    if (cut.warp) {
      const crossed = at => before < at && cut.t >= at;
      if (crossed(1.03)) sfx.throwWhoosh();
      if (crossed(1.28)) sfx.skillBaitu();
      if (crossed(2.12)) sfx.grab();
      if (crossed(3.12)) sfx.throwWhoosh();
      if (cut.t >= 7.8) endRound(cut.winner);
      return true;
    }
    if (cut.ritual) {
      const crossed = at => before < at && cut.t >= at;
      if (crossed(1.02)) sfx.throwWhoosh();
      if (crossed(1.46)) {
        sfx.hit();
        sfx.crack();
      }
      if (crossed(2.04)) sfx.throwWhoosh();
      if (crossed(2.58)) playTone('sine', 520, 260, 0.18, 0.08);
      if (crossed(3.12)) {
        playTone('sawtooth', 120, 65, 0.35, 0.1);
        playNoise(0.32, 0.1, 420);
      }
      for (const at of [3.78, 4.16, 4.52, 4.86, 5.18]) {
        if (crossed(at)) {
          sfx.hit();
          playTone('sawtooth', 240, 68, 0.12, 0.11);
        }
      }
      if (crossed(5.58)) {
        sfx.heavy();
        sfx.crack();
        playNoise(0.6, 0.18, 520);
      }
      if (cut.t >= 7.3) endRound(cut.winner);
      return true;
    }
    if (cut.bomb) {
      const crossed = at => before < at && cut.t >= at;
      for (const at of [0.95, 1.12, 1.29, 1.46, 1.63, 1.8, 1.97, 2.14]) {
        if (crossed(at)) playTone('triangle', 320, 180, 0.07, 0.07);
      }
      if (crossed(3.85)) playTone('sine', 980, 1320, 0.08, 0.09);
      if (crossed(4.25)) {
        sfx.heavy();
        sfx.crack();
        playNoise(0.75, 0.22, 380);
      }
      if (cut.t >= 6.5) endRound(cut.winner);
      return true;
    }
    if (cut.penguin) {
      const crossed = at => before < at && cut.t >= at;
      const notes = [311, 554, 277, 622, 392, 466, 247, 587, 349, 523, 294, 659];
      [1.15, 1.52, 1.88, 2.22, 2.56, 2.88, 3.18, 3.48, 3.78, 4.08, 4.42, 4.78, 5.16, 5.56].forEach((at, i) => {
        if (crossed(at)) {
          const f = notes[i % notes.length];
          playTone('square', f, f * (i % 2 ? 1.22 : 0.74), 0.16, 0.075);
        }
      });
      if (crossed(3.55)) playTone('sawtooth', 480, 180, 0.22, 0.08);
      for (const at of [3.7, 3.88, 4.06, 4.24, 4.42, 4.6, 4.78]) {
        if (crossed(at)) playNoise(0.06, 0.09, 1400);
      }
      if (cut.t >= 6.4) endRound(cut.winner);
      return true;
    }
    if (cut.storm) {
      const crossed = at => before < at && cut.t >= at;
      if (crossed(0.95)) sfx.throwWhoosh();
      if (crossed(1.18)) {
        playTone('sawtooth', 680, 190, 0.24, 0.12);
        sfx.hit();
      }
      for (const at of [1.68, 2.05, 2.42]) {
        if (crossed(at)) {
          sfx.heavy();
          sfx.crack();
          playNoise(0.28, 0.16, 1200);
        }
      }
      if (crossed(2.85)) {
        playTone('sawtooth', 110, 58, 0.48, 0.11);
        playNoise(0.3, 0.1, 360);
      }
      if (crossed(3.38)) sfx.grab();
      if (crossed(4.72)) {
        playTone('sine', 820, 260, 0.36, 0.12);
        playTone('sawtooth', 140, 48, 0.55, 0.11);
      }
      if (crossed(4.92)) {
        sfx.heavy();
        playNoise(0.75, 0.16, 320);
      }
      if (crossed(6.65)) playTone('sawtooth', 130, 52, 0.42, 0.08);
      if (crossed(8.45)) playTone('triangle', 260, 80, 0.28, 0.09);
      if (crossed(8.75)) {
        sfx.hit();
        playNoise(0.4, 0.1, 460);
      }
      if (cut.t >= 11.2) endRound(cut.winner);
      return true;
    }
    if (before < 1.52 && cut.t >= 1.52) sfx.throwWhoosh();
    if (before < 1.83 && cut.t >= 1.83) {
      sfx.heavy();
      sfx.crack();
    }
    if (cut.t >= 3.05) endRound(cut.winner);
    return true;
  }
  return false;
}

function drawWarpFinish({ t, values, winner }) {
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const ramp = (l, h) => Math.min(1, Math.max(0, (t - l) / (h - l)));
  const smooth = (l, h) => {
    const u = ramp(l, h);
    return u * u * (3 - 2 * u);
  };
  const dir = winner === 0 ? 1 : -1;
  const u = smooth(0.78, 1.28);
  const phase = smooth(1.08, 1.24) * (1 - smooth(1.57, 1.87));
  const pull = smooth(2.04, 3.09);
  const iris = smooth(1.64, 2.11);
  const black = smooth(3.09, 3.19);
  ctx.save();
  if (t < 3.19) {
    drawBackground();
    const shakeAmp = phase * 4.5 + iris * (3 + pull * 11);
    if (shakeAmp > 0.1) {
      ctx.translate(Math.sin(t * 97) * shakeAmp, Math.cos(t * 83) * shakeAmp * 0.75);
    }
    if (iris > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(18, 6, 16, ${iris * (0.34 + pull * 0.32)})`;
      ctx.fillRect(-30, -30, W + 60, H + 60);
      ctx.restore();
    }
    ctx.translate(640, 0);
    ctx.scale(dir, 1);
    const scale = 1.22 + 1.28 * u;
    const heroX = -227 + 90 * u;
    const feet = 425 + 107 * u;
    const eyeX = heroX + 14.8 * scale;
    const eyeY = feet + (-81.04 + Math.sin(state.globalTime * 4) * 1.2) * scale;
    const zoom = 1 + 0.48 * iris + 1.35 * smooth(2.72, 3.19);
    ctx.translate(eyeX * (1 - iris), eyeY + (360 - eyeY) * iris);
    ctx.scale(zoom, zoom);
    ctx.translate(-eyeX, -eyeY);
    const punch = smooth(1.03, 1.29) * (1 - smooth(1.48, 1.91));
    const approach = 227 - 155 * u - 109 * punch;
    const attacker = {
      ...b,
      awake: false,
      facing: -1,
      action: 'portrait',
      pose: [4 + 14 * punch, 4, [-24, 12], [16 + 46 * punch, -8 + 7 * punch]],
    };
    const hero = { ...a, facing: 1, action: 'portrait', pose: [4, 0, [-15, 14], [21, 4]] };
    if (iris > 0) {
      ctx.save();
      ctx.translate(eyeX, eyeY);
      for (let i = 0; i < 26; i++) {
        const ang = (i / 26) * Math.PI * 2 + t * (1.4 + (i % 3) * 0.55);
        const cycle = (t * (2.1 + (i % 4) * 0.35) + i * 0.17) % 1;
        const r1 = 26 + (1 - cycle) * (210 + iris * 180);
        const r2 = r1 + 28 + (i % 3) * 22;
        ctx.globalAlpha = iris * (1 - cycle) * 0.58;
        ctx.strokeStyle = i % 4 === 0 ? '#fff0dc' : i % 2 === 0 ? '#d9363e' : '#5e162a';
        ctx.lineWidth = i % 4 === 0 ? 1.8 : 2.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1 * 0.82);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2 * 0.82);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = 1 - 0.84 * phase;
    drawStick(hero, heroX, feet, scale);
    ctx.restore();
    if (phase > 0) {
      for (let i = 0; i < 18; i++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(heroX - 160, feet - i * 17 - 17, 320, 12);
        ctx.clip();
        ctx.globalAlpha = 0.53 * phase;
        drawStick(hero, heroX + phase * 22 * Math.sin(i * 2.5 + t * 26), feet, scale);
        ctx.restore();
      }
    }
    if (iris > 0) {
      ctx.save();
      ctx.translate(eyeX, eyeY);
      const r = iris * (72 + pull * 86);
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      shade.addColorStop(0, '#100c1a');
      shade.addColorStop(0.61, '#61172cc9');
      shade.addColorStop(1, '#bd253100');
      ctx.fillStyle = shade;
      ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.scale(0.12 + 0.21 * iris, 0.12 + 0.21 * iris);
      drawRedIris(-2.0944 * (1 - pull) ** 3);
      ctx.restore();
      for (const [start, dur, maxR, col] of [
        [1.64, 0.55, 210, '#ff6e61'],
        [1.92, 0.62, 285, '#ffdcb8'],
        [2.65, 0.54, 190, '#ff3844'],
      ]) {
        const p = ramp(start, start + dur);
        if (p > 0 && p < 1) {
          ctx.save();
          ctx.translate(eyeX, eyeY);
          ctx.globalAlpha = (1 - p) * (1 - p) * 0.85;
          ctx.strokeStyle = col;
          ctx.lineWidth = 4.5 * (1 - p) + 1;
          ctx.beginPath();
          ctx.ellipse(0, 0, 18 + maxR * p, (18 + maxR * p) * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    if (pull < 1) {
      ctx.save();
      const angle = pull * 5.7;
      const rad = (approach - eyeX) * (1 - pull);
      ctx.translate(
        eyeX + rad * Math.cos(angle),
        eyeY + (feet - 48 * scale - eyeY) * (1 - pull) + rad * 0.54 * Math.sin(angle)
      );
      ctx.rotate(angle * 1.35);
      const size = scale * (1 - pull);
      drawStick(attacker, 0, 48 * size, size);
      ctx.restore();
    }
    if (iris > 0) {
      ctx.save();
      ctx.translate(eyeX, eyeY);
      ctx.rotate(-t * 4.5);
      for (let j = 0; j < 14; j++) {
        ctx.rotate((2 * Math.PI) / 14);
        ctx.beginPath();
        for (let k = 0; k <= 55; k++) {
          const v = k / 55;
          const r = 9 + v * v * iris * (185 + (j % 3) * 27);
          const theta = v * 4.1;
          ctx.lineTo(r * Math.cos(theta), r * Math.sin(theta) * 0.78);
        }
        ctx.strokeStyle = j % 3 === 0 ? '#fff1d5' : j % 3 === 1 ? '#291723' : '#c83835';
        ctx.globalAlpha = iris * 0.78;
        ctx.lineWidth = j % 3 === 1 ? 3 : 1.3;
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.translate(eyeX, eyeY);
      for (let m = 0; m < 24; m++) {
        const life = (t * 1.65 + m * 0.137) % 1;
        const dist = (1 - life) * (1 - life) * (230 + pull * 150) + (m % 5) * 14;
        const ang = m * 2.399 + life * 4.8 - t * 3.2;
        const px = Math.cos(ang) * dist;
        const py = Math.sin(ang) * dist * 0.78;
        ctx.globalAlpha = iris * Math.sin(life * Math.PI) * 0.85;
        ctx.fillStyle = m % 3 === 0 ? '#fff0d8' : m % 2 === 0 ? '#e03e44' : '#201222';
        const sz = 1.8 + (m % 3) * 1.2;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.save();
    if (iris > 0) {
      const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.16, W / 2, H / 2, W * 0.62);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(0.72, `rgba(95,12,26,${iris * 0.32})`);
      vig.addColorStop(1, `rgba(10,6,16,${iris * 0.78})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    }
    const openFlash = smooth(1.62, 1.72) * (1 - smooth(1.72, 1.94));
    const closeFlash = smooth(2.96, 3.06) * (1 - smooth(3.06, 3.19));
    if (openFlash > 0.01) {
      ctx.fillStyle = `rgba(255,96,88,${openFlash * 0.26})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (closeFlash > 0.01) {
      ctx.fillStyle = `rgba(255,244,232,${closeFlash * 0.38})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = 'rgba(12,13,24,' + black + ')';
    ctx.fillRect(0, 0, W, H);
  } else {
    const appear = smooth(3.19, 3.62);
    const pullback = smooth(3.58, 7.35);
    const scale = Math.pow(0.019, pullback);
    ctx.fillStyle = '#0c0d18';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = appear;
    const fog = ctx.createRadialGradient(640, 355, 20, 640, 355, 610);
    fog.addColorStop(0, '#78849a');
    fog.addColorStop(0.55, '#30364c');
    fog.addColorStop(1, '#0d101f');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, W, H);
    const crimsonHalo = ctx.createRadialGradient(640, 350, 8, 640, 350, 420);
    crimsonHalo.addColorStop(0, `rgba(186,44,58,${appear * 0.22 * (1 - pullback * 0.55)})`);
    crimsonHalo.addColorStop(1, 'rgba(186,44,58,0)');
    ctx.fillStyle = crimsonHalo;
    ctx.fillRect(0, 0, W, H);
    function pillar(x, y, w) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w, w);
      ctx.lineWidth = 1.3 / w;
      ctx.strokeStyle = '#0e1121';
      for (const [path, color] of [
        ['M-1 0 L0 -.32 L1 0 L0 .32Z', '#9da4b0'],
        ['M-1 0 L0 .32 V12 H-1Z', '#343c55'],
        ['M1 0 L0 .32 V12 H1Z', '#181c31'],
      ]) {
        const face = new Path2D(path);
        ctx.fillStyle = color;
        ctx.fill(face);
        ctx.stroke(face);
      }
      ctx.restore();
    }
    for (let row = 0; row < 7; row++) {
      const depth = Math.pow(2, row);
      const z = scale / (0.5 + 0.5 * scale);
      for (const side of [-1, 1]) {
        const x = 640 + side * (370 + (row % 3) * 119) * depth * z;
        const y = 360 + (side * 137 + Math.sin(row * 3.42 + side) * 230) * depth * z;
        const w = (55 + row * 3) * depth * z;
        if (Math.abs(x - 640) < 235 || Math.abs(x - 640) > 780 || y > H) continue;
        ctx.globalAlpha = appear * 0.38 * Math.min(1, (Math.abs(x - 640) - 235) / 170);
        pillar(x, y, w);
      }
    }
    for (let s = 0; s < 36; s++) {
      const px = (s * 197 + t * (8 + (s % 5) * 3)) % W;
      const py = (s * 113 - t * (6 + (s % 4) * 2) + H * 2) % H;
      ctx.globalAlpha = appear * (0.18 + 0.32 * Math.abs(Math.sin(t * 1.8 + s)));
      ctx.fillStyle = s % 4 === 0 ? '#f07c7e' : '#cbd4e8';
      ctx.fillRect(px, py, s % 3 === 0 ? 2.5 : 1.6, s % 3 === 0 ? 2.5 : 1.6);
    }
    ctx.globalAlpha = appear;
    const foot = 348 + 84 * scale;
    pillar(640, foot, 111 * scale);
    const size = 1.65 * scale;
    drawStick({ ...b, awake: false, action: 'portrait', facing: -dir, pose: [-6, 6, [-10, 31], [13, 30]] }, 640, foot, size);
    const riftP = ramp(3.19, 3.95);
    if (riftP > 0 && riftP < 1) {
      ctx.save();
      ctx.globalAlpha = (1 - riftP) * (1 - riftP) * 0.75;
      ctx.strokeStyle = '#ff6a64';
      ctx.lineWidth = 3.5 * (1 - riftP) + 1;
      ctx.beginPath();
      ctx.ellipse(640, 350, 24 + 320 * riftP, 14 + 170 * riftP, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = appear * smooth(5.85, 7.1);
    ctx.fillStyle = '#100f18';
    ctx.beginPath();
    ctx.arc(640, foot - 2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.4;
    ctx.drawImage(fiber, 0, 0);
    const endVig = ctx.createRadialGradient(640, 355, W * 0.18, 640, 355, W * 0.62);
    endVig.addColorStop(0, 'rgba(0,0,0,0)');
    endVig.addColorStop(1, `rgba(6,6,14,${appear * 0.72})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = endVig;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  if (state.phase === 'finish') {
    if (t < 2.95) {
      stamp(t < 1.17 ? '终局演出' : t < 1.89 ? '虚 化' : '神 威', 640, 53, 166);
      for (let i = 0; i < 2; i++) {
        const x = i ? 1050 : 230;
        inkText('P' + (i + 1) + '  ' + state.players[i].name, x, 63, 22, INK);
        inkText(values[i] + '%', x, 119, 54, i === winner ? INK : RED, 'center', song, 900);
      }
    } else if (t >= 3.19) {
      ctx.save();
      const growth = smooth(3.55, 7.42);
      ctx.globalAlpha = 0.92 * smooth(3.55, 4.65);
      ctx.filter = 'blur(' + (1.1 + 0.8 * growth) + 'px)';
      ctx.shadowColor = '#ede4cf66';
      ctx.shadowBlur = 8;
      const size = 26 + 90 * growth;
      inkText('放', W * 0.17, H * 0.48, size, PAPER, 'center', song, 900);
      inkText('逐', W * 0.83, H * 0.48, size, PAPER, 'center', song, 900);
      ctx.restore();
    }
  }
}

function drawBlinkFinish({ t, winner }) {
  const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = (a, b) => {
    const u = ramp(a, b);
    return u * u * (3 - 2 * u);
  };
  const target = 176;
  const hit = 3.91;
  const dive = ramp(3.6, hit) ** 2;
  const fall = ramp(4.06, 4.51) ** 2;
  const shock = t < hit ? 0 : (1 - ramp(hit, 4.35)) ** 2;
  const zoom = 1 + 0.19 * ease(2.64, 3.6) + 0.16 * shock - 0.19 * ease(4.06, 4.6);
  ctx.save();
  ctx.translate(640 + shock * 15 * Math.sin(t * 155), shock * 19 * Math.cos(t * 123));
  ctx.scale(winner ? -1 : 1, 1);
  ctx.translate(target, 300);
  ctx.scale(zoom, zoom);
  ctx.translate(-target, -300);
  ctx.save();
  ctx.scale(winner ? -1 : 1, 1);
  ctx.translate(-640, 0);
  drawBackground();
  ctx.restore();
  const foe = state.players[1 - winner];
  const hero = state.players[winner];
  const fy = 425 + 48 * ease(0.78, 1.5);
  const head = fy - (foe.charId === 'bomb' ? 105 : 135);
  const foeX = 227 - 51 * ease(0.78, 1.5);
  let x = -227;
  let y = 425;
  let look = -1;
  const pose = (actor, facing, arms) => ({ ...actor, awake: false, action: 'portrait', facing, pose: arms });
  const ready = [13, 6, [-33, -5], [25, 9]];
  for (const [at, bx, by] of blinkStops) {
    const last = at === 3.07;
    const start = last ? 2.64 : 1.12;
    if (t < start) continue;
    const u = ramp(start, last ? 3.04 : 1.52);
    if (t < at) {
      ctx.save();
      ctx.translate(
        (last ? -32 : -176) * (1 - u) + (last ? target : bx) * u,
        (last ? 326 : 359) * (1 - u) + (by - 55) * u - 230 * u * (1 - u)
      );
      ctx.rotate(last ? -1.1 + u : Math.atan2(by - 414, bx + 176) + u * 6.28);
      ctx.shadowColor = '#ffbd15';
      ctx.shadowBlur = 13;
      ctx.scale(1.35, 1.35);
      goldenKunai();
      ctx.restore();
      continue;
    }
    if (t < at + 0.21) {
      ctx.save();
      ctx.globalAlpha = 1 - ramp(at, at + 0.21);
      drawStick(pose(hero, x < target ? 1 : -1, ready), x, y, 1.45);
      ctx.strokeStyle = '#ffb710';
      ctx.shadowColor = '#ffcd22';
      ctx.shadowBlur = 14;
      for (const k of [-1, 0, 1]) {
        ctx.lineWidth = k ? 2 : 8;
        ctx.beginPath();
        ctx.moveTo(x, y - 70 + k * 16);
        ctx.lineTo(bx, by - 70 + k * 5);
        ctx.stroke();
      }
      ctx.translate(bx, by - 70);
      ctx.fillStyle = '#fff9ba';
      for (let j = 0; j < 4; j++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(0, -95);
        ctx.lineTo(9, 0);
        ctx.fill();
      }
      ctx.restore();
    }
    x = bx;
    y = by;
    if (t > at + 0.13) look = x < target ? 1 : -1;
  }
  ctx.save();
  ctx.translate(foeX, fy + 650 * fall);
  ctx.rotate(fall * 3.7);
  const flinch = 12 * Math.sin(t * 26) * ease(1.5, 1.8) * (1 - ease(2.6, 3));
  drawStick(
    pose(foe, look, [4 + flinch - 15 * ease(3, 3.5), 4, [-22, 13], [24, -13 - 26 * ease(3, 3.5)]]),
    0,
    0,
    1.22 + 0.43 * ease(0.78, 1.5)
  );
  ctx.restore();
  const overhead = t >= 3.07;
  const land = ease(4.08, 4.7);
  const toss = ease(0.87, 1.12) * (1 - ease(1.23, 1.49)) + ease(2.43, 2.64) * (1 - ease(2.76, 3));
  const arms = overhead
    ? [12, 5, [-36, -24], [16, 40 - 32 * land]]
    : [13, 6, [-33, -5], [25 + 14 * toss, 9 - (t > 2 ? 37 : 12) * toss]];
  y += (head - 20 - 177) * dive + 122 * land;
  drawStick(pose(hero, x < target ? 1 : -1, arms), x, y, 1.22 + 0.38 * ease(0.78, 1.46));
  const charge = ease(3.07, 3.54) * (1 - ease(4.04, 4.34));
  if (charge > 0) {
    ctx.save();
    ctx.translate(target, y + 20 + fall * 320);
    ctx.scale(charge, charge);
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 105);
    for (const [r, c] of [
      [0, '#fff'],
      [0.31, '#bfffff'],
      [0.53, '#138af7'],
      [0.56, '#6afaffbb'],
      [1, '#26aaff00'],
    ]) {
      glow.addColorStop(r, c);
    }
    ctx.fillStyle = glow;
    ctx.fillRect(-105, -105, 210, 210);
    ctx.strokeStyle = '#e5ffff';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 13; i++) {
      ctx.rotate(2.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 11 + 32 * Math.sin(i + t * 9) ** 2, t * 5, t * 16 + i, t * 16 + i + 2.9);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (t >= hit && t < 4.51) {
    ctx.save();
    ctx.translate(target, head);
    const u = ramp(hit, 4.51);
    ctx.globalAlpha = (1 - u) ** 2;
    ctx.strokeStyle = '#42caff';
    ctx.lineWidth = 12 * (1 - u);
    ctx.beginPath();
    ctx.ellipse(0, 0, 65 + 520 * u, 21 + 98 * u, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 41; i++) {
      const dx = 172 * Math.sin(i * 37);
      ctx.fillStyle = i % 2 ? '#ccffff' : '#169fff';
      ctx.beginPath();
      ctx.moveTo(dx * 0.28, 0);
      ctx.lineTo(dx, 120 + 580 * u + 160 * Math.cos(i));
      ctx.lineTo(dx * 0.28 + 9, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawGiantPunchFinish({ t, winner, awakened }) {
  const hero = state.players[winner];
  const foe = state.players[1 - winner];
  const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = (a, b) => {
    const u = ramp(a, b);
    return u * u * (3 - 2 * u);
  };
  const close = ease(0.78, 1.44);
  const grow = ease(1.16, 2.48);
  const wind = ease(2.22, 2.62);
  const strike = ramp(2.62, 2.83) ** 3;
  const launch = ramp(2.97, 3.49);
  const recover = ease(3.38, 4.06);
  const power = strike * (1 - recover);
  const hit = t >= 2.83 ? (1 - ramp(2.97, 3.38)) ** 2 : 0;
  const dir = winner ? -1 : 1;
  const gold = awakened ? '#fff' : '#edb349';
  const accent = awakened ? '#bceaff' : '#ffba35';
  drawBackground();
  ctx.save();
  ctx.fillStyle = '#120d20';
  ctx.globalAlpha = 0.38 * grow * (1 - launch);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.save();
  ctx.translate(640 + hit * 13 * Math.sin(t * 147), hit * 10 * Math.cos(t * 118));
  ctx.scale(dir, 1);
  const zoom = 1 + 0.13 * grow * (1 - launch) + 0.07 * hit;
  ctx.translate(0, 350);
  ctx.scale(zoom, zoom);
  ctx.translate(0, -350);
  const x = -227 - 118 * close + 86 * power;
  const y = 425 + 86 * close;
  const scale = 1.22 + 1.04 * close;
  const lean = 8 - 17 * wind * (1 - strike) + 16 * power;
  const blow = ease(0.78, 1.16) * (1 - ease(1.16, 1.52));
  const radius = 14 + grow * (1 - recover) * (191 + 4 * Math.sin(21 * t));
  const fx = x + scale * (33 - 27 * blow) + grow * (1 - recover) * (145 - 65 * wind + 227 * strike + 120 * launch);
  const fy = y - scale * (56 + 24 * blow) - grow * (1 - recover) * (34 + 44 * power);
  if (t > 2.62 && launch < 1) {
    ctx.save();
    ctx.globalAlpha = (1 - launch) * 0.8;
    for (let i = 0; i < 50; i++) {
      const h = (i * 137) % 710;
      const end = fx + radius - ((i * 67) % 360);
      ctx.fillStyle = i % 3 ? accent : INK;
      ctx.beginPath();
      ctx.moveTo(end, h);
      ctx.lineTo(end - 620, h + 50);
      ctx.lineTo(end - 620, h + 52 + (i % 8));
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(227 + 77 * grow + 840 * launch, 425 + 60 * close - 460 * launch);
  ctx.rotate(hit * 0.32 + launch * 7);
  drawStick({ ...foe, action: 'portrait', facing: -1, pose: [4 - 15 * grow, 4, [-17, 15], [22, -12 - 21 * grow]] }, 0, 0, 1.22 + 0.65 * close);
  ctx.restore();
  drawStick(
    { ...hero, awake: awakened, action: 'portrait', facing: 1, pose: [lean, 3, [-28, -12], [25 - 19 * blow, 6 - 26 * blow]] },
    x,
    y,
    scale
  );
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK, 26], [awakened ? '#fff' : hero.color, 15]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = (width * scale) / 2;
    ctx.beginPath();
    ctx.moveTo(x + (lean + 25 - 19 * blow) * scale, y + (-56 + lean * 0.24 - 26 * blow) * scale);
    ctx.lineTo(fx, fy);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(-0.1);
  ctx.scale(radius / 20, radius / 20);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.25;
  const fist = new Path2D(
    'M-19 10 Q-25 0 -18 -12 Q-17 -18 -9 -18 L10 -19 Q20 -19 20 -13 L20 10 Q20 18 11 18 H-9 Q-17 18 -19 10Z'
  );
  const shade = ctx.createLinearGradient(0, -19, 0, 19);
  shade.addColorStop(0, awakened ? '#fff' : '#ffe59b');
  shade.addColorStop(0.57, gold);
  shade.addColorStop(1, awakened ? '#a4bdd5' : '#b36213');
  ctx.fillStyle = shade;
  ctx.fill(fist);
  ctx.stroke(fist);
  for (const h of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(20, h);
    ctx.quadraticCurveTo(15, h - 1, 7, h);
    ctx.stroke();
  }
  const thumb = new Path2D('M-14 -10 Q-10 -16 0 -13 L6 -3 Q6 4 -2 3 L-8 -2');
  ctx.fillStyle = gold;
  ctx.fill(thumb);
  ctx.stroke(thumb);
  ctx.restore();
  if (hit) {
    ctx.save();
    ctx.translate(291, 311);
    ctx.globalAlpha = hit;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10 * hit;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46 + 110 * (1 - hit), 210 + 220 * (1 - hit), -0.24, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 28; i++) {
      ctx.rotate(Math.PI / 14);
      ctx.fillStyle = i % 2 ? '#fff' : accent;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(100 + ((i * 73) % 280), 0);
      ctx.lineTo(0, 17);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawRitualTimeoutFinish({ t, winner }) {
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const ramp = (l, h) => Math.min(1, Math.max(0, (t - l) / (h - l)));
  const smooth = (l, h) => {
    const u = ramp(l, h);
    return u * u * (3 - 2 * u);
  };
  const dir = winner === 0 ? 1 : -1;
  const heroX = -320;
  const oppX = 320;
  const feet = 480;
  const scale = 1.55;
  const circleOn = smooth(3.1, 3.62);
  const lick = smooth(2.52, 2.74) * (1 - smooth(2.96, 3.14));
  const laughOn = t >= 3.62 && t < 6.35;
  const frenzy = smooth(3.68, 5.58);
  const explode = ramp(5.58, 6.85);
  const stabTimes = [3.78, 4.16, 4.52, 4.86, 5.18];
  let stabPulse = 0;
  let shake = 0;
  if (t >= 1.45 && t < 1.7) shake = Math.max(shake, 8 * (1 - ramp(1.45, 1.7)));
  if (laughOn) shake = Math.max(shake, 2.5 + frenzy * 6.5);
  for (let i = 0; i < stabTimes.length; i++) {
    const at = stabTimes[i];
    if (t >= at && t < at + 0.22) {
      const u = 1 - ramp(at, at + 0.22);
      stabPulse = Math.max(stabPulse, u);
      shake = Math.max(shake, (10 + i * 2.4) * u);
    }
  }
  if (t >= 5.58 && t < 6.45) shake = Math.max(shake, 22 * (1 - ramp(5.58, 6.45)));

  const drawScytheBlade = (x, y, ang, bloody = false, sz = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(sz, sz);
    ctx.strokeStyle = '#181920';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.lineTo(28, 0);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const ox = 8 + k * 10;
      const oy = -8 + k * 2;
      ctx.fillStyle = bloody ? '#8e101c' : '#c82c36';
      ctx.strokeStyle = '#141418';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(ox + 22, oy - 26, ox - 10, oy - 44);
      ctx.quadraticCurveTo(ox + 4, oy - 22, ox - 6, oy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    if (bloody) {
      ctx.fillStyle = '#e61e2e';
      ctx.beginPath();
      ctx.arc(14, -22, 4, 0, Math.PI * 2);
      ctx.arc(24, -10, 3.2, 0, Math.PI * 2);
      ctx.arc(6, -32, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawBloodSpray = (cx, cy, age, count = 18, spread = 160, seed = 0) => {
    if (age <= 0 || age > 1.15) return;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.sin(i * 3.7 + seed) * 0.4;
      const spd = 0.45 + (((i * 73 + seed * 19) % 100) / 100) * 0.85;
      const r = spread * spd * (1 - (1 - Math.min(1, age)) ** 2.2);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r + age * age * 190;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.15) * 0.92;
      ctx.fillStyle = i % 3 === 0 ? '#ff3b4a' : i % 2 === 0 ? '#b81222' : '#5e0a14';
      const sz = 3.2 + (i % 4) * 2.2;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  ctx.save();
  drawBackground();
  if (shake > 0.1) ctx.translate(Math.sin(t * 119) * shake, Math.cos(t * 97) * shake * 0.85);
  const zoom = 1 + frenzy * 0.06 + stabPulse * 0.045 + (t >= 5.58 ? 0.05 * (1 - ramp(5.58, 6.3)) : 0);
  if (zoom > 1.001) {
    ctx.translate(W / 2, H / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H / 2);
  }
  const darkAlpha = smooth(0.9, 1.5) * 0.22 + circleOn * 0.42 + explode * 0.16;
  ctx.fillStyle = `rgba(18, 5, 11, ${Math.min(0.8, darkAlpha)})`;
  ctx.fillRect(-40, -40, W + 80, H + 80);

  if (laughOn && explode < 0.6) {
    ctx.save();
    ctx.translate(W / 2, H / 2 - 20);
    const lineCount = 28;
    for (let i = 0; i < lineCount; i++) {
      const ang = (i / lineCount) * Math.PI * 2 + Math.sin(t * 22 + i) * 0.05;
      const inner = 220 + ((i * 47 + Math.floor(t * 30) * 19) % 140);
      ctx.globalAlpha = (0.16 + frenzy * 0.22 + stabPulse * 0.26) * (1 - explode);
      ctx.strokeStyle = i % 3 === 0 ? '#ff3f4f' : i % 2 === 0 ? '#150810' : '#ffe4c8';
      ctx.lineWidth = i % 4 === 0 ? 3.5 : 1.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner * 0.72);
      ctx.lineTo(Math.cos(ang) * 760, Math.sin(ang) * 540);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(640, 0);
  ctx.scale(dir, 1);
  ctx.strokeStyle = 'rgba(255,255,255,.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-640, feet + 2);
  ctx.lineTo(640, feet + 2);
  ctx.stroke();

  if (circleOn > 0) {
    ctx.save();
    ctx.translate(heroX, feet - 4);
    ctx.scale(1, 0.32);
    const mr = 185 * circleOn;
    ctx.globalAlpha = circleOn * 0.96;
    const mg = ctx.createRadialGradient(0, 0, 0, 0, 0, mr);
    mg.addColorStop(0, 'rgba(215,24,44,.48)');
    mg.addColorStop(0.75, 'rgba(120,10,24,.36)');
    mg.addColorStop(1, 'rgba(120,10,24,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(0, 0, mr, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(t * (1.05 + frenzy * 2.2));
    ctx.strokeStyle = stabPulse > 0.15 ? '#fff0d0' : '#ff3f4f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, mr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, mr * 0.84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const px = Math.cos(ang) * mr * 0.84;
      const py = Math.sin(ang) * mr * 0.84;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for (let k = 0; k < 12; k++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(mr * 0.84, 0);
      ctx.lineTo(mr, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  const laughBob = laughOn ? Math.sin(t * 68) * (8 + frenzy * 7) : 0;
  const laughX = laughOn ? Math.cos(t * 57) * (4 + frenzy * 6) : 0;
  const heroTilt = lick ? -0.16 : laughOn ? -0.34 - frenzy * 0.14 - stabPulse * 0.22 : t >= 0.95 && t < 1.48 ? 0.22 : 0;
  const stabArm = stabPulse > 0 ? [-22 + stabPulse * 28, -24 + stabPulse * 14] : [22, -16 + Math.sin(t * 45) * 8];
  const hero = {
    ...a,
    facing: 1,
    action: 'portrait',
    hideWeapon: (t >= 0.92 && t < 3.1) || laughOn,
    pose: [laughBob, heroTilt, [-18 - frenzy * 6, 14 - stabPulse * 10], laughOn ? stabArm : lick ? [16, -36] : [28, -12]],
  };
  drawStick(hero, heroX + laughX, feet, scale);

  if (explode < 0.92) {
    ctx.save();
    ctx.globalAlpha = 1 - smooth(5.66, 6.32);
    const stunned = t >= 1.46 && t < 2.65;
    const twitch = stabPulse * 18 * Math.sin(t * 95);
    const opp = {
      ...b,
      awake: false,
      facing: -1,
      action: 'portrait',
      pose: [stabPulse * 10 + (stunned ? 3 : 0), stabPulse > 0 ? -0.28 : stunned ? -0.08 : 0, [-18, 18], [18, 16]],
    };
    drawStick(opp, oppX + twitch, feet, scale);
    ctx.restore();
  }

  if (t >= 0.92 && t < 3.1) {
    let sx = heroX + 45;
    let sy = feet - 86;
    let ang = 0.2;
    let bloody = t >= 1.46;
    if (t < 1.46) {
      const u = smooth(0.92, 1.46);
      sx = heroX + 45 + (oppX - heroX - 55) * u;
      sy = feet - 86 - Math.sin(u * Math.PI) * 38;
      ang = u * Math.PI * 6;
    } else if (t < 2.02) {
      sx = oppX - 12;
      sy = feet - 86 + Math.sin(t * 30) * 2;
      ang = 0.35;
      bloody = true;
    } else if (t < 2.52) {
      const u = smooth(2.02, 2.52);
      sx = oppX - 12 - (oppX - heroX - 54) * u;
      sy = feet - 86 - Math.sin(u * Math.PI) * 24;
      ang = (1 - u) * Math.PI * 6;
    } else {
      sx = heroX + 42;
      sy = feet - 108 + Math.sin(t * 24) * 3;
      ang = -0.45;
      bloody = true;
    }
    ctx.save();
    ctx.strokeStyle = '#22242b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(heroX + 18, feet - 72);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.restore();
    drawScytheBlade(sx, sy, ang, bloody, 1.15);
  }

  if (t >= 1.55 && t < 2.45) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, ramp(1.55, 1.7)) * (1 - ramp(2.25, 2.45));
    ctx.fillStyle = '#141418';
    ctx.fillText('？', dir * oppX + 2, feet - 176);
    ctx.fillStyle = '#ffe8a3';
    ctx.fillText('？', dir * oppX, feet - 178);
    ctx.restore();
  }

  if (lick > 0.1) {
    ctx.save();
    ctx.fillStyle = '#ff2a3c';
    ctx.globalAlpha = lick;
    ctx.beginPath();
    ctx.arc(heroX + 28, feet - 116, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (laughOn) {
    ctx.save();
    ctx.strokeStyle = '#141418';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    const sx = heroX + laughX + 54 - stabPulse * 46;
    const sy = feet - 82 + laughBob + stabPulse * 10;
    ctx.beginPath();
    ctx.moveTo(sx - 14, sy - 24);
    ctx.lineTo(sx + 24, sy + 16);
    ctx.stroke();
    ctx.restore();
  }

  drawBloodSpray(oppX - 8, feet - 84, t - 1.46, 18, 135, 1);
  for (let i = 0; i < stabTimes.length; i++) {
    const at = stabTimes[i];
    drawBloodSpray(heroX + 10, feet - 78, t - at, 16 + i * 2, 120 + i * 14, i + 4);
    drawBloodSpray(oppX, feet - 80, t - at, 18 + i * 3, 145 + i * 18, i + 12);
  }
  if (t >= 5.58) {
    const age = t - 5.58;
    drawBloodSpray(oppX, feet - 76, age, 58, 360, 99);
    for (const [d, maxR, col] of [
      [0, 290, '#ff2e3d'],
      [0.08, 390, '#ffd7b8'],
      [0.16, 220, '#9e0e1e'],
    ]) {
      const p = ramp(5.58 + d, 6.22 + d);
      if (p > 0 && p < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - p) * (1 - p) * 0.92;
        ctx.strokeStyle = col;
        ctx.lineWidth = 8 * (1 - p) + 1.5;
        ctx.beginPath();
        ctx.arc(oppX, feet - 76, 20 + maxR * p, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  if (laughOn) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.textAlign = 'center';
    const lx = dir * heroX - dir * 30;
    const pop = (at, txt, ox, oy, sz, rot) => {
      if (t < at || t > at + 0.85) return;
      const u = 1 - ramp(at, at + 0.85);
      ctx.save();
      ctx.translate(lx + ox + Math.sin(t * 70) * 4, feet + oy + Math.cos(t * 62) * 4);
      ctx.rotate(rot);
      ctx.globalAlpha = Math.min(1, u * 2);
      ctx.font = `900 ${sz}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
      ctx.fillStyle = '#141418';
      ctx.fillText(txt, 3, 3);
      ctx.fillStyle = u > 0.5 ? '#fff0d8' : '#ff3d4b';
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    };
    pop(3.66, '哈哈哈！', -45, -205, 34, -0.18);
    pop(4.06, '哈哈哈哈！！', 55, -248, 40, 0.14);
    pop(4.46, '疼吧？哈哈！', -25, -275, 38, -0.12);
    pop(4.84, '献给邪神！！', 65, -215, 42, 0.18);
    pop(5.16, '去死吧——！！', 10, -255, 48, -0.08);
    ctx.restore();
  }
  ctx.restore();

  if (stabPulse > 0.1) {
    ctx.fillStyle = `rgba(220, 18, 36, ${stabPulse * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }
  const finalFlash = smooth(5.56, 5.62) * (1 - smooth(5.62, 6.05));
  if (finalFlash > 0.01) {
    ctx.fillStyle = `rgba(255, 228, 224, ${finalFlash * 0.54})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.16, W / 2, H / 2, W * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(38,4,10,${0.45 + circleOn * 0.38 + frenzy * 0.1})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (state.phase === 'finish') {
    if (t < 5.58) {
      stamp(t < 2.02 ? '抛 镰' : t < 2.52 ? '挂 血' : t < 3.1 ? '舔 血' : t < 3.62 ? '邪神阵' : '狂 笑 祭 祀', 640, 53, 182);
    } else {
      stamp('邪神祭祀 · 终结演出', 640, 267, 228);
    }
    ctx.textAlign = 'center';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#f3f5f7';
    ctx.fillText(`P${winner + 1} ${a.name}   vs   ${b.name} P${2 - winner}`, 640, H - 42);
  }
}

function drawBombTimeoutFinish({ t, winner }) {
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const ramp = (l, h) => Math.min(1, Math.max(0, (t - l) / (h - l)));
  const smooth = (l, h) => {
    const u = ramp(l, h);
    return u * u * (3 - 2 * u);
  };
  const dir = winner === 0 ? 1 : -1;
  const feet = 490;
  const scale = 1.52;
  const oppX = 270;
  const dropTimes = [0.95, 1.12, 1.29, 1.46, 1.63, 1.8, 1.97, 2.14];
  const botOffsets = [-155, -112, -70, -30, 30, 70, 112, 155];
  const walkBack = smooth(2.45, 3.62);
  const heroX = 60 - walkBack * 430;
  const press = smooth(3.72, 3.9);
  const boomAge = t - 4.25;
  const boomOn = t >= 4.25;
  const shake = boomOn && boomAge < 0.85 ? 24 * (1 - boomAge / 0.85) : t >= 3.85 && t < 4.25 ? 2.5 : 0;

  ctx.save();
  drawBackground();
  if (shake > 0.1) ctx.translate(Math.sin(t * 115) * shake, Math.cos(t * 97) * shake * 0.85);
  const dark = smooth(0.8, 1.5) * 0.22 + (boomOn ? smooth(4.25, 4.55) * 0.16 : 0);
  ctx.fillStyle = `rgba(18,16,24,${dark})`;
  ctx.fillRect(-40, -40, W + 80, H + 80);

  ctx.translate(640, 0);
  ctx.scale(dir, 1);
  ctx.strokeStyle = 'rgba(255,255,255,.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-640, feet + 2);
  ctx.lineTo(640, feet + 2);
  ctx.stroke();

  if (!boomOn) {
    const tint = a.id ? '#69caff' : '#ff7863';
    for (let i = 0; i < dropTimes.length; i++) {
      const at = dropTimes[i];
      if (t < at - 0.14) continue;
      const dropU = smooth(at - 0.14, at);
      const bx = oppX + botOffsets[i];
      const by = feet - (1 - dropU) * 160;
      const alarm = t >= 3.85;
      const blink = Math.sin(t * (alarm ? 26 : 7) + i * 1.3);
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(1.18, 1.18);
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(4, -31);
      ctx.stroke();
      ctx.fillStyle = alarm ? '#fff6ad' : blink > 0 ? '#fff6ad' : tint;
      ctx.beginPath();
      ctx.arc(4, -31, 4, 0, 7);
      ctx.fill();
      ctx.stroke();
      if (alarm) {
        ctx.strokeStyle = 'rgba(255,90,60,.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(4, -31, 8 + Math.sin(t * 50) * 3.5, 0, 7);
        ctx.stroke();
      }
      frame(-12, -7, 24, 6, INK);
      ctx.rotate(0.07 * blink);
      frame(-15, -23, 30, 17, tint, INK, 3);
      frame(-10, -19, 20, 9, INK);
      ctx.fillStyle = PAPER;
      for (const x of [-6, 3]) ctx.fillRect(x, -17, 3, blink < -0.95 ? 1 : 5);
      ctx.restore();
    }
  }

  if (!boomOn) {
    const worry = t >= 3.85 ? Math.sin(t * 72) * 5 : 0;
    const opp = {
      ...b,
      awake: false,
      facing: -1,
      action: 'portrait',
      pose: [t >= 3.85 ? 4 : 0, t >= 3.85 ? -0.18 : 0, [-16, 16], [16, 16]],
    };
    drawStick(opp, oppX + worry, feet, scale);
    if (t >= 1.55 && t < 3.78) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.font = '800 32px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141418';
      ctx.fillText('？', dir * oppX + 2, feet - 174);
      ctx.fillStyle = '#ffe8a3';
      ctx.fillText('？', dir * oppX, feet - 176);
      ctx.restore();
    }
  } else if (boomAge < 1.15) {
    const flyU = boomAge / 1.15;
    const fy = feet - flyU * flyU * 1150 - flyU * 260;
    const fx = oppX + flyU * 95;
    for (let k = 0; k < 8; k++) {
      const su = Math.max(0, flyU - k * 0.05);
      const sy = feet - su * su * 1150 - su * 260;
      const sx = oppX + su * 95;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - flyU) * 0.55);
      ctx.fillStyle = k % 2 ? '#ffd280' : '#fff4e0';
      ctx.beginPath();
      ctx.arc(sx, sy - 30, 10 + k * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(boomAge * 16);
    const opp = { ...b, awake: false, facing: -1, action: 'portrait', pose: [0, -0.4, [-28, -18], [28, -18]] };
    drawStick(opp, 0, 0, scale * (1 - flyU * 0.45));
    ctx.restore();
  } else {
    const stAge = boomAge - 1.15;
    if (stAge < 0.9) {
      const s = Math.sin((stAge / 0.9) * Math.PI);
      ctx.save();
      ctx.translate(oppX + 115, 92);
      ctx.strokeStyle = '#fff6b8';
      ctx.lineWidth = 3.5;
      const r = 10 + s * 22;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (boomOn) {
    const fAlpha = Math.max(0, 1 - boomAge / 1.55);
    if (fAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = fAlpha;
      const r = 60 + Math.min(1, boomAge / 0.45) * 210;
      const fg = ctx.createRadialGradient(oppX, feet - 60, 10, oppX, feet - 60, r);
      fg.addColorStop(0, '#fff8d6');
      fg.addColorStop(0.32, '#ffaa2c');
      fg.addColorStop(0.68, '#e6342a');
      fg.addColorStop(1, 'rgba(70,18,22,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(oppX, feet - 60, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(46,38,44,.75)';
      ctx.beginPath();
      ctx.arc(oppX - 55, feet - 140 - boomAge * 90, 56 + boomAge * 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(oppX + 55, feet - 155 - boomAge * 95, 60 + boomAge * 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(oppX, feet - 195 - boomAge * 115, 72 + boomAge * 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const [d, maxR, col] of [
      [0, 300, '#ffdf90'],
      [0.08, 420, '#ff5538'],
      [0.18, 240, '#fff8e6'],
    ]) {
      const p = ramp(4.25 + d, 4.95 + d);
      if (p > 0 && p < 1) {
        ctx.save();
        ctx.globalAlpha = (1 - p) * (1 - p) * 0.92;
        ctx.strokeStyle = col;
        ctx.lineWidth = 8 * (1 - p) + 2;
        ctx.beginPath();
        ctx.ellipse(oppX, feet - 55, 20 + maxR * p, (20 + maxR * p) * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    if (boomAge < 1.35) {
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const ang = (i / 42) * Math.PI * 2 + Math.sin(i * 4.1) * 0.3;
        const spd = 0.5 + (((i * 61) % 100) / 100) * 0.9;
        const dist = spd * 340 * (1 - (1 - Math.min(1, boomAge / 1.35)) ** 2.1);
        const px = oppX + Math.cos(ang) * dist;
        const py = feet - 60 + Math.sin(ang) * dist + boomAge * boomAge * 150;
        ctx.globalAlpha = Math.max(0, 1 - boomAge / 1.35);
        ctx.fillStyle = i % 3 === 0 ? '#fff5c0' : i % 2 ? '#ff6f28' : '#2c2428';
        const sz = 3 + (i % 4) * 2;
        ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      ctx.restore();
    }
  }

  const turned = t >= 2.42;
  const walking = t >= 2.45 && t < 3.62;
  const stepBob = walking ? Math.abs(Math.sin(t * 14)) * 5 : 0;
  const heroPose = turned
    ? t >= 3.68
      ? [stepBob, 0, [-16, 14], [22, -32 + press * 6]]
      : [stepBob, 0, [-12 + Math.sin(t * 14) * 12, 18], [12 - Math.sin(t * 14) * 12, 18]]
    : [0, 0.08, [-14, 16], [26, -10]];
  const hero = { ...a, facing: turned ? -1 : 1, action: 'portrait', pose: heroPose };
  drawStick(hero, heroX, feet, scale);

  if (t >= 3.62) {
    const rx = heroX - 42;
    const ry = feet - 108 + press * 6;
    ctx.save();
    ctx.fillStyle = '#2a2c35';
    ctx.strokeStyle = '#14151a';
    ctx.lineWidth = 2;
    ctx.fillRect(rx - 9, ry - 14, 18, 28);
    ctx.strokeRect(rx - 9, ry - 14, 18, 28);
    ctx.fillStyle = t >= 3.85 ? '#fff6ad' : '#ff3b3b';
    ctx.beginPath();
    ctx.arc(rx, ry - 14 + press * 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (t >= 3.82 && t < 4.2) {
      ctx.save();
      ctx.scale(dir, 1);
      ctx.font = '900 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141418';
      ctx.fillText('咔嚓！', dir * rx + 2, ry - 32);
      ctx.fillStyle = '#ffea8a';
      ctx.fillText('咔嚓！', dir * rx, ry - 34);
      ctx.restore();
    }
  }
  ctx.restore();

  const flash = smooth(4.23, 4.28) * (1 - smooth(4.28, 4.72));
  if (flash > 0.01) {
    ctx.fillStyle = `rgba(255,244,210,${flash * 0.68})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (state.phase === 'finish') {
    if (t < 4.25) {
      stamp(t < 2.42 ? '铺 雷' : t < 3.68 ? '退 去' : '起 爆', 640, 53, 166);
    } else {
      stamp('爆炸就是艺术 · 终结演出', 640, 267, 248);
    }
    ctx.textAlign = 'center';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#f3f5f7';
    ctx.fillText(`P${winner + 1} ${a.name}   vs   ${b.name} P${2 - winner}`, 640, H - 42);
  }
}

function drawPenguinTimeoutFinish({ t, winner }) {
  const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = u => u * u * (3 - 2 * u);
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const singing = t >= 1.15;
  const intense = smooth(ramp(1.8, 3.5));
  const running = t >= 3.55;
  const runProg = smooth(ramp(3.55, 5.05));
  const groundY = 542;

  ctx.save();
  if (singing && t < 5.6) {
    const amp = (1.2 + intense * 4.2) * (running ? 1.2 : 0.7);
    ctx.translate(Math.sin(t * 57) * amp, Math.cos(t * 43) * amp * 0.7);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#8fb7d8');
  sky.addColorStop(0.55, '#d4e7f2');
  sky.addColorStop(1, '#f2f7fb');
  ctx.fillStyle = sky;
  ctx.fillRect(-20, -20, W + 40, H + 40);

  ctx.fillStyle = '#a8c2d6';
  ctx.beginPath();
  ctx.moveTo(-20, groundY);
  ctx.lineTo(140, 260);
  ctx.lineTo(310, 390);
  ctx.lineTo(520, 235);
  ctx.lineTo(760, 385);
  ctx.lineTo(990, 220);
  ctx.lineTo(1210, 360);
  ctx.lineTo(W + 20, 290);
  ctx.lineTo(W + 20, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e8f3fa';
  ctx.fillRect(-20, groundY, W + 40, H - groundY + 40);
  ctx.strokeStyle = '#7ea6c4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-20, groundY);
  ctx.lineTo(W + 20, groundY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,.82)';
  for (let i = 0; i < 36; i++) {
    const sx = ((i * 137 + t * 26 * ((i % 3) + 1)) % (W + 40)) - 20;
    const sy = ((i * 91 + t * 48 * ((i % 2) + 1)) % (H + 40)) - 20;
    ctx.beginPath();
    ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  const heroX = t >= 5.2 ? 640 - 280 * (1 - smooth(ramp(5.2, 5.9))) : 360;
  const heroBounce = singing ? Math.abs(Math.sin(t * 13)) * 14 : 0;
  const oppStart = 920;
  const oppShake = singing && !running ? Math.sin(t * 52) * (2 + intense * 7) : 0;
  const oppX = running ? oppStart + runProg * 560 : oppStart + oppShake;

  if (singing) {
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.65 + i * 0.25) % 1;
      const r = 28 + u * (440 + intense * 190);
      ctx.save();
      ctx.strokeStyle = i % 2 ? '#ffe680' : '#fff7d6';
      ctx.globalAlpha = (1 - u) * (0.55 + intense * 0.35);
      ctx.lineWidth = 4 + (1 - u) * 7;
      ctx.beginPath();
      ctx.arc(heroX + 18, groundY - 102, r, -0.58, 0.58);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(heroX + 18, groundY - 102, r, 0, Math.PI * 2);
      ctx.globalAlpha = (1 - u) * 0.22;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    const glyphs = ['♪', '♫', '♬', '咕', '嘎'];
    for (let i = 0; i < 14; i++) {
      const u = (t * 1.15 + i * 0.073) % 1;
      const nx = heroX + 45 + u * (running ? 780 : 520);
      const ny = groundY - 120 + Math.sin(u * 9 + i * 1.7) * (34 + intense * 28) - u * 24;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(Math.sin(t * 10 + i) * 0.35);
      ctx.globalAlpha = Math.sin(u * Math.PI) * 0.95;
      ctx.font = `900 ${26 + (i % 3) * 12}px -apple-system, "PingFang SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      const g = glyphs[i % glyphs.length];
      ctx.strokeText(g, 0, 0);
      ctx.fillStyle = i % 2 ? '#ffe27a' : '#fff5d6';
      ctx.fillText(g, 0, 0);
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(heroX, groundY - heroBounce);
  drawStick(
    {
      charId: 'penguin',
      color: a.color,
      facing: 1,
      action: singing ? 'penguinSing' : 'idle',
      actionTimer: t,
      walkPhase: t * 4,
      baituBuffTimer: 0,
      awake: false,
    },
    0,
    0,
    1.72
  );
  ctx.restore();

  if (singing) {
    const words = ['咕咕嘎嘎♪', '嘎嘎咕咕♫', '咕——嘎！！'];
    const word = words[Math.floor(t * 2.4) % words.length];
    ctx.save();
    ctx.translate(heroX + 10, groundY - 215 - Math.sin(t * 14) * 6);
    ctx.font = '900 32px -apple-system, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.strokeText(word, 0, 0);
    ctx.fillStyle = '#fff4cc';
    ctx.fillText(word, 0, 0);
    ctx.restore();
  }

  if (oppX < W + 180) {
    ctx.save();
    ctx.translate(oppX, groundY);
    if (running) {
      for (let i = 0; i < 5; i++) {
        const du = (t * 4 + i * 0.2) % 1;
        ctx.globalAlpha = (1 - du) * 0.65;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-28 - du * 95, -14 - i * 7 - du * 22, 10 + du * 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    const oppFacing = running ? 1 : -1;
    const oppAction = running ? 'walk' : singing ? 'stun' : 'idle';
    drawStick(
      {
        charId: b.charId,
        color: b.color,
        facing: oppFacing,
        action: oppAction,
        actionTimer: t,
        walkPhase: running ? t * 18 : 0,
        baituBuffTimer: 0,
        awake: b.awake,
      },
      0,
      0,
      1.58
    );

    if (singing && t >= 2.05) {
      const hx = oppFacing * 6;
      const hy = -108;
      ctx.fillStyle = b.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(hx - 26, hy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + 26, hy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#ff4f5e';
      ctx.lineWidth = 3;
      for (const side of [-1, 1]) {
        const r = 14 + ((t * 42) % 14);
        ctx.beginPath();
        ctx.arc(hx + side * 28, hy, r, side > 0 ? -0.7 : Math.PI - 0.7, side > 0 ? 0.7 : Math.PI + 0.7);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    if (!singing) {
      ctx.font = '900 42px -apple-system, "PingFang SC", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeText('？', oppX, groundY - 205);
      ctx.fillStyle = '#fff';
      ctx.fillText('？', oppX, groundY - 205);
    } else if (!running) {
      const panic = t < 2.1 ? '什么鬼声音…' : t < 2.85 ? '别唱了求你了！' : '太难听了啊啊啊！';
      ctx.font = '900 26px -apple-system, "PingFang SC", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeText(panic, oppX + Math.sin(t * 40) * 3, groundY - 205);
      ctx.fillStyle = '#ff9a9e';
      ctx.fillText(panic, oppX + Math.sin(t * 40) * 3, groundY - 205);
    } else {
      ctx.font = '900 32px -apple-system, "PingFang SC", sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeText('快跑！！捂耳朵！', oppX, groundY - 205);
      ctx.fillStyle = '#ffe29a';
      ctx.fillText('快跑！！捂耳朵！', oppX, groundY - 205);
    }
    ctx.restore();
  }
  ctx.restore();

  if (state.phase === 'finish') {
    if (t < 5.2) {
      stamp(t < 1.8 ? '开 嗓' : t < 3.55 ? '咕 咕 嘎 嘎' : '捂 耳 逃 跑', 640, 53, 186);
    } else {
      stamp('咕咕嘎嘎 · 终结演出', 640, 267, 240);
    }
    ctx.textAlign = 'center';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#1f2d3d';
    ctx.fillText(`P${winner + 1} ${a.name}   vs   ${b.name} P${2 - winner}`, 640, H - 42);
  }
}

function drawStormTimeoutFinish({ t, winner }) {
  const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = u => u * u * (3 - 2 * u);
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const groundY = 542;

  const dashProg = smooth(ramp(0.92, 1.34));
  const boltTimes = [1.68, 2.05, 2.42];
  const susanooIn = smooth(ramp(2.75, 3.25));
  const grabReach = smooth(ramp(3.05, 3.42));
  const holdOn = t >= 3.38 && t < 8.45;
  const susanooFade = 1 - smooth(ramp(8.3, 8.72));
  const susanooAlpha = susanooIn * susanooFade;
  const eyeOn = smooth(ramp(4.25, 4.45)) * (1 - smooth(ramp(6.05, 6.5)));
  const flameOn = t >= 4.82;
  const fallProg = smooth(ramp(8.45, 8.82));
  const ashProg = smooth(ramp(8.95, 10.05));

  const oppBaseX = 560;
  const walkAway = ramp(9.05, 11.2);
  const heroX = t < 0.92 ? 250 : t < 1.34 ? 250 + dashProg * 680 : 930 + walkAway * 175;
  const heroFacing = t < 1.38 || t >= 8.45 ? 1 : -1;
  const squeeze = holdOn ? Math.sin(t * 36) * (2.2 + smooth(ramp(6.4, 8.3)) * 2.8) : 0;
  const oppY = holdOn ? groundY - 98 + Math.sin(t * 14) * 4 : t >= 8.45 ? groundY - 98 + fallProg * 98 : groundY;

  let shakeX = 0;
  let shakeY = 0;
  for (const bt of boltTimes) {
    if (t >= bt && t < bt + 0.26) {
      const s = (1 - (t - bt) / 0.26) * 14;
      shakeX += Math.sin(t * 95) * s;
      shakeY += Math.cos(t * 79) * s * 0.8;
    }
  }
  if (t >= 4.82 && t < 5.45) {
    const s = (1 - (t - 4.82) / 0.63) * 10;
    shakeX += Math.sin(t * 83) * s;
    shakeY += Math.cos(t * 67) * s * 0.7;
  }
  if (holdOn && t >= 6.4) {
    const s = 1.5 + smooth(ramp(6.4, 8.3)) * 3.0;
    shakeX += Math.sin(t * 61) * s;
    shakeY += Math.cos(t * 53) * s * 0.6;
  }
  if (t >= 8.72 && t < 8.98) {
    const s = (1 - (t - 8.72) / 0.26) * 8;
    shakeX += Math.sin(t * 71) * s;
    shakeY += Math.cos(t * 61) * s * 0.7;
  }

  const drawBlackFlames = (cx, cy, w, h, sc = 1, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    for (let i = 0; i < 16; i++) {
      const sway = Math.sin(t * 16 + i * 1.9) * 7 * sc;
      const fx = cx + (i / 15 - 0.5) * w;
      const fh = h * (0.55 + 0.45 * Math.sin(t * 13 + i * 2.7) ** 2) * sc;
      const fw = (13 + 9 * (i % 3)) * sc;
      ctx.fillStyle = i % 3 === 0 ? '#b45eff' : '#6524a8';
      ctx.beginPath();
      ctx.moveTo(fx - fw, cy + 6);
      ctx.quadraticCurveTo(fx - fw * 0.6 + sway, cy - fh * 0.55, fx + sway * 1.2, cy - fh - 10 * sc);
      ctx.quadraticCurveTo(fx + fw * 0.6 + sway, cy - fh * 0.55, fx + fw, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0c0616';
      ctx.beginPath();
      ctx.moveTo(fx - fw * 0.62, cy + 5);
      ctx.quadraticCurveTo(fx - fw * 0.35 + sway * 0.7, cy - fh * 0.48, fx + sway * 0.9, cy - fh * 0.86);
      ctx.quadraticCurveTo(fx + fw * 0.35 + sway * 0.7, cy - fh * 0.48, fx + fw * 0.62, cy + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  ctx.save();
  ctx.translate(shakeX, shakeY);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0c0a18');
  sky.addColorStop(0.55, '#1d1532');
  sky.addColorStop(1, '#2c1c42');
  ctx.fillStyle = sky;
  ctx.fillRect(-30, -30, W + 60, H + 60);

  ctx.save();
  ctx.globalAlpha = 0.22 + susanooAlpha * 0.25;
  ctx.fillStyle = '#5f2b9e';
  ctx.beginPath();
  ctx.arc(640, 210, 165, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(12,8,24,.7)';
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.ellipse(i * 190 - 40, 78 + (i % 2) * 28, 150, 58, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#14111d';
  ctx.fillRect(-30, groundY, W + 60, H - groundY + 60);
  ctx.strokeStyle = '#69419c';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-30, groundY);
  ctx.lineTo(W + 30, groundY);
  ctx.stroke();

  if (t >= 0.92 && t < 1.72) {
    const fade = 1 - ramp(1.28, 1.72);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#3da8ff';
    ctx.lineWidth = 26 * fade;
    ctx.beginPath();
    ctx.moveTo(240, groundY - 84);
    ctx.lineTo(heroX, groundY - 84);
    ctx.stroke();
    ctx.strokeStyle = '#e6fcff';
    ctx.lineWidth = 8 * fade;
    ctx.beginPath();
    ctx.moveTo(240, groundY - 84);
    ctx.lineTo(heroX, groundY - 84);
    ctx.stroke();
    if (t >= 1.16) {
      ctx.strokeStyle = '#d6f8ff';
      ctx.lineWidth = 5 * fade;
      ctx.beginPath();
      ctx.moveTo(oppBaseX - 110, groundY - 170);
      ctx.lineTo(oppBaseX + 130, groundY - 15);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (susanooAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = susanooAlpha;
    ctx.translate(heroX + 18, groundY);
    const ribScale = 0.72 + 0.38 * susanooIn;
    ctx.scale(ribScale, ribScale);
    const aura = ctx.createRadialGradient(0, -135, 20, 0, -135, 215);
    aura.addColorStop(0, 'rgba(171,101,236,.52)');
    aura.addColorStop(0.55, 'rgba(84,37,130,.28)');
    aura.addColorStop(1, 'rgba(84,37,130,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -135, 215, 0, Math.PI * 2);
    ctx.fill();

    const boneStroke = (p, outer, mid, inner) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#4e1f7c';
      ctx.lineWidth = outer;
      ctx.stroke(p);
      ctx.strokeStyle = '#ab65ec';
      ctx.lineWidth = mid;
      ctx.stroke(p);
      ctx.strokeStyle = '#f0dcff';
      ctx.lineWidth = inner;
      ctx.stroke(p);
    };
    const spine = new Path2D('M0 -24 L6 -130 L0 -265');
    boneStroke(spine, 22, 13, 3.5);
    for (let i = 0; i < 5; i++) {
      const ry = -68 - i * 38;
      const rw = 92 + i * 12 - (i === 4 ? 18 : 0);
      const rL = new Path2D(`M0 ${ry} Q${-rw} ${ry - 28} ${-rw * 0.68} ${ry + 46}`);
      const rR = new Path2D(`M0 ${ry} Q${rw} ${ry - 28} ${rw * 0.68} ${ry + 46}`);
      boneStroke(rL, 16, 9, 2.6);
      boneStroke(rR, 16, 9, 2.6);
    }
    ctx.fillStyle = '#f6e6ff';
    ctx.beginPath();
    ctx.ellipse(-28, -245, 12, 5, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(28, -245, 12, 5, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = susanooAlpha;
    const handX = heroX - 45 - (heroX - 45 - oppBaseX) * grabReach;
    const handY = groundY - 155 + (t >= 3.38 ? -28 : 0);
    const shoulderX = heroX - 10;
    const shoulderY = groundY - 190;
    const elbowX = (shoulderX + handX) / 2 + 26;
    const elbowY = shoulderY - 54;
    const armPath = new Path2D(`M${shoulderX} ${shoulderY} Q${elbowX} ${elbowY} ${handX} ${handY}`);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#4e1f7c';
    ctx.lineWidth = 34;
    ctx.stroke(armPath);
    ctx.strokeStyle = '#ab65ec';
    ctx.lineWidth = 22;
    ctx.stroke(armPath);
    ctx.strokeStyle = '#efd8ff';
    ctx.lineWidth = 5;
    ctx.stroke(armPath);
    for (let f = 0; f < 4; f++) {
      const fy = handY - 24 + f * 18;
      const curl = holdOn ? 18 : 42;
      const claw = new Path2D(`M${handX + 8} ${fy} Q${handX - curl} ${fy - 8} ${handX - curl - 16} ${fy + 14}`);
      ctx.strokeStyle = '#4e1f7c';
      ctx.lineWidth = 14;
      ctx.stroke(claw);
      ctx.strokeStyle = '#ab65ec';
      ctx.lineWidth = 8;
      ctx.stroke(claw);
      ctx.strokeStyle = '#f3e3ff';
      ctx.lineWidth = 2;
      ctx.stroke(claw);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(heroX, groundY);
  drawStick(
    {
      charId: 'storm',
      color: a.color,
      facing: heroFacing,
      action: t < 1.38 ? 'punch' : 'idle',
      sheathed: t >= 8.7,
      calmWalk: t >= 9.05,
      actionTimer: t,
      walkPhase: t >= 9.05 ? (t - 9.05) * 1.25 : 0,
      flame: t >= 2.75 && t < 8.85,
      baituBuffTimer: 0,
      awake: false,
    },
    0,
    0,
    1.58
  );
  ctx.restore();

  if (t >= 8.52 && t < 10.25) {
    const qa = smooth(ramp(8.52, 8.76)) * (1 - smooth(ramp(9.75, 10.25)));
    ctx.save();
    ctx.globalAlpha = qa;
    ctx.translate(heroX + 16, groundY - 212 - smooth(ramp(8.52, 8.82)) * 10);
    ctx.font = '900 38px "Songti SC", "PingFang SC", serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#0d0716';
    ctx.strokeText('「真无聊。」', 0, 0);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#a85cf5';
    ctx.strokeText('「真无聊。」', 0, 0);
    ctx.fillStyle = '#f6eeff';
    ctx.fillText('「真无聊。」', 0, 0);
    ctx.restore();
  }

  if (ashProg < 1) {
    ctx.save();
    ctx.translate(oppBaseX + squeeze, oppY);
    if (t >= 8.45) ctx.rotate(-fallProg * Math.PI * 0.48);
    ctx.globalAlpha = 1 - ashProg;
    drawStick(
      {
        charId: b.charId,
        color: b.color,
        facing: 1,
        action: t < 8.45 ? 'knockback' : 'idle',
        actionTimer: t,
        baituBuffTimer: 0,
        awake: b.awake,
      },
      0,
      0,
      1.52
    );
    ctx.restore();
  }

  if (holdOn) {
    const gripX = oppBaseX;
    const gripY = oppY - 62;
    ctx.save();
    for (let ri = 0; ri < 3; ri++) {
      const u = (t * 1.15 + ri / 3) % 1;
      ctx.strokeStyle = ri % 2 ? '#d6a0ff' : '#8a3be0';
      ctx.globalAlpha = (1 - u) * 0.55;
      ctx.lineWidth = 2.5 + (1 - u) * 5;
      ctx.beginPath();
      ctx.arc(gripX, gripY, 36 + u * 165, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#efd8ff';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.85;
    for (let ai = 0; ai < 5; ai++) {
      const ang = t * 5.5 + ai * 1.25;
      const r1 = 38 + Math.sin(t * 22 + ai) * 10;
      const r2 = 82 + Math.cos(t * 19 + ai) * 18;
      ctx.beginPath();
      ctx.moveTo(gripX + Math.cos(ang) * r1, gripY + Math.sin(ang) * r1);
      ctx.lineTo(gripX + Math.cos(ang + 0.18) * (r1 + r2) * 0.5, gripY + Math.sin(ang + 0.18) * (r1 + r2) * 0.5);
      ctx.lineTo(gripX + Math.cos(ang - 0.08) * r2, gripY + Math.sin(ang - 0.08) * r2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(195,130,255,.22)';
    ctx.lineWidth = 2.6;
    for (let li = 0; li < 22; li++) {
      const la = (li / 22) * Math.PI * 2 + Math.sin(t * 7 + li) * 0.03;
      const inner = 250 + Math.sin(t * 18 + li * 3) * 45;
      ctx.beginPath();
      ctx.moveTo(gripX + Math.cos(la) * inner, gripY + Math.sin(la) * inner);
      ctx.lineTo(gripX + Math.cos(la) * 760, gripY + Math.sin(la) * 760);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (flameOn) {
    if (t < 8.45) {
      drawBlackFlames(oppBaseX + squeeze, oppY - 46, 74, 86, 0.82, 0.95);
    } else {
      const fScale = 1.08 - ashProg * 0.55;
      drawBlackFlames(oppBaseX - 12, groundY - 6, 138, 118, fScale, Math.max(0.35, 1 - ashProg * 0.55));
    }
  }

  if (ashProg > 0.05) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, ashProg * 1.25);
    ctx.fillStyle = '#2a2630';
    ctx.beginPath();
    ctx.ellipse(oppBaseX - 12, groundY - 3, 78 * ashProg + 20, 16 * ashProg + 4, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4f4957';
    ctx.beginPath();
    ctx.ellipse(oppBaseX - 22, groundY - 5, 44 * ashProg + 10, 9 * ashProg + 2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 28; i++) {
      const u = (t * 0.55 + i * 0.09) % 1;
      const ex = oppBaseX - 70 + ((i * 37) % 135) + Math.sin(t * 3 + i) * 18;
      const ey = groundY - 8 - u * 220;
      ctx.globalAlpha = (1 - u) * ashProg * 0.9;
      ctx.fillStyle = i % 4 === 0 ? '#a758f5' : '#231f29';
      ctx.beginPath();
      ctx.arc(ex, ey, 2 + (i % 3) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (let bi = 0; bi < boltTimes.length; bi++) {
    const bt = boltTimes[bi];
    if (t >= bt && t < bt + 0.32) {
      const bf = 1 - (t - bt) / 0.32;
      const bx = oppBaseX + (bi - 1) * 44;
      ctx.save();
      ctx.globalAlpha = bf;
      ctx.beginPath();
      ctx.moveTo(bx + Math.sin(bi * 9) * 20, -20);
      for (let s = 1; s <= 9; s++) {
        const cy = s * (groundY / 9);
        ctx.lineTo(bx + Math.sin(s * 11 + bi * 7) * 26, cy);
      }
      ctx.strokeStyle = '#2f9bff';
      ctx.lineWidth = 30 * bf;
      ctx.stroke();
      ctx.strokeStyle = '#defaff';
      ctx.lineWidth = 11 * bf;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(bx, groundY, 32 + (1 - bf) * 120, 12 + (1 - bf) * 28, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#b8eeff';
      ctx.lineWidth = 6 * bf;
      ctx.stroke();
      ctx.restore();
      if (bf > 0.68) {
        ctx.fillStyle = `rgba(210,242,255,${(bf - 0.68) * 1.5})`;
        ctx.fillRect(-30, -30, W + 60, H + 60);
      }
    }
  }

  if (eyeOn > 0.01) {
    const reveal = smooth(ramp(4.66, 4.9));
    const glare = smooth(ramp(4.78, 5.0));
    ctx.save();
    ctx.globalAlpha = eyeOn;
    const back = ctx.createRadialGradient(640, 360, 80, 640, 360, 760);
    back.addColorStop(0, 'rgba(22,8,34,.96)');
    back.addColorStop(0.65, 'rgba(10,5,18,.98)');
    back.addColorStop(1, 'rgba(4,2,8,1)');
    ctx.fillStyle = back;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    ctx.translate(640, 405);
    const sc = 3.15 + 0.32 * smooth(ramp(4.25, 4.52)) + 0.28 * glare;
    ctx.scale(sc, sc);

    if (glare > 0.01) {
      const eg = ctx.createRadialGradient(0, -8, 20, 0, -8, 210);
      eg.addColorStop(0, `rgba(255,34,54,${0.42 * glare})`);
      eg.addColorStop(0.55, `rgba(155,30,180,${0.22 * glare})`);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, -8, 210, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#24212e';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-115, 120);
    ctx.lineTo(-82, 58);
    ctx.lineTo(-56, 82);
    ctx.lineTo(0, 95);
    ctx.lineTo(56, 82);
    ctx.lineTo(82, 58);
    ctx.lineTo(115, 120);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ecd0bd';
    ctx.beginPath();
    ctx.rect(-24, 48, 48, 46);
    ctx.fill();

    ctx.fillStyle = '#f6dfd0';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-64, -62);
    ctx.quadraticCurveTo(-68, 14, -52, 46);
    ctx.quadraticCurveTo(-22, 74, 0, 78);
    ctx.quadraticCurveTo(22, 74, 52, 46);
    ctx.quadraticCurveTo(68, 14, 64, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#9b7665';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.lineTo(0, 27);
    ctx.lineTo(4, 28);
    ctx.stroke();
    ctx.strokeStyle = '#5a3530';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-16, 46);
    ctx.quadraticCurveTo(0, 42 + glare * 4, 18, 46);
    ctx.stroke();

    const drawSharingEye = (ex, ey, isMain) => {
      ctx.save();
      ctx.translate(ex, ey);
      const openH = 11 + glare * 9;
      ctx.fillStyle = '#faf5f5';
      ctx.strokeStyle = '#0d0a12';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-26, 1);
      ctx.quadraticCurveTo(0, -openH, 26, 0);
      ctx.quadraticCurveTo(0, openH * 0.82, -26, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cc1426';
      ctx.strokeStyle = '#15080b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5 + glare * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 0.75 * (isMain ? 1 : -1));
      ctx.strokeStyle = '#12060a';
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 10.5, 3.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#12060a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6b78';
      ctx.beginPath();
      ctx.arc(-2, -2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (glare > 0.25) {
        ctx.strokeStyle = `rgba(255,60,72,${(glare - 0.25) * 1.2})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-36, 0);
        ctx.lineTo(36, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -22);
        ctx.lineTo(0, 22);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawSharingEye(-30, -4, false);
    drawSharingEye(30, -4, true);

    if (reveal > 0.35) {
      ctx.strokeStyle = '#c81428';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(28, 9);
      ctx.lineTo(29, 9 + 42 * smooth(ramp(4.8, 5.32)));
      ctx.stroke();
    }

    ctx.strokeStyle = '#14151e';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-54, -19);
    ctx.lineTo(-10, -14 + glare * 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(54, -19);
    ctx.lineTo(10, -14 + glare * 3);
    ctx.stroke();

    ctx.fillStyle = '#1e2230';
    ctx.strokeStyle = '#0c0d14';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-66, 34);
    ctx.lineTo(-82, 4);
    ctx.lineTo(-68, -12);
    ctx.lineTo(-92, -44);
    ctx.lineTo(-64, -58);
    ctx.lineTo(-76, -88);
    ctx.lineTo(-36, -86);
    ctx.lineTo(-22, -112);
    ctx.lineTo(0, -88);
    ctx.lineTo(24, -114);
    ctx.lineTo(38, -86);
    ctx.lineTo(76, -86);
    ctx.lineTo(64, -58);
    ctx.lineTo(92, -44);
    ctx.lineTo(68, -12);
    ctx.lineTo(82, 4);
    ctx.lineTo(66, 34);
    ctx.lineTo(54, -24);
    ctx.lineTo(36, -10);
    ctx.lineTo(18, -34);
    ctx.lineTo(0, -2);
    ctx.lineTo(-18, -34);
    ctx.lineTo(-36, -10);
    ctx.lineTo(-54, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    const hx = -8 + reveal * 66;
    const hy = 6 + reveal * 34;
    ctx.translate(hx, hy);
    ctx.rotate(-0.18 + reveal * 0.32);
    ctx.fillStyle = '#f3d8c7';
    ctx.strokeStyle = '#0d0a12';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-42, -8, 74, 56, 16);
    ctx.fill();
    ctx.stroke();
    for (let fi = 0; fi < 4; fi++) {
      const fx = -34 + fi * 17;
      ctx.beginPath();
      ctx.roundRect(fx, -52 + (fi === 0 || fi === 3 ? 10 : 0), 14, 50, 7);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.roundRect(-52, 2, 18, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }
  ctx.restore();

  if (state.phase === 'finish' && eyeOn < 0.25) {
    if (t < 9.95) {
      stamp(t < 1.55 ? '瞬 穿' : t < 2.75 ? '三 雷 轰 顶' : t < 8.45 ? '须 佐 拘 束' : '焚 尽 成 灰', 640, 53, 192);
    } else {
      stamp('永恒之眼 · 终结演出', 640, 267, 240);
    }
    ctx.textAlign = 'center';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#efe6ff';
    ctx.fillText(`P${winner + 1} ${a.name}   vs   ${b.name} P${2 - winner}`, 640, H - 42);
  }
}

export function drawFinish(finishData) {
  const { t, winner, warp, blink, giantPunch, ritual, bomb, penguin, storm, awakened } = finishData;
  if (giantPunch && t >= 0.78) return drawGiantPunchFinish(finishData);
  if (blink && t >= 0.78) return drawBlinkFinish(finishData);
  if (warp && t >= 0.78) return drawWarpFinish(finishData);
  if (ritual && t >= 0.78) return drawRitualTimeoutFinish(finishData);
  if (bomb && t >= 0.78) return drawBombTimeoutFinish(finishData);
  if (penguin && t >= 0.78) return drawPenguinTimeoutFinish(finishData);
  if (storm && t >= 0.78) return drawStormTimeoutFinish(finishData);

  const ramp = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const ease = u => u * u * (3 - 2 * u);
  const close = ease(ramp(0.78, 1.49));
  const strike = ramp(1.52, 1.83) ** 2;
  const fall = ramp(1.98, 2.58) ** 2;
  const impact = t >= 1.83 && t < 1.99;
  const tie = winner === null;
  if (warp || blink || giantPunch) drawBackground();
  else paperBase();
  if (t < 1.25) {
    ctx.save();
    ctx.globalAlpha = 1 - ramp(0.8, 1.25);
    ctx.translate(W / 2, 405);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    drawPlatform();
    ctx.restore();
  }
  const sign = winner === 1 ? -1 : 1;
  if (impact) {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, H);
  }
  if (close > 0) {
    ctx.save();
    ctx.translate(640 + sign * 34, 366);
    ctx.globalAlpha = impact ? 1 : 0.28 * close * (1 - ramp(2.3, 3));
    for (let i = 0; i < 72; i++) {
      ctx.rotate(Math.PI / 36);
      const r = (impact ? 60 : 220) + 90 * Math.sin(i * 53) ** 2;
      ctx.fillStyle = i % 5 === 0 ? RED : impact ? PAPER : INK;
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(850, -4);
      ctx.lineTo(850, 9);
      ctx.fill();
    }
    ctx.restore();
  }
  const gather = ease(ramp(0, 0.8));
  for (const p of winner === 0 ? [state.players[1], state.players[0]] : state.players) {
    const win = p.id === winner;
    const side = p.id ? 1 : -1;
    const sx = 640 + (gridToScreenX(p.x) - camera.x) * camera.zoom;
    const sy = 405 + (gridToScreenY(p.y) - camera.y) * camera.zoom;
    const x =
      sx * (1 - gather) +
      (640 + side * (227 - (win ? 48 : 182) * close) + (win ? sign * (75 * strike - 45 * fall) : 0)) * gather;
    const y =
      sy * (1 - gather) +
      (425 + (tie ? 540 * fall : win ? -90 * close + 64 * strike + 11 * fall : 96 * close + 555 * fall)) * gather;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tie ? side * fall : win ? sign * (0.18 * close + 0.29 * strike) * (1 - fall) : side * fall * 4);
    const scale = camera.zoom * (1 - gather) + (1.22 + close * (win ? 0.82 : 0.87)) * gather;
    const reach = win ? strike * (1 - fall) : 0;
    const pose = win ? [8 + 15 * reach, 3, [-28, -12], [-18 + 55 * reach, -32 + 42 * reach]] : [4, 4, [-17, 15], [22, -12]];
    drawStick({ ...p, awake: giantPunch && win && awakened, action: win && fall >= 1 ? 'win' : 'portrait', pose, facing: -side }, 0, 0, scale);
    if (win && close > 0 && fall < 1) {
      const k = scale * (p.charId === 'bomb' ? 0.78 : 1);
      ctx.scale(sign * k, k);
      ctx.translate(pose[0] + pose[3][0], -62 + pose[0] * 0.24 + pose[3][1]);
      ctx.rotate(0.3);
      ctx.scale(close * (1 - fall), close * (1 - fall));
      const size = 10 + 12 * reach;
      ctx.scale(size / 20, size / 20);
      const fist = new Path2D('M-19 9 L-20 -7 Q-19 -19 -6 -19 L14 -18 Q23 -17 22 -6 L21 10 Q19 18 8 18 L-10 17 Z');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#f8af49';
      ctx.fill(fist);
      ctx.stroke(fist);
      for (const lx of [-8, 2, 12]) {
        ctx.beginPath();
        ctx.moveTo(lx, -17);
        ctx.lineTo(lx - 1, -8);
        ctx.stroke();
      }
      frame(-27, -11, 10, 24, RED, INK, 3);
    }
    ctx.restore();
  }
  if (impact) {
    ctx.save();
    ctx.translate(640 + sign * 40, 325);
    ctx.rotate(-0.12);
    inkText(tie ? '平' : '轰！', 0, 0, 116, '#ffcf66', 'center', song, 900);
    ctx.restore();
  }
  const ink = impact ? PAPER : INK;
  if (state.phase === 'finish') {
    stamp(t < 0.82 ? '决胜特写' : tie ? '平局' : t < 1.83 ? '终局演出' : '一拳定胜负', 640, 47, 152);
    for (let i = 0; i < 2; i++) {
      const x = i ? 1040 : 240;
      inkText('P' + (i + 1) + '  ' + state.players[i].name, x, 80, 24, ink);
    }
  }
}

export function drawRitualFinish({ winner, t }) {
  const a = state.players[winner];
  const b = state.players[1 - winner];
  const ax = gridToScreenX(a.x);
  const ay = gridToScreenY(a.y);
  const bx = gridToScreenX(b.x);
  const by = gridToScreenY(b.y);
  const ramp = (lo, hi) => Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
  const ease = u => u * u * (3 - 2 * u);
  const focus = ease(ramp(0, 0.34));
  const pan = ease(ramp(0.82, 1.08));
  const back = ease(ramp(1.78, 2.3));
  const swing = ease(ramp(0.38, 0.64));
  const rest = ease(ramp(1.02, 1.46));
  const split = ramp(1.32, 2.08);
  const side = Math.sign(bx - ax) || a.facing;
  const target = pan * (1 - back);
  const zoom = camera.zoom + (3.2 - camera.zoom) * focus - 1.15 * back;
  const cx = camera.x + (ax + (bx - ax) * target - camera.x) * focus;
  const cy = camera.y + (ay - 52 + (by - ay) * target - camera.y) * focus;
  const hitShake = t >= 1.32 && t < 1.76 ? 16 * (1 - ramp(1.32, 1.76)) : t >= 0.95 && t < 1.32 ? 3.5 : 0;

  ctx.save();
  drawBackground();
  ctx.fillStyle = `rgba(20,4,14,${0.42 + focus * 0.42})`;
  ctx.fillRect(0, 0, W, H);

  if (t >= 0.35 && t < 2.15) {
    ctx.save();
    ctx.translate(W / 2, H / 2);
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + t * 0.4;
      const inner = 190 + ((i * 53) % 130);
      ctx.globalAlpha = (0.18 + (t >= 1.32 && t < 1.65 ? 0.28 : 0)) * (1 - back * 0.65);
      ctx.strokeStyle = i % 3 === 0 ? '#ff4452' : i % 2 === 0 ? '#2e0916' : '#ffdfc4';
      ctx.lineWidth = i % 4 === 0 ? 3.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner * 0.72);
      ctx.lineTo(Math.cos(ang) * 760, Math.sin(ang) * 520);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.translate(W / 2 + hitShake * Math.sin(t * 168), 405 - 42 * focus + hitShake * Math.cos(t * 146));
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
  drawRitual();
  drawPlatform();

  const glow = ctx.createRadialGradient(bx, by - 50, 4, bx, by - 50, 210);
  glow.addColorStop(0, `rgba(255,96,92,${0.35 + focus * 0.28})`);
  glow.addColorStop(0.55, 'rgba(170,18,38,.22)');
  glow.addColorStop(1, 'rgba(156,18,48,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(bx - 220, by - 260, 440, 440);

  const victim = { ...b, action: 'idle', facing: -side, jumpLandTimer: 0 };
  function fragments() {
    ctx.save();
    ctx.translate(bx, by);
    if (t < 1.32) {
      drawStick(victim, 0, 0);
      if (t > 0.96) {
        const slashes = [
          [-0.55, -44, 78],
          [0.42, -68, 92],
          [-0.28, -22, 70],
          [0.68, -54, 84],
          [-0.12, -82, 66],
        ];
        slashes.forEach(([ang, oy, len], k) => {
          const p = ramp(0.96 + k * 0.045, 1.14 + k * 0.045);
          if (p <= 0) return;
          ctx.save();
          ctx.translate(0, oy);
          ctx.rotate(ang);
          ctx.globalAlpha = Math.min(1, p * 1.4);
          ctx.strokeStyle = '#fff0d8';
          ctx.lineWidth = 4.2 * (1 - p * 0.4);
          ctx.beginPath();
          ctx.moveTo(-len * p, 0);
          ctx.lineTo(len * p, 0);
          ctx.stroke();
          ctx.strokeStyle = '#ff2638';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-len * p * 1.12, 1.5);
          ctx.lineTo(len * p * 1.12, -1.5);
          ctx.stroke();
          ctx.restore();
        });
      }
    } else if (split < 1) {
      ctx.globalAlpha = 1 - split ** 2.1;
      for (let k = 0; k < 8; k++) {
        const dir = k % 2 ? 1 : -1;
        const h = -142 + 20 * k;
        ctx.save();
        ctx.translate(dir * (58 + 12 * k) * split, 165 * split * split - (125 - 12 * k) * split);
        ctx.translate(0, h + 10);
        ctx.rotate(dir * (1.25 + k * 0.24) * split);
        ctx.translate(0, -h - 10);
        ctx.beginPath();
        ctx.moveTo(-130, h - 16);
        ctx.lineTo(130, h + 16);
        ctx.lineTo(130, h + 38);
        ctx.lineTo(-130, h + 6);
        ctx.closePath();
        ctx.clip();
        drawStick(victim, 0, 0);
        ctx.restore();
      }
      for (let k = 0; k < 64; k++) {
        const angle = k * 2.399;
        const d = split * (52 + (k % 13) * 14);
        ctx.fillStyle = k % 4 === 0 ? '#fff0d8' : k % 2 ? '#ff2e3f' : '#181018';
        const sz = 2.5 + (k % 5);
        ctx.fillRect(Math.cos(angle) * d, -50 + Math.sin(angle) * d + 72 * split ** 2, sz, sz);
      }
      for (const [d, maxR, col] of [
        [0, 115, '#ff3344'],
        [0.06, 165, '#ffe6cc'],
        [0.12, 88, '#9e0c20'],
      ]) {
        const rp = ramp(1.32 + d, 1.88 + d);
        if (rp > 0 && rp < 1) {
          ctx.save();
          ctx.globalAlpha = (1 - rp) * (1 - rp) * 0.9;
          ctx.strokeStyle = col;
          ctx.lineWidth = 4.5 * (1 - rp) + 1;
          ctx.beginPath();
          ctx.arc(0, -50, 8 + maxR * rp, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }
  function caster() {
    drawStick({ ...a, action: 'ritualCut', facing: side, cutSwing: swing, cutRest: rest }, ax, ay);
    if (t < 0.56 || t > 1.55) return;
    const u = ramp(0.56, 1.55);
    ctx.save();
    ctx.translate(ax + side * 6, ay - 42);
    ctx.scale(side, 1);
    ctx.globalAlpha = 1 - u * u;
    for (let k = 0; k < 52; k++) {
      const v = Math.max(0, u - (k % 7) * 0.012);
      const dx = (54 + ((k * 37) % 132)) * v;
      const dy = -(28 + ((k * 73) % 148)) * v + 162 * v * v;
      ctx.fillStyle = ['#a40724', '#ff2b3f', '#ffdcc8'][k % 3];
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.2 + (k % 6) * (1 - u), 0.7 + (k % 3) * 0.58, Math.atan2(dy, dx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (t < 1) {
    fragments();
    caster();
  } else {
    caster();
    fragments();
  }
  ctx.restore();

  if (t >= 1.32 && t < 1.42) {
    ctx.fillStyle = '#ffe8dcdd';
    ctx.fillRect(0, 0, W, H);
  } else if (t >= 1.42 && t < 1.58) {
    ctx.fillStyle = `rgba(210,18,38,${0.28 * (1 - ramp(1.42, 1.58))})`;
    ctx.fillRect(0, 0, W, H);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.18, W / 2, H / 2, W * 0.62);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(14,4,10,.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  if (state.phase === 'ritualFinish') {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, 54);
    ctx.fillRect(0, H - 54, W, 54);
    inkText(`咒 术 仪 式   ·   ${RITUAL_KO}% 决胜领域斩杀   /   ${b.name}  ${b.knockbackPercent}%`, 640, 27, 20, PAPER);
    if (t > 1.28) stamp('领 域 斩 杀', 640, H - 85, 176);
  }
}
