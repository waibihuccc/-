// ===== 高速物理引擎：自由二段跳/三段跳、秒下穿/速降、超音速神行、血月低重力与暴风雪推力 =====
import {
  COLORS,
  MAX_JUMPS,
  DOUBLE_JUMP_SCALE,
  COYOTE_TIME,
  FAST_FALL_VY,
  MAX_FALL_VY,
  OFFSTAGE_FALL_VY,
  KB_DRAG,
  KB_DI_ACCEL,
  RESPAWN_INVULN,
  ABSORB_SPEED,
  PHASE_DASH_SPEED,
  KITE_BUFF_SPEED,
  KITE_BUFF_JUMP_H,
  KITE_BUFF_AIR_TIME,
  ECHO_HASTE_MULT,
  BAITU_ATK_SPEED_MULT,
  PHASE_PERFECT,
  calcJumpPhysics,
} from '../config/constants.js';
import {
  state,
  currentStage,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
  spawnSmoke,
  resetPlayerForRespawn,
} from './state.js';
import { sfx } from './audio.js';
import { landingBelow, grounded, damageFloor } from './stage.js';
import { ritualMode, triggerStockKO } from './combat.js';

export function getActiveMoveSpeed(p) {
  if (p.action === 'carry') return ABSORB_SPEED;
  if (p.dashLeft > 0) return PHASE_DASH_SPEED * (p.hyperSpeedTimer > 0 ? 1.3 : 1);
  if (p.morph) return 0;
  if (p.truck) return (8.8 + 6.5 * p.drive) * (p.hyperSpeedTimer > 0 ? 1.45 : 1);
  let s = p.baseMoveSpeed;
  if (p.charId === 'penguin' && state.world === 0) s *= 1.32;
  if (p.hyperSpeedTimer > 0) s *= 1.72; // 空投神装：超音速闪电神行！
  else if (p.bootsTimer > 0) s *= 1.24;
  if (p.stormPress) s *= 0.62;
  if (p.kiteWindTimer > 0) s = Math.max(s, KITE_BUFF_SPEED);
  if (p.charId === 'echo' && p.echoHasteTimer > 0) s *= ECHO_HASTE_MULT;
  return s;
}

export function getActiveJumpPhysics(p) {
  const base =
    p.kiteWindTimer > 0
      ? calcJumpPhysics(KITE_BUFF_JUMP_H, KITE_BUFF_AIR_TIME)
      : calcJumpPhysics(p.baseJumpHeight, p.baseJumpDuration);

  // 血月低重力月蚀潮汐：重力降低 38%，跳跃更高、空中连段与滞空更飘逸
  if (state.eclipseActive) {
    return {
      g: base.g * 0.62,
      v0: base.v0 * 0.86,
    };
  }
  return base;
}

export function getAtkSpeedMult(p) {
  let mult = 1.0;
  if (p.charId === 'nail') mult = 1.12;
  else if (p.charId === 'ritual' && ritualMode(p)) mult = 1.55;
  else if (p.baituBuffTimer > 0 && p.phaseReward === PHASE_PERFECT) mult = BAITU_ATK_SPEED_MULT;
  if (p.hyperSpeedTimer > 0) mult *= 1.42;
  else if (p.bootsTimer > 0) mult *= 1.1;
  return mult;
}

