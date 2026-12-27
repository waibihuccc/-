// ===== 疾风剑客 (gust) 专属模块：踏风突进（支持斜向升空追击）、穿身叠层与狂风绝息斩 =====
import { skillCost } from '../config/roster.js';
import {
  state,
  keys,
  currentStage,
  hitGain,
  finishCopy,
  addCallout,
} from '../core/state.js';
import { sfx, skillCue } from '../core/audio.js';
import { surfaceBelow, grounded } from '../core/stage.js';
import { skillArmor, counterPhase, resolveValidHit } from '../core/combat.js';

function clampSafeX(x) {
  const st = currentStage();
  return Math.max(st.blastLeft + 3, Math.min(st.blastRight - 3, x));
}

export function windRoute(p, dir) {
  const end = p.x + 4.3 * dir;
  const lo = Math.min(p.x, end);
  const hi = Math.max(p.x, end);
  const path = state.tiles.filter(t => {
    if (t.broken || t.y > p.y + 0.5 || t.right <= lo || t.left >= hi) return false;
    return surfaceBelow((Math.max(lo, t.left) + Math.min(hi, t.right)) / 2, p.y + 0.5) === t.y;
  });
  const foe = state.players[1 - p.id];
  const gap = (foe.x - p.x) * dir;
  const dy = foe.y - p.y;
  const canCross =
    foe.respawnTimer <= 0 &&
    gap > -0.4 &&
    gap <= 4.8 &&
    dy > -2.2 &&
    dy < 4.2 &&
    !['held', 'win'].includes(foe.action);
  return canCross || path.some(t => t.windUntil[p.id] <= state.globalTime) ? path : null;
}

export function beginGlide(p, q) {
  if (!['idle', 'walk', 'jump', 'punch'].includes(p.action)) return false;
  let dir = Number(keys.has(p.keys.right)) - Number(keys.has(p.keys.left));
  if (!dir) {
    // 近身无方向键输入时自动朝敌人踏风
    if (q.respawnTimer <= 0 && Math.abs(q.x - p.x) <= 4.8 && Math.abs(q.y - p.y) <= 3.8) {
      dir = Math.sign(q.x - p.x) || p.facing;
    } else {
      dir = p.facing;
    }
  }
  const path = windRoute(p, dir);
  if (!path) {
    addCallout(p, '前方无新地板或目标', '#bdeeff', 0.38);
    return false;
  }
  const gap = (q.x - p.x) * dir;
  const airTarget =
    q.respawnTimer <= 0 && gap > 0 && gap <= 4.8 && q.y > p.y + 0.3 && q.y - p.y < 4.2
      ? Math.min(p.y + 3.8, q.y)
      : keys.has(p.keys.up) && !grounded(q) && gap > 0 && gap <= 5.0
        ? Math.min(p.y + 2.8, q.y)
        : p.y;
  p.glide = {
    start: p.x,
    startY: p.y,
    targetY: airTarget,
    dir,
    path,
    gap,
    passed: false,
    spin: keys.has(p.keys.attack),
    hit: false,
  };
  skillCue('gust');
  p.action = 'glide';
  p.facing = dir;
  p.angelPadTimer = 0;
  p.actionTimer = p.attackHoldTime = 0;
  p.attackPressed = false;
  sfx.throwWhoosh();
  return true;
}

export function advanceGlide(p, q, dt, attack) {
  const g = p.glide;
  const before = p.x;
  p.actionTimer += dt;
  const prog = Math.min(1, p.actionTimer / 0.15);
  p.x = g.start + 4.3 * g.dir * prog;
  if (g.targetY > g.startY) {
    p.y = g.startY + (g.targetY - g.startY) * prog;
    p.vy = Math.max(p.vy, 4.5);
  }
  for (const tile of g.path) {
    if (
      tile.right > Math.min(before, p.x) &&
      tile.left < Math.max(before, p.x) &&
      tile.windUntil[p.id] <= state.globalTime
    ) {
      tile.windUntil[p.id] = state.globalTime + 3.0;
    }
  }
  g.spin ||= attack;
  const close = q.respawnTimer <= 0 && Math.abs(p.y - q.y) < 1.95;
  const crossed = g.gap > -0.35 && (p.x - q.x) * g.dir >= 0;
  g.gap = (q.x - p.x) * g.dir;
  if (
    !g.passed &&
    close &&
    crossed &&
    !['held', 'carry', 'pinned', 'pulled'].includes(q.action) &&
    !skillArmor(q) &&
    !q.baituBuffTimer &&
    (!q.invulnTimer || q.hitProtection)
  ) {
    g.passed = true;
    if (counterPhase(q)) {
      g.hit = true;
      return;
    }
    if (++q.crossings === 3) {
      q.crossings = 0;
      q.attackPressed = false;
      skillCue('flurry');
      p.action = 'flurry';
      q.action = 'suspended';
      p.actionTimer = q.actionTimer = p.vy = q.vy = p.airVx = q.airVx = 0;
      p.cut = { x: q.x, y: q.y, dir: g.dir, count: 0 };
      addCallout(p, '狂风绝息斩！！', '#b9faff', 0.85);
      sfx.heavy();
      return;
    } else {
      addCallout(q, `踏风穿身 ${q.crossings}/3`, '#9cf6ff', 0.45);
    }
  }
  if (g.spin && !g.hit && close && Math.abs(p.x - q.x) < 1.95 && (g.passed || (q.x - p.x) * g.dir < 0)) {
    g.hit = resolveValidHit(
      p,
      q,
      1.2,
      Math.sign(q.x - p.x) || g.dir,
      !grounded(q) ? { liftY: 6.5, percentGain: 18 } : { hopHeight: 0.3, percentGain: 18 }
    );
  }
  const brake = g.passed && keys.has(p.keys.down) && (p.x - q.x) * g.dir >= 0.68;
  if (p.actionTimer >= 0.15 || brake) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.airVx = g.dir * 4.5;
    p.actionTimer = 0;
  }
}

export function advanceFlurry(p, q, dt) {
  const c = p.cut;
  const t = (p.actionTimer = Math.min(0.85, p.actionTimer + dt));
  const u = Math.min(1, t / 0.19);
  q.x = c.x;
  q.y = c.y + 4.4 * u * (2 - u);
  p.y = q.y;
  const beat = Math.max(0, (t - 0.19) / 0.132);
  p.x = c.x - c.dir * 1.24 * Math.cos(Math.PI * beat);
  p.facing = c.dir * (Math.floor(beat) % 2 ? -1 : 1);
  if (beat >= c.count + 0.5 && c.count < 5) {
    c.count++;
    sfx.hit();
    state.shakeTimer = 0.055;
    state.shakeAmp = 3.5;
  }
  if (t < 0.85) return;
  p.action = 'jump';
  p.x = clampSafeX(c.x - 0.75 * c.dir);
  p.facing = c.dir;
  p.vy = 5.5;
  p.jumpsLeft = Math.max(1, p.jumpsLeft);

  q.action = 'idle';
  q.invulnTimer = 0;
  const protectedHit = q.windCharge >= 10;
  if (!protectedHit) q.knockbackPercent += hitGain(42);
  if (resolveValidHit(p, q, 4.4, c.dir, { ignoreDefense: true, noPercent: true }) && q.action === 'knockback') {
    q.vy = -12;
    q.dropImpact = true;
  }
  if (p.borrowed === 'gust') {
    finishCopy(p, skillCost.gust);
  }
}
