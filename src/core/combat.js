// ===== 战斗判定中心、智能近身自动瞄准、冲量抛物线击飞解算、3命淘汰与空投弹道 =====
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
import { surfaceBelow, damageFloor, grounded } from './stage.js';

// ===== 近身智能自动转向 (Proximity Auto-Aim)：走到敌人脸上出招自动锁定朝向 =====
export function autoAimFacing(p, opponent, maxRange = AUTO_AIM_RANGE, maxDy = AUTO_AIM_DY) {
  if (!opponent || opponent.respawnTimer > 0) return;
  const dx = opponent.x - p.x;
  const dy = Math.abs(opponent.y - p.y);
  if (Math.abs(dx) <= maxRange && dy <= maxDy && Math.abs(dx) > 0.03) {
    p.facing = dx > 0 ? 1 : -1;
  }
}

// ===== 角色状态辅助查询 =====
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

export function skillArmor(p) {
  return (
    ['goldGuard', 'goldDrop', 'boneLift', 'boneCaught', 'drum', 'starDive', 'flurry', 'suspended'].includes(p.action) ||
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

// ===== 腕豪豪意值增长（适配 3命制：100%~160% 受击值下极速攒满） =====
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
  if (!linked(defender, attacker) || perfectShield(attacker)) return;
  const gain = hitGain(amount);
  attacker.knockbackPercent += gain;
  gainGrit(attacker, amount / HIT_PERCENT);
  addCallout(attacker, `反噬 +${gain}%`, '#ffe0d5', 0.6);
}

// ===== 3 命制破界扣命与决胜结算 =====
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

  // 清除与死者绑定的时停
  if (state.timeStop && (state.timeStop.target === victim || state.timeStop.caster === victim)) {
    const t = state.timeStop.target;
    if (t && t.action === 'pinned') t.action = 'jump';
    state.timeStop = null;
  }

  spawnKOBlast(victim, exitSide);
  sfx.koBlast();
  state.shakeAmp = 17;
  state.shakeTimer = 0.36;
  state.hitFreeze = 0.085;

  victim.lives = Math.max(0, victim.lives - 1);
  victim.lifeLostFlash = 0.95;

  const survivor = state.players[1 - victim.id];
  if (victim.lives <= 0) {
    // 该角色 3 命耗尽！进入破界慢动作特写 -> 游戏结束
    victim.respawnTimer = 99;
    state.roundWinner = survivor.lives > 0 ? survivor.id : null;
    state.matchWinner = state.roundWinner;
    state.koOutroTimer = KO_OUTRO_DURATION;
  } else {
    victim.respawnTimer = RESPAWN_DELAY;
  }
}

// ===== 带土三次完美虚化 · 树刺爆发 =====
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

// ===== 水门金光防反 & 带土神威虚化反制 =====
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

