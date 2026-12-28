// ===== 标准化玩家帧控制器：支持霸体悬空旋转巨型激光炮、冲锋枪协同弹幕、超音速电弧与全角色招式 =====
import {
  CELL,
  COLORS,
  MAX_JUMPS,
  COYOTE_TIME,
  GROUND_ACCEL,
  GROUND_DECEL,
  ICE_ACCEL,
  ICE_DECEL,
  AIR_ACCEL,
  AIR_DECEL,
  RUN_UP_DISTANCE,
  STRAIGHT_HOP_HEIGHT,
  STRAIGHT_LOCK,
  HITBOX_DY,
  REAR_TOLERANCE,
  PUNCH_LUNGE,
  UP_KICK_KNOCK,
  UP_KICK_WINDUP,
  UP_KICK_RECOVER,
  UP_KICK_RANGE,
  SLAM_KNOCK,
  SLAM_WINDUP,
  SLAM_RECOVER,
  SLAM_RANGE,
  AIR_KICK_DURATION,
  AIR_KICK_RANGE,
  KITE_SKILL_DURATION,
  KITE_SLAM_KNOCK,
  KITE_SLAM_RANGE,
  ECHO_DASH_DIST,
  BAITU_STEP_DIST,
  BASE_KNOCKBACK_LIMIT,
  HIT_PERCENT,
  SPIN_RANGE,
  LASER_DURATION,
  LASER_TURN_SPEED,
  SMG_BURST_INTERVAL,
} from '../config/constants.js';
import { lightRange } from '../config/roster.js';
import {
  state,
  keys,
  justPressed,
  currentStage,
  hitGain,
  cooldownRate,
  skillOf,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
  spawnSmoke,
} from './state.js';
import { sfx, playTone, playNoise } from './audio.js';
import { grounded, damageFloor, breakTile } from './stage.js';
import {
  autoAimFacing,
  ritualMode,
  applyImpact,
  resolveValidHit,
  fireRocket,
  queueSmgBurst,
  fireSmgBullet,
} from './combat.js';
import {
  getActiveMoveSpeed,
  getActiveJumpPhysics,
  getAtkSpeedMult,
  stepGravity,
  performJump,
  tryDropOrFastFall,
  stepKnockback,
} from './physics.js';
import { bladeInput, advanceGold, flashAttack } from '../fighters/nail.js';
import { updatePistols } from '../fighters/bellows.js';
import { stormSkillInput } from '../fighters/storm.js';
import { advanceGlide, advanceFlurry } from '../fighters/gust.js';
import { updateWindPunch } from '../fighters/counter.js';
import { handleBombInput } from '../fighters/bomb.js';
import {
  updateMorphedPenguin,
  updatePenguinSing,
  updatePenguinSlide,
} from '../fighters/penguin.js';
import {
  rememberSwing,
  tryKamuiGrab,
  updateCarry,
  updateLoft,
  slashInReach,
  updateRitualBeat,
  updateTruckJetpack,
  takeSkill,
} from '../fighters/specials.js';
import { activateSkill } from '../fighters/registry.js';

function clampSafeX(x) {
  const st = currentStage();
  return Math.max(st.blastLeft + 2, Math.min(st.blastRight - 2, x));
}

// ===== 空投终极神装：歼星巨型激光炮（自身悬空霸体不可移动 + 方向键慢速旋转角度 + 贯穿全图碎台） =====
function beginLaserBeam(p, opponent) {
  p.laserAmmo = Math.max(0, p.laserAmmo - 1);
  p.respawnShield = false;
  p.angelPadTimer = 0;
  autoAimFacing(p, opponent, 7, 3.5);
  p.action = 'laserBeam';
  p.actionTimer = 0;
  p.actionDuration = LASER_DURATION;
  p.laserAngle = p.facing >= 0 ? 0 : Math.PI;
  p.laserTick = 0;
  // 自身锁定悬空浮空状态，即使把脚下整块岛射爆也不会坠落！
  p.vy = 0;
  p.airVx = 0;
  p.footSpeed = 0;
  p.iceSpeed = 0;
  p.attackPressed = false;
  p.attackHoldTime = 0;

  state.shakeAmp = Math.max(state.shakeAmp, 12);
  state.shakeTimer = Math.max(state.shakeTimer, 0.25);
  sfx.laserStart();
  addBlastRing({
    x: gridToScreenX(p.x + p.facing * 1.0),
    y: gridToScreenY(p.y + 1.35),
    radius: 16,
    maxRadius: 148,
    duration: 0.34,
    color: '#ff2e88',
  });
  addCallout(p, '⚡ 歼星激光炮！(方向键调转角度)', '#ff5ca8', 1.15);
}

