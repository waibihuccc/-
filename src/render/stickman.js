// ===== 角色骨骼动画、受击震颤与挤压拉伸 (Squash & Stretch)、重卡变形及纸上立绘 =====
import {
  CELL,
  INK,
  COLORS,
  RUN_UP_DISTANCE,
  AIR_KICK_DURATION,
  REACH,
  burstReach,
  SPIN_RANGE,
  TRUCK_SCALE,
  PULL_WARNING,
  PULL_TIME,
  TURN_TIME,
  WAVE_TIME,
  RITUAL_CONTACT,
  RITUAL_BEAT,
} from '../config/constants.js';
import { hairCuts, poses } from '../config/roster.js';
import { state } from '../core/state.js';
import { ritualMode } from '../core/combat.js';
import { giantPose } from '../fighters/bellows.js';
import { ctx, frame } from './canvas.js';

export function drawHair(id, x, y, t, tint) {
  const cut = hairCuts[id];
  if (!cut) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = tint === true ? '#fff' : tint || cut[0];
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.8;
  if (id === 'gust') {
    ctx.save();
    ctx.translate(-11, -14);
    ctx.rotate(0.14 * Math.sin(t * 8));
    const tail = new Path2D('M1 1 Q-9 -21 -23 -8 Q-28 -3 -36 -5 Q-24 6 -12 -2 L-18 3 Z');
    ctx.fill(tail);
    ctx.stroke(tail);
    ctx.restore();
  }
  const shape = new Path2D(cut[1]);
  ctx.fill(shape);
  ctx.stroke(shape);
  if (id === 'penguin') {
    ctx.strokeStyle = 'rgba(255,244,236,.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.quadraticCurveTo(0, -17, 10, -12);
    ctx.stroke();
    ctx.fillStyle = '#fff6f0';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-11, 5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.strokeStyle = 'rgba(255,255,245,.65)';
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-9, -13);
  ctx.quadraticCurveTo(-3, -18, 5, -15);
  ctx.stroke();
  ctx.restore();
}

export function goldenKunai() {
  ctx.save();
  ctx.lineJoin = 'round';
  const paint = (path, fill, width = 0) => {
    const shape = new Path2D(path);
    ctx.fillStyle = fill;
    ctx.fill(shape);
    if (width) {
      ctx.strokeStyle = '#352419';
      ctx.lineWidth = width;
      ctx.stroke(shape);
    }
  };
  ctx.beginPath();
  ctx.arc(-20, 0, 4.1, 0, 2 * Math.PI);
  ctx.strokeStyle = '#39291c';
  ctx.lineWidth = 4.3;
  ctx.stroke();
  ctx.strokeStyle = '#dfa638';
  ctx.lineWidth = 1.9;
  ctx.stroke();
  paint('M-16 -3 H4 V3 H-16 Z', '#f6d992', 1.4);
  ctx.fillStyle = '#513620';
  for (const x of [-16, 1, 3]) ctx.fillRect(x, -3.5, 1.4, 7);
  ctx.strokeStyle = '#493020';
  ctx.lineWidth = 0.88;
  ctx.stroke(new Path2D('M-14 1l2 -2 1 2 2 -3 M-10 0l4 1 -1 -3 M-5 2l1 -4 2 3 2 -2 M-13 -1h3'));
  paint('M5 -1 Q5 -8 14 -12 Q10 -7 11 -4 L34 0 L11 4 Q10 7 14 12 Q5 8 5 1 Z', '#c07912', 1.65);
  paint('M6 0 Q6 -6 12 -10 Q9 -6 10 -3 L32 0 Z', '#ffda53');
  paint('M10 -3 L32 0 L11 -1 Z', '#fff8bc');
  paint('M6 0 L10 3 L32 0 Z', '#f3ab1c');
  paint('M6 1 Q7 7 12 10 Q9 6 10 4 Z', '#ffe48a');
  ctx.restore();
}

