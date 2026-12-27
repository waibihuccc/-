// ===== 路飞 (bellows) 专属模块：橡胶弹射、五档解放之鼓、连续手枪、落星枪与猿神枪 =====
import {
  CELL,
  W,
  PLATFORM_Y,
  TILE_WIDTH,
  STAR_CD,
  STAR_LOCK,
  STAR_IMPACT,
  STAR_RADIUS,
  GIANT_CD,
  GIANT_RADIUS,
  GIANT_START,
  GIANT_IMPACT,
  DRUM_THRESHOLD,
  burstReach,
} from '../config/constants.js';
import {
  state,
  hitGain,
  finishCopy,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
} from '../core/state.js';
import { sfx, skillCue, playTone, playNoise } from '../core/audio.js';
import { tileAt, surfaceBelow, grounded, damageFloor, breakTile } from '../core/stage.js';
import {
  autoAimFacing,
  drumReady,
  giantReady,
  skillArmor,
  counterPhase,
  gainGrit,
  reflectRitual,
  resolveValidHit,
} from '../core/combat.js';

export function trackStar(p, q) {
  p.strikeX = q.x;
  p.starFloor = surfaceBelow(q.x, q.y) ?? 0;
  p.strikeY = gridToScreenY(p.starFloor);
}

export function giantPose(p) {
  const t = p.actionTimer;
  const ramp = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  if (p.action === 'starDive') {
    const grow = 1 - (1 - ramp(0.14, STAR_LOCK)) ** 2;
    const reach = ramp(STAR_LOCK, STAR_IMPACT) ** 2.5;
    const radius = 9 + (STAR_RADIUS * CELL - 9) * grow;
    const x = gridToScreenX(p.x);
    const y = gridToScreenY(p.y) - 56;
    const cx = x + (gridToScreenX(p.strikeX) - x) * grow;
    const cy = y + grow * 24 + (p.strikeY - radius - y - 24 * grow) * reach;
    return { x, y, cx, cy, radius, grow, reach };
  }
  const grow = 1 - (1 - ramp(0.3, GIANT_START)) ** 2;
  const reach = ramp(GIANT_START, GIANT_IMPACT) ** 3;
  const radius = 9 + (GIANT_RADIUS * CELL - 9) * grow;
  const x = gridToScreenX(p.x);
  const y = gridToScreenY(p.y) - 56;
  const cx = x + (gridToScreenX(p.strikeX) - x) * grow;
  const front = (y + 5) * (1 - grow) + 205 * grow + (gridToScreenY(-5) - 205) * reach;
  const cy = front - radius * 0.58 + Math.max(0, t - GIANT_IMPACT) * 860;
  return { x, y, cx, cy, radius, grow, reach };
}

export function advanceStar(p, q, dt) {
  const previous = p.actionTimer;
  const t = (p.actionTimer += dt);
  if (previous < STAR_LOCK) {
    trackStar(p, q);
    if (t >= STAR_LOCK) playTone('triangle', 980, 480, 0.13, 0.09);
  }
  const u = Math.min(1, t / 0.38);
  const apexY = Math.max(p.launchY + 5.5, 9.5);
  p.y = p.launchY + (apexY - p.launchY) * (1 - (1 - u) ** 3);
  p.x = p.launchX + (p.strikeX - p.launchX) * u * u * (3 - 2 * u);
  if (previous < STAR_IMPACT && t >= STAR_IMPACT) {
    const floor = p.starFloor;
    const x = p.strikeX;
    const center = tileAt(x, floor);
    if (center) {
      const mid = (center.left + center.right) / 2;
      damageFloor(mid, floor, 2);
      for (const side of [-1, 1]) damageFloor(mid + side * TILE_WIDTH, floor, 1);
    }
    const gap = q.x - x;
    if (
      q.respawnTimer <= 0 &&
      Math.abs(gap) <= STAR_RADIUS &&
      q.y >= floor - 0.8 &&
      resolveValidHit(p, q, 2.5, Math.sign(gap) || p.facing, { percentGain: 26, liftY: 8.5 }) &&
      q.action === 'knockback' &&
      q.y > floor + 0.5
    ) {
      q.vy = -18;
    }
    state.shakeAmp = 7;
    state.shakeTimer = 0.18;
    sfx.heavy();
    addBlastRing({
      x: gridToScreenX(x),
      y: p.strikeY,
      radius: 18,
      maxRadius: STAR_RADIUS * CELL,
      duration: 0.28,
      color: '#ffdc97',
      ground: true,
    });
  }
  if (t >= STAR_IMPACT + 0.16) {
    p.action = 'jump';
    p.actionTimer = 0;
    p.vy = -3.5;
    p.jumpsLeft = Math.max(1, p.jumpsLeft);
    if (p.resetAwake) {
      p.resetAwake = false;
      p.awake = false;
    }
  }
}