function updateLaserBeam(p, opponent, left, right, up, down, dt) {
  p.actionTimer += dt;
  p.vy = 0;
  p.airVx = 0;
  p.footSpeed = 0;
  p.iceSpeed = 0;

  // 方向键慢速旋转角度：
  // 屏幕坐标系 (+x右, +y下) 下，朝左射 (angle=π, ux=-1, uy=0) 时按上键 (inY=-1)，叉积 cross = (-1)*(-1) = +1 > 0，
  // angle 顺时针增大向 12 点钟方向慢速转动，全 360° 符合直觉！
  const inX = Number(right) - Number(left);
  const inY = Number(down) - Number(up);
  if (inX !== 0 || inY !== 0) {
    const ux = Math.cos(p.laserAngle);
    const uy = Math.sin(p.laserAngle);
    let cross = ux * inY - uy * inX;
    const dot = ux * inX + uy * inY;
    if (Math.abs(cross) < 0.08 && dot < -0.5) {
      cross = ux < 0 ? 1 : -1;
    }
    if (Math.abs(cross) > 0.02) {
      p.laserAngle += Math.sign(cross) * LASER_TURN_SPEED * dt;
    }
  }

  if (Math.abs(Math.cos(p.laserAngle)) > 0.14) {
    p.facing = Math.cos(p.laserAngle) >= 0 ? 1 : -1;
  }

  state.shakeAmp = Math.max(state.shakeAmp, 6.2);
  state.shakeTimer = Math.max(state.shakeTimer, 0.08);

  p.laserTick -= dt;
  if (p.laserTick <= 0) {
    p.laserTick = 0.095;
    sfx.laserHum();

    const dirGx = Math.cos(p.laserAngle);
    const dirGy = -Math.sin(p.laserAngle); // 网格坐标 +y 向上
    const ox = p.x + dirGx * 0.9;
    const oy = p.y + 1.35 + dirGy * 0.9;

    // 1. 贯穿全图摧毁光束扫过的地形浮岛！
    let brokeAny = false;
    for (const tile of state.tiles) {
      if (tile.broken) continue;
      const tx = (tile.left + tile.right) * 0.5;
      const ty = tile.y;
      const dx = tx - ox;
      const dy = ty - oy;
      const proj = dx * dirGx + dy * dirGy;
      const perp = Math.abs(dx * dirGy - dy * dirGx);
      if (proj > 1.15 && perp <= 1.18) {
        breakTile(tile);
        brokeAny = true;
      }
    }
    if (brokeAny) sfx.crack();

    // 2. 高频切割轰飞光束路径上的敌人！
    if (opponent.respawnTimer <= 0) {
      const dx = opponent.x - ox;
      const dy = opponent.y + 1.15 - oy;
      const proj = dx * dirGx + dy * dirGy;
      const perp = Math.abs(dx * dirGy - dy * dirGx);
      if (proj >= -0.4 && perp <= 1.55) {
        const axis = {
          x: Math.abs(dirGx) < 0.15 ? p.facing * 0.25 : dirGx,
          y: Math.max(-0.2, dirGy * 0.85 + 0.28),
        };
        resolveValidHit(p, opponent, 3.25, Math.sign(dirGx) || p.facing, {
          percentGain: 15,
          launchAxis: axis,
          laserHit: true,
        });
      }
    }
  }

  if (p.actionTimer >= p.actionDuration) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
    p.jumpsLeft = Math.max(1, p.jumpsLeft);
  }
}

function beginStraightPunch(p, opponent) {
  autoAimFacing(p, opponent);
  const sp = getAtkSpeedMult(p);
  p.cross = !p.cross;
  p.action = 'punch';
  p.actionTimer = 0;
  p.actionDuration =
    p.charId === 'gust'
      ? 0.23
      : p.charId === 'steal'
        ? 0.23
        : p.charId === 'bellows'
          ? 0.34
          : (0.085 + STRAIGHT_LOCK) / sp;
  p.attackHitDone = false;
  p.squash = -0.12;
  if (grounded(p)) {
    p.footSpeed = p.facing * Math.max(Math.abs(p.footSpeed), getActiveMoveSpeed(p) * 0.72);
    p.x += p.facing * PUNCH_LUNGE * 0.35;
  }
  queueSmgBurst(p);
  if (p.rocketShots > 0) fireRocket(p, opponent);
  sfx.punch();
}

function lightAttack(p, opponent) {
  p.respawnShield = false;
  p.angelPadTimer = 0;
  if (tryKamuiGrab(p, opponent)) return;
  beginStraightPunch(p, opponent);
}

function beginUpKick(p, opponent) {
  p.respawnShield = false;
  p.angelPadTimer = 0;
  autoAimFacing(p, opponent);
  const sp = getAtkSpeedMult(p);
  p.action = 'upKick';
  p.actionTimer = 0;
  p.actionDuration = (UP_KICK_WINDUP + 0.08 + UP_KICK_RECOVER) / sp;
  p.attackHitDone = false;
  if (p.charId === 'echo') {
    p.x = clampSafeX(p.x + p.facing * ECHO_DASH_DIST);
    addCallout(p, '相位俯冲', COLORS.echo, 0.5);
  } else if (p.charId === 'baitu') {
    p.x = clampSafeX(p.x + p.facing * BAITU_STEP_DIST);
  } else if (p.charId === 'gust') {
    if (grounded(p)) {
      p.y += 0.02;
      p.vy = 9.2;
    }
    addCallout(p, '升流斩', '#b9faff', 0.42);
  }
  queueSmgBurst(p);
  if (p.rocketShots > 0) fireRocket(p, opponent);
  sfx.punch();
}

function beginSlam(p, opponent) {
  p.respawnShield = false;
  p.angelPadTimer = 0;
  autoAimFacing(p, opponent);
  const sp = getAtkSpeedMult(p);
  p.slamFloor = p.y;
  p.action = 'slam';
  p.actionTimer = 0;
  p.actionDuration = (SLAM_WINDUP + 0.08 + SLAM_RECOVER) / sp;
  p.attackHitDone = false;
  queueSmgBurst(p);
  if (p.rocketShots > 0) fireRocket(p, opponent);
  sfx.punch();
}

function beginKiteSlam(p) {
  p.respawnShield = false;
  p.angelPadTimer = 0;
  p.action = 'kiteSlam';
  p.actionTimer = 0;
  p.attackHitDone = false;
  p.diveStart = p.y;
  p.vy = -19.5;
  p.attackPressed = false;
  p.attackHoldTime = 0;
  sfx.skillKite();
  addCallout(p, '借风天砸！', COLORS.kite, 0.65);
}

