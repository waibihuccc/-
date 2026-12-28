// ===== 战斗判定中心、智能自动瞄准、抛物线击飞、超级疯狗终结判定与 5 大神装弹道解算 =====
import {
  CELL,
  COLORS,
  HIT_PERCENT,
  INVULN_DURATION,
  BASE_KNOCKBACK_LIMIT,
  KB_LAUNCH_ANGLE,
  KB_HITSTUN_BASE,
  KB_HITSTUN_SCALE,
  KB_HITSTUN_MAX,
  AUTO_AIM_RANGE,
  AUTO_AIM_DY,
  SMG_BURST_COUNT,
  BAITU_PHASE_DURATION,
  BAITU_PERFECT_WINDOW,
  BAITU_PERFECT_CD_REDUCE,
  BAITU_ROOTS_PERCENT,
  PHASE_NORMAL,
  PHASE_PERFECT,
  PHASE_DASH_TIME,
  ECHO_PASSIVE_HITS,
  ECHO_PASSIVE_BONUS,
  ECHO_HASTE_DURATION,
  STOP_DURATION,
  STOP_HIT_COST,
  RITUAL_RADIUS,
  RITUAL_KO,
  RITUAL_TRANSFER_PCT,
  DRUM_THRESHOLD,
  FINISH_THRESHOLD,
  GIANT_IMPACT,
  WAVE_POWER,
  WAVE_MAX,
  KO_OUTRO_DURATION,
  RESPAWN_DELAY,
  calcJumpPhysics,
} from '../config/constants.js';
import {
  state,
  justPressed,
  currentStage,
  isBerserk,
  isMadDog,
  hitGain,
  skillOf,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
  spawnSmoke,
  spawnKOBlast,
} from './state.js';
import { sfx, skillCue, playTone } from './audio.js';
import { surfaceBelow, damageFloor, breakTile, grounded } from './stage.js';

// ===== 近身智能自动转向 (Proximity Auto-Aim) =====
export function autoAimFacing(p, opponent, maxRange = AUTO_AIM_RANGE, maxDy = AUTO_AIM_DY) {
  if (!opponent || opponent.respawnTimer > 0) return;
  const dx = opponent.x - p.x;
  const dy = Math.abs(opponent.y - p.y);
  if (Math.abs(dx) <= maxRange && dy <= maxDy && Math.abs(dx) > 0.03) {
    p.facing = dx > 0 ? 1 : -1;
  }
}

export const perfectShield = p => p.baituBuffTimer > 0 && p.phaseReward === PHASE_PERFECT;
export const isPerfectWindow = p => p.baituPhaseTimer >= BAITU_PHASE_DURATION - BAITU_PERFECT_WINDOW;

export const ritualLocks = (p, q) =>
  p.ritualLeft > 0 && q.respawnTimer <= 0 && Math.hypot(q.x - p.ritualX, q.y - p.ritualY) <= RITUAL_RADIUS;
export const ritualMode = p => ritualLocks(p, p);
export const linked = (p, q) => p.ritualMark === q.id && ritualMode(p) && ritualLocks(p, q);

export const combinedKnockback = (p, q) => p.knockbackPercent + q.knockbackPercent;
export const drumReady = (p, q) =>
  p.awake || p.knockbackPercent >= 60 || combinedKnockback(p, q) >= DRUM_THRESHOLD;
export const giantReady = (p, q) =>
  p.awake && (q.knockbackPercent >= 170 || combinedKnockback(p, q) >= FINISH_THRESHOLD);

export function giantHint(p, q) {
  if (giantReady(p, q)) return '★ 猿神枪就绪！';
  return `落星枪 · 猿神需敌170% (当前${Math.floor(q.knockbackPercent)}%)`;
}

export function wavePower(p, gritOverride) {
  const g = (gritOverride ?? p.grit ?? 0) / 100;
  return WAVE_POWER + (WAVE_MAX - WAVE_POWER) * g;
}

// 巨型激光炮开射期间 ('laserBeam') 同样拥有全程霸体，不可被击飞打断！
export function skillArmor(p) {
  return (
    [
      'laserBeam',
      'goldGuard',
      'goldDrop',
      'boneLift',
      'boneCaught',
      'drum',
      'starDive',
      'flurry',
      'suspended',
    ].includes(p.action) ||
    (p.action === 'windPunch' && !p.attackHitDone) ||
    (p.action === 'inflate' && p.actionTimer < GIANT_IMPACT)
  );
}

export function goldBurst(x, y, color, maxRadius) {
  addBlastRing({
    x: gridToScreenX(x),
    y: gridToScreenY(y) - 46,
    radius: 6,
    maxRadius,
    duration: 0.24,
    color,
  });
}