export function stepGravity(p, gravity, dt) {
  const before = p.y;
  const lowestIslandY = state.levels[state.levels.length - 1] ?? -4.2;

  p.y += p.vy * dt - gravity * dt * dt * 0.5;
  p.vy -= gravity * dt;

  const terminalVy = p.fastFalling
    ? FAST_FALL_VY
    : state.eclipseActive
      ? MAX_FALL_VY * 0.72
      : p.y < lowestIslandY - 0.5
        ? OFFSTAGE_FALL_VY
        : MAX_FALL_VY;
  if (p.vy < terminalVy) p.vy = terminalVy;

  const floor = landingBelow(p, before);
  if (p.vy <= 0 && floor !== undefined && p.y <= floor) {
    const impactVy = p.vy;
    p.windFlight = 0;
    p.fastFalling = false;
    p.y = floor;
    p.vy = 0;
    p.jumpsLeft = p.maxJumps;
    p.coyoteTimer = COYOTE_TIME;

    if (impactVy < -7.5) {
      p.squash = -0.22;
      spawnSmoke(p.x, floor, 3, { offsetY: -3, size: 8, speed: 42, duration: 0.24, color: '#f3eee2' });
    }

    if (p.dropImpact) {
      damageFloor(p.x, floor, 2);
      state.shakeTimer = 0.14;
      state.shakeAmp = 6;
      sfx.heavy();
      p.dropImpact = false;
      addBlastRing({
        x: gridToScreenX(p.x),
        y: gridToScreenY(floor),
        radius: 18,
        maxRadius: 58,
        duration: 0.24,
        color: COLORS.baitu,
        ground: true,
      });
    }
    return true;
  }
  return false;
}

export function performJump(p, direction, phys) {
  const onGround = grounded(p) || p.coyoteTimer > 0;
  if (!onGround && p.jumpsLeft <= 0) return false;

  p.angelPadTimer = 0;
  p.fastFalling = false;
  p.windFlight = 0;

  if (onGround) {
    p.jumpsLeft = Math.max(0, p.maxJumps - 1);
    p.coyoteTimer = 0;
    p.vy = phys.v0;
    p.y += 0.015;
    p.airVx = p.footSpeed || direction * getActiveMoveSpeed(p) * 0.85;
    p.squash = 0.24;
    sfx.jump();
    spawnSmoke(p.x, p.y, 3, { offsetY: -2, size: 9, speed: 46, duration: 0.24, color: '#fff9ed' });
  } else {
    p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
    p.vy = phys.v0 * Math.sqrt(DOUBLE_JUMP_SCALE);
    const spd = getActiveMoveSpeed(p);
    if (direction !== 0) {
      p.facing = direction;
      p.airVx = direction * spd;
    } else {
      p.airVx *= 0.45;
    }
    p.squash = 0.28;
    sfx.doubleJump();
    addBlastRing({
      x: gridToScreenX(p.x),
      y: gridToScreenY(p.y) - 4,
      radius: 12,
      maxRadius: 50,
      duration: 0.24,
      color: p.hyperSpeedTimer > 0 ? '#4dfad0' : '#ffffff',
      ground: true,
    });
    spawnSmoke(p.x, p.y, 4, { offsetY: -4, size: 10, speed: 58, duration: 0.26, color: '#e9faff' });
  }

  p.action = 'jump';
  p.actionTimer = 0;
  p.attackPressed = false;
  p.attackHoldTime = 0;
  return true;
}

export function tryDropOrFastFall(p, downJust, downHeld) {
  if (grounded(p)) {
    if (downJust) {
      const canDrop = p.y > 0.2 || landingBelow(p, p.y - 0.16) !== undefined;
      if (canDrop) {
        p.angelPadTimer = 0;
        p.dropIgnoreY = p.y;
        p.dropThroughUntil = state.globalTime + 0.18;
        p.y -= 0.05;
        p.vy = -7.2;
        p.coyoteTimer = 0;
        p.action = 'jump';
        p.actionTimer = 0;
        return true;
      }
    }
  } else if (downJust && !p.fastFalling && p.vy < 4.5) {
    p.fastFalling = true;
    p.vy = Math.min(p.vy, FAST_FALL_VY);
    p.squash = 0.22;
    sfx.fastFall();
    spawnSmoke(p.x, p.y + 1.2, 2, { offsetY: -25, size: 8, speed: 30, duration: 0.2, color: '#e8f6ff' });
    return true;
  }
  return false;
}

