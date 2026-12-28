// ===== 爆爆 (bomb) 专属模块：炸弹机器人部署（支持空中投放 + 空投三联火箭协同）、连锁爆跳与地形轰炸 =====
import { CELL } from '../config/constants.js';
import {
  state,
  justPressed,
  currentStage,
  bombRules,
  finishCopy,
  gridToScreenX,
  gridToScreenY,
  addBlastRing,
  spawnSmoke,
} from '../core/state.js';
import { sfx, playTone } from '../core/audio.js';
import { surfaceBelow, damageFloor, breakTile } from '../core/stage.js';
import { resolveValidHit, fireRocket, queueSmgBurst } from '../core/combat.js';
import { getActiveJumpPhysics } from '../core/physics.js';

export function fallDevice(b, dt) {
  const floor = surfaceBelow(b.x, b.y);
  if (floor !== undefined && Math.abs(floor - b.y) < 0.03 && b.vy <= 0) {
    b.y = floor;
    b.vy = 0;
    return;
  }
  const before = b.y;
  b.vy -= 38 * dt;
  b.y += b.vy * dt;
  const land = surfaceBelow(b.x, before);
  if (b.vy <= 0 && land !== undefined && b.y <= land) {
    b.y = land;
    b.vy = 0;
  }
}

export function tickBots(p, dt) {
  const rules = bombRules();
  p.deployWait = Math.max(0, p.deployWait - dt);
  if (p.stock < rules.stock) {
    p.refill += dt;
    if (p.refill >= rules.interval - 1e-8) {
      p.stock++;
      p.refill = p.stock === rules.stock ? 0 : Math.max(0, p.refill - rules.interval);
    }
  }
  for (const b of p.bots) fallDevice(b, dt);
  const bottom = currentStage().blastBottom;
  p.bots = p.bots.filter(b => b.y >= bottom);
}

function blastScene(b, radius) {
  for (const tile of state.tiles) {
    if (tile.broken) continue;
    const x = (tile.left + tile.right) / 2;
    if (Math.abs(x - b.x) > 6 || Math.abs(tile.y - b.y) > 5) continue;
    const r = Math.hypot(x - b.x, tile.y - b.y);
    if (!state.rush) {
      if (r <= 4.2) damageFloor(x, tile.y, r <= 2.1 ? 2 : 1);
    } else if (r <= 2.2) {
      breakTile(tile);
    } else if (r <= 6 && !tile.warning) {
      tile.damage = Math.min(3, tile.damage + (r <= 4 ? 2 : 1));
      if (tile.damage === 3) tile.warning = 0.22;
    }
  }
  for (const [color, k] of [
    ['#ffab40', 1],
    ['#fff3bf', 0.82],
    ['#ec6044', 0.56],
  ]) {
    addBlastRing({
      x: gridToScreenX(b.x),
      y: gridToScreenY(b.y),
      radius: 16,
      maxRadius: CELL * radius * k,
      duration: 0.35,
      color,
    });
  }
  spawnSmoke(b.x, b.y, 7, { offsetY: -12, size: 15, speed: 115, duration: 0.42, color: '#ffe5bd' });
}

function blastHit(p, q, blasts, rules) {
  if (q.respawnTimer > 0) return;
  let nearest = Infinity;
  let axis = null;
  let hits = 0;
  let gain = 0;
  for (const b of blasts) {
    const dx = q.x - b.x;
    const dy = q.y + 0.8 - b.y;
    const d = Math.hypot(dx, dy);
    if (d > rules.radius) continue;
    hits++;
    gain += d <= 2.4 ? rules.center : rules.outer;
    if (d < nearest) {
      nearest = d;
      axis = d < 0.08 ? { x: Math.sign(q.x - p.x) || 1, y: 0.85 } : { x: dx / d, y: Math.max(0.25, dy / d) };
    }
  }
  if (!hits || !axis) return;
  resolveValidHit(p, q, 2.8 + 1.1 * (hits - 1), Math.sign(axis.x) || 1, {
    waveLimit: 7.5,
    launchAxis: axis,
    percentGain: gain,
  });
}

export function explodeGroup(p, q, blasts) {
  const rules = bombRules();
  let lifts = 0;
  for (const b of blasts) {
    if (Math.hypot(p.x - b.x, p.y - b.y) <= rules.radius) lifts++;
    blastScene(b, rules.radius);
  }
  sfx.heavy();
  state.shakeTimer = 0.2;
  state.shakeAmp = 9;
  if (lifts) {
    p.angelPadTimer = 0;
    if (p.action === 'knockback') {
      p.kbVx = 0;
      p.hitstunTimer = 0;
      p.launchAxis = null;
    }
    p.action = 'jump';
    p.y += 0.02;
    p.windFlight = 0;
    p.fastFalling = false;
    p.blastJump = p.charId === 'bomb';
    p.jumpsLeft = p.maxJumps;
    const height = state.rush ? 2.2 : p.blastJump ? Math.min(2.2, 1.75 + 0.2 * (lifts - 1)) : 1.5;
    p.vy = Math.sqrt(2 * getActiveJumpPhysics(p).g * p.baseJumpHeight * height);
  }
  blastHit(p, q, blasts, rules);
}

export function detonate(p, q) {
  if (!p.bots.length) return;
  const blasts = p.bots;
  p.bots = [];
  explodeGroup(p, q, blasts);
}

export function handleBombInput(p, opponent, free) {
  if (!free) return false;
  const k = p.keys;
  if (p.charId === 'bomb') {
    if (!justPressed.has(k.skill) && justPressed.has(k.attack)) {
      // 爆爆同样支持按普攻触发空投冲锋枪与三联火箭炮
      if (p.smgTimer > 0) queueSmgBurst(p);
      if (p.rocketShots > 0) fireRocket(p, opponent);
      if (p.stock > 0 && p.bots.length < bombRules().limit && p.deployWait <= 0) {
        p.respawnShield = false;
        p.stock--;
        p.deployWait = bombRules().deploy;
        p.bots.push({ x: p.x, y: p.y, vy: 0 });
        playTone('triangle', 380, 880, 0.09, 0.07);
      }
    }
    if (justPressed.has(k.skill)) {
      p.respawnShield = false;
      if (p.stock > 0) {
        p.stock--;
        p.bots.push({ x: p.x, y: p.y, vy: 0 });
      }
      detonate(p, opponent);
    }
  }
  if (p.borrowed === 'bomb' && justPressed.has(k.skill)) {
    p.respawnShield = false;
    p.bots.push({ x: p.x + p.facing * 2.2, y: p.y, vy: 0 });
    detonate(p, opponent);
    finishCopy(p, 5);
    return true;
  }
  return false;
}
