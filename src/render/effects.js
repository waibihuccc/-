// ===== 全局战斗粒子特效：击飞烟柱尾迹、破界淘汰冲天光柱 (KO Blast) 与 12 角色专属技能特效 =====
import {
  W,
  H,
  CELL,
  PLATFORM_Y,
  COLORS,
  INK,
  STOP_DURATION,
  RITUAL_DURATION,
  RITUAL_RADIUS,
  BOLT_DELAY,
  BOLT_END,
  STORM_HOLD,
  GOLD_HOLD,
  TOSS_GRAVITY,
  TOSS_DRIFT,
  TOSS_STEER,
  STAR_LOCK,
  STAR_IMPACT,
  STAR_RADIUS,
  GIANT_RADIUS,
  GIANT_START,
  GIANT_IMPACT,
  EMERGE_DURATION,
  PULL_WARNING,
  TURN_TIME,
  PULL_RANGE,
  PULL_HEIGHT,
  WAVE_RANGE,
} from '../config/constants.js';
import {
  state,
  camera,
  keys,
  skillOf,
  gridToScreenX,
  gridToScreenY,
} from '../core/state.js';
import { tileAt } from '../core/stage.js';
import { perfectShield, skillArmor, linked } from '../core/combat.js';
import { giantPose } from '../fighters/bellows.js';
import { getEchoGhostSnapshot } from '../fighters/specials.js';
import { ctx, inkText, frame } from './canvas.js';
import { goldenKunai, drawStick, drawTruck } from './stickman.js';

export function updateParticles(dt) {
  for (const c of state.callouts) {
    c.timer -= dt;
    c.y -= 30 * dt;
  }
  state.callouts = state.callouts.filter(c => c.timer > 0);

  for (const r of state.blastRings) {
    r.timer -= dt;
    const prog = 1 - Math.max(0, r.timer / r.duration);
    r.radius = 16 + (r.maxRadius - 16) * prog;
  }
  state.blastRings = state.blastRings.filter(r => r.timer > 0);

  for (const s of state.smokePuffs) {
    s.timer -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= Math.exp(-3.5 * dt);
    s.vy *= Math.exp(-3.5 * dt);
  }
  state.smokePuffs = state.smokePuffs.filter(s => s.timer > 0);

  for (const kb of state.koBlasts) {
    kb.timer -= dt;
    for (const sp of kb.sparks) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 640 * dt;
      sp.rot += sp.spin * dt;
    }
  }
  state.koBlasts = state.koBlasts.filter(kb => kb.timer > 0);
}

