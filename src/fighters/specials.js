// ===== 艾克·dio (echo) / 带土 (baitu) / 飞段 (ritual) / 擎天柱 (prime) / 塞拉斯 (steal) 专属模块 =====
import {
  CELL,
  COLORS,
  HIT_PERCENT,
  ECHO_REWIND_SEC,
  ECHO_SKILL_CD,
  ECHO_BLAST_RANGE,
  ECHO_BLAST_KNOCK,
  BAITU_PHASE_DURATION,
  BAITU_CD,
  PHASE_PERFECT,
  ABSORB_SPEED,
  ABSORB_LIMIT,
  EMERGE_DURATION,
  TOSS_GRAVITY,
  TOSS_DRIFT,
  TOSS_STEER,
  RITUAL_DURATION,
  RITUAL_CD,
  RITUAL_BEAT,
  RITUAL_CONTACT,
  PRIME_JET_MAX,
  RAM_SPEED,
  TRUCK_LENGTH,
  KITE_SKILL_DURATION,
  KITE_SKILL_CD,
} from '../config/constants.js';
import { ROSTER, skillTitle } from '../config/roster.js';
import {
  state,
  keys,
  justPressed,
  currentStage,
  hitGain,
  canSteal,
  finishCopy,
  setPhaseCooldown,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
} from '../core/state.js';
import { sfx, skillCue, playTone, playNoise } from '../core/audio.js';
import { grounded, damageFloor } from '../core/stage.js';
import {
  autoAimFacing,
  skillArmor,
  counterPhase,
  ritualMode,
  linked,
  resolveValidHit,
} from '../core/combat.js';
import {
  getActiveMoveSpeed,
  getActiveJumpPhysics,
  getAtkSpeedMult,
  stepGravity,
  performJump,
} from '../core/physics.js';

function clampSafeX(x) {
  const st = currentStage();
  return Math.max(st.blastLeft + 3, Math.min(st.blastRight - 3, x));
}

// ==================== 艾克·dio (echo) ====================
export function getEchoGhostSnapshot(p) {
  if (!p.history.length) return { x: p.x, y: p.y, knockbackPercent: p.knockbackPercent };
  const targetTime = state.globalTime - ECHO_REWIND_SEC;
  let chosen = p.history[0];
  for (let i = p.history.length - 1; i >= 0; i--) {
    if (p.history[i].t <= targetTime) {
      chosen = p.history[i];
      break;
    }
  }
  return chosen;
}

export function rememberSwing(p, range, low, high, power) {
  if (p.charId !== 'echo') return;
  p.replay.push({
    due: state.globalTime + ECHO_REWIND_SEC,
    x: p.x,
    y: p.y,
    dir: p.facing,
    range,
    low,
    high,
    power,
  });
}

export function updateEcho(p, q) {
  if (p.charId !== 'echo' && p.charId !== 'steal') return;
  if (p.respawnTimer > 0) return;
  const now = state.globalTime;
  const { x, y, knockbackPercent, facing, walkPhase, kickAngle, actionTimer, actionDuration, tossDir } = p;
  const action = p.action === 'pinned' && state.timeStop ? state.timeStop.pose : p.action;
  p.history.push({
    t: now,
    x,
    y,
    knockbackPercent,
    facing,
    walkPhase,
    kickAngle,
    actionTimer,
    actionDuration,
    tossDir,
    action,
  });
  while (p.history.length > 1 && p.history[1].t <= now - ECHO_REWIND_SEC) p.history.shift();
  while (p.replay.length && p.replay[0].due <= now) {
    const a = p.replay.shift();
    const dx = (q.x - a.x) * a.dir;
    const dy = q.y - a.y;
    addBlastRing({
      x: gridToScreenX(a.x + a.dir * a.range * 0.68),
      y: gridToScreenY(a.y) - 46,
      radius: 12,
      maxRadius: 40,
      duration: 0.18,
      color: '#c4adff',
    });
    if (q.respawnTimer <= 0 && dx >= -0.6 && dx <= a.range && dy >= a.low && dy <= a.high) {
      resolveValidHit(p, q, a.power * 0.72, a.dir, { hopHeight: 0.26, percentGain: 12 });
    }
  }
}