export function gainGrit(p, factor = 1) {
  if (p.charId !== 'counter') return;
  const mult = 1 + p.knockbackPercent / 72;
  const add = 26 * Math.max(0.4, Math.min(1.75, factor)) * mult;
  const before = p.grit || 0;
  p.grit = Math.min(100, before + add);
  p.gritHold = 2.6;
  if (p.action === 'windPunch') p.lockedGrit = Math.max(p.lockedGrit || 0, p.grit);
  if (before < 100 && p.grit >= 100) {
    addCallout(p, '豪意已满！！', '#ffd84d', 0.82);
    playTone('triangle', 520, 1180, 0.16, 0.09);
  }
}

export function reflectRitual(attacker, defender, amount = HIT_PERCENT) {
  if (!attacker || !linked(defender, attacker) || perfectShield(attacker)) return;
  const gain = hitGain(amount);
  attacker.knockbackPercent += gain;
  gainGrit(attacker, amount / HIT_PERCENT);
  addCallout(attacker, `反噬 +${gain}%`, '#ffe0d5', 0.6);
}

// ===== 3 命制破界扣命 & 超级疯狗模式决胜自动衔接终结特写动画 =====
export function triggerStockKO(victim, exitSide = 'bottom') {
  if (victim.respawnTimer > 0 || state.phase !== 'playing' || state.koOutroTimer > 0) return;

  if (state.training) {
    victim.x = victim.id === 0 ? -4 : 4;
    victim.y = 0;
    victim.vy = 0;
    victim.airVx = 0;
    victim.kbVx = 0;
    victim.kbRemaining = 0;
    victim.hitstunTimer = 0;
    victim.action = 'idle';
    victim.actionTimer = 0;
    victim.jumpsLeft = victim.maxJumps;
    addCallout(victim, '训练场安全回台', '#7ef2dc', 0.65);
    return;
  }

  if (state.timeStop && (state.timeStop.target === victim || state.timeStop.caster === victim)) {
    const t = state.timeStop.target;
    if (t && t.action === 'pinned') t.action = 'jump';
    state.timeStop = null;
  }

  spawnKOBlast(victim, exitSide);
  sfx.koBlast();
  state.shakeAmp = 18;
  state.shakeTimer = 0.36;
  state.hitFreeze = 0.085;

  // 超级疯狗模式下：把敌人打飞出界即刻绝杀清空余命并播放胜者专属终结动画！
  if (isMadDog()) {
    victim.lives = 0;
  } else {
    victim.lives = Math.max(0, victim.lives - 1);
  }
  victim.lifeLostFlash = 0.95;

  const survivor = state.players[1 - victim.id];
  if (victim.lives <= 0) {
    victim.respawnTimer = 99;
    state.roundWinner = survivor.lives > 0 ? survivor.id : null;
    state.matchWinner = state.roundWinner;
    if (isMadDog() && state.roundWinner !== null) {
      // 疯狗模式决胜！破界光柱闪烁后直接无缝切入胜者专属终结演出！
      state.madDogWin = true;
      state.koOutroTimer = 0.56;
    } else {
      state.madDogWin = false;
      state.koOutroTimer = KO_OUTRO_DURATION;
    }
  } else {
    victim.respawnTimer = RESPAWN_DELAY;
  }
}

export function summonRoots(target) {
  if (perfectShield(target) || target.respawnTimer > 0) return;
  const base = surfaceBelow(target.x, target.y) ?? 0;
  const height = 5.4;
  target.roots = { x: target.x, y: base, top: target.y + height, start: state.globalTime };
  const addPct = hitGain(BAITU_ROOTS_PERCENT);
  target.knockbackPercent += addPct;
  target.vulnerableUntil = state.globalTime + 5;
  applyImpact(target, 2.8, Math.sign(target.x) || 1, 0, 14, true, {
    preHitPct: target.knockbackPercent - addPct,
  });
  target.invulnTimer = 0.32;
  target.hitProtection = true;
  state.shakeTimer = 0.25;
  state.shakeAmp = 9;
  state.hitFreeze = 0.07;
  sfx.crack();
  addCallout(target, `树刺 +${addPct}% · 易伤`, '#ffe1b3', 1.0);
}