export function drawSmokePuffs() {
  for (const s of state.smokePuffs) {
    const prog = 1 - Math.max(0, s.timer / s.duration);
    const r = s.size + s.grow * prog;
    ctx.save();
    ctx.globalAlpha = Math.max(0, (1 - prog) * (1 - prog) * s.alpha);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawKOBlasts() {
  for (const kb of state.koBlasts) {
    const prog = 1 - Math.max(0, kb.timer / kb.duration);
    const fade = Math.max(0, 1 - prog);
    ctx.save();

    ctx.save();
    ctx.translate(kb.x, kb.y);
    ctx.rotate(kb.angle);
    const beamLen = 680 + prog * 460;
    const beamW = (185 - prog * 120) * Math.sin(Math.min(1, prog * 5) * (Math.PI / 2));

    if (beamW > 2) {
      const grad = ctx.createLinearGradient(0, 0, beamLen, 0);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, kb.color);
      grad.addColorStop(0.68, 'rgba(255, 86, 64, 0.55)');
      grad.addColorStop(1, 'rgba(255, 86, 64, 0)');
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-20, -beamW);
      ctx.lineTo(beamLen, -beamW * 0.25);
      ctx.lineTo(beamLen, beamW * 0.25);
      ctx.lineTo(-20, beamW);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.moveTo(-10, -beamW * 0.36);
      ctx.lineTo(beamLen * 0.72, 0);
      ctx.lineTo(-10, beamW * 0.36);
      ctx.closePath();
      ctx.fill();
    }

    for (let i = 0; i < 3; i++) {
      const rp = Math.min(1, Math.max(0, (prog - i * 0.08) / 0.65));
      if (rp > 0 && rp < 1) {
        ctx.globalAlpha = (1 - rp) * 0.85;
        ctx.strokeStyle = i === 0 ? '#fff7d6' : kb.color;
        ctx.lineWidth = 9 * (1 - rp) + 2;
        ctx.beginPath();
        ctx.arc(0, 0, 30 + rp * 380, -1.35, 1.35);
        ctx.stroke();
      }
    }
    ctx.restore();

    for (const sp of kb.sparks) {
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot);
      ctx.fillStyle = sp.color;
      ctx.fillRect(-sp.size / 2, -sp.size / 2, sp.size, sp.size * 0.65);
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawBlastRings() {
  for (const r of state.blastRings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.timer / r.duration);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.radius, r.radius * (r.ground ? 0.18 : 1), 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r.ram) {
      ctx.translate(r.x, r.y);
      ctx.scale(r.ram, 1);
      ctx.rotate(-0.83);
      ctx.shadowColor = '#ff9e26';
      ctx.shadowBlur = 7;
      for (let i = 0; i < 23; i++) {
        ctx.save();
        ctx.rotate(Math.sin(i * 71) * 1.34);
        const d = r.radius * (0.3 + (i % 5) * 0.2);
        ctx.fillStyle = i % 3 ? '#fff8cf' : '#ff842a';
        ctx.beginPath();
        ctx.moveTo(d, -4);
        ctx.lineTo(d + 38 + ((i * 47) % 87), 0);
        ctx.lineTo(d, 4);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

export function drawRitual() {
  for (const p of state.players) {
    if (p.ritualLeft <= 0) continue;
    const active = linked(p, state.players[1 - p.id]);
    const r = RITUAL_RADIUS * CELL;
    const edge = active ? '#ffd07e' : '#ff8994';
    ctx.save();
    ctx.translate(gridToScreenX(p.ritualX), gridToScreenY(p.ritualY) - 42);
    ctx.globalAlpha = Math.min(1, 0.4 + (RITUAL_DURATION - p.ritualLeft) * 4, p.ritualLeft * 5);
    const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    fill.addColorStop(0, '#310c224a');
    fill.addColorStop(0.86, '#62102888');
    fill.addColorStop(1, '#b32540aa');
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r - 12, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.rotate(state.globalTime * 0.22 * (p.id ? -1 : 1));
    for (let k = 0; k < 60; k++) {
      ctx.rotate(Math.PI / 30);
      ctx.beginPath();
      ctx.moveTo(r, 0);
      ctx.lineTo(r - (k % 5 ? 7 : 26), 0);
      ctx.stroke();
      if (k % 5 === 0) {
        ctx.fillStyle = edge;
        ctx.beginPath();
        ctx.moveTo(r - 27, 0);
        ctx.lineTo(r - 38, -7);
        ctx.lineTo(r - 56, 0);
        ctx.lineTo(r - 38, 7);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export function drawRitualMarks() {
  for (const p of state.players) {
    if (p.ritualMark === null) continue;
    const q = state.players[p.ritualMark];
    if (!q || q.respawnTimer > 0) continue;
    const x = gridToScreenX(q.x);
    const y = gridToScreenY(q.y);
    const active = linked(p, q);
    ctx.save();
    ctx.translate(x, y - (q.charId === 'bomb' ? 111 : 135));
    ctx.scale(1 / Math.sqrt(camera.zoom), 1 / Math.sqrt(camera.zoom));
    const r = 12 + (active ? 2 * Math.sin(state.globalTime * 12) : 0);
    ctx.fillStyle = active ? '#c41637' : '#581b2d';
    ctx.strokeStyle = active ? '#ffdd8e' : '#ff9c91';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.lineTo(7, -4);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawRitualSlashes() {
  for (const p of state.players) {
    const fx = p.slashFx;
    if (!fx) continue;
    const age = state.globalTime - fx.start;
    if (age > 0.26) continue;
    ctx.save();
    ctx.translate(gridToScreenX(fx.x), gridToScreenY(fx.y) - 42);
    ctx.globalAlpha = Math.min(1, (0.26 - age) * 6);
    for (let n = 0; n < (fx.heavy || fx.locked ? 2 : 1); n++) {
      ctx.save();
      ctx.rotate(n ? fx.angle + 1.4 : fx.angle);
      const w = (fx.heavy ? 116 : 78) * Math.min(1, 0.52 + age * 11) * (n ? 0.78 : 1);
      ctx.fillStyle = '#2e0d20';
      ctx.strokeStyle = '#ff425d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w, 7);
      ctx.lineTo(-6, -7);
      ctx.lineTo(w, -7);
      ctx.lineTo(6, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff4cf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w, 7);
      ctx.lineTo(w, -7);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

export function drawStorm(p, q) {
  if (!p.flame && !p.bolt && !p.claw && !p.shock && !p.burn && !p.stormPress && !p.stormTrail) return;
  const t = state.globalTime;
  const x = gridToScreenX(p.x);
  const y = gridToScreenY(p.y) - 51;
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  function stroke(path, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  function bone(path) {
    stroke(path, '#542582', 10);
    stroke(path, '#ab65ec', 7);
    stroke(path, '#efd8ff', 2);
  }

  if (p.stormTrail) {
    const tr = p.stormTrail;
    const fade = Math.max(0, 1 - tr.age / tr.dur);
    ctx.save();
    ctx.globalAlpha = fade;
    const x0 = gridToScreenX(tr.x0);
    const y0 = gridToScreenY(tr.y0) - 51;
    const x1 = gridToScreenX(tr.x1);
    const y1 = gridToScreenY(tr.y1) - 51;
    const streak = new Path2D(`M${x0} ${y0} L${x1} ${y1}`);
    ctx.shadowBlur = 18;
    ctx.shadowColor = tr.color;
    stroke(streak, tr.accent, 20 * fade);
    stroke(streak, tr.color, 10 * fade);
    stroke(streak, '#fff', 4 * fade);
    if (tr.cross) {
      const tx = gridToScreenX(tr.tx);
      const ty = gridToScreenY(tr.ty) - 54;
      const len = 78 + 60 * (1 - fade);
      const c1 = new Path2D(`M${tx - len} ${ty - len * 0.72} L${tx + len} ${ty + len * 0.72}`);
      const c2 = new Path2D(`M${tx - len * 0.85} ${ty + len * 0.65} L${tx + len * 0.85} ${ty - len * 0.65}`);
      stroke(c1, tr.accent, 16 * fade);
      stroke(c1, tr.color, 8 * fade);
      stroke(c1, '#fff', 3 * fade);
      stroke(c2, tr.color, 12 * fade);
      stroke(c2, '#fff', 3 * fade);
    }
    ctx.restore();
  }

  if (p.stormPress && p.respawnTimer <= 0) {
    const hold = Math.min(1, (t - p.stormPress.t) / STORM_HOLD);
    const ready = hold >= 1;
    const col = p.flame ? '#b05cff' : '#54e2ff';
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowBlur = ready ? 22 : 10;
    ctx.shadowColor = col;
    const r = ready ? 46 + Math.sin(t * 22) * 7 : 62 - hold * 24;
    ctx.strokeStyle = col;
    ctx.lineWidth = ready ? 4.5 : 2.5;
    ctx.globalAlpha = 0.45 + hold * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    if (ready) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 12, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const ang = t * (ready ? 9 : 5) + i * (Math.PI / 3);
      const sr = r + (i % 2 ? 8 : -6);
      const sx = Math.cos(ang) * sr;
      const sy = Math.sin(ang) * sr;
      ctx.fillStyle = i % 2 ? (p.flame ? '#160924' : '#fff') : col;
      ctx.beginPath();
      ctx.arc(sx, sy, ready ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const b = p.bolt;
  if (b) {
    ctx.save();
    ctx.transform(1, 0, b.slope, 1, gridToScreenX(b.x) - b.slope * gridToScreenY(b.y + 1.5), 0);
    const h = gridToScreenY(b.y) - 124;
    const bDelay = b.delay ?? BOLT_DELAY;
    const bEnd = b.end ?? BOLT_END;
    const bw = b.enhanced ? 84 : 46;
    ctx.shadowBlur = b.enhanced ? 18 : 10;
    ctx.shadowColor = b.enhanced ? '#72e0ff' : '#3da8ff';
    if (!b.hit) {
      ctx.fillStyle = b.enhanced ? 'rgba(110,225,255,.28)' : 'rgba(90,206,255,.16)';
      ctx.fillRect(-bw, -520, bw * 2, 1700);
      ctx.strokeStyle = '#3176bb';
      ctx.lineWidth = b.enhanced ? 3 : 2;
      ctx.strokeRect(-bw, -520, bw * 2, 1700);
      ctx.beginPath();
      ctx.ellipse(0, h, bw * Math.max(0, 1 - b.age / bDelay), 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.translate(0, h);
      ctx.fillStyle = '#a2faff';
      ctx.fill(new Path2D('M4 -35 L-13 -9 L-3 -9 L-9 11 L14 -17 L3 -17 Z'));
    } else {
      ctx.globalAlpha = Math.min(1, (bEnd - b.age) * 7);
      const bolt = new Path2D();
      bolt.moveTo(0, -450);
      for (let i = 0; i < 38; i++) {
        const u = 17 * Math.sin(i * 47 + Math.floor(t * 32));
        const v = i * 42 - 450;
        bolt.lineTo(u, v);
        if (i % 4 === 1) {
          const d = i % 8 === 1 ? -1 : 1;
          const fork = new Path2D();
          fork.moveTo(u, v);
          fork.lineTo(d * 54, v + 28);
          fork.lineTo(d * 40, v + 35);
          fork.lineTo(d * 90, v + 71);
          stroke(fork, '#89eaff', 3);
        }
      }
      stroke(bolt, '#505aec', b.enhanced ? 42 : 23);
      stroke(bolt, '#68dfff', b.enhanced ? 24 : 14);
      stroke(bolt, '#fff', b.enhanced ? 10 : 6);
      if (b.enhanced) {
        ctx.strokeStyle = '#c5f7ff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, h + 55, 95 + b.age * 240, 18 + b.age * 35, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (p.respawnTimer > 0) {
    ctx.restore();
    return;
  }

  ctx.translate(x, y);
  if (p.flame || p.claw) {
    ctx.save();
    ctx.globalAlpha = 0.77;
    ctx.shadowColor = '#934bff';
    ctx.shadowBlur = 9;
    for (const d of [-1, 1]) {
      ctx.save();
      ctx.scale(d, 1);
      for (let j = 0; j < 4; j++) {
        const rib = new Path2D();
        rib.moveTo(2, -29 + j * 14);
        rib.bezierCurveTo(47 - j * 4, -49 + j * 16, 51 - j * 4, -17 + j * 14, 11, -6 + j * 13);
        bone(rib);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  if (p.claw) {
    const c = p.claw;
    const dx = c.checked ? (q.x - p.x) * CELL : c.dir * (c.enhanced ? 132 : 108);
    const dy = c.checked ? (p.y - q.y) * CELL : 0;
    const arm = new Path2D();
    arm.moveTo(0, 0);
    arm.lineTo(dx * 0.45, dy * 0.35 + 28);
    arm.lineTo(dx, dy + 12);
    bone(arm);
    ctx.save();
    ctx.translate(dx, dy);
    ctx.scale(c.dir, 1);
    ctx.shadowColor = c.enhanced ? '#c56bff' : '#a047ff';
    ctx.shadowBlur = c.enhanced ? 20 : 9;
    if (c.enhanced) {
      const cr = 34 + ((t * 110) % 48);
      ctx.strokeStyle = 'rgba(205,120,255,.65)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(38,10,68,.28)';
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      const finger = new Path2D();
      finger.moveTo(-18 + i * 10, 16);
      finger.lineTo(-22 + i * 14, -8);
      finger.lineTo(-18 + i * 11, -24);
      finger.lineTo(-13 + i * 9, c.checked ? -19 : -34);
      bone(finger);
    }
    ctx.restore();
  }
  if (p.shock || p.burn) {
    for (let i = 0; i < 6; i++) {
      const u = i * 1.047 + t * 4;
      const px = 24 * Math.cos(u);
      const py = 39 * Math.sin(u);
      const spark = new Path2D();
      spark.moveTo(px, py + 8);
      spark.lineTo(px + 6, py);
      spark.lineTo(px - 3, py - 4);
      spark.lineTo(px + 4, py - 17);
      if (p.burn) {
        stroke(spark, p.ember ? '#f1aaff' : '#a657ef', 8);
        stroke(spark, '#1c1026', 5);
      }
      if (p.shock) stroke(spark, '#80edff', 2);
    }
  }
  ctx.restore();
}

function drawGold(p) {
  if (p.respawnTimer > 0) return;
  const t = p.actionTimer;
  const now = state.globalTime;
  const X = gridToScreenX(p.x);
  const Y = gridToScreenY(p.y);
  ctx.save();
  ctx.translate(X, Y);
  ctx.scale(p.facing, 1);
  if (p.goldReady || p.action === 'goldGuard') {
    const aura = ctx.createRadialGradient(0, -50, 4, 0, -50, 71);
    aura.addColorStop(0, '#fff9baae');
    aura.addColorStop(0.52, '#ffd22c80');
    aura.addColorStop(1, '#ffc60000');
    ctx.fillStyle = aura;
    ctx.fillRect(-72, -122, 144, 144);
    ctx.shadowColor = '#ffb300';
    ctx.shadowBlur = 7;
    for (let i = 0; i < 19; i++) {
      const u = (now * 1.65 + i * 0.37) % 1;
      ctx.fillStyle = i % 3 ? '#ffcf28' : '#fffddd';
      ctx.globalAlpha = Math.sin(Math.PI * u);
      ctx.fillRect(Math.sin(i * 7 + u) * 36, -5 - 108 * u, 2.6, 5 + 9 * u);
    }
  }
  if (p.action === 'goldRush' || p.goldCut > now) {
    const rush = p.action === 'goldRush';
    ctx.globalAlpha = rush ? 1 : Math.min(1, (p.goldCut - now) * 5);
    ctx.translate(0, -49);
    ctx.shadowBlur = 9;
    ctx.shadowColor = '#ffb519';
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#ffb621' : '#fff7a0';
      ctx.fillRect(-35 - i * 15, -15 + 8 * i, 52 + i * 16, 3);
    }
    ctx.rotate(rush ? -0.95 + t * 6 : -0.64);
    ctx.fillStyle = '#fff9ba';
    ctx.strokeStyle = '#eda314';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-28, -38);
    ctx.quadraticCurveTo(123, -30, 59, 54);
    ctx.quadraticCurveTo(91, -16, -28, -38);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGoldDrop(p, q) {
  const t = p.actionTimer;
  const b = p.dropBlade;
  const x = gridToScreenX(p.x);
  const y = gridToScreenY(p.y);
  const tx = gridToScreenX(q.x);
  const ty = gridToScreenY(q.y) - 154;
  ctx.save();
  if (!b.warped) {
    const u = Math.min(1, t / 0.22);
    const hold = b.locked ? 1 - Math.min(1, state.hitFreeze / GOLD_HOLD) : 0;
    ctx.translate(x + (tx - x) * u, y - 64 + (ty - y + 64) * u - 58 * Math.sin(Math.PI * u));
    if (b.locked) {
      const ring = 38 + 36 * hold;
      ctx.shadowColor = '#ffaf18';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffe482';
      for (let i = 0; i < 3; i++) {
        const a = (2 * Math.PI * i) / 3 + hold * 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, ring, a, a + 1.62);
        ctx.stroke();
      }
      ctx.fillStyle = '#fff8c6';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(0, -(i % 2 ? 114 : 66) * (1 - 0.35 * hold));
        ctx.lineTo(4, 0);
        ctx.fill();
      }
    }
    ctx.rotate((u - 1) * Math.PI * 2 + 0.32);
    const scale = 1 + u * u * 0.55;
    ctx.scale(scale, scale);
    ctx.shadowBlur = 16;
    ctx.shadowColor = '#ffbe1a';
    goldenKunai();
  } else {
    const charge = Math.min(1, (t - 0.22) / 0.18);
    const size = 0.36 + 1.42 * (1 - (1 - charge) ** 3);
    ctx.translate(tx, y - 22);
    ctx.scale(size, size);
    const g = ctx.createRadialGradient(-5, -6, 1, 0, 0, 63);
    for (const [r, c] of [
      [0, '#fff'],
      [0.26, '#bfffff'],
      [0.5, '#158bee'],
      [0.55, '#52eaff'],
      [0.62, '#05acff80'],
      [1, '#21baff00'],
    ]) {
      g.addColorStop(r, c);
    }
    ctx.fillStyle = g;
    ctx.fillRect(-64, -64, 128, 128);
    for (let i = 0; i < 14; i++) {
      ctx.rotate(2.4);
      ctx.strokeStyle = i % 3 ? '#e5ffffcc' : '#73eeff';
      ctx.lineWidth = i % 3 ? 1.15 : 2.1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 35, 7 + 23 * Math.sin(i + t * 9) ** 2, t * 6, t * 24 + i, t * 24 + i + 3.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBlades(p, q) {
  if (p.charId === 'nail') drawGold(p);
  const now = state.globalTime;
  if (!p.blades.length && p.markUntil <= now && !(p.flashEffect?.until > now)) return;
  function seal(x, y, blade) {
    ctx.save();
    ctx.translate(gridToScreenX(x), gridToScreenY(y));
    if (blade) {
      ctx.strokeStyle = '#ffdc58';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 + 2 * Math.sin(now * 8), 4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(0.26);
    } else {
      ctx.translate(0, -5 + 2 * Math.sin(now * 6));
      ctx.scale(0.68, 0.68);
    }
    ctx.translate(0, -32);
    ctx.rotate(Math.PI / 2);
    goldenKunai();
    ctx.restore();
  }
  for (const b of p.blades) {
    const t = Math.min(1, 1 + (now - b.land) / 0.25);
    seal(b.ox + (b.x - b.ox) * t, b.oy + (b.y - b.oy) * t + 5 * t * (1 - t), true);
  }
  if (p.markUntil > now && q.respawnTimer <= 0) seal(q.x, q.y + 3.65, false);
  const fx = p.flashEffect;
  if (fx?.until > now) {
    ctx.save();
    ctx.globalAlpha = (0.55 * (fx.until - now)) / 0.24;
    for (const d of fx.triple ? [-1, 0, 1] : [-p.facing]) {
      drawStick(
        { ...p, color: '#ffd342', facing: d ? -d : p.facing },
        gridToScreenX(fx.x + d * 1.3),
        gridToScreenY(fx.y + (d ? 0 : 1.65))
      );
    }
    ctx.restore();
  }
}

export function drawEchoGhost(p) {
  if (skillOf(p) !== 'echo' || !p.history.length || state.phase !== 'playing' || p.respawnTimer > 0) return;
  const snap = getEchoGhostSnapshot(p);
  const x = gridToScreenX(snap.x);
  const y = gridToScreenY(snap.y);
  ctx.save();
  ctx.globalAlpha = 0.33;
  drawStick({ ...snap, charId: p.charId, color: p.color }, x, y);
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, 23, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawEchoEffects(p) {
  if (p.echoMarks && p.respawnTimer <= 0) {
    ctx.save();
    ctx.translate(gridToScreenX(p.x), gridToScreenY(p.y) - 2);
    for (let i = 0; i < p.echoMarks; i++) {
      const radius = 19 + i * 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.3, 0, 0, 2 * Math.PI);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#463875';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = p.echoMarks === 3 ? '#ecddff' : '#bca7ff';
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawWave(w) {
  if (!w) return;
  const hasTrue = (w.grit || 0) >= 20;
  const fullG = (w.grit || 0) >= 95;
  ctx.save();
  ctx.translate(gridToScreenX(w.x + w.dir * w.travel), gridToScreenY(w.y) - 46);
  ctx.scale(w.dir, 1);
  ctx.lineCap = 'round';
  const height = 26 + 4 * w.power;
  const tail = Math.min(190, w.travel * CELL);
  if (hasTrue) {
    ctx.save();
    ctx.shadowColor = '#ffb700';
    ctx.shadowBlur = fullG ? 22 : 12;
    ctx.fillStyle = fullG ? 'rgba(255,218,74,0.34)' : 'rgba(255,204,80,0.20)';
    ctx.fillRect(-tail, -21, tail + 14, 42);
    ctx.strokeStyle = fullG ? '#fff9d2' : '#ffe380';
    ctx.lineWidth = fullG ? 14 : 9;
    ctx.beginPath();
    ctx.moveTo(-tail, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();
    ctx.strokeStyle = '#ffd026';
    ctx.lineWidth = fullG ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(-tail, -11);
    ctx.lineTo(6, -5);
    ctx.moveTo(-tail, 11);
    ctx.lineTo(6, 5);
    ctx.stroke();
    ctx.restore();
  }
  const pal = fullG
    ? ['#fffbe0', '#ffd84d', '#e08b19']
    : hasTrue
      ? ['#fff6d6', '#ffbc6e', '#c9526b']
      : ['#fff1d9', '#ff95b8', '#ac426f'];
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = pal[i];
    ctx.lineWidth = 3 + w.power * (fullG ? 0.85 : 1) - i;
    ctx.beginPath();
    ctx.moveTo(-25 - i * 13, -height);
    ctx.quadraticCurveTo(19 - i * 13, 0, -25 - i * 13, height);
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-tail, side * i * 12);
      ctx.lineTo(-6 - i * 12, side * i * 7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawClock() {
  if (!state.timeStop) return;
  const remaining = state.timeStop.target.pinnedTimer;
  const turn = Math.PI * 2;
  ctx.save();
  ctx.fillStyle = 'rgba(25,31,53,.64)';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, 287);
  ctx.strokeStyle = ctx.fillStyle = '#ffedbd';
  ctx.globalAlpha = 0.28;
  ctx.filter = 'blur(1.6px)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 164, 0, turn);
  ctx.stroke();
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(-1.5, -155, 3, i % 5 ? 7 : 18);
    ctx.rotate(turn / 60);
  }
  ctx.filter = 'none';
  ctx.globalAlpha = 0.63;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 170, -Math.PI / 2, (turn * remaining) / STOP_DURATION - Math.PI / 2);
  ctx.stroke();
  ctx.font = 'bold 88px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText(remaining.toFixed(1), 0, 28);
  ctx.rotate((-turn * remaining) / STOP_DURATION);
  ctx.fillRect(-2, -138, 4, 78);
  ctx.restore();
}

export function drawShout() {
  if (!state.timeStop || state.timeStop.target.pinnedTimer < 0.36) return;
  const p = state.timeStop.caster;
  const x = gridToScreenX(p.x);
  const y = gridToScreenY(p.y) - 137;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#faf6e8';
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-78, -22);
  ctx.lineTo(78, -22);
  ctx.lineTo(78, 20);
  ctx.lineTo(12, 20);
  ctx.lineTo(-3, 35);
  ctx.lineTo(-5, 20);
  ctx.lineTo(-78, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.font = '900 23px sans-serif';
  ctx.fillText('三环 · 时停', 0, 7);
  ctx.restore();
}

export function drawTossTarget(p) {
  if (p.action !== 'loft' || p.respawnTimer > 0) return;
  const steer = Number(keys.has(p.keys.right)) - Number(keys.has(p.keys.left));
  function crossing(y) {
    const disc = p.vy * p.vy + 2 * TOSS_GRAVITY * (p.y - y);
    if (disc < 0) return null;
    const t = (p.vy + Math.sqrt(disc)) / TOSS_GRAVITY;
    if (t < 0) return null;
    return p.x + p.tossDir * TOSS_DRIFT * t + steer * TOSS_STEER * Math.max(0, t - p.emergeTimer);
  }
  const y =
    state.levels.find(level => {
      const at = crossing(level);
      return at !== null && tileAt(at, level);
    }) ?? 0;
  const x = crossing(y);
  if (x === null) return;
  const tile = tileAt(x, y);
  ctx.save();
  ctx.translate(gridToScreenX(x), gridToScreenY(y));
  ctx.strokeStyle = tile && !tile.warning ? '#ffe7aa' : '#ff7774';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, -3, 18 + Math.min(10, Math.max(0, p.y)), 5, 0, 0, Math.PI * 2);
  ctx.moveTo(-7, -23);
  ctx.lineTo(0, -15);
  ctx.lineTo(7, -23);
  ctx.stroke();
  ctx.restore();
}

export function drawStarTarget(p) {
  if (p.actionTimer >= STAR_IMPACT || p.respawnTimer > 0) return;
  const locked = p.actionTimer >= STAR_LOCK;
  const color = locked ? '#ff493a' : '#ffcb48';
  const r = STAR_RADIUS * CELL;
  ctx.save();
  ctx.translate(gridToScreenX(p.strikeX), p.strikeY - 2);
  ctx.fillStyle = locked ? '#ed342743' : '#ffc13b32';
  ctx.fillRect(-r, -H, 2 * r, H);
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.setLineDash([7, 7]);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * r, 0);
    ctx.lineTo(side * r, -H);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const [stroke, width] of [['#241c29', 7], [color, 4]]) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    const h = 20 + 40 * Math.max(0, 1 - p.actionTimer / STAR_IMPACT);
    ctx.beginPath();
    ctx.moveTo(-12, -h - 11);
    ctx.lineTo(0, -h);
    ctx.lineTo(12, -h - 11);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGiant(p) {
  if (p.respawnTimer > 0) return;
  const { x, y, cx, cy, radius: r, reach } = giantPose(p);
  const giant = p.action === 'inflate';
  if (giant && p.actionTimer < GIANT_IMPACT) {
    const left = gridToScreenX(p.strikeX - GIANT_RADIUS);
    const right = gridToScreenX(p.strikeX + GIANT_RADIUS);
    const bottom = gridToScreenY(-5);
    const pulse = 0.5 + 0.5 * Math.sin(p.actionTimer * 19);
    ctx.save();
    ctx.fillStyle = 'rgba(255,65,40,' + (0.05 + 0.035 * pulse + 0.1 * reach) + ')';
    ctx.fillRect(left, 0, right - left, bottom);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#ff563c';
    for (const edge of [left, right]) {
      ctx.beginPath();
      ctx.moveTo(edge, -100);
      ctx.lineTo(edge, bottom);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffe7bd';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 12; i++) {
      const ax = left + 26 + ((right - left - 52) * i) / 12;
      const ay = PLATFORM_Y - 40 + 18 * pulse;
      ctx.beginPath();
      ctx.moveTo(ax - 11, ay - 9);
      ctx.lineTo(ax, ay);
      ctx.lineTo(ax + 11, ay - 9);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (p.actionTimer < (p.action === 'starDive' ? STAR_LOCK : GIANT_START)) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    const originX = gridToScreenX(p.launchX);
    const originY = gridToScreenY(p.launchY);
    const stretch = Math.max(0, 1 - p.actionTimer / 0.56);
    if (stretch > 0) {
      for (const sign of [-1, 1]) {
        for (const [color, width] of [['#16151e', 9], ['white', 5]]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(x + sign * 10, y + 43);
          ctx.lineTo(x + (originX - x) * stretch + sign * 21, y + 43 + (originY - y - 43) * stretch);
          ctx.stroke();
        }
      }
    }
  }
  for (const [paint, w] of [['#12121c', 0.66], ['#fff', 0.61], ['#d4d7e0', 0.37], ['#fff', 0.3]]) {
    ctx.strokeStyle = paint;
    ctx.lineWidth = Math.max(5, r * w);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();
  }
  if (giant) {
    ctx.globalAlpha *= Math.max(0, 1 - Math.max(0, p.actionTimer - GIANT_IMPACT) / 0.26);
    if (reach > 0) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      for (let i = -12; i <= 12; i++) {
        const sx = cx + (i * r) / 12;
        const end = cy + r * (0.59 + 0.09 * Math.cos(i * 37));
        ctx.beginPath();
        ctx.moveTo(sx, end - 280);
        ctx.lineTo(sx, end);
        ctx.stroke();
      }
    }
  }
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 2);
  ctx.scale(giant ? r * 0.58 : r, r);
  for (let i = -7; i <= 7; i++) {
    const v = i * 0.125;
    ctx.strokeStyle = i % 2 ? '#fff' : '#16151e';
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.moveTo(-1.7 - 0.5 * Math.sin(i * 17 + p.actionTimer * 28), v * 0.84);
    ctx.lineTo(0.3, v);
    ctx.stroke();
  }
  function shape(path, fill, stroke, width) {
    const outline = new Path2D(path);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.fill(outline);
    ctx.stroke(outline);
  }
  const shell =
    'M-1 -.36 Q-.89 -.86 -.37 -.91 L.44 -.98 Q.89 -1 .94 -.66 L.99 .56 Q.99 .86 .62 .96 L-.32 .92 Q-.88 .83 -1 .36Z';
  shape(shell, '#101018', '#16141e', 0.085);
  shape(shell, '#101018', '#fff', 0.05);
  for (let j = 0; j < 4; j++) {
    ctx.save();
    ctx.translate(0, -0.95 + j * 0.47);
    shape(
      'M.04 .04 Q.67 -.07 .86 .04 Q1 .15 .95 .37 Q.91 .49 .65 .48 L.03 .43 Q-.15 .19 .04 .04Z',
      '#090a11',
      '#353749',
      0.018
    );
    shape('M.17 .06 L.76 .025 L.91 .14 L.73 .09Z', '#f7fbff', '#fff', 0.008);
    ctx.restore();
  }
  shape('M-.87 -.1 Q-.52 -.32 -.22 -.15 L.42 .32 Q.55 .58 .26 .7 L-.32 .56 L-.78 .28Z', '#171822', '#eeeef5', 0.025);
  shape('M-.72 -.08 Q-.35 -.25 .15 .22 L-.32 .01Z', '#fff', '#fff', 0.01);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 0.024;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0.25, 0, 0.85 + i * 0.1, 1.04 + i * 0.07, 0, -1.18 + i * 0.19, 1.14 - i * 0.2);
    ctx.stroke();
  }
  ctx.restore();
}

const irisHook = new Path2D('M-11 -2 L-6 -57 C27 -56 50 -28 40 10 C40 -12 28 -29 8 -35 L11 1 Z');
export function drawRedIris(angle) {
  ctx.save();
  ctx.rotate(angle);
  const red = ctx.createRadialGradient(0, 0, 7, 0, 0, 58);
  red.addColorStop(0, '#ff4244');
  red.addColorStop(0.8, '#bd1026');
  red.addColorStop(1, '#480717');
  ctx.fillStyle = red;
  ctx.strokeStyle = '#100910';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#09070c';
  for (let i = 0; i < 3; i++) {
    ctx.fill(irisHook);
    ctx.rotate((Math.PI * 2) / 3);
  }
  ctx.fillStyle = '#cd1b31';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPhaseEye(p) {
  if (p.eyeStart == null || p.respawnTimer > 0) return;
  const t = state.globalTime - p.eyeStart;
  if (t < 0 || t >= 1.05) return;
  const impact = Math.max(0, 1 - t / 0.32) ** 2;
  const fade = Math.min(1, (1.05 - t) / 0.42);
  const spin = 2.45 * Math.max(0, 1 - t / 0.45) ** 3;
  ctx.save();
  ctx.translate(gridToScreenX(p.x) - p.facing * 43, gridToScreenY(p.y) - 87);
  ctx.globalAlpha *= fade;
  ctx.scale(p.facing, 1);
  if (t < 0.32) {
    ctx.save();
    ctx.globalAlpha *= impact;
    ctx.rotate(-spin * 0.18);
    ctx.fillStyle = '#ff384a';
    for (let i = 0; i < 24; i++) {
      ctx.rotate(Math.PI / 12);
      const r = 62 + 68 * (1 - impact);
      ctx.beginPath();
      ctx.moveTo(r, -2);
      ctx.lineTo(r + 30 + ((i * 37) % 96), -9);
      ctx.lineTo(r, 2);
      ctx.fill();
    }
    ctx.scale(1, 0.026);
    const flash = ctx.createRadialGradient(0, 0, 0, 0, 0, 290);
    flash.addColorStop(0, '#fff7de');
    flash.addColorStop(0.5, '#ff6778');
    flash.addColorStop(1, '#ed163000');
    ctx.fillStyle = flash;
    ctx.fillRect(-290, -290, 580, 580);
    ctx.restore();
  }
  const scale = 1 + 0.65 * impact + 0.16 * (1 - fade);
  ctx.scale(scale, scale);
  ctx.shadowColor = '#c10c32';
  ctx.shadowBlur = 15;
  drawRedIris(-spin);
  ctx.shadowBlur = 0;
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.strokeStyle = 'rgba(255,72,88,' + (0.42 + impact * 0.55) + ')';
    ctx.lineWidth = 2 + impact * 3;
    ctx.beginPath();
    ctx.arc(0, 0, 65 + impact * 12, -spin, -spin + 1.35);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCharacter(p) {
  if (p.respawnTimer > 0) return;

  const trail = p.stealTrail;
  if (trail && trail.until > state.globalTime) {
    const t = 1 - (trail.until - state.globalTime) / 0.36;
    ctx.save();
    ctx.strokeStyle = '#abffdb';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 1 - t;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const u = Math.max(0, t - i * 0.07);
      ctx.lineTo(
        gridToScreenX(trail.from + (p.x - trail.from) * u),
        gridToScreenY(trail.height + (p.y - trail.height) * u) - 52 - 55 * Math.sin(Math.PI * u)
      );
    }
    ctx.stroke();
    ctx.restore();
  }

  if (p.stepTrace?.until > state.globalTime || p.action === 'spring') {
    const spring = p.action === 'spring';
    const tr = spring
      ? { x: p.x, y: p.y, tx: p.springEnd + p.facing, ty: p.springTarget, color: p.color }
      : p.stepTrace;
    ctx.save();
    ctx.globalAlpha = spring ? 1 : (tr.until - state.globalTime) / 0.26;
    ctx.lineCap = 'round';
    if (tr.line) {
      const l = tr.line;
      ctx.shadowColor = '#ffb314';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.tx, l.ty);
      ctx.strokeStyle = '#ffbd18';
      ctx.lineWidth = l.hit ? 8 : 5;
      ctx.stroke();
      ctx.strokeStyle = '#fff8ae';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (l.hit) {
        ctx.translate(l.hit.x, l.hit.y);
        ctx.strokeStyle = '#fff8cf';
        ctx.lineWidth = 3;
        for (let i = 0; i < 8; i++) {
          ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.moveTo(4, 0);
          ctx.lineTo(i % 2 ? 15 : 31, 0);
          ctx.stroke();
        }
      }
    } else {
      for (const offset of [-6, 6]) {
        ctx.beginPath();
        ctx.moveTo(gridToScreenX(tr.x), gridToScreenY(tr.y) - 55 + offset);
        ctx.lineTo(gridToScreenX(tr.tx), gridToScreenY(tr.ty) - 55 - offset);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = spring ? 8 : 4;
        ctx.stroke();
        ctx.strokeStyle = tr.color;
        ctx.lineWidth = spring ? 5 : 2;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (p.roots) {
    const r = p.roots;
    const age = state.globalTime - r.start;
    if (age < 0.95) {
      ctx.save();
      ctx.translate(gridToScreenX(r.x), gridToScreenY(r.y));
      ctx.globalAlpha *= Math.min(1, (0.95 - age) / 0.35);
      const u = Math.min(1, age / 0.47);
      const h = ((r.top - r.y) * CELL + 23) * u * (2 - u);
      ctx.scale(1, h / 180);
      ctx.lineJoin = 'round';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const fork = new Path2D(
          'M-14 3 L-4 -62 L-30 -92 L-49 -141 L-24 -115 L-26 -155 L-13 -104 L2 -86 L-6 -125 L4 -180 L13 -112 L8 -76 L18 -29 L35 3 Z'
        );
        ctx.fillStyle = side < 0 ? '#553534' : '#925533';
        ctx.strokeStyle = '#311e29';
        ctx.lineWidth = 3;
        ctx.fill(fork);
        ctx.stroke(fork);
        ctx.strokeStyle = '#ffc275';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(7, -8);
        ctx.lineTo(1, -74);
        ctx.lineTo(-27, -104);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  const footX = gridToScreenX(p.x);
  const footY = gridToScreenY(p.y);

  if (p.action === 'held' || p.emergeTimer > 0) {
    const owner = state.players[1 - p.id];
    const entering = p.action === 'held';
    const scale = entering ? Math.max(0, 1 - owner.actionTimer / 0.2) : 1 - p.emergeTimer / EMERGE_DURATION;
    if (scale <= 0) return;
    const eyeX = gridToScreenX(owner.x) + owner.facing * 16;
    const eyeY = gridToScreenY(owner.y) - 80;
    ctx.save();
    ctx.translate(eyeX + (footX - eyeX) * scale, eyeY + (footY - eyeY) * scale);
    ctx.rotate((entering ? 1 : -1) * (1 - scale) * Math.PI);
    drawStick({ ...p, action: 'jump' }, 0, 0, scale);
    ctx.restore();
    return;
  }

  if (p.fastFalling && p.vy < -10) {
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.72)';
    ctx.lineWidth = 2.2;
    for (const ox of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(footX + ox, footY - 88);
      ctx.lineTo(footX + ox, footY - 132);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (p.charId === 'counter' && ((p.grit || 0) > 0.5 || p.action === 'windPunch')) {
    const gVal = p.action === 'windPunch' ? Math.max(p.lockedGrit || 0, p.grit || 0) : p.grit || 0;
    if (gVal > 0.5) {
      const fullG = gVal >= 95;
      const bw = 54;
      const bh = 6.5;
      const bx = footX - bw / 2;
      const by = footY - 112;
      ctx.save();
      if (fullG) {
        ctx.shadowColor = '#ffb700';
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = 'rgba(20,24,32,0.88)';
      ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = fullG
        ? Math.sin(state.globalTime * 24) > 0
          ? '#fff3a8'
          : '#ffd026'
        : gVal >= 50
          ? '#ffcf6e'
          : '#f5f2eb';
      ctx.fillRect(bx, by, bw * Math.min(1, gVal / 100), bh);
      ctx.strokeStyle = fullG ? '#ffd84d' : COLORS.ink;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.restore();
    }
  }

  if (p.kiteWindTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    const shift = Math.sin(state.globalTime * 10) * 6;
    ctx.beginPath();
    ctx.moveTo(footX - 22 + shift, footY + 4);
    ctx.lineTo(footX + 2 + shift, footY + 4);
    ctx.moveTo(footX - 6 - shift, footY + 10);
    ctx.lineTo(footX + 20 - shift, footY + 10);
    ctx.stroke();
    ctx.restore();
  }

  if (p.action === 'pinned') {
    ctx.save();
    ctx.fillStyle = '#fff0bf';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`蓄爆 ${p.pinnedEnergy.toFixed(1)}`, footX, footY - 108);
    ctx.restore();
  }

  // 空投神装 ①：超音速神行残影与闪电电弧
  if (p.hyperSpeedTimer > 0 && p.hyperHistory?.length) {
    for (let i = 0; i < p.hyperHistory.length; i += 2) {
      const h = p.hyperHistory[i];
      ctx.save();
      ctx.globalAlpha = 0.14 + i * 0.04;
      drawStick(
        { ...p, x: h.x, y: h.y, facing: h.facing, action: h.action, walkPhase: h.walkPhase, color: '#38f8c2' },
        gridToScreenX(h.x),
        gridToScreenY(h.y)
      );
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = '#62ffcf';
    ctx.shadowColor = '#28f0a8';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 4; i++) {
      const ang = state.globalTime * 11 + i * 1.57;
      const sx = footX + Math.cos(ang) * 24;
      const sy = footY - 46 + Math.sin(ang) * 32;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 8, sy - 9);
      ctx.lineTo(sx - 4, sy - 14);
      ctx.lineTo(sx + 6, sy - 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 空投神装 ②：歼星巨型激光炮待发充能核心预警光环
  if (p.laserAmmo > 0 && p.action !== 'laserBeam') {
    ctx.save();
    const pulse = 1 + 0.18 * Math.sin(state.globalTime * 14);
    ctx.translate(footX + p.facing * 20, footY - 52);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#ff2e88';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff8cc4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, state.globalTime * 7, state.globalTime * 7 + 4.2);
    ctx.stroke();
    ctx.restore();
  }

  // 空投神装 ③：暴风冲锋枪随身武装挂载
  if (p.smgTimer > 0 && p.action !== 'laserBeam') {
    ctx.save();
    ctx.translate(footX + p.facing * 22, footY - 48 + Math.sin(state.globalTime * 16) * 1.5);
    ctx.scale(p.facing, 1);
    ctx.fillStyle = '#262d38';
    ctx.strokeStyle = '#ffb82e';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-10, -5, 24, 8);
    ctx.strokeRect(-10, -5, 24, 8);
    ctx.fillRect(-4, 3, 5, 8);
    ctx.fillRect(4, 3, 4, 10);
    ctx.fillStyle = '#ffe57f';
    ctx.fillRect(14, -3, 7, 4);
    ctx.restore();
  }

  ctx.save();
  if (p.pulseShieldTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#68e4ff';
    ctx.fillStyle = 'rgba(104, 228, 255, 0.14)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(footX, footY - 46, 44 + Math.sin(state.globalTime * 9) * 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (p.respawnShield && p.invulnTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#8cf8e8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(footX, footY - 46, 41, state.globalTime * 5, state.globalTime * 5 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (skillArmor(p) || p.baituBuffTimer > 0 || p.kiteWindTimer > 0 || p.action === 'pinned') {
    ctx.strokeStyle = perfectShield(p) ? '#ffdf8b' : p.action === 'pinned' ? COLORS.echo : p.color;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const angle = state.globalTime * 5 + i * 2.094;
      ctx.beginPath();
      if (p.kiteWindTimer > 0) {
        const h = (state.globalTime * 68 + i * 32) % 96;
        ctx.ellipse(footX, footY - h, 35, 9, -0.22, angle, angle + 3.6);
      } else {
        ctx.arc(footX, footY - 46, 37 + 4 * Math.sin(angle), angle, angle + 1.45);
      }
      ctx.stroke();
    }
  }
  if (p.baituPhaseTimer > 0) ctx.globalAlpha = 0.52;
  else if (p.invulnTimer > 0) ctx.globalAlpha = 0.8 + 0.15 * Math.sin(state.globalTime * 36);

  const visible = p.action === 'pinned' && state.timeStop ? { ...p, action: state.timeStop.pose } : p;
  if (p.recoilUntil > state.globalTime) {
    ctx.translate(footX, footY);
    ctx.rotate(p.recoilDir * (p.recoilUntil - state.globalTime) * 3);
    ctx.translate(-footX, -footY);
  }
  if (visible.action === 'windPunch' && visible.actionTimer < TURN_TIME) {
    const progress = Math.min(1, visible.actionTimer / PULL_WARNING);
    const reach =
      PULL_RANGE * CELL * (1 - Math.max(0, visible.actionTimer - PULL_WARNING) / (TURN_TIME - PULL_WARNING));
    const gVal = Math.max(p.lockedGrit || 0, p.grit || 0);
    const fullG = gVal >= 95;
    ctx.fillStyle = fullG
      ? `rgba(255,214,72,${0.14 + 0.22 * progress})`
      : `rgba(255,150,184,${0.08 + 0.18 * progress})`;
    ctx.fillRect(footX - reach, footY - PULL_HEIGHT * CELL, 2 * reach, PULL_HEIGHT * CELL);
    if (gVal >= 20) {
      ctx.fillStyle = fullG
        ? `rgba(255,244,168,${0.28 + 0.32 * progress})`
        : `rgba(255,212,96,${0.18 + 0.22 * progress})`;
      ctx.fillRect(footX, footY - 56, visible.facing * WAVE_RANGE * CELL * progress, 24);
    }
    ctx.fillStyle = fullG ? '#ffe875' : '#ffd6e5';
    ctx.fillRect(footX - reach, footY - 4, 2 * reach * progress, 3);
    ctx.strokeStyle = fullG ? '#ffd84d' : '#ffb6d0';
    ctx.lineWidth = 3;
    for (const sign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(footX + sign * reach, footY - 68);
      ctx.lineTo(footX + sign * (reach - 15), footY - 52);
      ctx.lineTo(footX + sign * reach, footY - 36);
      ctx.stroke();
    }
  }

  ctx.save();
  ctx.translate(footX, footY);
  if (p.crossings) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < p.crossings ? '#79ffff' : '#445567';
      ctx.strokeStyle = '#142b44';
      ctx.lineWidth = 1.6;
      const lx = i * 13 - 13;
      ctx.beginPath();
      ctx.moveTo(lx - 5, -6);
      ctx.lineTo(lx + 1, -15);
      ctx.lineTo(lx + 6, -15);
      ctx.lineTo(lx, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (p.windCharge >= 10) {
    ctx.strokeStyle = '#adffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -50, 34, 55, -0.15, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.action === 'glide' || p.action === 'flurry') {
    ctx.scale(p.facing, 1);
    const combo = p.action === 'flurry';
    ctx.strokeStyle = '#87efff';
    ctx.lineCap = 'round';
    for (let n = 0; n < 4; n++) {
      const ly = -27 - n * 11;
      ctx.lineWidth = n === 1 ? 4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(-90 + n * 9, ly);
      ctx.lineTo(18, ly - 4);
      ctx.stroke();
    }
    if (combo || p.glide?.spin) {
      ctx.translate(combo ? (gridToScreenX(p.cut.x) - footX) * p.facing : 0, -45);
      ctx.rotate(combo ? (p.cut.count % 2 ? -0.72 : 0.72) : p.actionTimer * 20);
      ctx.strokeStyle = '#eefeff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 16, 0, -2.8, 1.6);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (p.morph > 0) {
    const t = 1 - p.morph / 0.55;
    const fold = p.truck ? t : 1 - t;
    ctx.save();
    ctx.translate(footX, footY);
    ctx.save();
    ctx.globalAlpha *= Math.max(0, 1 - fold * 1.7);
    ctx.scale(1 + 0.45 * fold, 1 - 0.62 * fold);
    drawStick(visible, 0, 0);
    ctx.restore();
    drawTruck(p, 0, 0, fold);
    ctx.globalAlpha *= Math.sin(t * Math.PI);
    ctx.strokeStyle = '#afefff';
    ctx.lineWidth = 2.8;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#0078ff';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + t * 2;
      const r = 23 + 86 * Math.abs(2 * t - 1);
      ctx.save();
      ctx.translate(0, -48);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? '#bb2535' : '#274ba2';
      ctx.fillRect(r, -5, 16, 10);
      ctx.strokeRect(r, -5, 16, 10);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.ellipse(0, -100 * t, 97, 14, 0, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  } else if (p.truck && p.penguinTimer <= 0) {
    drawTruck(p, footX, footY);
  } else {
    drawStick(visible, footX, footY);
  }

  if (p.rally > 0) {
    const fade = Math.min(1, (1.18 - p.rally) * 6, p.rally * 4);
    ctx.save();
    ctx.translate(footX, footY - 145);
    ctx.globalAlpha *= fade;
    ctx.scale(0.65 + 0.35 * fade, 1);
    ctx.fillStyle = '#14243bef';
    ctx.beginPath();
    ctx.moveTo(-133, -19);
    ctx.lineTo(133, -19);
    ctx.lineTo(115, 19);
    ctx.lineTo(-151, 19);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f33742';
    ctx.fillRect(-130, -21, 129, 4);
    ctx.fillStyle = '#65dfff';
    ctx.fillRect(-1, -21, 134, 4);
    ctx.font = '900 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText('汽车人，集合！', -4, 1);
    ctx.restore();
  }

  if (p.action === 'carry' || p.action === 'release') {
    ctx.translate(footX + p.facing * 16, footY - 80);
    ctx.rotate(p.actionTimer * (p.action === 'carry' ? -12 : 12));
    ctx.strokeStyle = '#ffe0bc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const r = 1 + i * 0.26;
      ctx.lineTo(Math.cos(i * 0.25) * r, Math.sin(i * 0.25) * r);
    }
    ctx.stroke();
  }
  ctx.restore();

  if (state.rush) {
    ctx.save();
    ctx.translate(footX, footY - 103);
    ctx.scale(1 / camera.zoom, 1 / camera.zoom);
    const tint = p.id ? '#69caff' : '#ff7863';
    frame(-15, -20, 30, 17, INK, tint, 1.5);
    inkText('P' + (p.id + 1), 0, -11, 12, tint);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(-5, -3);
    ctx.lineTo(5, -3);
    ctx.lineTo(0, 3);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMegaLaser(p) {
  if (p.respawnTimer > 0 || p.action !== 'laserBeam') return;
  const t = state.globalTime;
  const dirGx = Math.cos(p.laserAngle);
  const dirGy = -Math.sin(p.laserAngle);
  const ox = gridToScreenX(p.x + dirGx * 0.85);
  const oy = gridToScreenY(p.y + 1.35 + dirGy * 0.85);
  const remain = Math.max(0, (p.actionDuration || 2.35) - p.actionTimer);
  const openScale = Math.max(0.35, Math.min(1, 0.4 + p.actionTimer / 0.08)) * Math.min(1, remain / 0.12 + 0.05);

  const beamLen = 2600;
  const flicker = 0.92 + 0.08 * Math.sin(t * 76);
  const sY = openScale * flicker;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(p.laserAngle);

  // 1. 重型歼星激光炮管主体
  frame(-38, -16, 48, 32, '#1f2533', '#ff66b5', 3);
  frame(-22, -10, 30, 20, '#ff2e88', INK, 2);

  // 2. 多层纯几何高能光束（避免超大矩形 shadowBlur 触发浏览器 GPU 裁剪看不见的 Bug！）
  ctx.fillStyle = 'rgba(255, 28, 122, 0.22)';
  ctx.fillRect(0, -68 * sY, beamLen, 136 * sY);

  ctx.fillStyle = 'rgba(255, 56, 148, 0.46)';
  ctx.fillRect(0, -44 * sY, beamLen, 88 * sY);

  ctx.fillStyle = '#ff2e88';
  ctx.fillRect(0, -27 * sY, beamLen, 54 * sY);

  ctx.fillStyle = '#ff94cc';
  ctx.fillRect(0, -18 * sY, beamLen, 36 * sY);

  // 3. 双螺旋等离子能量束流带
  for (const phaseSign of [-1, 1]) {
    ctx.strokeStyle = phaseSign > 0 ? '#fff0f8' : '#7ef9ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 2200; x += 26) {
      const waveY = Math.sin(x * 0.022 - t * 36 + (phaseSign > 0 ? 0 : Math.PI)) * 23 * sY;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }

  // 4. 中心纯白炙热毁灭光核 (26px)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, -13 * sY, beamLen, 26 * sY);

  // 5. 沿光束高速飞溅的电浆粒子
  for (let i = 0; i < 28; i++) {
    const sx = (i * 137 + t * 1900) % 2100;
    const sy = (i % 2 ? 1 : -1) * (20 + (i % 5) * 7 + Math.sin(t * 25 + i) * 5) * sY;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#ff85c2';
    ctx.fillRect(sx, sy - 2, 26 + (i % 4) * 9, 4);
  }

  // 6. 炮口巨型聚能球与三道旋转能量环
  ctx.strokeStyle = '#fff0f8';
  ctx.lineWidth = 3.8;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    const rad = (28 + r * 14) * openScale;
    const a0 = t * (9 - r * 3) * (r % 2 ? -1 : 1);
    ctx.ellipse(8, 0, rad * 0.44, rad, 0, a0, a0 + 4.5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 46, 136, 0.55)';
  ctx.beginPath();
  ctx.arc(8, 0, 36 * sY, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(8, 0, 23 * sY, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCallouts() {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  for (const c of state.callouts) {
    ctx.globalAlpha = Math.max(0, c.timer / c.duration);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(c.text, c.x + 1, c.y + 1);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
  }
  ctx.restore();
}