export function drawStick(p, x, y, scale = 1) {
  if (p.awake) p = { ...p, color: '#fff' };
  const a = p.action;
  const t = state.globalTime;

  ctx.save();
  // 受击高频震颤反馈（仅限实战姿态）
  let jx = 0;
  let jy = 0;
  if (a !== 'portrait' && p.hitShake > 0) {
    jx = Math.sin(t * 260) * 5.5;
    jy = Math.cos(t * 210) * 3.5;
  }
  ctx.translate(x + jx, y + jy);
  if (p.charId === 'bomb') scale *= 0.78;

  // 挤压拉伸形变 (Squash & Stretch)：起跳拉长、落地压扁、受击形变
  const sq = a !== 'portrait' ? (p.squash || 0) : 0;
  const sx = 1 - sq * 0.34;
  const sy = 1 + sq * 0.42;
  ctx.scale((p.facing || 1) * scale * sx, scale * sy);
  ctx.lineJoin = ctx.lineCap = 'round';

  if (a === 'penguinSlide') {
    ctx.translate(0, -18);
    ctx.rotate(Math.PI * 0.48);
    const sp = Math.min(1, (p.slidePower || 0) / 10);
    ctx.save();
    ctx.strokeStyle = '#d6f6fa';
    ctx.lineWidth = 2.5 + sp * 2.5;
    ctx.globalAlpha = 0.5 + sp * 0.45;
    for (let i = 0; i < 3; i++) {
      const lx = -14 + i * 12;
      const ly = 26 + i * 10;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx, ly + 22 + sp * 38);
      ctx.stroke();
    }
    ctx.restore();
  }

  const stride = ['walk', 'carry'].includes(a) ? Math.sin((p.walkPhase || 0) * 4) : 0;
  const strike = Math.sin(Math.PI * Math.min(1, (p.actionTimer || 0) / (p.actionDuration || 0.3)));
  let lean = 4;
  let drop = Math.abs(stride) * 3 + (p.jumpLandTimer > 0 ? 5 : 0);
  let back = [-15 - 11 * stride, -3 - Math.max(0, -stride) * 10];
  let front = [15 + 11 * stride, -3 - Math.max(0, stride) * 10];
  let far = [12 + stride * 14, -6];
  let near = [23 - stride * 14, -3];

  if (p.calmWalk) {
    const step = Math.sin((p.walkPhase || 0) * 3.1);
    lean = 0.5;
    drop = Math.abs(step) * 0.6;
    back = [-5 - 7.8 * step, -2 - Math.max(0, -step) * 2.0];
    front = [5 + 7.8 * step, -2 - Math.max(0, step) * 2.0];
    far = [-5, 25];
    near = [5, 25];
  }

  switch (a) {
    case 'goldRush':
      lean = 25;
      drop = 13;
      far = [-40, 8];
      near = [34, -8];
      back = [-32, -8];
      break;
    case 'goldGuard':
      lean = -8;
      near = [15, -16];
      far = [20, -6];
      break;
    case 'goldDrop':
      lean = 14;
      near = [9, p.actionTimer < 0.22 ? -34 : 39];
      far = [-32, -15];
      break;
    case 'laserBeam':
      lean = -10;
      drop = 8;
      back = [-24, -6];
      front = [18, -10];
      far = [26, -6];
      near = [32, -4];
      break;
    case 'drum':
      lean = -6;
      drop = 8 * Math.abs(Math.sin(p.actionTimer * 18));
      near = [5, 10];
      far = [-22, -25];
      break;
    case 'pistols':
      lean = 12;
      drop = 7;
      back = [-23, -4];
      near = [29, -8];
      far = [28, 7];
      break;
    case 'spring':
      lean = 21;
      drop = 10;
      back = [-35, -12];
      front = [-20, -22];
      near = [35, 0];
      far = [30, -7];
      break;
    case 'suspended':
      lean = -12;
      far = [-26, -18];
      near = [19, -24];
      front = [20, -16];
      break;
    case 'glide':
    case 'flurry':
      lean = 20;
      drop = 17;
      back = [-36, -8];
      front = [18, -16];
      far = [-33, 3];
      near = a === 'flurry' ? [25, -22 + 42 * ((p.actionTimer * 7.58) % 1)] : [25, 7];
      break;
    case 'pulled':
      lean = -10;
      drop = 12;
      far = [-23, 14];
      near = [15, 20];
      break;
    case 'windPunch': {
      if (p.actionTimer < PULL_WARNING) {
        const open = Math.min(1, p.actionTimer / 0.15);
        far = [-18 - 40 * open, 8];
        near = [23 + 35 * open, 8];
        drop = 5 + open * 6;
        lean = 2;
        break;
      }
      if (p.actionTimer < PULL_TIME) {
        const span = 58 - (37 * (p.actionTimer - PULL_WARNING)) / (PULL_TIME - PULL_WARNING);
        far = [-span, 3];
        near = [span, 3];
        drop = 9;
        lean = 2;
        break;
      }
      const u = Math.min(1, (p.actionTimer - PULL_TIME) / (TURN_TIME - PULL_TIME));
      const swing = Math.max(0, Math.min(1, (p.actionTimer - TURN_TIME) / (WAVE_TIME - TURN_TIME)));
      const relax = Math.max(0, 1 - Math.max(0, p.actionTimer - WAVE_TIME - 0.04) / 0.2);
      const twist = (u - 2 * swing) * relax;
      lean = 4 - 18 * twist;
      drop = 9 * u * relax;
      far = [12 + 17 * twist, 4 + 13 * twist];
      near = [21 - 33 * twist, -5 + 9 * twist];
      back = [-18 - 9 * u, -3];
      front = [18 + 6 * swing, -3];
      break;
    }
    case 'ritualBeat': {
      const u = p.actionTimer;
      const press = Math.min(1, u / RITUAL_CONTACT, Math.max(0, (RITUAL_BEAT - u) / 0.18));
      lean = -3 + 14 * press;
      drop = press * 7;
      far = [-22, 9];
      near = [35 - 25 * press, -2 + 18 * press];
      front = [22, -3];
      back = [-20, -3];
      break;
    }
    case 'ritualCut': {
      const u = p.cutSwing;
      const r = p.cutRest;
      drop = u * 7 - r * 4;
      lean = -6 + 20 * u - 11 * r;
      front = [24, -3];
      back = [-22, -3];
      far = [-28, 2 + 10 * u];
      near = [39 - 66 * u + 13 * r, -21 + 34 * u + 14 * r];
      break;
    }
    case 'portrait':
      [lean, drop, far, near] = p.pose;
      back = [-23, -3];
      front = [22, -3];
      if (p.charId === 'kite') {
        front = [19, -19];
        back = [-20, -9];
      }
      break;
    case 'rush':
      lean = 21;
      drop = 9;
      front = [20, -16];
      back = [-32, -19];
      far = [-31, 12];
      near = [32, -2];
      break;
    case 'walk': {
      const swing = Math.cos((p.walkPhase || 0) * 4);
      lean = (p.runDistance || 0) >= RUN_UP_DISTANCE ? 18 : 13;
      drop = 5 - 5 * stride * stride;
      front = [22 * stride - 3, -3 - 20 * Math.max(0, swing)];
      back = [-22 * stride - 3, -3 - 20 * Math.max(0, -swing)];
      far = [5 + 26 * stride, 12 - 16 * stride];
      near = [5 - 26 * stride, 12 + 16 * stride];
      break;
    }
    case 'boneLift':
      lean = -8;
      near = [30, -32];
      far = [-25, 13];
      break;
    case 'boneCaught':
      lean = -12;
      near = [18, -25];
      far = [-22, -19];
      front = [21, -6];
      break;
    case 'punch':
    case 'heavy':
      lean += 12 * strike;
      near = [23 + 19 * strike, -5];
      far = [-9, 19];
      break;
    case 'grab':
      far = [32, 12];
      near = [36, -4];
      lean = 12;
      break;
    case 'release':
      lean = -6;
      far = [-18, 14];
      near = [23, -29];
      break;
    case 'loft':
      ctx.translate(0, -45);
      ctx.rotate(p.tossDir * (p.facing || 1) * (p.actionTimer || 0) * 5);
      ctx.translate(0, 45);
      lean = -8;
      far = [-22, -15];
      near = [26, 10];
      front = [25, -11];
      back = [-19, -23];
      break;
    case 'carry':
      lean = 5;
      far = [-12 + stride * 10, 18];
      near = [16, -12];
      break;
    case 'jump':
      front = [23, -22];
      back = [-22, -10];
      near = [20, -21];
      far = [-24, 16];
      break;
    case 'airKick': {
      const extend = Math.max(
        0,
        Math.min(1, (p.actionTimer - 0.025) / 0.068, (AIR_KICK_DURATION - p.actionTimer) / 0.105)
      );
      const angle = p.kickAngle || 0;
      lean = -6 - 14 * extend;
      drop = -3;
      front = [13 + (49 * Math.cos(angle) - 13) * extend, -29 - (10 + 49 * Math.sin(angle)) * extend];
      back = [-18 - 9 * extend, -17 - 9 * extend];
      far = [-26, 14 + 8 * extend];
      near = [18 + 8 * extend, -15 + 12 * extend];
      break;
    }
    case 'upKick':
      lean = -13;
      front = [29, -15 - 54 * strike];
      far = [-24, 8];
      break;
    case 'kiteSlam':
    case 'slam':
      drop = 13;
      lean = 15;
      near = [19, 29];
      far = [8, 31];
      break;
    case 'held':
    case 'knockback': {
      // 被高速轰飞时根据速度增加后仰翻滚张力
      const kbSpin = a === 'knockback' && Math.abs(p.kbVx || 0) > 42 ? -0.65 - Math.min(0.8, (p.actionTimer || 0) * 4.5) : -0.6;
      ctx.translate(0, -43);
      ctx.rotate(kbSpin);
      ctx.translate(0, 43);
      far = [-24, -18];
      near = [29, -19];
      front = [24, -17];
      break;
    }
    case 'pinned':
      lean = -7;
      far = [-16, 28];
      near = [16, 29];
      break;
    case 'win':
      far = [-21, -27];
      near = [19, -28];
      break;
  }

  const alt = a === 'punch' && p.cross;
  const swing = alt ? 1 - Math.min(1, (p.actionTimer || 0) / 0.15) : Math.min(1, (p.actionTimer || 0) / 0.15);
  const spin = (alt ? -1 : 1) * 2 * Math.PI * Math.min(1, (p.actionTimer || 0) / 0.23) - 1.4;
  if (a === 'punch') {
    if (p.charId === 'steal') {
      const s = Math.cos(spin);
      lean = s * 5;
      near = [s * 26, Math.sin(spin) * 9];
      far = [-s * 26, -Math.sin(spin) * 9];
    } else if (['echo', 'ritual', 'gust', 'nail'].includes(p.charId)) {
      lean = 6 + 10 * strike;
      near = [20 + 10 * strike, (swing - 0.5) * 32];
      far = [-20, 12];
    } else if (p.charId === 'counter') {
      near = [20 + 31 * strike, 14 - 25 * strike];
      far = [15, -10];
      lean += 9 * strike;
      drop += 6 * (1 - strike);
    } else if (p.charId === 'kite') near = [23 + 18 * strike, 12 - 21 * strike];
    else if (p.charId === 'baitu') near = [25 + 19 * strike, 7];
  }

  let glove = null;
  if (a === 'inflate' || a === 'starDive') {
    const { grow, reach } = giantPose(p);
    lean = -13 * grow + reach * 30;
    drop = grow * 8;
    far = [-26, 12];
    near = [9, -32 + reach * 68];
    back = [-27, -23];
    front = [15, -14];
  } else if (p.charId === 'bellows' && a === 'punch') {
    const ramp = (start, end) => Math.max(0, Math.min(1, (p.actionTimer - start) / (end - start)));
    const extend = ramp(0.03, 0.11) ** 2 * (1 - ramp(0.14, 0.31));
    lean = 4 + extend * 12;
    far = [-20, 14];
    const rest = lean + 21;
    glove = { x: rest + (REACH * CELL - 8 - rest) * extend, y: -70 + extend * 10, radius: 9 };
  }

  if (a === 'punch') {
    if (p.footSpeed) {
      const u = (p.walkPhase || 0) * 4;
      const step = Math.sin(u);
      const lift = Math.cos(u);
      front = [22 * step - 3, -3 - 20 * Math.max(0, lift)];
      back = [-22 * step - 3, -3 - 20 * Math.max(0, -lift)];
      drop += 3 * (1 - step * step);
    }
    if (alt) {
      lean += 5 * strike;
      if (glove) glove.y -= 15 * strike;
      else if (['counter', 'kite', 'baitu'].includes(p.charId)) {
        far = [17 + 32 * strike, -5 - 9 * strike];
        near = [14 - 17 * strike, 5];
      } else if (p.charId !== 'steal') near[1] -= 10 * strike;
    }
    if (!glove) {
      const settle = Math.min(1, Math.max(0, (p.actionDuration - p.actionTimer) / 0.075));
      near = [23 + (near[0] - 23) * settle, -3 + (near[1] + 3) * settle];
      far = [12 + (far[0] - 12) * settle, -6 + (far[1] + 6) * settle];
    }
  }
  if (state.rush && p.charId === 'bomb' && p.deployWait > 0 && ['walk', 'idle', 'jump'].includes(a)) {
    const cast = Math.sin(Math.PI * (p.deployWait / 0.24) ** 2);
    near = [21 - 12 * cast, -5 + 40 * cast];
    far = [-16, 12];
    lean += 7 * cast;
    drop += 12 * cast;
  }

  const hip = [0, -36 + drop];
  const shoulder = [lean, hip[1] - 29 + Math.sin(t * 4) * 1.2 + Math.abs(lean) * 0.24];

  function line(points, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.stroke();
  }
  function limb(start, end, bend) {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const d = Math.hypot(dx, dy) || 1;
    const offset = (bend * Math.sqrt(Math.max(0, 19 * 19 - (d * d) / 4))) / d;
    const joint = [start[0] + dx / 2 + dy * offset, start[1] + dy / 2 - dx * offset];
    line([start, joint, end], COLORS.ink, 6);
    line([joint, end], p.color, 3);
    if (p.charId === 'prime') {
      line([start, joint, end], INK, 13);
      line([start, joint], '#687889', 8);
      line([joint, end], start === hip ? '#234595' : '#af2637', 10);
      line([joint, end], '#ffffff55', 2);
    }
  }
  function arm(hand) {
    limb(shoulder, [shoulder[0] + hand[0], shoulder[1] + hand[1]], -1);
  }

  // 疾风三段靴脚底翠绿风翼特效
  if (a !== 'portrait' && p.bootsTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#65f2b3';
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.78;
    for (const foot of [back, front]) {
      ctx.beginPath();
      ctx.moveTo(foot[0] - 4, foot[1] - 2);
      ctx.lineTo(foot[0] - 18, foot[1] - 11 - Math.sin(t * 22) * 3);
      ctx.lineTo(foot[0] - 10, foot[1] - 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (p.awake) {
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const u = (t * 1.6 + i / 7) % 1;
      ctx.globalAlpha *= 0.88;
      line(
        [
          [-24 + i * 7, -12 - u * 85],
          [-28 + i * 7 + Math.sin(t * 9 + i) * 7, -24 - u * 91],
        ],
        '#fff',
        3 * (1 - u) + 0.6
      );
    }
    ctx.restore();
  }

  const isPenguinBody = p.charId === 'penguin' || (p.penguinTimer > 0 && state.phase === 'playing');
  if (isPenguinBody) {
    ctx.save();
    ctx.fillStyle = '#f0a63b';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-10, -4, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(10, -4, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b1d24';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lean - 18, shoulder[1] - 2);
    ctx.quadraticCurveTo(lean - 26, hip[1] + 8, -22, -6);
    ctx.lineTo(22, -6);
    ctx.quadraticCurveTo(lean + 26, hip[1] + 8, lean + 18, shoulder[1] - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const bellyGrad = ctx.createLinearGradient(0, shoulder[1] + 2, 0, -8);
    bellyGrad.addColorStop(0, '#fffdf0');
    bellyGrad.addColorStop(0.55, '#ffe89c');
    bellyGrad.addColorStop(1, '#d9eff5');
    ctx.fillStyle = bellyGrad;
    ctx.beginPath();
    ctx.moveTo(lean - 11, shoulder[1] + 2);
    ctx.quadraticCurveTo(lean - 16, hip[1] + 10, -13, -8);
    ctx.lineTo(13, -8);
    ctx.quadraticCurveTo(lean + 16, hip[1] + 10, lean + 11, shoulder[1] + 2);
    ctx.closePath();
    ctx.fill();
    const flap = a === 'penguinSing' ? Math.sin(t * 28) * 14 : a === 'punch' ? -10 : 0;
    ctx.fillStyle = '#1b1d24';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(lean - 17, shoulder[1] + 4);
    ctx.quadraticCurveTo(lean - 33, shoulder[1] + 24 + flap, lean - 22, hip[1] + 12 + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lean + 17, shoulder[1] + 4);
    ctx.quadraticCurveTo(lean + 33, shoulder[1] + 24 - flap, lean + 22, hip[1] + 12 - flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    limb(hip, back, 1);
    limb(hip, front, 1);
    arm(far);
    line([hip, shoulder], COLORS.ink, 9);
    line([hip, shoulder], p.color, 5);
  }

  if (a === 'pistols') {
    for (let j = 3; j >= 0; j--) {
      const phase = (p.actionTimer / 0.078 + j * 0.24) % 1;
      const reach = 32 + (burstReach * CELL - 43) * Math.sin(Math.PI * phase);
      const gy = -54 + Math.sin(j * 2.1 + p.actionTimer * 16) * 23;
      ctx.save();
      ctx.globalAlpha *= 1 - j * 0.19;
      line([shoulder, [reach, gy]], COLORS.ink, 9);
      line([shoulder, [reach, gy]], '#fff', 5);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(reach, gy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (glove) {
    const end = [glove.x, glove.y];
    const elbow = [(lean + glove.x) / 2, glove.y + Math.max(0, 21 - glove.x * 0.3)];
    line([shoulder, elbow, end], COLORS.ink, 11);
    line([shoulder, elbow, end], p.color, 5);
    ctx.fillStyle = p.awake ? '#fff' : '#edb349';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(...end, glove.radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = p.awake ? '#ccdce7' : '#fff0bf';
    ctx.beginPath();
    ctx.arc(...end, glove.radius * 0.75, -2.1, -0.8);
    ctx.stroke();
  } else if (!isPenguinBody) {
    arm(near);
  } else if (['punch', 'heavy', 'upKick', 'slam', 'airKick', 'grab'].includes(a)) {
    const wx = lean + 14;
    const wy = shoulder[1] + 5;
    const ex = lean + near[0];
    const ey = shoulder[1] + near[1];
    const ang = Math.atan2(ey - wy, ex - wx);
    const len = Math.max(22, Math.hypot(ex - wx, ey - wy));
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(ang);
    ctx.fillStyle = '#1b1d24';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(len * 0.52, 0, len * 0.56, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3c4354';
    ctx.beginPath();
    ctx.ellipse(len * 0.55, -2.2, len * 0.28, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 空投火箭筒肩扛展示
  if (a !== 'portrait' && p.rocketShots > 0) {
    ctx.save();
    ctx.translate(lean + 4, shoulder[1] - 4);
    frame(-18, -7, 36, 12, '#3a4554', INK, 2.2);
    frame(14, -9, 8, 16, '#ff7b47', INK, 2);
    ctx.restore();
  }

  const id = p.charId;
  if (id === 'steal' && a === 'portrait') {
    for (const h of [far, near]) {
      const lx = lean + h[0];
      const ly = shoulder[1] + h[1];
      const d = Math.sign(h[0]);
      ctx.save();
      line([[lx - d * 5, ly], [lx, ly]], COLORS.ink, 11);
      line([[lx - d * 5, ly], [lx, ly]], '#8ab5ad', 7);
      for (let j = 0; j < 9; j++) {
        const u = j / 8;
        ctx.beginPath();
        ctx.ellipse(
          lx + d * (5 + 9 * Math.sin(u * 4.4)),
          ly + 6 + j * 5,
          j % 2 ? 1.5 : 3.3,
          4.4,
          -d * 0.65 * Math.cos(u * 4.4),
          0,
          Math.PI * 2
        );
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = '#96d6c8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  if (id === 'bellows' && a === 'portrait') {
    const lx = lean + near[0];
    const ly = shoulder[1] + near[1];
    line([[lx, ly], [lx + 11, ly - 6]], COLORS.ink, 9);
    line([[lx, ly], [lx + 11, ly - 6]], p.color, 5);
    ctx.fillStyle = '#edb349';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lx + 12, ly - 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    line([[lx + 7, ly - 11], [lx + 13, ly - 14]], '#fff3bf', 3);
  }
  if (id === 'steal' && a === 'punch') {
    for (const sign of [-1, 1]) {
      const hand = sign === 1 ? near : far;
      const start = [lean + hand[0], shoulder[1] + hand[1]];
      const end = [sign * Math.cos(spin) * SPIN_RANGE * CELL, -58 + sign * Math.sin(spin) * 19];
      ctx.save();
      ctx.strokeStyle = '#8adcca';
      ctx.lineWidth = 3;
      const angle = spin + (sign < 0 ? Math.PI : 0);
      ctx.beginPath();
      ctx.ellipse(0, -58, SPIN_RANGE * CELL, 19, 0, angle - 1.8, angle);
      ctx.stroke();
      line([start, end], COLORS.ink, 6);
      ctx.setLineDash([5, 3]);
      line([start, end], '#b4cbcf', 3);
      ctx.setLineDash([]);
      ctx.fillStyle = '#345462';
      ctx.strokeStyle = '#b8efe6';
      ctx.beginPath();
      ctx.arc(...end, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
  if (id === 'counter') {
    const fullG = (p.grit || p.lockedGrit || 0) >= 95;
    if (p.chasing) {
      ctx.save();
      ctx.strokeStyle = fullG ? '#ffd84d' : '#ffb6d0';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.72;
      for (let i = 0; i < 3; i++) {
        const wy = -12 - i * 20;
        ctx.beginPath();
        ctx.moveTo(-18 - i * 6, wy);
        ctx.lineTo(-42 - i * 10 - Math.sin(t * 24 + i) * 6, wy);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (fullG) {
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const u = (t * 2.1 + i / 5) % 1;
        ctx.globalAlpha = (1 - u) * 0.78;
        line(
          [
            [-18 + i * 9, -16 - u * 72],
            [-18 + i * 9 + Math.sin(t * 14 + i) * 6, -30 - u * 80],
          ],
          '#ffd84d',
          3.2 * (1 - u) + 0.8
        );
      }
      ctx.restore();
    }
    for (const h of [far, near]) {
      ctx.fillStyle = fullG ? '#ffd84d' : h === near ? '#ed9446' : '#c35b33';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lean + h[0], shoulder[1] + h[1], h === near ? 11 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      line(
        [
          [lean + h[0] - 4, shoulder[1] + h[1] - 5],
          [lean + h[0] + 4, shoulder[1] + h[1] - 5],
        ],
        fullG ? '#ffffff' : '#ffe29a',
        3
      );
    }
  }
  if (id === 'penguin' && ['punch', 'heavy', 'portrait', 'upKick', 'slam'].includes(a)) {
    const rx = lean + near[0] + (a === 'punch' ? 6 : 0);
    const ry = shoulder[1] + near[1];
    ctx.save();
    ctx.fillStyle = '#8d949e';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 10.5, 8.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c4cad2';
    ctx.beginPath();
    ctx.arc(rx - 3, ry - 2.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (
    !p.hideWeapon &&
    ((id === 'ritual' &&
      !ritualMode(p) &&
      ['idle', 'walk', 'jump', 'punch', 'heavy', 'airKick', 'upKick', 'slam', 'portrait'].includes(a)) ||
      (['echo', 'nail'].includes(id) && ['idle', 'walk', 'jump', 'punch', 'portrait'].includes(a)))
  ) {
    ctx.save();
    ctx.translate(lean + near[0], shoulder[1] + near[1]);
    ctx.rotate(a === 'portrait' ? (id === 'nail' ? -0.94 : -1.24) : a === 'punch' ? (swing - 0.44) * 1.9 : 1.06);
    if (id === 'ritual' && ['heavy', 'upKick', 'airKick', 'slam'].includes(a)) ctx.rotate(-2.1 * strike);
    if (id === 'nail') goldenKunai();
    else {
      const len = 39;
      line([[-7, 0], [len, 0]], COLORS.ink, 6);
      if (id === 'ritual') {
        for (let j = 0; j < 3; j++) {
          line(
            [
              [len - j * 8, 0],
              [len - j * 8 + 4, 12],
              [len - j * 8 - 5, 21],
            ],
            '#ba3945',
            4
          );
        }
      } else {
        line([[4, -7], [4, 7]], '#56393c', 4);
        line([[7, 0], [len - 5, 0], [len, -4]], '#70fcef', 5);
        line([[8, -3], [len, -4]], '#fff', 1.6);
      }
    }
    ctx.restore();
  }
  if ((a === 'punch' || a === 'portrait') && ['kite', 'baitu'].includes(id)) {
    const hand = alt ? far : near;
    ctx.save();
    ctx.translate(lean + hand[0], shoulder[1] + hand[1]);
    ctx.strokeStyle = id === 'kite' ? '#65dfef' : '#ed6753';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      if (id === 'kite') ctx.arc(-4 - i * 5, 0, 19 - i * 2, -1.1, 1.1);
      if (id === 'baitu') ctx.arc(0, 0, 6 + i * 4, spin + i, spin + i + 4.5);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (id === 'storm') {
    line([[lean - 11, shoulder[1] - 7], shoulder, [lean + 11, shoulder[1] - 6]], '#a6a4b6', 9);
    line([[-9, hip[1]], [9, hip[1]]], '#804ab5', 7);
    line([[0, hip[1]], [-16, hip[1] + 10], [-24, hip[1] + 7]], '#7542a9', 4);
    if (p.sheathed) {
      ctx.save();
      ctx.translate(lean - 6, shoulder[1] + 14);
      ctx.rotate(-0.92);
      line([[-24, 0], [24, 0]], '#1b1a24', 6);
      line([[-24, 0], [16, 0]], '#2e2b3c', 3.2);
      line([[16, -5], [16, 5]], '#48365e', 3.5);
      line([[17, 0], [28, 0]], '#e6e2f0', 3.6);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(lean + near[0], shoulder[1] + near[1]);
      ctx.rotate(a === 'portrait' ? -1.19 : a === 'punch' || a === 'heavy' ? (swing - 0.45) * 2.2 : 1.08);
      const glow = p.flame ? '#ac57ff' : '#54dfff';
      ctx.shadowColor = glow;
      ctx.shadowBlur = 6;
      line([[-9, 0], [43, 0], [47, -3]], '#151326', 7);
      line([[4, 0], [43, 0], [47, -3]], p.flame ? '#361355' : '#defcff', 4);
      line([[3, -7], [3, 7]], '#392d52', 4);
      if (p.flame) {
        for (let j = 0; j < 5; j++) {
          const fx = 7 + j * 8;
          line([[fx, 0], [fx + 3, -6], [fx, -12 - 4 * Math.sin(j + t * 17)]], glow, 4);
          line([[fx, 0], [fx + 3, -6], [fx, -11 - 4 * Math.sin(j + t * 17)]], '#1a1029', 2);
        }
      } else {
        line([[5, 0], [17, -6], [15, 2], [30, -4], [27, 3], [46, -3]], glow, 1.8);
      }
      ctx.restore();
    }
  }
  if (p.charId === 'gust' || a === 'flurry' || a === 'glide') {
    const hand = [shoulder[0] + near[0], shoulder[1] + near[1]];
    const angle =
      a === 'portrait'
        ? -1.17
        : a === 'flurry'
          ? near[1] * 0.045
          : a === 'punch'
            ? (swing - 0.44) * 1.7
            : a === 'glide'
              ? -0.1
              : 1.95;
    const tip = [hand[0] + 44 * Math.cos(angle), hand[1] + 44 * Math.sin(angle)];
    line([hand, tip], COLORS.ink, 5);
    line([hand, tip], '#c5fbff', 2.5);
    line([[hand[0] - 4, hand[1] - 5], [hand[0] + 4, hand[1] + 5]], '#efbc49', 3);
    line([shoulder, [lean - 21, shoulder[1] + 4], [lean - 43, shoulder[1] + 8 * Math.sin(t * 11)]], '#52d8e9', 5);
  }

  const [hx, hy] = [lean * 1.2, shoulder[1] - 16];
  if (p.charId === 'penguin') {
    ctx.fillStyle = '#ffe8db';
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(hx, hy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,142,152,.52)';
    ctx.beginPath();
    ctx.ellipse(hx - 3.5, hy + 3.8, 3.8, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + 9.2, hy + 3.8, 3.2, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-1.2, 7.2]) {
      ctx.fillStyle = '#fff6f6';
      ctx.beginPath();
      ctx.ellipse(hx + dx, hy - 0.5, 3.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9e4d52';
      ctx.beginPath();
      ctx.ellipse(hx + dx + 0.4, hy - 0.2, 2.2, 2.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b1d24';
      ctx.beginPath();
      ctx.arc(hx + dx + 0.5, hy - 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(hx + dx - 0.4, hy - 1.8, 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#352627';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(hx + dx, hy - 0.2, 3.4, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.fillStyle = '#d95f69';
    ctx.beginPath();
    ctx.arc(hx + 3.3, hy + 6.4, 2.4, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8e3740';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    drawHair(
      p.charId,
      hx,
      hy,
      t,
      p.awake || (p.charId === 'counter' && (p.grit || p.lockedGrit || 0) >= 95 ? '#ffd84d' : false)
    );
  } else {
    ctx.fillStyle = p.color;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(32,28,34,.3)';
    ctx.lineWidth = 0.65;
    for (let n = 0; n < 10; n++) {
      ctx.beginPath();
      ctx.moveTo(hx - 18, hy - 12 + n * 3);
      ctx.lineTo(hx + 1, hy + 18 + n * 3);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = COLORS.ink;
    for (const dx of [3, 10]) {
      const look =
        a === 'windPunch'
          ? Math.cos(
              Math.PI * Math.max(0, Math.min(1, (p.actionTimer - PULL_WARNING) / (TURN_TIME - PULL_WARNING)))
            ) +
            2 * Math.max(0, Math.min(1, (p.actionTimer - TURN_TIME) / (WAVE_TIME - TURN_TIME)))
          : 1;
      ctx.beginPath();
      ctx.arc(hx + dx * look, hy - 1, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawHair(
      p.charId,
      hx,
      hy,
      t,
      p.awake || (p.charId === 'counter' && (p.grit || p.lockedGrit || 0) >= 95 ? '#ffd84d' : false)
    );
  }

  if (id === 'prime') {
    ctx.save();
    ctx.translate(...shoulder);
    ctx.fillStyle = '#bb2436';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(-22, -5, 44, 20);
    ctx.strokeRect(-22, -5, 44, 20);
    for (const d of [-1, 1]) {
      ctx.fillStyle = '#273c52';
      ctx.fillRect(d * 10 - 8, -2, 16, 10);
      ctx.fillStyle = '#a3dcf4';
      ctx.fillRect(d * 10 - 7, -1, 11, 4);
      ctx.fillStyle = '#c32831';
      ctx.fillRect(d * 23 - 5, -8, 10, 16);
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#bec9d0';
      ctx.fillRect(-9, 12 + i * 3, 18, 2);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.fillStyle = '#1d3979';
    ctx.fillRect(-15, -14, 30, 25);
    for (const d of [-1, 1]) ctx.fillRect(d * 13 - 2, -23, 4, 25);
    ctx.fillStyle = '#99f5ff';
    ctx.fillRect(-7, -4, 18, 4);
    ctx.fillStyle = '#c1cbd1';
    ctx.fillRect(-6, 1, 18, 11);
    ctx.fillStyle = '#637891';
    ctx.fillRect(2, 1, 3, 11);
    ctx.restore();
  }

  if (ritualMode(p) && ['idle', 'walk', 'jump', 'ritualBeat'].includes(a)) {
    const contact = a === 'ritualBeat' ? Math.max(0, 1 - Math.abs(p.actionTimer - RITUAL_CONTACT) / 0.1) : 0;
    const rx = lean * 0.34;
    const ry = hip[1] - 10;
    const hand = [shoulder[0] + near[0], shoulder[1] + near[1]];
    const angle = Math.atan2(ry - hand[1], rx - hand[0]);
    const tip = [hand[0] + Math.cos(angle) * 18, hand[1] + Math.sin(angle) * 18];
    line([hand, tip], INK, 6);
    line([hand, tip], '#b87557', 2);
    ctx.fillStyle = '#7b162d';
    ctx.strokeStyle = '#ffcf90';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(rx, ry, 6 + contact * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    line([[rx - 3, ry - 2], [rx + 3, ry - 2], [rx, ry + 3], [rx - 3, ry - 2]], '#ffcf90', 1.3);
    if (contact > 0) {
      ctx.strokeStyle = '#ff3d4c';
      ctx.beginPath();
      ctx.arc(rx, ry, 10 + 16 * (1 - contact), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (a === 'ritualCut') {
    ctx.save();
    ctx.translate(shoulder[0] + near[0], shoulder[1] + near[1]);
    ctx.rotate(-1.2 + 1.13 * p.cutSwing + 0.96 * p.cutRest);
    const rod = new Path2D('M-16 -2.6 L46 -2.2 L58 0 L46 2.2 L-16 2.6 Z');
    ctx.fillStyle = '#14151c';
    ctx.strokeStyle = '#090a0e';
    ctx.lineWidth = 1.4;
    ctx.fill(rod);
    ctx.stroke(rod);
    line([[-12, -1.1], [44, -1.0]], '#4a4e5d', 1.1);
    if (p.cutSwing > 0.73) {
      line([[18, 0], [56, 0]], '#b81828', 3.4);
      line([[24, 1.2], [52, 0.8]], '#ff2c3d', 1.8);
      ctx.fillStyle = '#d91b2c';
      ctx.beginPath();
      ctx.arc(36, 2.8, 2.3, 0, Math.PI * 2);
      ctx.arc(48, 2.0, 1.9, 0, Math.PI * 2);
      ctx.arc(57, 0.4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (id === 'bomb') {
    frame(lean - 29, shoulder[1] - 2, 21, 29, '#efaa47', INK, 3);
    line([[lean - 25, shoulder[1] + 8], [lean - 14, shoulder[1] + 8]], INK, 3);
    line([[hx - 15, hy - 6], [hx + 14, hy - 6]], INK, 5);
    for (const dx of [-3, 10]) {
      ctx.fillStyle = '#b2f6fa';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx + dx, hy - 6, 6, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawTruck(p, x, y, u = 1) {
  const lock = Math.min(1, u * 1.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(p.facing * TRUCK_SCALE, TRUCK_SCALE);
  ctx.globalAlpha *= Math.min(1, u * 3);
  ctx.scale(0.45 + 0.55 * lock, 0.76 + 0.24 * lock);
  ctx.translate(0, -10 * (1 - u));
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  const plate = (px, py, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(px, py, w, h);
    ctx.strokeRect(px, py, w, h);
  };
  if (p.drive > 0) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#fff6be' : '#57c7ff';
      const len = p.drive * (42 + 16 * Math.sin(i * 4 + state.globalTime * 30));
      ctx.fillRect(-40 - len, -12 - i * 6, len, 2);
    }
  }
  if (p.jetting) {
    ctx.save();
    for (const jx of [-26, 8]) {
      const fl = 18 + 10 * Math.abs(Math.sin(state.globalTime * 44 + jx));
      ctx.fillStyle = '#38c6ff';
      ctx.beginPath();
      ctx.moveTo(jx - 9, -8);
      ctx.lineTo(jx + 9, -8);
      ctx.lineTo(jx, fl + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff962e';
      ctx.beginPath();
      ctx.moveTo(jx - 6, -8);
      ctx.lineTo(jx + 6, -8);
      ctx.lineTo(jx, fl + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff9cf';
      ctx.beginPath();
      ctx.moveTo(jx - 3, -8);
      ctx.lineTo(jx + 3, -8);
      ctx.lineTo(jx, fl * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  plate(-43, -25, 84, 15, '#224b99');
  plate(-40, -32, 23, 7, '#424d64');
  plate(-36, -29, 22, 4, '#9ca8b8');
  ctx.save();
  ctx.translate(-14, -22);
  ctx.rotate((1 - u) * 1.42);
  ctx.translate(14, 22);
  plate(-24, -58, 6, 35, '#adbccf');
  plate(-16, -51, 38, 35, '#c52435');
  plate(-11, -46, 29, 14, '#263952');
  ctx.fillStyle = '#90dfea';
  ctx.fillRect(-9, -44, 24, 5);
  plate(-13, -54, 27, 3, '#ffd877');
  plate(-14, -29, 30, 4, '#dceaff');
  ctx.restore();
  ctx.save();
  ctx.translate(-17 * (1 - lock), -28 * (1 - u));
  plate(21, -32, 21, 17, '#ae2033');
  plate(35, -31, 9, 20, '#bcccd5');
  plate(27, -16, 20, 6, '#697b91');
  ctx.fillStyle = '#ffed90';
  ctx.fillRect(25, -27, 8, 6);
  ctx.fillStyle = '#283749';
  for (let i = 0; i < 5; i++) ctx.fillRect(36, -29 + i * 3, 7, 1.5);
  ctx.restore();
  ctx.translate(0, -18 * (1 - u));
  for (const dx of [-32, -12, 23]) {
    ctx.save();
    ctx.translate(dx, -10);
    ctx.rotate(p.x * p.facing * 3.2);
    for (const r of [11, 6, 3]) {
      ctx.fillStyle = r === 6 ? '#bcc9d3' : INK;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.fillRect(-1, -6, 2, 3);
    ctx.restore();
  }
  ctx.restore();
}

export function portrait(cfg, x, y, scale, dir) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.strokeStyle = cfg.color;
  ctx.lineWidth = 0.65;
  ctx.globalAlpha = 0.48;
  for (let j = 0; j < 18; j++) {
    const v = j * 4.8 - 93;
    ctx.beginPath();
    ctx.moveTo(-52 + (j % 5) * 3, v + 10);
    ctx.lineTo(-25 + (j % 3) * 6, v);
    ctx.stroke();
  }
  ctx.restore();
  drawStick({ action: 'portrait', color: cfg.color, facing: dir, charId: cfg.id, pose: poses[cfg.id] }, x, y, scale);
}