export function counterPhase(p) {
  if (p.action === 'goldRush') {
    p.action = 'goldGuard';
    p.actionTimer = 0;
    p.goldChoice = justPressed.has(p.keys.skill);
    p.invulnTimer = 0.34;
    p.bladePress = null;
    state.hitFreeze = 0.055;
    playTone('triangle', 1900, 750, 0.19, 0.14);
    sfx.block();
    goldBurst(p.x, p.y, '#fff1a3', 80);
    addCallout(p, '防反 · 技能盖帽！', '#ffdf55', 0.45);
    return true;
  }
  if (p.baituPhaseTimer <= 0 || p.invulnTimer > 0) return false;
  const perfect = isPerfectWindow(p);
  p.phaseReward = perfect ? PHASE_PERFECT : PHASE_NORMAL;
  p.baituPhaseTimer = 0;
  p.baituBuffTimer = p.phaseReward.armor;
  p.absorbLeft = p.phaseReward.hold;
  if (perfect) {
    p.dashLeft = PHASE_DASH_TIME;
    p.invulnTimer = p.baituBuffTimer;
    p.hitProtection = false;
  }
  state.hitFreeze = 0.055;
  if (perfect && p.charId === 'baitu' && ++p.perfectCount === 3) {
    p.perfectCount = 0;
    p.summonPending = true;
  }
  if (perfect) {
    p.skillCooldown = Math.max(0, p.skillCooldown - BAITU_PERFECT_CD_REDUCE);
    p.eyeStart = state.globalTime;
    state.shakeAmp = Math.max(state.shakeTimer > 0 ? state.shakeAmp : 0, 7);
    state.shakeTimer = Math.max(state.shakeTimer, 0.14);
    sfx.perfectPhase();
    skillCue('phase');
    addCallout(p, `完美虚化 · CD -${BAITU_PERFECT_CD_REDUCE}s`, '#ff6454', 0.95);
  } else {
    sfx.skillBaitu();
    addCallout(p, '普通虚化 · 可吸入', '#fff', 0.85);
  }
  return true;
}

// ===== 炮弹出膛冲量 + 抛物线仰角击飞物理赋初速（融合暴走/疯狗倍率、血月失重与冰雪暴风雪） =====
export function applyImpact(defender, effPower, dir, hopHeight = 0, liftY = 0, strong = false, options = {}) {
  defender.ramFlight = false;
  defender.kbShatter = null;
  defender.ritualPush = !!options.transfer;

  const hasWindShield = defender.windCharge >= 10 && !options.ignoreDefense && !options.smgHit;
  if (hasWindShield) {
    effPower *= 0.45;
    defender.windCharge = 0;
    addCallout(defender, '风盾卸力！', '#acffff', 0.5);
    sfx.block();
  }

  defender.attackPressed = false;
  defender.attackHoldTime = 0;
  defender.angelPadTimer = 0;
  defender.action = 'knockback';
  defender.actionTimer = 0;
  defender.kbDir = dir || 1;
  defender.blastJump = false;
  defender.windFlight = 0;
  defender.fastFalling = false;

  const pct = Math.max(0, options.preHitPct ?? defender.knockbackPercent);
  const pctRatio = pct / 100;
  const phaseMult = isMadDog() ? 1.52 : isBerserk() ? 1.26 : 1.0;

  const phys = calcJumpPhysics(defender.baseJumpHeight, defender.baseJumpDuration);
  const gravMult = state.eclipseActive ? 0.62 : 0.92;
  defender.kbGravity = phys.g * gravMult;

  if (options.smgHit) {
    // 冲锋枪高频连射压制：短促连续水平推击，哒哒哒一路把对手扫向台边悬崖！
    defender.kbVx = ((dir || 1) * (16.5 + pctRatio * 14.5) + state.blizzardDir * 5) * phaseMult;
    defender.vy = Math.max(defender.vy, 3.8 + pctRatio * 1.4);
    defender.hitstunTimer = 0.12;
    defender.hitShake = 0.045;
    defender.squash = 0.18;
    defender.jumpsLeft = Math.max(1, defender.jumpsLeft);
    defender.launchAxis = null;
    defender.hitProtection = true;
    defender.invulnTimer = 0.025;
    spawnSmoke(defender.x, defender.y, 2, {
      offsetY: -44,
      size: 7,
      speed: 55,
      duration: 0.22,
      color: '#fff4c8',
    });
    return;
  }

  if (options.transfer) {
    defender.kbVx = (dir || 1) * (15 + pctRatio * 13);
    defender.vy = Math.max(defender.vy, 6.2);
    defender.hitstunTimer = 0.14;
    defender.hitShake = 0.05;
  } else {
    const scale = 1 + pctRatio * 1.35 + pctRatio * pctRatio * 0.34;
    const powerTerm = 0.55 + 0.52 * effPower;
    const launchSpeed = 16.5 * powerTerm * scale * phaseMult;

    if (options.launchAxis) {
      const ax = options.launchAxis;
      defender.kbVx = ax.x * launchSpeed * 1.04 + state.blizzardDir * 6.5;
      defender.vy = ax.y * launchSpeed * 0.78 + 7.5;
    } else {
      const angle = strong ? KB_LAUNCH_ANGLE + 0.06 : KB_LAUNCH_ANGLE;
      defender.kbVx = (dir || 1) * launchSpeed * Math.cos(angle) + state.blizzardDir * 6.5;
      const naturalLift = launchSpeed * Math.sin(angle);
      if (liftY > 0) {
        defender.vy = Math.max(naturalLift, liftY + pctRatio * 4.5);
      } else if (hopHeight > 0) {
        defender.vy = Math.max(naturalLift * 0.88, 7.8 + pctRatio * 4.2);
      } else {
        defender.vy = Math.max(7.2, naturalLift);
      }
    }

    defender.y += 0.015;
    defender.hitstunTimer = Math.min(
      KB_HITSTUN_MAX,
      KB_HITSTUN_BASE + launchSpeed * KB_HITSTUN_SCALE + (strong ? 0.06 : 0)
    );
    defender.hitShake = strong || launchSpeed > 52 ? 0.095 : 0.045;
  }

  defender.squash = 0.32;
  defender.jumpsLeft = Math.max(1, defender.jumpsLeft);
  defender.launchAxis = null;
  defender.hitProtection = true;
  defender.invulnTimer = options.laserHit ? 0.075 : INVULN_DURATION;

  spawnSmoke(defender.x, defender.y, strong ? 7 : 4, {
    offsetY: -42,
    size: strong ? 16 : 11,
    speed: strong ? 110 : 68,
    duration: 0.38,
    color: options.laserHit ? '#ffd6ec' : '#fff9ee',
  });
}