export function activateEchoSkill(p, opponent) {
  const snap = getEchoGhostSnapshot(p);
  p.dropImpact = false;
  p.emergeTimer = 0;
  p.angelPadTimer = 0;
  p.x = clampSafeX(snap.x);
  p.y = Math.max(currentStage().blastBottom + 5, snap.y);
  damageFloor(p.x, p.y, 2);
  p.vy = 0;
  p.airVx = 0;
  p.kbVx = 0;
  p.hitstunTimer = 0;
  p.jumpsLeft = p.maxJumps;
  p.action = grounded(p) ? 'idle' : 'jump';
  p.actionTimer = 0;
  p.knockbackPercent = Math.min(
    p.knockbackPercent,
    Math.max(p.knockbackPercent - 2 * HIT_PERCENT, snap.knockbackPercent)
  );
  p.hitProtection = false;
  p.invulnTimer = 0.45;
  p.skillCooldown = ECHO_SKILL_CD;

  addBlastRing({
    x: gridToScreenX(p.x),
    y: gridToScreenY(p.y) - 42,
    radius: 18,
    maxRadius: ECHO_BLAST_RANGE * CELL,
    duration: 0.36,
    color: COLORS.echo,
  });
  sfx.skillEcho();
  addCallout(p, '时空断裂！回到3秒前', COLORS.echo, 1.0);

  if (opponent.respawnTimer <= 0) {
    const dx = Math.abs(opponent.x - p.x);
    const dy = Math.abs(opponent.y - p.y);
    if (dx <= ECHO_BLAST_RANGE && dy <= 2.3) {
      const dir = opponent.x >= p.x ? 1 : -1;
      resolveValidHit(p, opponent, ECHO_BLAST_KNOCK, dir, {
        liftY: 7.5,
        percentGain: 26,
      });
    }
  }
  return true;
}

// ==================== 带土 (baitu) ====================
function phaseHit(p, target, label) {
  if (p.phaseReward !== PHASE_PERFECT) return;
  const gain = hitGain(HIT_PERCENT);
  target.knockbackPercent += gain;
  state.validHits++;
  addCallout(target, `${label} +${gain}%`, '#ffac82', 0.45);
}

export function activateBaituSkill(p) {
  p.baituBuffTimer = p.absorbLeft = 0;
  p.baituPhaseTimer = BAITU_PHASE_DURATION;
  setPhaseCooldown(p, BAITU_CD);
  sfx.skillBaitu();
  return true;
}

export function tryKamuiGrab(p, opponent) {
  if (p.baituBuffTimer <= 0 || p.absorbLeft <= 0 || opponent.respawnTimer > 0) return false;
  autoAimFacing(p, opponent, p.phaseReward.reach);
  const dx = (opponent.x - p.x) * p.facing;
  if (
    skillArmor(opponent) ||
    dx < -0.65 ||
    dx > p.phaseReward.reach ||
    Math.abs(opponent.y - p.y) > 1.65 ||
    opponent.invulnTimer > 0 ||
    state.phase !== 'playing'
  ) {
    return false;
  }
  p.action = 'grab';
  p.actionTimer = 0;
  p.actionDuration = 0.26;
  sfx.grab();
  if (counterPhase(opponent)) return true;
  if (opponent.baituBuffTimer > 0) {
    addCallout(opponent, '霸体 · 防抓', COLORS.baitu, 0.65);
    sfx.block();
    return true;
  }
  p.action = 'carry';
  p.absorbTimer = Math.min(ABSORB_LIMIT, p.absorbLeft);
  phaseHit(p, opponent, '神威吸入');
  opponent.action = 'held';
  opponent.actionTimer = 0;
  opponent.emergeTimer = 0;
  opponent.attackPressed = false;
  opponent.kbVx = opponent.hitstunTimer = opponent.vy = 0;
  addCallout(p, '左右移动 · 再按攻击下砸', '#fff', 0.85);
  return true;
}

export function updateCarry(p, opponent, direction, upJust, atkJust, dt) {
  const used = Math.min(dt, p.absorbTimer, p.absorbLeft);
  const carryPhysics = getActiveJumpPhysics(p);
  if (upJust) performJump(p, direction, carryPhysics);
  p.action = 'carry';
  p.absorbTimer = Math.max(0, p.absorbTimer - used);
  p.absorbLeft = Math.max(0, p.absorbLeft - used);
  if (p.absorbLeft < 0.001) p.absorbLeft = 0;
  p.actionTimer += used;
  if (direction) p.facing = direction;
  p.x = clampSafeX(p.x + direction * ABSORB_SPEED * used);
  if (!grounded(p)) stepGravity(p, carryPhysics.g, used);
  p.walkPhase += Math.abs(direction) * ABSORB_SPEED * used;

  const pull = 1 - Math.exp(-18 * used);
  opponent.x += (p.x + p.facing * 0.34 - opponent.x) * pull;
  opponent.y += (p.y + 1.85 - opponent.y) * pull;

  if (p.absorbTimer <= 0 || !p.absorbLeft || (atkJust && p.actionTimer >= 0.16)) {
    if (p.phaseReward === PHASE_PERFECT) p.absorbLeft = 0;
    phaseHit(p, opponent, '神威下砸');
    opponent.action = 'loft';
    opponent.tossDir = p.facing;
    opponent.actionTimer = 0;
    opponent.x = p.x + p.facing * 0.82;
    opponent.y = p.y + 1.85;
    opponent.vy = -10.5;
    opponent.jumpsLeft = Math.max(1, opponent.jumpsLeft);
    opponent.emergeTimer = EMERGE_DURATION;
    opponent.dropImpact = true;
    opponent.invulnTimer = 0.36;
    p.action = 'release';
    p.actionTimer = 0;
    p.actionDuration = 0.26;
    playTone('triangle', 170, 880, 0.32, 0.085);
    sfx.throwWhoosh();
  }
}