export function stepKnockback(p, direction, upJust, dt) {
  p.actionTimer += dt;
  p.hitstunTimer = Math.max(0, p.hitstunTimer - dt);

  const dragFactor = Math.exp(-KB_DRAG * dt);
  p.kbVx *= dragFactor;

  // 冰雪地图暴风雪在飞行途中持续施加顺/逆风推力
  if (state.blizzardDir !== 0) {
    p.kbVx += state.blizzardDir * 9.5 * dt;
  }

  if (direction !== 0) {
    p.kbVx += direction * KB_DI_ACCEL * dt;
  }

  p.x += p.kbVx * dt;

  if (p.kbShatter) {
    const lo = Math.min(p.kbShatter.lastX, p.x) - 0.4;
    const hi = Math.max(p.kbShatter.lastX, p.x) + 0.4;
    p.kbShatter.lastX = p.x;
    for (const tile of state.tiles) {
      if (
        !tile.broken &&
        !tile.warning &&
        Math.abs(tile.y - p.kbShatter.floor) < 0.04 &&
        tile.right >= lo &&
        tile.left <= hi
      ) {
        damageFloor((tile.left + tile.right) / 2, tile.y, 3);
        addBlastRing({
          x: gridToScreenX((tile.left + tile.right) / 2),
          y: gridToScreenY(tile.y),
          radius: 8,
          maxRadius: 44,
          duration: 0.22,
          color: '#ffd84d',
          ground: true,
        });
      }
    }
  }

  const speedMag = Math.hypot(p.kbVx, p.vy);
  if (speedMag > 16) {
    p.smokeTick = (p.smokeTick || 0) - dt;
    if (p.smokeTick <= 0) {
      p.smokeTick = speedMag > 45 ? 0.024 : 0.042;
      spawnSmoke(p.x, p.y, 1, {
        offsetY: -36,
        size: Math.min(20, 8 + speedMag * 0.14),
        speed: 24,
        duration: 0.34,
        color: speedMag > 55 ? '#fff3df' : '#ffffff',
        alpha: 0.68,
      });
    }
  }

  const landed = stepGravity(p, p.kbGravity, dt);
  if (landed && p.hitstunTimer > 0.08 && Math.abs(p.kbVx) > 22) {
    p.kbVx *= 0.72;
  }

  if (p.hitstunTimer <= 0) {
    p.ramFlight = false;
    p.ritualPush = false;
    p.kbShatter = null;
    p.airVx = p.kbVx;
    p.footSpeed = grounded(p) ? p.kbVx * 0.6 : 0;
    p.kbVx = 0;
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
    if (upJust && !grounded(p)) {
      performJump(p, direction, getActiveJumpPhysics(p));
    }
  }
}

export function updateBlastZonesAndRespawns(dt) {
  const st = currentStage();

  for (const p of state.players) {
    if (p.lifeLostFlash > 0) p.lifeLostFlash = Math.max(0, p.lifeLostFlash - dt);

    if (p.respawnTimer > 0) {
      if (state.koOutroTimer > 0) continue;
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) {
        p.respawnTimer = 0;
        resetPlayerForRespawn(p);
        p.invulnTimer = RESPAWN_INVULN;
        sfx.respawn();
        addBlastRing({
          x: gridToScreenX(p.x),
          y: gridToScreenY(p.y) - 36,
          radius: 16,
          maxRadius: 96,
          duration: 0.38,
          color: '#8cf8e8',
        });
        addCallout(p, `重返战场 · 剩余 ${p.lives} 命`, '#8cf8e8', 1.15);
      }
      continue;
    }

    if (p.x < st.blastLeft) {
      triggerStockKO(p, 'left');
    } else if (p.x > st.blastRight) {
      triggerStockKO(p, 'right');
    } else if (p.y < st.blastBottom) {
      triggerStockKO(p, 'bottom');
    } else if (p.y > st.blastTop && p.action === 'knockback' && p.vy > 4) {
      triggerStockKO(p, 'top');
    }
  }
}