// ===== 核心命中结算入口 =====
export function resolveValidHit(attacker, defender, baseDist, dir, options = {}) {
  const {
    hopHeight = 0,
    liftY = 0,
    isGrabThrow = false,
    ignoreDefense = false,
  } = options;

  if (
    !defender ||
    defender.respawnTimer > 0 ||
    ['held', 'carry'].includes(defender.action) ||
    state.phase !== 'playing' ||
    state.koOutroTimer > 0
  ) {
    return false;
  }

  const atkMult = attacker ? attacker.attackDistMult : 1.0;

  if (skillArmor(defender) && !ignoreDefense) {
    if (defender.action === 'windPunch') {
      defender.knockbackPercent += hitGain(Math.round(HIT_PERCENT * 0.5));
      gainGrit(defender, Math.max(0.95, baseDist * 0.65));
    }
    sfx.block();
    return false;
  }

  if (defender.action === 'pinned') {
    if (defender.pinnedHitCooldown > 0) return false;
    const addEnergy = baseDist * atkMult * defender.kbTakenMult;
    reflectRitual(attacker, defender);
    defender.pinnedTimer = Math.max(0, defender.pinnedTimer - STOP_HIT_COST);
    defender.pinnedEnergy = Math.min(BASE_KNOCKBACK_LIMIT, defender.pinnedEnergy + addEnergy);
    defender.pinnedDir = dir;
    defender.pinnedHitCooldown = 0.08;
    defender.knockbackPercent += hitGain(Math.round(HIT_PERCENT * 0.6));
    state.hitFreeze = 0.025;
    sfx.hit();
    addCallout(defender, `时停蓄爆 +${addEnergy.toFixed(1)}`, COLORS.echo, 0.65);
    return true;
  }

  const inRitual = attacker && attacker.charId === 'ritual' && ritualMode(attacker);
  const rapidWeapon = (options.smgHit || options.laserHit) && defender.hitProtection && !defender.respawnShield;
  const chain =
    rapidWeapon ||
    (defender.hitProtection && !defender.respawnShield && (inRitual || (options.transfer && attacker && linked(attacker, defender))));
  if ((defender.invulnTimer > 0 && !chain) || counterPhase(defender)) return false;

  if (
    attacker &&
    attacker.charId === 'ritual' &&
    options.transfer &&
    defender.knockbackPercent >= RITUAL_KO &&
    linked(attacker, defender) &&
    defender.windCharge < 10
  ) {
    if (defender.lives <= 1 || isMadDog() || state.training) {
      state.ritualKO = { winner: attacker.id, value: defender.knockbackPercent, t: 0 };
      state.phase = 'ritualFinish';
      state.hitFreeze = state.shakeTimer = 0;
      justPressed.clear();
      playTone('sine', 175, 36, 0.54, 0.15);
      return true;
    }
    addBlastRing({
      x: gridToScreenX(defender.x),
      y: gridToScreenY(defender.y) - 46,
      radius: 14,
      maxRadius: 185,
      duration: 0.42,
      color: '#ff2b42',
    });
    addCallout(attacker, `咒术处决 · ${defender.knockbackPercent}%！`, '#ff4d5e', 1.1);
    triggerStockKO(defender, 'top');
    return true;
  }

  const stop =
    attacker &&
    attacker.charId === 'echo' &&
    !options.smgHit &&
    !options.laserHit &&
    !state.timeStop &&
    ++defender.echoMarks >= ECHO_PASSIVE_HITS;
  const bonusDist = stop ? ECHO_PASSIVE_BONUS : 0;
  state.validHits += 1;

  const preHitPct = defender.knockbackPercent;
  const rawPower = (baseDist + bonusDist) * atkMult * defender.kbTakenMult;
  const effPower = Math.min(rawPower, options.waveLimit ?? BASE_KNOCKBACK_LIMIT);
  const armored = defender.baituBuffTimer > 0;
  const hadWindShield = defender.windCharge >= 10 && !ignoreDefense && !options.smgHit;

  if (!options.noPercent) {
    if (options.transfer) {
      damageFloor(defender.x, defender.y, 1);
      const gain = hitGain(RITUAL_TRANSFER_PCT);
      defender.knockbackPercent += gain;
      addCallout(defender, `咒术 +${gain}%`, '#ffe3de', 0.65);
    } else if (!hadWindShield) {
      let pctBase = options.percentGain ?? HIT_PERCENT;
      if (options.basic && defender.vulnerableUntil > state.globalTime) pctBase *= 2;
      const gain = hitGain(pctBase);
      defender.knockbackPercent += gain;
      if (options.ramPower != null) {
        addCallout(defender, `重卡冲撞 +${gain}%`, '#ffcf57', 0.65);
      } else if (options.laserHit) {
        addCallout(defender, `激光灼穿 +${gain}%`, '#ff70b8', 0.45);
      }
    }
  }

  if (!armored) {
    const strongHit = isGrabThrow || ignoreDefense || effPower >= 2.2 || preHitPct >= 145;
    applyImpact(defender, effPower, dir, hopHeight, liftY, strongHit, {
      preHitPct,
      transfer: options.transfer,
      ignoreDefense,
      launchAxis: options.launchAxis,
      smgHit: options.smgHit,
      laserHit: options.laserHit,
    });
    if (options.ramPower != null) {
      defender.ramFlight = true;
      defender.kbVx *= 1.18 + 0.35 * options.ramPower;
      defender.vy = Math.max(defender.vy, 14 + 6 * options.ramPower);
    }
  }

  if (stop) {
    defender.echoMarks = 0;
    attacker.echoHasteTimer = ECHO_HASTE_DURATION;
    if (!armored) {
      state.timeStop = { caster: attacker, target: defender, pose: defender.action, tick: 1 };
      defender.action = 'pinned';
      defender.pinnedTimer = STOP_DURATION;
      defender.pinnedEnergy = defender.pinnedHitCooldown = 0;
      defender.pinnedDir = dir;
      sfx.skillNail();
    }
  }

  if (attacker && options.basic && skillOf(attacker) === 'nail' && !options.flash) {
    if (attacker.markUntil <= state.globalTime) attacker.marks = 0;
    attacker.marks = Math.min(3, (attacker.marks || 0) + 1);
    attacker.markUntil = state.globalTime + 4.5;
    addCallout(attacker, `飞雷神印 ${attacker.marks}/3`, '#ffe066', 0.5);
  }
  if (
    attacker &&
    options.basic &&
    attacker.charId === 'bellows' &&
    !attacker.awake &&
    attacker.action === 'punch' &&
    Math.abs(attacker.x - defender.x) >= 2.5
  ) {
    attacker.springUntil = state.globalTime + 0.78;
    addCallout(attacker, '再按攻击 · 弹射近身', '#ffe1a4', 0.52);
  }

  if (attacker) reflectRitual(attacker, defender);
  gainGrit(defender, options.transfer ? 1.45 : Math.max(0.55, baseDist * 0.7));

  if (attacker && options.ritualStrike && skillOf(attacker) === 'ritual' && !attacker.ritualLeft) {
    if (attacker.ritualMark !== defender.id) addCallout(defender, '邪神咒印！', '#ffd7bd', 0.6);
    attacker.ritualMark = defender.id;
  }
  if (inRitual && !armored) {
    defender.invulnTimer = 0;
    defender.hitProtection = false;
  }

  if (options.smgHit) {
    state.hitFreeze = Math.max(state.hitFreeze, 0.008);
    sfx.hit();
    return true;
  }
  if (options.laserHit) {
    state.hitFreeze = Math.max(state.hitFreeze, 0.016);
    state.shakeAmp = Math.max(state.shakeAmp, 8.5);
    state.shakeTimer = Math.max(state.shakeTimer, 0.12);
    sfx.heavy();
    return true;
  }

  const heavyFeel = isGrabThrow || ignoreDefense || effPower >= 2.4 || preHitPct >= 150;
  state.hitFreeze = heavyFeel ? Math.min(0.088, 0.048 + preHitPct * 0.00018) : 0.028;
  if (heavyFeel) {
    state.shakeAmp = Math.max(state.shakeAmp, Math.min(13, 5 + preHitPct * 0.032));
    state.shakeTimer = Math.max(state.shakeTimer, 0.16);
  }

  if (isGrabThrow) sfx.throwWhoosh();
  else if (ignoreDefense) sfx.kiteSlamImpact();
  else if (heavyFeel) sfx.heavy();
  else sfx.hit();

  return true;
}