export function updateLoft(p, direction, upJust, dt) {
  p.actionTimer += dt;
  const steering = p.emergeTimer > 0 ? 0 : direction;
  const vx = p.tossDir * TOSS_DRIFT + steering * TOSS_STEER;
  p.x += vx * dt;
  if (stepGravity(p, TOSS_GRAVITY, dt)) {
    p.action = 'idle';
    p.actionTimer = 0;
    p.jumpLandTimer = 0.14;
  } else if (p.actionTimer >= 0.32 && upJust) {
    // 被抛出 0.32s 后允许用二段跳自救回台
    performJump(p, direction, getActiveJumpPhysics(p));
  }
}

// ==================== 飞段 (ritual) ====================
export function slashInReach(p, q, normal, range, first = true) {
  const locked = linked(p, q);
  if ((p.charId === 'ritual' || locked) && (first || (locked && !p.slashFx))) {
    const target = locked || normal;
    const tilt =
      p.action === 'upKick'
        ? -1.12
        : p.action === 'slam'
          ? 1.15
          : p.action === 'airKick'
            ? 0.75
            : p.cross
              ? -0.52
              : 0.42;
    p.slashFx = {
      start: state.globalTime,
      x: target ? q.x : p.x + p.facing * range * 0.55,
      y: target ? q.y : p.y,
      angle: tilt * p.facing,
      heavy: false,
      locked,
    };
    playNoise(0.075, 0.07, 2100);
  }
  return normal || locked;
}

export function activateRitualSkill(p, opponent) {
  if (!['idle', 'walk', 'jump', 'punch'].includes(p.action)) return false;
  if (p.ritualMark !== opponent.id) {
    addCallout(p, '先用镰刀命中对手挂印！', '#ffe1a4', 0.6);
    return false;
  }
  p.action = grounded(p) ? 'idle' : 'jump';
  p.actionTimer = 0;
  p.punchQueue = false;
  p.ritualX = p.x;
  p.ritualY = p.y;
  p.ritualLeft = RITUAL_DURATION;
  p.skillCooldown = RITUAL_CD;
  playTone('sine', 210, 44, 0.85, 0.16);
  playNoise(0.65, 0.08, 320);
  addCallout(p, '邪神咒术仪式！！', '#ffe2d8', 1.0);
  return true;
}

export function updateRitualBeat(p, opponent, direction, dt) {
  const sp = getAtkSpeedMult(p);
  if (p.action !== 'ritualBeat') {
    p.action = 'ritualBeat';
    p.actionTimer = 0;
    p.actionDuration = RITUAL_BEAT / sp;
    p.attackHitDone = false;
    p.attackPressed = false;
  }
  p.actionTimer += dt * sp;
  if (direction) p.facing = direction;
  p.x += direction * getActiveMoveSpeed(p) * dt * 0.55;
  if (!grounded(p)) stepGravity(p, getActiveJumpPhysics(p).g, dt);

  if (!ritualMode(p)) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
    return;
  }
  if (!p.attackHitDone && p.actionTimer >= RITUAL_CONTACT) {
    p.attackHitDone = true;
    playTone('triangle', 230, 62, 0.105, 0.075);
    if (linked(p, opponent)) {
      const dir = Math.sign(opponent.x - p.ritualX) || Math.sign(opponent.x - p.x) || p.facing;
      if (resolveValidHit(p, opponent, 0.85, dir, { transfer: true })) {
        p.slashFx = { start: state.globalTime, x: opponent.x, y: opponent.y, angle: 0.46 * dir, locked: true };
      }
    } else {
      addCallout(p, '目标已逃出阵外', '#ffe1a4', 0.35);
    }
  }
  if (!p.ritualLeft || p.actionTimer >= RITUAL_BEAT) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
  }
}