export function groundStep(p, opponent, moveDir, dt, factor = 1) {
  const attacking = p.action === 'punch';
  if (moveDir !== 0) p.angelPadTimer = 0;

  const towardEnemy =
    p.charId === 'counter' &&
    opponent.respawnTimer <= 0 &&
    moveDir !== 0 &&
    Math.abs(opponent.x - p.x) > 0.75 &&
    moveDir === Math.sign(opponent.x - p.x);
  p.chasing = towardEnemy && !attacking;

  const speed = getActiveMoveSpeed(p) * (towardEnemy ? 1.28 : 1) * (p.shock > 0 ? 0.65 : 1) * factor;
  const beforeWalk = p.x;
  if (moveDir && !attacking) p.facing = moveDir;

  if (p.truck) {
    p.iceSpeed = p.footSpeed = moveDir * speed;
  } else if (state.world === 0) {
    const accel = moveDir ? ICE_ACCEL : ICE_DECEL;
    const windTarget = moveDir * speed + state.blizzardDir * 2.8;
    p.iceSpeed += Math.max(-accel * dt, Math.min(accel * dt, windTarget - p.iceSpeed));
    p.footSpeed = p.iceSpeed;
  } else if (moveDir) {
    const diff = moveDir * speed - p.footSpeed;
    if (p.footSpeed && Math.sign(p.footSpeed) !== moveDir && Math.abs(p.footSpeed) > 4.5) {
      spawnSmoke(p.x, p.y, 2, { offsetY: -3, size: 7, speed: 32, duration: 0.2, color: '#f3ede0' });
      p.footSpeed = moveDir * speed * 0.55;
    } else {
      p.footSpeed += Math.max(-GROUND_ACCEL * dt, Math.min(GROUND_ACCEL * dt, diff));
    }
  } else {
    p.footSpeed = Math.sign(p.footSpeed) * Math.max(0, Math.abs(p.footSpeed) - GROUND_DECEL * dt);
  }

  p.x += p.footSpeed * dt;
  p.airVx = p.footSpeed;
  if (!attacking) p.action = Math.abs(p.footSpeed) > 0.2 ? 'walk' : 'idle';

  const minSep = 0.62;
  const diff = p.x - opponent.x;
  if (
    opponent.respawnTimer <= 0 &&
    !['glide', 'flurry'].includes(opponent.action) &&
    Math.abs(opponent.y - p.y) <= 0.6 &&
    Math.abs(diff) < minSep
  ) {
    const pushDir = diff === 0 ? (p.id === 0 ? -1 : 1) : Math.sign(diff);
    p.x = opponent.x + pushDir * minSep;
  }

  const advanced = Math.min(speed * dt, (p.x - beforeWalk) * moveDir);
  p.walkPhase += Math.abs(p.x - beforeWalk);
  p.runDirection = moveDir;
  p.runDistance = advanced > 0 ? Math.min(RUN_UP_DISTANCE, p.runDistance + advanced) : 0;
}

function airStep(p, moveDir, phys, dt) {
  p.action = 'jump';
  const maxAirSpd = getActiveMoveSpeed(p) * (p.shock > 0 ? 0.68 : 1);
  if (moveDir !== 0) p.facing = moveDir > 0 ? 1 : -1;

  if (p.windFlight) {
    const speedFactor = Math.sqrt(phys.g / 43);
    p.x += (p.windFlight * 9.5 + moveDir * 4.8) * speedFactor * dt;
    p.airVx = p.windFlight * 8 + moveDir * 4;
    return;
  }

  if (moveDir !== 0) {
    const targetVx = moveDir * maxAirSpd + state.blizzardDir * 2.8;
    const delta = targetVx - p.airVx;
    p.airVx += Math.max(-AIR_ACCEL * dt, Math.min(AIR_ACCEL * dt, delta));
  } else {
    p.airVx = Math.sign(p.airVx) * Math.max(0, Math.abs(p.airVx) - AIR_DECEL * dt);
    if (state.blizzardDir !== 0) p.airVx += state.blizzardDir * 6.5 * dt;
  }
  p.x += p.airVx * dt;
}