// ===== 空投神装 1：暴风冲锋枪协同连射弹幕 =====
export function queueSmgBurst(p) {
  if (p.smgTimer > 0) {
    p.smgBurstLeft = SMG_BURST_COUNT;
    p.smgShotWait = 0;
  }
}

export function fireSmgBullet(p, opponent) {
  const dx = opponent && opponent.respawnTimer <= 0 ? opponent.x - p.x : p.facing * 8;
  const dy = opponent && opponent.respawnTimer <= 0 ? opponent.y + 1.15 - (p.y + 1.32) : 0;
  let baseAngle = p.facing > 0 ? 0 : Math.PI;
  if (opponent && opponent.respawnTimer <= 0 && dx * p.facing > 0) {
    const raw = Math.atan2(dy, Math.abs(dx));
    const clamped = Math.max(-0.22, Math.min(0.22, raw));
    baseAngle = p.facing > 0 ? clamped : Math.PI - clamped;
  }
  const spread = (Math.random() - 0.5) * 0.095;
  const ang = baseAngle + spread;
  const speed = 44;
  const mx = p.x + p.facing * 1.15;
  const my = p.y + 1.32 + (Math.random() - 0.5) * 0.18;

  state.bullets.push({
    owner: p.id,
    x: mx,
    y: my,
    prevX: mx,
    prevY: my,
    vx: Math.cos(ang) * speed,
    vy: Math.sin(ang) * speed,
    life: 1.05,
  });

  if (!grounded(p)) {
    p.airVx -= p.facing * 0.75;
  }
  spawnSmoke(mx, my, 1, {
    offsetY: 0,
    size: 6,
    speed: 40,
    duration: 0.14,
    color: '#ffe484',
    alpha: 0.85,
  });
  sfx.smgShot();
}