// ==================== 擎天柱 (prime) ====================
export function activatePrimeSkill(p) {
  if (!['walk', 'idle', 'jump'].includes(p.action)) return false;
  p.truck = !p.truck;
  p.morph = p.skillCooldown = 0.55;
  p.drive = p.footSpeed = p.iceSpeed = 0;
  p.attackPressed = p.punchQueue = false;
  p.attackHoldTime = 0;
  for (const d of [0, 0.14, 0.33, 0.5]) {
    playNoise(0.074, 0.18, 3600, d);
    playTone('square', d === 0.5 ? 160 : 410, 67, 0.072, 0.053, d);
    playTone('triangle', 110, 32, 0.13, 0.19, d + 0.025);
  }
  playTone('sawtooth', p.truck ? 65 : 310, p.truck ? 310 : 65, 0.48, 0.045);
  if (p.truck) {
    p.rally = 1.18;
    return true;
  }
  p.rally = 0;
  if (p.borrowed) {
    finishCopy(p, 7.5);
    return true;
  }
  return true;
}

export function updateTruckJetpack(p, upHeld, dt) {
  if (grounded(p)) {
    p.jetFuel = Math.min(PRIME_JET_MAX, (p.jetFuel ?? PRIME_JET_MAX) + dt * 2.4);
  }
  if (
    p.truck &&
    !p.morph &&
    upHeld &&
    (p.jetFuel || 0) > 0 &&
    !['knockback', 'pinned', 'held', 'pulled', 'boneCaught', 'suspended'].includes(p.action) &&
    p.penguinTimer <= 0 &&
    p.penguinStun <= 0
  ) {
    p.jetting = true;
    p.angelPadTimer = 0;
    p.fastFalling = false;
    p.jetFuel = Math.max(0, p.jetFuel - dt);
    if (grounded(p)) {
      p.y += 0.025;
      p.vy = 6.4;
      p.action = 'jump';
    } else {
      p.vy = Math.min(10.2, Math.max(p.vy + 56 * dt, 3.8));
    }
    p.jetSound = (p.jetSound || 0) - dt;
    if (p.jetSound <= 0) {
      p.jetSound = 0.09;
      playNoise(0.08, 0.05, 520);
      playTone('sawtooth', 95, 145, 0.08, 0.035);
    }
  } else {
    p.jetting = false;
  }
}

export function checkTruckRam(p, origins, dt) {
  if (!p.truck || p.morph || p.ramLock || p.respawnTimer > 0) return;
  const speed = Math.max(Math.abs(p.footSpeed), Math.abs(p.x - origins[p.id]) / Math.max(dt, 0.0001));
  if (speed < RAM_SPEED) return;
  const q = state.players[1 - p.id];
  if (q.respawnTimer > 0) return;
  const dx = (q.x - p.x) * p.facing;
  if (
    !keys.has(p.facing > 0 ? p.keys.right : p.keys.left) ||
    dx < -0.3 ||
    dx > TRUCK_LENGTH / 2 + 0.65 ||
    q.y - p.y > 2.1 ||
    p.y - q.y > 1.8
  ) {
    return;
  }
  p.ramLock = 0.12;
  if (resolveValidHit(p, q, 2.1 + 1.8 * p.drive, p.facing, { ramPower: p.drive, percentGain: 26 })) {
    p.ramLock = 0.85;
    p.drive = 0;
    state.hitFreeze = 0.08;
    state.shakeTimer = 0.22;
    state.shakeAmp = 11;
    sfx.heavy();
    playNoise(0.18, 0.21, 2300);
    addBlastRing({
      x: gridToScreenX(q.x),
      y: gridToScreenY(p.y) - 42,
      radius: 8,
      maxRadius: 138,
      duration: 0.33,
      color: '#ffe29c',
      ram: p.facing,
    });
  }
}

// ==================== 塞拉斯 (steal) & 借风 ====================
export function takeSkill(p, target) {
  if (!canSteal(target)) {
    addCallout(p, '暂时无法夺技', COLORS.uiLight, 0.6);
    return false;
  }
  if (target.charId === 'steal') {
    if (target.borrowed) return false;
    const pool = ROSTER.filter(c => c.id !== 'steal');
    p.borrowed = target.borrowed = pool[Math.floor(Math.random() * pool.length)].id;
    justPressed.delete(target.keys.skill);
    addCallout(target, '同步 · ' + skillTitle(target.borrowed), COLORS.uiLight);
  } else {
    p.borrowed = target.charId;
    if (target.charId === 'storm') p.flame = target.flame;
  }
  p.attackPressed = false;
  p.attackHoldTime = 0;
  skillCue('steal');
  p.stealTrail = { from: target.x, height: target.y, until: state.globalTime + 0.36 };
  playTone('triangle', 250, 1200, 0.25);
  addCallout(p, '夺取 · ' + skillTitle(p.borrowed), '#c6ffdf');
  return true;
}

export function activateKiteSkill(p) {
  p.kiteWindTimer = KITE_SKILL_DURATION;
  p.skillCooldown = KITE_SKILL_CD;
  p.jumpsLeft = p.maxJumps;
  sfx.skillKite();
  addCallout(p, '借风(7s)', COLORS.kite, 1.0);
  return true;
}