// ===== 炮弹出膛冲量 + 抛物线仰角击飞物理赋初速 ("被冲飞 / 被抛出去") =====
export function applyImpact(defender, effPower, dir, hopHeight = 0, liftY = 0, strong = false, options = {}) {
  defender.ramFlight = false;
  defender.kbShatter = null;
  defender.ritualPush = !!options.transfer;

  // 疾风剑客风盾减伤 55% 击飞冲量
  const hasWindShield = defender.windCharge >= 10 && !options.ignoreDefense;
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

  const phys = calcJumpPhysics(defender.baseJumpHeight, defender.baseJumpDuration);
  defender.kbGravity = phys.g * 0.92;

  if (options.transfer) {
    // 飞段圈内自刺传伤：短硬直受控外推，方便连刺逼出圈或叠满 220% 斩杀
    defender.kbVx = (dir || 1) * (15 + pctRatio * 13);
    defender.vy = Math.max(defender.vy, 6.2);
    defender.hitstunTimer = 0.14;
    defender.hitShake = 0.05;
  } else {
    // 炮弹出膛式非线性缩放：高百分比下爆发极高初速，拉出完美大抛物线飞向死线
    const scale = 1 + pctRatio * 1.35 + pctRatio * pctRatio * 0.34;
    const powerTerm = 0.55 + 0.52 * effPower;
    const launchSpeed = 16.5 * powerTerm * scale;

    if (options.launchAxis) {
      // 爆爆等径向爆炸矢量击飞
      const ax = options.launchAxis;
      defender.kbVx = ax.x * launchSpeed * 1.04;
      defender.vy = ax.y * launchSpeed * 0.78 + 7.5;
    } else {
      const angle = strong ? KB_LAUNCH_ANGLE + 0.06 : KB_LAUNCH_ANGLE;
      defender.kbVx = (dir || 1) * launchSpeed * Math.cos(angle);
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

  // 受击挤压形变 + 至少返还 1 次空中救命二段跳机会！
  defender.squash = 0.32;
  defender.jumpsLeft = Math.max(1, defender.jumpsLeft);
  defender.launchAxis = null;
  defender.hitProtection = true;
  defender.invulnTimer = INVULN_DURATION;

  // 爆开第一团受击白烟
  spawnSmoke(defender.x, defender.y, strong ? 7 : 4, {
    offsetY: -42,
    size: strong ? 16 : 11,
    speed: strong ? 110 : 68,
    duration: 0.38,
    color: '#fff9ee',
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
    defender.respawnTimer > 0 ||
    ['held', 'carry'].includes(defender.action) ||
    state.phase !== 'playing' ||
    state.koOutroTimer > 0
  ) {
    return false;
  }

  // 脉冲反震盾空投道具：抵消一次攻击并把近身攻击者震飞
  if (defender.pulseShieldTimer > 0 && !ignoreDefense) {
    defender.pulseShieldTimer = 0;
    sfx.block();
    playTone('triangle', 920, 280, 0.22, 0.11);
    addBlastRing({
      x: gridToScreenX(defender.x),
      y: gridToScreenY(defender.y) - 46,
      radius: 16,
      maxRadius: 4.0 * CELL,
      duration: 0.32,
      color: '#68e4ff',
    });
    addCallout(defender, '脉冲反震！', '#68e4ff', 0.8);
    if (
      attacker &&
      Math.hypot(attacker.x - defender.x, attacker.y - defender.y) <= 4.4 &&
      !perfectShield(attacker) &&
      !skillArmor(attacker)
    ) {
      const pushDir = Math.sign(attacker.x - defender.x) || -(dir || 1);
      applyImpact(attacker, 2.1, pushDir, 0, 4.0, true, { preHitPct: attacker.knockbackPercent * 0.45 });
    }
    return false;
  }

  if (skillArmor(defender)) {
    if (defender.action === 'windPunch') {
      defender.knockbackPercent += hitGain(Math.round(HIT_PERCENT * 0.5));
      gainGrit(defender, Math.max(0.95, baseDist * 0.65));
    }
    sfx.block();
    return false;
  }

  // 艾克·dio 三环时停期间蓄积合并爆发能量
  if (defender.action === 'pinned') {
    if (defender.pinnedHitCooldown > 0) return false;
    const addEnergy = baseDist * attacker.attackDistMult * defender.kbTakenMult;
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

  // 飞段开领域期间：无视普通击退保护（仍尊重技能无敌/重生无敌和反制）
  const inRitual = attacker.charId === 'ritual' && ritualMode(attacker);
  const chain =
    defender.hitProtection && !defender.respawnShield && (inRitual || (options.transfer && linked(attacker, defender)));
  if ((defender.invulnTimer > 0 && !chain) || counterPhase(defender)) return false;

  // 飞段 220% 领域咒术斩杀！
  // 若敌方仅剩最后 1 命（或处于训练场）：播放专属全屏斩杀演出；若敌方还有 2~3 命：当场猩红爆血处决扣 1 命！
  if (
    attacker.charId === 'ritual' &&
    options.transfer &&
    defender.knockbackPercent >= RITUAL_KO &&
    linked(attacker, defender) &&
    defender.windCharge < 10
  ) {
    if (defender.lives <= 1 || state.training) {
      state.ritualKO = { winner: attacker.id, value: defender.knockbackPercent, t: 0 };
      state.phase = 'ritualFinish';
      state.hitFreeze = state.shakeTimer = 0;
      justPressed.clear();
      playTone('sine', 175, 36, 0.54, 0.15);
      return true;
    }
    // 多命途中瞬发处决当前一命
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

  const stop = attacker.charId === 'echo' && !state.timeStop && ++defender.echoMarks >= ECHO_PASSIVE_HITS;
  const bonusDist = stop ? ECHO_PASSIVE_BONUS : 0;
  state.validHits += 1;

  const preHitPct = defender.knockbackPercent;
  const rawPower = (baseDist + bonusDist) * attacker.attackDistMult * defender.kbTakenMult;
  const effPower = Math.min(rawPower, options.waveLimit ?? BASE_KNOCKBACK_LIMIT);
  const armored = defender.baituBuffTimer > 0;
  const hadWindShield = defender.windCharge >= 10 && !ignoreDefense;

  // 立即结算受击百分比，HUD 实时跳字反馈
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

  if (options.basic && skillOf(attacker) === 'nail' && !options.flash) {
    if (attacker.markUntil <= state.globalTime) attacker.marks = 0;
    attacker.marks = Math.min(3, (attacker.marks || 0) + 1);
    attacker.markUntil = state.globalTime + 4.5;
    addCallout(attacker, `飞雷神印 ${attacker.marks}/3`, '#ffe066', 0.5);
  }
  if (
    options.basic &&
    attacker.charId === 'bellows' &&
    !attacker.awake &&
    attacker.action === 'punch' &&
    Math.abs(attacker.x - defender.x) >= 2.5
  ) {
    attacker.springUntil = state.globalTime + 0.78;
    addCallout(attacker, '再按攻击 · 弹射近身', '#ffe1a4', 0.52);
  }

  reflectRitual(attacker, defender);
  gainGrit(defender, options.transfer ? 1.45 : Math.max(0.8, baseDist * 0.7));

  if (options.ritualStrike && skillOf(attacker) === 'ritual' && !attacker.ritualLeft) {
    if (attacker.ritualMark !== defender.id) addCallout(defender, '邪神咒印！', '#ffd7bd', 0.6);
    attacker.ritualMark = defender.id;
  }
  if (inRitual && !armored) {
    defender.invulnTimer = 0;
    defender.hitProtection = false;
  }

  // 动态分级顿帧 (Hitstop)：百分比与威力越高，打击顿帧越扎实过瘾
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

// ===== 空投武器：轰天火箭弹与黏性定时雷 =====
export function fireRocket(p, opponent) {
  if (p.rocketShots <= 0) return false;
  p.rocketShots--;
  autoAimFacing(p, opponent, 18, 6);
  const dx = opponent.x - p.x;
  const dy = opponent.y + 1.0 - (p.y + 1.2);
  let aimAngle = p.facing > 0 ? 0 : Math.PI;
  if (opponent.respawnTimer <= 0 && dx * p.facing > 0) {
    const rawAng = Math.atan2(dy, Math.abs(dx));
    const clamped = Math.max(-0.38, Math.min(0.38, rawAng));
    aimAngle = p.facing > 0 ? clamped : Math.PI - clamped;
  }
  const speed = 29;
  state.projectiles.push({
    owner: p.id,
    x: p.x + p.facing * 1.1,
    y: p.y + 1.3,
    vx: Math.cos(aimAngle) * speed,
    vy: Math.sin(aimAngle) * speed,
    angle: aimAngle,
    life: 1.05,
    smokeTick: 0,
  });
  // 开火后坐力小跳反馈
  if (!grounded(p)) p.airVx -= p.facing * 3.5;
  sfx.rocketFire();
  addCallout(p, p.rocketShots > 0 ? `火箭发射！(剩${p.rocketShots}发)` : '火箭发射！', '#ff8c5a', 0.65);
  return true;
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
  state.shakeAmp = Math.max(state.shakeAmp, 10);
  state.shakeTimer = Math.max(state.shakeTimer, 0.22);
  damageFloor(proj.x, proj.y, 2);
  damageFloor(proj.x - 1, proj.y, 1);
  damageFloor(proj.x + 1, proj.y, 1);
  for (const [col, r] of [['#ff7b47', 118], ['#ffe89e', 82], ['#ffffff', 46]]) {
    addBlastRing({
      x: gridToScreenX(proj.x),
      y: gridToScreenY(proj.y),
      radius: 14,
      maxRadius: r,
      duration: 0.32,
      color: col,
    });
  }
  spawnSmoke(proj.x, proj.y, 8, { offsetY: 0, size: 16, speed: 120, duration: 0.44, color: '#ffd9b3' });
  if (foe && foe.respawnTimer <= 0 && Math.hypot(foe.x - proj.x, foe.y + 1.1 - proj.y) <= 4.1) {
    const pushDir = Math.sign(foe.x - proj.x) || Math.sign(proj.vx) || 1;
    resolveValidHit(owner, foe, 3.2, pushDir, {
      percentGain: 34,
      liftY: 6.5,
    });
  }
}

export function updateProjectiles(dt) {
  if (state.timeStop) return;
  const st = currentStage();

  // 1. 火箭弹飞行与爆炸
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.smokeTick -= dt;
    if (pr.smokeTick <= 0) {
      pr.smokeTick = 0.025;
      spawnSmoke(pr.x, pr.y, 1, { offsetY: 0, size: 9, speed: 22, duration: 0.28, color: '#ffe5c4' });
    }
    const foe = state.players[1 - pr.owner];
    const hitFoe =
      foe &&
      foe.respawnTimer <= 0 &&
      !['held', 'carry'].includes(foe.action) &&
      Math.abs(foe.x - pr.x) <= 1.5 &&
      Math.abs(foe.y + 1.25 - pr.y) <= 1.75;
    const floor = surfaceBelow(pr.x, pr.y + 0.35);
    const hitFloor = floor !== undefined && pr.y <= floor + 0.25 && pr.vy <= 1.5;

    if (hitFoe || hitFloor || pr.life <= 0 || pr.x < st.blastLeft || pr.x > st.blastRight) {
      explodeRocket(pr);
      state.projectiles.splice(i, 1);
    }
  }

  // 2. 黏性定时雷抛物线、附着传雷与倒计时引爆
  for (let i = state.stickyBombs.length - 1; i >= 0; i--) {
    const sb = state.stickyBombs[i];
    sb.timer -= dt;
    sb.passCooldown = Math.max(0, sb.passCooldown - dt);
    sb.beepTick -= dt;
    if (sb.beepTick <= 0) {
      sb.beepTick = Math.max(0.1, sb.timer * 0.22);
      playTone('square', 960, 1180, 0.045, 0.045);
    }

    if (sb.stuckTo !== null) {
      const host = state.players[sb.stuckTo];
      if (!host || host.respawnTimer > 0) {
        state.stickyBombs.splice(i, 1);
        continue;
      }
      sb.x = host.x;
      sb.y = host.y + 1.65;
      // 贴近另一名玩家可把定时雷“传”过去！
      const other = state.players[1 - sb.stuckTo];
      if (
        sb.passCooldown <= 0 &&
        other &&
        other.respawnTimer <= 0 &&
        Math.abs(other.x - host.x) <= 1.2 &&
        Math.abs(other.y - host.y) <= 1.6
      ) {
        sb.stuckTo = other.id;
        sb.passCooldown = 0.55;
        addCallout(other, '定时雷粘身！！', '#ffcc4d', 0.65);
        sfx.grab();
      }
    } else {
      const beforeY = sb.y;
      sb.vy -= 28 * dt;
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;
      const floor = surfaceBelow(sb.x, beforeY);
      if (sb.vy <= 0 && floor !== undefined && sb.y <= floor + 0.2) {
        sb.y = floor + 0.2;
        sb.vy = Math.abs(sb.vy) * 0.35;
        sb.vx *= 0.55;
        if (sb.vy < 1.5) sb.vy = 0;
      }
      const foe = state.players[1 - sb.owner];
      if (
        foe &&
        foe.respawnTimer <= 0 &&
        Math.abs(foe.x - sb.x) <= 1.45 &&
        Math.abs(foe.y + 1.2 - sb.y) <= 1.75
      ) {
        sb.stuckTo = foe.id;
        sb.passCooldown = 0.55;
        addCallout(foe, '被粘上定时雷！', '#ffcc4d', 0.8);
        sfx.grab();
      }
    }

    if (sb.timer <= 0) {
      sfx.rocketBoom();
      state.shakeAmp = Math.max(state.shakeAmp, 11);
      state.shakeTimer = Math.max(state.shakeTimer, 0.24);
      damageFloor(sb.x, sb.y, 2);
      for (const [col, r] of [['#ffcc4d', 128], ['#ff6842', 92]]) {
        addBlastRing({
          x: gridToScreenX(sb.x),
          y: gridToScreenY(sb.y),
          radius: 14,
          maxRadius: r,
          duration: 0.34,
          color: col,
        });
      }
      spawnSmoke(sb.x, sb.y, 9, { offsetY: 0, size: 16, speed: 130, duration: 0.45, color: '#ffe9b8' });
      for (const pl of state.players) {
        if (pl.respawnTimer > 0) continue;
        // 优先炸被粘住的人与敌方；若爆炸时投掷者贴得极近也会被轻微弹起
        const dist = Math.hypot(pl.x - sb.x, pl.y + 1.1 - sb.y);
        if (pl.id === sb.stuckTo || (pl.id !== sb.owner && dist <= 4.2)) {
          const owner = state.players[sb.owner];
          const dir = Math.sign(pl.x - owner.x) || 1;
          resolveValidHit(owner, pl, 3.5, dir, {
            percentGain: 40,
            liftY: 8.2,
          });
        }
      }
      state.stickyBombs.splice(i, 1);
    }
  }
}