// ===== 空投神装 2：三联装扇形毁灭火箭重炮 =====
export function fireRocket(p, opponent) {
  if (p.rocketShots <= 0) return false;
  p.rocketShots--;
  autoAimFacing(p, opponent, 22, 7);
  const dx = opponent.x - p.x;
  const dy = opponent.y + 1.0 - (p.y + 1.25);
  let aimAngle = p.facing > 0 ? 0 : Math.PI;
  if (opponent.respawnTimer <= 0 && dx * p.facing > 0) {
    const rawAng = Math.atan2(dy, Math.abs(dx));
    const clamped = Math.max(-0.34, Math.min(0.34, rawAng));
    aimAngle = p.facing > 0 ? clamped : Math.PI - clamped;
  }

  const speed = 31;
  for (const offset of [-0.17, 0, 0.17]) {
    const ang = aimAngle + offset;
    state.projectiles.push({
      owner: p.id,
      x: p.x + p.facing * 1.15,
      y: p.y + 1.32,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      angle: ang,
      life: 1.15,
      smokeTick: 0,
    });
  }
  if (!grounded(p)) p.airVx -= p.facing * 4.5;
  state.shakeAmp = Math.max(state.shakeAmp, 6);
  state.shakeTimer = Math.max(state.shakeTimer, 0.12);
  sfx.rocketFire();
  addCallout(p, p.rocketShots > 0 ? `三联重炮齐射！(剩${p.rocketShots}轮)` : '三联重炮齐射！！', '#ff8542', 0.72);
  return true;
}