export function updatePlayer(p, opponent, dt) {
  if (p.respawnTimer > 0) return;

  // 1. 通用形变、空投神装持续时间与核心计时器统一递减
  p.squash *= Math.exp(-16 * dt);
  if (Math.abs(p.squash) < 0.005) p.squash = 0;
  p.hitShake = Math.max(0, p.hitShake - dt);

  if (p.angelPadTimer > 0) p.angelPadTimer = Math.max(0, p.angelPadTimer - dt);
  if (grounded(p)) {
    p.coyoteTimer = COYOTE_TIME;
    p.jumpsLeft = p.maxJumps;
  } else if (p.coyoteTimer > 0) {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  // 空投神装：暴风冲锋枪 & 超音速神行计时与残影/电击
  if (p.smgTimer > 0) p.smgTimer = Math.max(0, p.smgTimer - dt);
  if (p.smgBurstLeft > 0) {
    p.smgShotWait -= dt;
    if (p.smgShotWait <= 0) {
      p.smgBurstLeft--;
      p.smgShotWait = SMG_BURST_INTERVAL;
      fireSmgBullet(p, opponent);
    }
  }

  if (p.hyperSpeedTimer > 0) {
    p.hyperSpeedTimer = Math.max(0, p.hyperSpeedTimer - dt);
    p.hyperZapCd = Math.max(0, (p.hyperZapCd || 0) - dt);
    p.maxJumps = p.hyperSpeedTimer > 0 ? 3 : MAX_JUMPS;
    p.hyperHistory = p.hyperHistory || [];
    p.hyperHistory.push({ x: p.x, y: p.y, facing: p.facing, action: p.action, walkPhase: p.walkPhase });
    if (p.hyperHistory.length > 5) p.hyperHistory.shift();

    // 超音速电弧擦身撞击：高速冲过敌人身边直接电麻震退！
    const moveMag = Math.max(Math.abs(p.footSpeed), Math.abs(p.airVx));
    if (
      moveMag > 8.2 &&
      p.hyperZapCd <= 0 &&
      opponent.respawnTimer <= 0 &&
      Math.abs(opponent.x - p.x) <= 1.2 &&
      Math.abs(opponent.y - p.y) <= 1.4
    ) {
      p.hyperZapCd = 0.55;
      const zapDir = Math.sign(opponent.x - p.x) || p.facing;
      if (resolveValidHit(p, opponent, 1.35, zapDir, { percentGain: 14, liftY: 6.2 })) {
        addCallout(opponent, '超速电击！', '#4dfad0', 0.5);
      }
    }
  } else {
    if (p.hyperHistory && p.hyperHistory.length) p.hyperHistory = [];
    if (p.bootsTimer > 0) {
      p.bootsTimer = Math.max(0, p.bootsTimer - dt);
      p.maxJumps = p.bootsTimer > 0 ? 3 : MAX_JUMPS;
    } else {
      p.maxJumps = MAX_JUMPS;
    }
    if (p.jumpsLeft > p.maxJumps) p.jumpsLeft = p.maxJumps;
  }
  if (p.pulseShieldTimer > 0) p.pulseShieldTimer = Math.max(0, p.pulseShieldTimer - dt);

  const k = p.keys;
  const left = keys.has(k.left);
  const right = keys.has(k.right);
  const up = keys.has(k.up);
  const down = keys.has(k.down);
  const rawAtkJust = !p.truck && !p.morph && justPressed.has(k.attack);
  const atkDown = !p.truck && !p.morph && keys.has(k.attack);
  const upJust = !p.truck && !p.morph && justPressed.has(k.up);
  const downJust = justPressed.has(k.down);
  const atkJust = p.charId !== 'bomb' && rawAtkJust;
  const skillJust = p.charId !== 'bomb' && justPressed.has(k.skill);
  const direction = Number(right) - Number(left);

  if (p.respawnShield && (rawAtkJust || justPressed.has(k.skill))) {
    p.respawnShield = false;
    p.invulnTimer = Math.min(p.invulnTimer, 0.05);
  }

  // 2. 艾克·dio 时停冻结态
  if (p.action === 'pinned') {
    if (skillJust && skillOf(p) === 'steal' && p.skillCooldown <= 0) takeSkill(p, opponent);
    p.pinnedTimer = Math.max(0, p.pinnedTimer - dt);
    p.pinnedHitCooldown = Math.max(0, p.pinnedHitCooldown - dt);
    if (state.timeStop && Math.ceil(p.pinnedTimer) < state.timeStop.tick) {
      state.timeStop.tick--;
      playTone('triangle', 700, 180, 0.12);
    }
    if (p.pinnedTimer <= 0) {
      const energy = p.pinnedEnergy;
      const releaseDir = p.pinnedDir;
      const prevPose = state.timeStop ? state.timeStop.pose : 'idle';
      p.pinnedEnergy = 0;
      p.action = prevPose;
      state.timeStop = null;
      if (energy > 0) {
        damageFloor(p.x, p.y, energy >= 3 ? 2 : 1);
        if (p.baituBuffTimer > 0) {
          p.knockbackPercent += hitGain(HIT_PERCENT);
        } else {
          applyImpact(p, Math.min(BASE_KNOCKBACK_LIMIT, energy * 1.15), releaseDir, 0, 8.5, true);
        }
        state.validHits++;
        state.shakeTimer = 0.22;
        state.shakeAmp = 8;
        state.hitFreeze = 0.068;
        sfx.crack();
        sfx.throwWhoosh();
        addBlastRing({
          x: gridToScreenX(p.x),
          y: gridToScreenY(p.y) - 46,
          radius: 18,
          maxRadius: 96,
          duration: 0.28,
          color: COLORS.echo,
        });
        addCallout(p, '时停爆破释放！！', COLORS.echo, 0.9);
      } else {
        playTone('triangle', 440, 880, 0.09, 0.035);
      }
    }
    return;
  }

  // 3. 持续状态计时递减
  if (p.invulnTimer > 0) {
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.invulnTimer <= 0) {
      p.hitProtection = false;
      p.respawnShield = false;
    }
  } else {
    p.hitProtection = false;
    p.respawnShield = false;
  }
  if (p.penguinTimer > 0) p.penguinTimer = Math.max(0, p.penguinTimer - dt);
  if (p.penguinStun > 0) p.penguinStun = Math.max(0, p.penguinStun - dt);
  p.dashLeft = Math.max(0, p.dashLeft - dt);
  p.emergeTimer = Math.max(0, p.emergeTimer - dt);
  if (p.jumpLandTimer > 0) p.jumpLandTimer = Math.max(0, p.jumpLandTimer - dt);
  if (p.ritualLeft > 0) {
    p.ritualLeft = Math.max(0, p.ritualLeft - dt);
    if (!p.ritualLeft) p.ritualMark = null;
  }
  if (p.skillCooldown > 0) {
    p.cooldownTotal = Math.max(p.cooldownTotal || 0, p.skillCooldown);
  } else {
    p.cooldownTotal = 0;
  }
  p.ramLock = Math.max(0, p.ramLock - dt);
  if (p.rally > 0) p.rally = Math.max(0, p.rally - dt);
  if (p.morph > 0) {
    p.morph = Math.max(0, p.morph - dt);
    p.skillCooldown = p.morph;
    if (!p.morph) {
      state.shakeTimer = 0.1;
      state.shakeAmp = 5;
      addBlastRing({
        x: gridToScreenX(p.x),
        y: gridToScreenY(p.y),
        radius: 10,
        maxRadius: 122,
        duration: 0.28,
        color: '#83eeff',
        ground: true,
      });
    }
  } else if (p.skillCooldown > 0 && p.ritualLeft <= 0 && p.kiteWindTimer <= 0) {
    p.skillCooldown = Math.max(0, p.skillCooldown - dt * cooldownRate());
  }
  if (p.kiteWindTimer > 0) p.kiteWindTimer = Math.max(0, p.kiteWindTimer - dt);
  if (p.baituBuffTimer > 0) p.baituBuffTimer = Math.max(0, p.baituBuffTimer - dt);
  if (p.echoHasteTimer > 0) p.echoHasteTimer = Math.max(0, p.echoHasteTimer - dt);
  p.starCooldown = Math.max(0, p.starCooldown - dt * cooldownRate());

  if (p.charId === 'counter' && p.grit > 0 && p.action !== 'windPunch') {
    if (p.gritHold > 0) p.gritHold = Math.max(0, p.gritHold - dt);
    else p.grit = Math.max(0, p.grit - 22 * dt);
  }

  if (!['idle', 'walk', 'jump'].includes(p.action)) {
    p.bladePress = null;
    p.stormPress = null;
  }
  if (!grounded(p) || !['walk', 'idle', 'punch'].includes(p.action)) p.iceSpeed = p.footSpeed = 0;
  if (!grounded(p) || p.action !== 'walk') p.chasing = false;
  if (p.action !== 'punch') p.punchQueue = false;
  if (p.truck) {
    p.drive =
      !p.morph && grounded(p) && direction && direction === p.facing && p.action === 'walk' && p.runDistance > 0
        ? Math.min(1, p.drive + dt / 0.38)
        : p.jetting
          ? Math.max(0.35, p.drive)
          : 0;
  }
  if (!['walk', 'punch'].includes(p.action) || !grounded(p) || direction !== p.runDirection) p.runDistance = 0;

  updateTruckJetpack(p, up, dt);

  // 4. 歼星巨型激光炮持续轰射状态（霸体悬空 + 方向键慢转扫射）
  if (p.action === 'laserBeam') {
    updateLaserBeam(p, opponent, left, right, up, down, dt);
    return;
  }

  if (['goldRush', 'goldGuard', 'goldDrop'].includes(p.action)) {
    advanceGold(p, opponent, dt, skillJust);
    return;
  }
  if (p.action === 'starDive' || p.action === 'inflate') return;
  if (p.action === 'drum') {
    p.actionTimer += dt;
    if (p.drumBeat < 5 && p.actionTimer >= [0, 0.13, 0.35, 0.48, 0.71][p.drumBeat]) {
      const strong = p.drumBeat++ % 2 === 0;
      playTone('sine', strong ? 185 : 125, 38, 0.23, 0.2);
      playNoise(0.055, 0.055, 350);
      addBlastRing({
        x: gridToScreenX(p.x),
        y: gridToScreenY(p.y) - 50,
        radius: 18,
        maxRadius: strong ? 124 : 76,
        duration: 0.32,
        color: '#ffffff',
      });
      state.shakeTimer = 0.08;
      state.shakeAmp = strong ? 4 : 2;
    }
    if (p.actionTimer >= 0.85) {
      p.action = grounded(p) ? 'idle' : 'jump';
      p.actionTimer = 0;
    }
    return;
  }
  if (p.action === 'suspended') return;
  if (p.action === 'flurry') return advanceFlurry(p, opponent, dt);
  if (p.action === 'glide') return advanceGlide(p, opponent, dt, atkJust || atkDown);
  if (p.action === 'pulled') {
    if (opponent.action === 'windPunch' && opponent.pull?.id === p.id) return;
    p.action = !grounded(p) ? 'jump' : 'idle';
  }
  if (['held', 'boneLift', 'boneCaught'].includes(p.action)) return;
  if (p.action === 'carry') {
    updateCarry(p, opponent, direction, upJust, atkJust, dt);
    return;
  }
  if (p.action === 'win') {
    p.actionTimer += dt;
    return;
  }

  if (skillOf(p) === 'echo' && p.skillCooldown <= 0 && skillJust && p.penguinTimer <= 0) {
    if (activateSkill(p, opponent)) return;
  }

  if (p.action === 'loft') {
    updateLoft(p, direction, upJust, dt);
    return;
  }

  if (p.action === 'knockback') {
    stepKnockback(p, direction, upJust, dt);
    return;
  }

  if (p.penguinStun > 0) {
    if (!grounded(p)) stepGravity(p, getActiveJumpPhysics(p).g, dt);
    p.action = 'stun';
    return;
  }
  if (p.penguinTimer > 0) {
    updateMorphedPenguin(p, direction, upJust, downJust, down, atkJust, skillJust, dt);
    return;
  }

  const free = ['idle', 'walk', 'jump'].includes(p.action);

  // 持有【歼星巨型激光炮】时，任意角色在自由态按下普通攻击键直接悬空开射巨型激光！
  if (free && rawAtkJust && p.laserAmmo > 0) {
    beginLaserBeam(p, opponent);
    return;
  }

  if (p.charId === 'penguin' && p.action === 'penguinSing') {
    updatePenguinSing(p, opponent, direction, atkDown, dt);
    return;
  }
  if (p.charId === 'penguin' && state.world === 0) {
    if (updatePenguinSlide(p, opponent, direction, upJust, atkDown, dt)) return;
  }

  if (p.action === 'ritualBeat' && !ritualMode(p)) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
  }

  if (handleBombInput(p, opponent, free)) return;

  if (bladeInput(p, opponent, skillJust, free)) return;
  if (stormSkillInput(p, opponent, skillJust, free)) return;

  if (free && atkJust && p.goldReady && !down && !up) {
    autoAimFacing(p, opponent, 5.2, 2.5);
    p.goldCharges = Math.max(0, (p.goldCharges || 1) - 1);
    p.goldReady = p.goldCharges > 0;
    p.goldOrigin = p.x;
    p.goldContact = false;
    p.goldTriple = p.triple && p.flashUntil > state.globalTime;
    p.triple = false;
    p.flashUntil = 0;
    p.flashCharges = 0;
    p.attackPressed = false;
    p.bladePress = null;
    if (direction) p.facing = direction;
    p.action = 'goldRush';
    p.actionTimer = 0;
    p.vy = p.footSpeed = p.iceSpeed = 0;
    if (p.invulnTimer <= 0.08 && !p.hitProtection) p.invulnTimer = 0;
    queueSmgBurst(p);
    sfx.throwWhoosh();
    return;
  }
  if (free && atkJust && p.flashUntil > state.globalTime) {
    queueSmgBurst(p);
    flashAttack(p, opponent);
    return;
  }

  if (
    p.charId === 'bellows' &&
    p.springUntil > state.globalTime &&
    atkJust &&
    opponent.respawnTimer <= 0 &&
    (free || p.action === 'punch')
  ) {
    p.springStart = p.x;
    p.springEnd = clampSafeX(opponent.x - (Math.sign(opponent.x - p.x) || p.facing) * 1.15);
    p.springY = p.y;
    p.springUntil = 0;
    p.springTarget = grounded(p) && Math.abs(opponent.y - p.y) < 1.2 ? p.y : opponent.y;
    p.facing = Math.sign(opponent.x - p.x) || p.facing;
    p.action = 'spring';
    p.actionTimer = p.vy = 0;
    p.attackPressed = false;
    sfx.throwWhoosh();
    return;
  }
  if (p.action === 'spring') {
    const u = Math.min(1, (p.actionTimer += dt) / 0.2);
    p.x = p.springStart + (p.springEnd - p.springStart) * u;
    p.y = p.springY + (p.springTarget - p.springY) * u + Math.sin(u * Math.PI) * 1.4;
    if (u === 1) {
      p.y = p.springTarget;
      p.action = grounded(p) ? 'idle' : 'jump';
      p.actionTimer = 0;
    }
    return;
  }

  if ((free || p.action === 'ritualBeat') && p.ritualLeft > 0 && skillJust && down) {
    const refund = Math.min(3, p.ritualLeft);
    p.ritualLeft = 0;
    p.ritualMark = null;
    if (p.action === 'ritualBeat') p.action = grounded(p) ? 'idle' : 'jump';
    p.skillCooldown = Math.max(0, p.skillCooldown - refund);
    p.knockbackPercent = Math.max(0, p.knockbackPercent - Math.floor(refund * 6));
    addCallout(p, '收阵 · 击退减免', '#ffb7b7');
    sfx.block();
    return;
  }
  if (ritualMode(p) && (p.action === 'ritualBeat' || (free && (atkJust || atkDown)))) {
    if (atkJust) queueSmgBurst(p);
    updateRitualBeat(p, opponent, direction, dt);
    return;
  }

  if (free && upJust && p.bounceUntil > state.globalTime) {
    p.bounceUntil = 0;
    p.action = 'jump';
    p.vy = 15.5;
    p.jumpsLeft = p.maxJumps;
    sfx.skillKite();
    return;
  }

  if (skillOf(p) !== 'bomb' && p.skillCooldown <= 0 && p.baituPhaseTimer <= 0 && skillJust && p.action !== 'release') {
    if (activateSkill(p, opponent)) return;
  }

  if (p.action === 'kiteSlam') {
    p.actionTimer += dt;
    if (!p.attackHitDone) p.x += direction * 5.2 * dt;
    if (stepGravity(p, 28, dt)) {
      if (!p.attackHitDone) {
        p.attackHitDone = true;
        state.shakeTimer = 0.2;
        state.shakeAmp = 7;
        sfx.kiteSlamImpact();
        damageFloor(p.x, p.y, 2);
        const dx = Math.abs(opponent.x - p.x);
        const dy = Math.abs(opponent.y - p.y);
        addBlastRing({
          x: gridToScreenX(p.x),
          y: gridToScreenY(p.y),
          radius: 18,
          maxRadius: KITE_SLAM_RANGE * CELL,
          duration: 0.32,
          color: COLORS.kite,
          ground: true,
        });
        if (opponent.respawnTimer <= 0 && dx <= KITE_SLAM_RANGE && dy <= 1.8) {
          const dir = opponent.x >= p.x ? 1 : -1;
          const high = p.diveStart - p.y >= 4;
          if (
            resolveValidHit(p, opponent, KITE_SLAM_KNOCK + (high ? 0.6 : 0), dir, {
              liftY: 7.5,
              ignoreDefense: true,
            }) &&
            opponent.action === 'knockback'
          ) {
            p.kiteWindTimer = Math.min(KITE_SKILL_DURATION, p.kiteWindTimer + 1.25);
            p.bounceUntil = state.globalTime + 0.65;
            p.action = 'idle';
            p.actionTimer = 0;
            addCallout(p, '续风 · 跳跃追击', '#ceffff', 0.56);
            return;
          }
        }
      }
      if (p.actionTimer >= 0.24) {
        p.action = 'idle';
        p.actionTimer = 0;
      }
    }
    return;
  }

  if (p.action === 'windPunch') {
    updateWindPunch(p, opponent, direction, dt);
    return;
  }

  const phys = getActiveJumpPhysics(p);
  p.gravity = phys.g;
  if (!grounded(p) && stepGravity(p, p.gravity, dt)) {
    p.jumpLandTimer = 0.09;
    if (p.action === 'jump') {
      p.action = 'idle';
      p.actionTimer = 0;
    }
  }

  if (p.awake && free && (atkJust || atkDown) && !down && (!up || !grounded(p))) {
    if (atkJust) {
      queueSmgBurst(p);
      if (p.rocketShots > 0) fireRocket(p, opponent);
    }
    p.action = 'pistols';
    p.actionTimer = p.roundShot = 0;
    p.attackPressed = false;
    autoAimFacing(p, opponent, 5.5, 2.5);
    if (direction && Math.abs(opponent.x - p.x) > 4.5) p.facing = direction;
  }
  if (p.action === 'pistols') {
    updatePistols(p, opponent, dt);
    return;
  }

  if (p.action === 'airKick') {
    p.actionTimer += dt * (p.shock > 0 ? 0.7 : 1);
    if (grounded(p) || p.actionTimer >= AIR_KICK_DURATION) {
      p.action = !grounded(p) ? 'jump' : 'idle';
      p.actionTimer = 0;
      return;
    }
    if (upJust && p.actionTimer >= 0.14 && performJump(p, direction, phys)) return;

    const t = p.actionTimer;
    p.x += dt * (direction * getActiveMoveSpeed(p) * 0.8 + p.facing * (t < 0.17 ? 3.2 : 0));
    if (!p.attackHitDone && t >= 0.045 && t <= 0.23) {
      const firstTick = t - dt * (p.shock > 0 ? 0.7 : 1) < 0.045;
      if (firstTick) rememberSwing(p, AIR_KICK_RANGE, -1.5, 2.2, 1.38);
      const dx = (opponent.x - p.x) * p.facing;
      const dy = opponent.y - p.y;
      const hitBox = opponent.respawnTimer <= 0 && dx >= REAR_TOLERANCE && dx <= AIR_KICK_RANGE && dy >= -1.5 && dy <= 2.2;
      if (slashInReach(p, opponent, hitBox, AIR_KICK_RANGE, firstTick)) {
        p.attackHitDone =
          resolveValidHit(p, opponent, 1.38, p.facing, {
            ritualStrike: true,
            basic: true,
            liftY: 6.5,
          }) || opponent.baituBuffTimer > 0;
      }
    }
    return;
  }

  if (p.action === 'punch') {
    if (grounded(p)) groundStep(p, opponent, direction, dt, 0.88);
    if (atkJust && !up && !down && p.actionDuration - p.actionTimer <= 0.15) p.punchQueue = true;
    p.actionTimer += dt * (p.shock > 0 ? 0.7 : 1);

    if (p.charId === 'steal' && !p.attackHitDone && p.actionTimer >= 0.04 && p.actionTimer <= 0.21) {
      const dx = opponent.x - p.x;
      const hitBox = opponent.respawnTimer <= 0 && Math.abs(dx) <= SPIN_RANGE && Math.abs(opponent.y - p.y) <= 2.1;
      if (
        slashInReach(
          p,
          opponent,
          hitBox,
          SPIN_RANGE,
          !p.slashFx || p.slashFx.start < state.globalTime - p.actionTimer
        )
      ) {
        p.attackHitDone = true;
        if (
          resolveValidHit(p, opponent, p.straightKnock, Math.sign(dx) || p.facing, {
            ritualStrike: true,
            basic: true,
            hopHeight: STRAIGHT_HOP_HEIGHT,
            percentGain: 20,
          }) &&
          opponent.action === 'knockback'
        ) {
          p.spinHits = ((p.spinHits || 0) + 1) % 3;
          if (!p.spinHits) {
            damageFloor(opponent.x, opponent.y, 1);
            if (p.skillCooldown > 0) {
              p.skillCooldown = Math.max(0, p.skillCooldown - 2);
              addCallout(p, '夺技 CD -2s', '#bcffdf', 0.5);
            }
          }
        }
      }
    }

    if (p.charId !== 'steal' && !p.attackHitDone && p.actionTimer >= (p.charId === 'bellows' ? 0.1 : 0.055)) {
      const reach = lightRange(p.charId);
      rememberSwing(p, reach, -HITBOX_DY, HITBOX_DY, p.straightKnock);
      p.attackHitDone = true;
      const dx = Math.abs(opponent.x - p.x);
      const dy = Math.abs(opponent.y - p.y);
      const inFront = (opponent.x - p.x) * p.facing >= REAR_TOLERANCE;
      const hitBox = opponent.respawnTimer <= 0 && inFront && dx <= reach && dy <= HITBOX_DY;
      if (slashInReach(p, opponent, hitBox, reach)) {
        resolveValidHit(p, opponent, p.straightKnock, p.facing, {
          ritualStrike: true,
          basic: true,
          hopHeight: STRAIGHT_HOP_HEIGHT,
        });
      }
    }

    if (p.actionTimer >= p.actionDuration) {
      p.action = grounded(p) ? (direction ? 'walk' : 'idle') : 'jump';
      if (direction) p.facing = direction;
      p.actionTimer = 0;
      if (p.punchQueue && grounded(p)) {
        lightAttack(p, opponent);
      }
      p.punchQueue = false;
    }
    return;
  }

  if (p.action === 'grab') {
    p.actionTimer += dt;
    if (p.actionTimer >= p.actionDuration) {
      p.action = 'idle';
      p.actionTimer = 0;
    }
    return;
  }

  if (p.action === 'upKick') {
    p.actionTimer += dt * (p.shock > 0 ? 0.7 : 1);
    if (!p.attackHitDone && p.actionTimer >= UP_KICK_WINDUP) {
      const uRange = p.charId === 'gust' ? UP_KICK_RANGE + 0.65 : UP_KICK_RANGE;
      const uHeight = p.charId === 'gust' ? 2.75 : 2.25;
      const uKnock = p.charId === 'gust' ? UP_KICK_KNOCK + 0.4 : UP_KICK_KNOCK;
      rememberSwing(p, uRange, -1.7, uHeight, uKnock);
      p.attackHitDone = true;
      const dx = Math.abs(opponent.x - p.x);
      const dy = opponent.y - p.y;
      const inFront = (opponent.x - p.x) * p.facing >= REAR_TOLERANCE;
      const hitBox = opponent.respawnTimer <= 0 && inFront && dx <= uRange && dy >= -1.5 && dy <= uHeight;
      if (slashInReach(p, opponent, hitBox, uRange)) {
        resolveValidHit(p, opponent, uKnock, p.facing, {
          ritualStrike: true,
          liftY: p.charId === 'gust' ? 11.5 : 9.5,
          percentGain: 20,
        });
      }
    }
    if (p.actionTimer >= p.actionDuration) {
      p.action = !grounded(p) ? 'jump' : 'idle';
      p.actionTimer = 0;
    }
    return;
  }

  if (p.action === 'slam') {
    p.vy = 0;
    p.actionTimer += dt;
    if (p.actionTimer < SLAM_WINDUP) {
      const t = p.actionTimer / SLAM_WINDUP;
      p.y = p.slamFloor + Math.sin(t * Math.PI) * 0.65;
    } else if (!p.attackHitDone) {
      p.y = p.slamFloor;
      p.vy = 0;
      damageFloor(p.x + p.facing * 0.8, p.y, 1);
      rememberSwing(p, SLAM_RANGE, -1.5, 1.65, SLAM_KNOCK);
      p.attackHitDone = true;
      const dx = Math.abs(opponent.x - p.x);
      const dy = Math.abs(opponent.y - p.y);
      const inFront = (opponent.x - p.x) * p.facing >= REAR_TOLERANCE;
      const hitBox = opponent.respawnTimer <= 0 && inFront && dx <= SLAM_RANGE && dy <= 1.65;
      if (slashInReach(p, opponent, hitBox, SLAM_RANGE)) {
        resolveValidHit(p, opponent, SLAM_KNOCK, p.facing, {
          ritualStrike: true,
          liftY: 7.5,
          percentGain: 22,
        });
      }
    }
    if (p.actionTimer >= p.actionDuration) {
      p.y = p.slamFloor;
      p.vy = 0;
      p.action = 'idle';
      p.actionTimer = 0;
    }
    return;
  }

  if (p.action === 'release') {
    p.actionTimer += dt;
    if (!grounded(p)) stepGravity(p, phys.g, dt);
    if (p.actionTimer >= p.actionDuration) {
      p.action = grounded(p) ? 'idle' : 'jump';
      p.actionTimer = 0;
    }
    return;
  }

  // 7. 自由态招式与移动输入响应
  if (atkJust && !grounded(p)) {
    p.respawnShield = false;
    if (direction) p.facing = direction;
    autoAimFacing(p, opponent);
    p.attackPressed = false;
    p.attackHoldTime = 0;
    if (p.kiteWindTimer > 0 && down) {
      beginKiteSlam(p);
    } else {
      p.action = 'airKick';
      p.actionTimer = 0;
      p.actionDuration = AIR_KICK_DURATION;
      p.attackHitDone = false;
      p.kickAngle = Math.max(-0.45, Math.min(0.85, (opponent.y - p.y) * 0.52));
      queueSmgBurst(p);
      if (p.rocketShots > 0) fireRocket(p, opponent);
      sfx.throwWhoosh();
    }
    return;
  }

  if (atkJust && up && grounded(p)) {
    beginUpKick(p, opponent);
    return;
  }
  if (atkJust && down && grounded(p) && keys.has(k.down) && !downJust) {
    beginSlam(p, opponent);
    return;
  }

  if (!atkJust && !skillJust) {
    tryDropOrFastFall(p, downJust, down);
  }

  if (upJust && !p.truck) {
    performJump(p, direction, phys);
  }

  if (!grounded(p)) {
    airStep(p, direction, phys, dt);
    return;
  }

  if (p.charId === 'penguin') {
    if (atkJust) {
      p.respawnShield = false;
      p.attackPressed = true;
      p.attackHoldTime = 0;
    }
    if (p.attackPressed && atkDown) {
      p.attackHoldTime += dt;
      if (p.attackHoldTime >= 0.16) {
        queueSmgBurst(p);
        p.action = 'penguinSing';
        p.singTick = 0;
        p.actionTimer = 0;
        return;
      }
    } else if (p.attackPressed && !atkDown) {
      p.attackPressed = false;
      p.attackHoldTime = 0;
      groundStep(p, opponent, direction, dt, 1);
      lightAttack(p, opponent);
      return;
    }
  } else if (atkJust) {
    groundStep(p, opponent, direction, dt, 1);
    lightAttack(p, opponent);
    return;
  }

  groundStep(p, opponent, direction, dt, 1);
}