export function advanceFinal(p, q, dt) {
  const before = p.actionTimer;
  p.actionTimer += dt;
  const t = p.actionTimer;
  const leap = Math.min(1, t / 0.42);
  const apexY = Math.max(p.launchY + 6.5, 11.5);
  p.y = p.launchY + (apexY - p.launchY) * (1 - (1 - leap) ** 3);
  p.x = p.launchX + (p.strikeX - p.launchX) * leap * leap * (3 - 2 * leap);
  if (before < GIANT_START && t >= GIANT_START) {
    sfx.throwWhoosh();
    playTone('sawtooth', 320, 38, 0.42, 0.08);
  }
  if (before < GIANT_IMPACT && t >= GIANT_IMPACT) {
    if (q.respawnTimer <= 0 && Math.abs(q.x - p.strikeX) <= GIANT_RADIUS) {
      const dir = Math.sign(q.x - p.strikeX) || p.facing;
      const hit = resolveValidHit(p, q, 5.2, dir, {
        percentGain: 46,
        ignoreDefense: true,
        waveLimit: 7.5,
      });
      if (hit && q.action === 'knockback' && q.baituBuffTimer <= 0) {
        q.vy = -14;
      }
    }
    // 崩碎巨拳覆盖区内的地板（9秒后自动再生，既震撼又不毁掉后续命数的地形）
    for (const tile of state.tiles) {
      if (!tile.broken && Math.abs((tile.left + tile.right) / 2 - p.strikeX) <= GIANT_RADIUS) {
        breakTile(tile);
      }
    }
    sfx.crack();
    sfx.heavy();
    state.shakeAmp = 14;
    state.shakeTimer = 0.3;
    for (const offset of [-14, 0, 14]) {
      addBlastRing({
        x: gridToScreenX(p.strikeX + offset),
        y: PLATFORM_Y,
        radius: 18,
        maxRadius: offset ? 360 : W * 0.62,
        duration: 0.5,
        color: '#ffffff',
      });
    }
    if (p.resetAwake) {
      p.resetAwake = false;
      p.awake = false;
    }
  }
  if (t >= p.actionDuration) {
    p.action = 'jump';
    p.actionTimer = 0;
    p.vy = 2;
    p.jumpsLeft = p.maxJumps;
  }
}

export function activateBellowsSkill(p, opponent) {
  if (!drumReady(p, opponent)) {
    addCallout(p, `需自身60%或合计${DRUM_THRESHOLD}%开启五档`, '#ffebb2', 0.65);
    return false;
  }
  if (p.action === 'inflate' || p.action === 'drum') return false;
  if (p.awake && !giantReady(p, opponent) && p.starCooldown > 0) return false;

  p.attackPressed = false;
  p.attackHoldTime = 0;

  if (!p.awake) {
    p.awake = true;
    p.springUntil = p.drumBeat = p.actionTimer = 0;
    skillCue('drum');
    p.action = 'drum';
    addCallout(p, '五档 · 解放之鼓！', '#ffffff', 0.9);
    return true;
  }

  if (!giantReady(p, opponent)) {
    p.launchX = p.x;
    p.launchY = p.y;
    p.facing = Math.sign(opponent.x - p.x) || p.facing;
    skillCue('starDive');
    p.action = 'starDive';
    p.actionTimer = p.vy = 0;
    p.actionDuration = STAR_IMPACT + 0.16;
    if (p.borrowed === 'bellows') {
      finishCopy(p, STAR_CD);
      p.resetAwake = true;
    } else {
      p.starCooldown = STAR_CD;
    }
    trackStar(p, opponent);
    addCallout(p, '橡胶 · 落星枪！', '#ffedbc', 0.65);
    playTone('sine', 130, 640, 0.42, 0.075);
    return true;
  }

  p.strikeX = Math.max(-18, Math.min(18, opponent.x));
  p.strikeY = PLATFORM_Y;
  p.launchY = p.y;
  p.launchX = p.x;
  p.facing = Math.sign(opponent.x - p.x) || p.facing;
  skillCue('inflate');
  p.action = 'inflate';
  p.actionTimer = p.vy = 0;
  p.actionDuration = GIANT_IMPACT + 0.26;
  if (p.borrowed === 'bellows') {
    finishCopy(p, GIANT_CD);
    p.resetAwake = true;
  } else {
    p.skillCooldown = GIANT_CD;
  }
  addCallout(p, '神技 · 猿神枪！！', '#ffffff', 1.0);
  playTone('sine', 90, 690, 0.48, 0.09);
  playNoise(0.64, 0.035, 1400);
  return true;
}

export function updatePistols(p, opponent, dt) {
  p.actionTimer += dt * (p.shock > 0 ? 0.7 : 1);
  if (p.roundShot < 6 && p.actionTimer >= 0.04 + p.roundShot * 0.078) {
    const last = ++p.roundShot === 6;
    autoAimFacing(p, opponent, 5.2, 2.5);
    sfx.punch();
    const dx = (opponent.x - p.x) * p.facing;
    if (
      opponent.respawnTimer <= 0 &&
      dx >= -0.6 &&
      dx <= burstReach &&
      Math.abs(opponent.y - p.y) < 1.9 &&
      !['carry', 'held', 'pinned'].includes(opponent.action)
    ) {
      if (last) {
        resolveValidHit(p, opponent, 1.95, p.facing, { basic: true, hopHeight: 0.35, percentGain: 18 });
      } else if (!skillArmor(opponent) && opponent.invulnTimer <= 0 && !counterPhase(opponent)) {
        const gain = opponent.vulnerableUntil > state.globalTime ? 8 : 5;
        opponent.knockbackPercent += hitGain(gain);
        gainGrit(opponent, 0.4);
        reflectRitual(p, opponent, gain);
        opponent.recoilDir = p.facing;
        if (opponent.baituBuffTimer <= 0) opponent.recoilUntil = state.globalTime + 0.055;
        sfx.hit();
      }
    }
  }
  if (p.actionTimer >= 0.68) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
  }
}