// ===== 空投神装 3：天降正义 · 爆爆毁灭地毯式轰炸 =====
export function spawnAirstrike(picker, foe) {
  const center = foe && foe.respawnTimer <= 0 ? foe.x : -picker.x * 0.6;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * 3.6 + (Math.random() - 0.5) * 1.2;
    const bx = Math.max(-25, Math.min(25, center + offset));
    state.airstrikeBombs.push({
      owner: picker.id,
      isLava: false,
      x: bx,
      // 直接从镜头可视高空 (y=13.5..18.5) 呼啸降落，确保入眼即见漫天轰炸机群！
      y: 13.8 + (i % 4) * 1.35,
      vy: -11.5,
      landed: false,
      targetY: surfaceBelow(bx, 14) ?? 0,
      fuse: 0.65 + (i % 3) * 0.14,
      smokeTick: 0,
    });
  }
}

export function throwStickyBomb(p, opponent) {
  const dir = opponent && opponent.respawnTimer <= 0 ? Math.sign(opponent.x - p.x) || p.facing : p.facing;
  const dist = opponent ? Math.min(14, Math.max(4, Math.abs(opponent.x - p.x))) : 7;
  state.stickyBombs.push({
    owner: p.id,
    x: p.x + dir * 0.9,
    y: p.y + 1.6,
    vx: dir * (7.5 + dist * 0.68),
    vy: 10.5,
    stuckTo: null,
    passCooldown: 0,
    timer: 2.4,
    beepTick: 0.35,
  });
  sfx.throwWhoosh();
}

function explodeRocket(proj) {
  const owner = state.players[proj.owner];
  const foe = state.players[1 - proj.owner];
  sfx.rocketBoom();
  state.shakeAmp = Math.max(state.shakeAmp, 11);
  state.shakeTimer = Math.max(state.shakeTimer, 0.22);
  damageFloor(proj.x, proj.y, 2);
  damageFloor(proj.x - 1, proj.y, 2);
  damageFloor(proj.x + 1, proj.y, 2);
  for (const [col, r] of [['#ff762e', 132], ['#ffe89e', 90], ['#ffffff', 50]]) {
    addBlastRing({
      x: gridToScreenX(proj.x),
      y: gridToScreenY(proj.y),
      radius: 16,
      maxRadius: r,
      duration: 0.32,
      color: col,
    });
  }
  spawnSmoke(proj.x, proj.y, 8, { offsetY: 0, size: 17, speed: 128, duration: 0.44, color: '#ffd9b3' });
  if (foe && foe.respawnTimer <= 0 && Math.hypot(foe.x - proj.x, foe.y + 1.1 - proj.y) <= 4.4) {
    const pushDir = Math.sign(foe.x - proj.x) || Math.sign(proj.vx) || 1;
    resolveValidHit(owner, foe, 3.35, pushDir, {
      percentGain: 34,
      liftY: 7.2,
    });
  }
}

function explodeAirstrikeBomb(b) {
  sfx.rocketBoom();
  state.shakeAmp = Math.max(state.shakeAmp, b.isLava ? 8 : 12);
  state.shakeTimer = Math.max(state.shakeTimer, 0.22);

  // 毁灭空袭与火山火球猛烈轰碎落点地形
  const centerTile = state.tiles.find(
    t => !t.broken && Math.abs(t.y - b.y) < 0.4 && b.x >= t.left - 0.5 && b.x <= t.right + 0.5
  );
  if (centerTile && !b.isLava) {
    breakTile(centerTile);
  } else {
    damageFloor(b.x, b.y, 2);
  }
  damageFloor(b.x - 1.2, b.y, b.isLava ? 1 : 2);
  damageFloor(b.x + 1.2, b.y, b.isLava ? 1 : 2);

  const ringCols = b.isLava
    ? [['#ff6d2e', 112], ['#ffd57e', 72]]
    : [['#ff4252', 148], ['#ffb84d', 102], ['#fff7cc', 56]];
  for (const [col, r] of ringCols) {
    addBlastRing({
      x: gridToScreenX(b.x),
      y: gridToScreenY(b.y),
      radius: 16,
      maxRadius: r,
      duration: 0.34,
      color: col,
    });
  }
  spawnSmoke(b.x, b.y, 8, {
    offsetY: -8,
    size: 16,
    speed: 124,
    duration: 0.42,
    color: b.isLava ? '#ffb77c' : '#ffd5c8',
  });

  const radius = b.isLava ? 3.6 : 4.8;
  for (const pl of state.players) {
    if (pl.respawnTimer > 0) continue;
    // 玩家捡到的爆爆毁灭空袭只炸敌方，绝不误伤拾取者自己！火山自然火球则无差别轰炸
    if (!b.isLava && pl.id === b.owner) continue;
    const dx = pl.x - b.x;
    const dy = pl.y + 1.0 - b.y;
    const d = Math.hypot(dx, dy);
    if (d <= radius) {
      const axis = d < 0.1 ? { x: pl.id ? 1 : -1, y: 0.85 } : { x: dx / d, y: Math.max(0.35, dy / d) };
      const owner = b.owner >= 0 ? state.players[b.owner] : null;
      resolveValidHit(owner, pl, b.isLava ? 2.6 : 3.4, Math.sign(axis.x) || 1, {
        launchAxis: axis,
        percentGain: b.isLava ? 26 : 38,
      });
    }
  }
}

export function updateProjectiles(dt) {
  if (state.timeStop) return;
  const st = currentStage();

  // 1. 三联装重型火箭弹飞行与爆炸
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.smokeTick -= dt;
    if (pr.smokeTick <= 0) {
      pr.smokeTick = 0.024;
      spawnSmoke(pr.x, pr.y, 1, { offsetY: 0, size: 9, speed: 22, duration: 0.26, color: '#ffe0b5' });
    }
    const foe = state.players[1 - pr.owner];
    const hitFoe =
      foe &&
      foe.respawnTimer <= 0 &&
      !['held', 'carry'].includes(foe.action) &&
      Math.abs(foe.x - pr.x) <= 1.55 &&
      Math.abs(foe.y + 1.25 - pr.y) <= 1.8;
    const floor = surfaceBelow(pr.x, pr.y + 0.35);
    const hitFloor = floor !== undefined && pr.y <= floor + 0.25 && pr.vy <= 1.5;

    if (hitFoe || hitFloor || pr.life <= 0 || pr.x < st.blastLeft || pr.x > st.blastRight) {
      explodeRocket(pr);
      state.projectiles.splice(i, 1);
    }
  }

  // 2. 暴风冲锋枪高频曳光弹幕
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const bl = state.bullets[i];
    bl.life -= dt;
    bl.prevX = bl.x;
    bl.prevY = bl.y;
    bl.x += bl.vx * dt;
    bl.y += bl.vy * dt;

    const owner = state.players[bl.owner];
    const foe = state.players[1 - bl.owner];
    const minX = Math.min(bl.prevX, bl.x) - 0.7;
    const maxX = Math.max(bl.prevX, bl.x) + 0.7;
    const hitFoe =
      foe &&
      foe.respawnTimer <= 0 &&
      !['held', 'carry'].includes(foe.action) &&
      foe.x >= minX &&
      foe.x <= maxX &&
      Math.abs(foe.y + 1.25 - bl.y) <= 1.55;

    if (hitFoe) {
      const dir = Math.sign(bl.vx) || 1;
      resolveValidHit(owner, foe, 1.05, dir, {
        percentGain: 8,
        smgHit: true,
      });
      state.bullets.splice(i, 1);
      continue;
    }

    if (bl.life <= 0 || bl.x < st.blastLeft || bl.x > st.blastRight) {
      state.bullets.splice(i, 1);
    }
  }

  // 3. 天降爆爆毁灭空袭 & 火山熔岩火球
  for (let i = state.airstrikeBombs.length - 1; i >= 0; i--) {
    const b = state.airstrikeBombs[i];
    if (!b.landed) {
      const prevY = b.y;
      b.y += b.vy * dt;
      b.vy = Math.max(-18.5, b.vy - 8.5 * dt);
      b.smokeTick -= dt;
      if (b.smokeTick <= 0) {
        b.smokeTick = 0.035;
        spawnSmoke(b.x, b.y, 1, {
          offsetY: 0,
          size: 8,
          speed: 26,
          duration: 0.25,
          color: b.isLava ? '#ff944d' : '#ff6b78',
        });
      }
      const land = surfaceBelow(b.x, prevY);
      if (land !== undefined && b.y <= land) {
        b.y = land;
        b.vy = 0;
        b.landed = true;
        if (b.isLava) {
          // 熔岩火球触地即爆！
          explodeAirstrikeBomb(b);
          state.airstrikeBombs.splice(i, 1);
          continue;
        }
        playTone('square', 820, 1160, 0.06, 0.05);
      } else if (b.y < st.blastBottom) {
        state.airstrikeBombs.splice(i, 1);
        continue;
      }
    } else {
      b.fuse -= dt;
      if (b.fuse <= 0) {
        explodeAirstrikeBomb(b);
        state.airstrikeBombs.splice(i, 1);
      }
    }
  }

  // 4. 黏性定时雷兼容队列
  for (let i = state.stickyBombs.length - 1; i >= 0; i--) {
    const sb = state.stickyBombs[i];
    sb.timer -= dt;
    if (sb.timer <= 0) {
      state.stickyBombs.splice(i, 1);
    }
  }
}
