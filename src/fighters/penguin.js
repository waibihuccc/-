// ===== 臭企鹅 (penguin) 专属模块：强制打断变企鹅、咕咕嘎嘎共振唱歌与极地浮冰肚皮滑行 =====
import { CELL } from '../config/constants.js';
import {
  state,
  hitGain,
  setPhaseCooldown,
  interruptFighterSkills,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
} from '../core/state.js';
import { sfx, playTone, playNoise } from '../core/audio.js';
import { grounded } from '../core/stage.js';
import { counterPhase, gainGrit, resolveValidHit } from '../core/combat.js';
import {
  getActiveMoveSpeed,
  getActiveJumpPhysics,
  stepGravity,
  performJump,
  tryDropOrFastFall,
} from '../core/physics.js';

export function activatePenguinSkill(p, opponent) {
  const dist = opponent.respawnTimer <= 0 ? Math.hypot(opponent.x - p.x, opponent.y - p.y) : Infinity;
  playTone('triangle', 420, 680, 0.12, 0.11);
  playTone('square', 610, 310, 0.16, 0.08);
  addBlastRing({
    x: gridToScreenX(p.x),
    y: gridToScreenY(p.y) - 46,
    radius: 20,
    maxRadius: 5.0 * CELL,
    duration: 0.36,
    color: '#fff4cc',
  });

  if (dist <= 5.0 && opponent.baituPhaseTimer > 0) {
    // 带土虚化无敌期间免疫抓取
    addCallout(opponent, '虚化 · 无法抓取！', '#b8b0ff', 0.8);
  } else if (dist <= 5.0) {
    const hadSkill =
      opponent.truck ||
      opponent.morph > 0 ||
      opponent.baituBuffTimer > 0 ||
      opponent.ritualLeft > 0 ||
      opponent.kiteWindTimer > 0 ||
      opponent.echoHasteTimer > 0 ||
      opponent.dashLeft > 0 ||
      opponent.absorbLeft > 0 ||
      opponent.goldReady ||
      opponent.bolt ||
      opponent.claw ||
      opponent.flame ||
      [
        'goldRush',
        'goldGuard',
        'goldDrop',
        'starDive',
        'inflate',
        'drum',
        'pistols',
        'flurry',
        'glide',
        'windPunch',
        'ritualBeat',
      ].includes(opponent.action);

    // 统一通过隔离清理函数一键打断所有角色技能效果
    interruptFighterSkills(opponent);
    opponent.invulnTimer = 0;
    opponent.respawnShield = false;
    opponent.hitProtection = false;

    opponent.x = p.x + (Math.sign(opponent.x - p.x) || p.facing) * Math.min(dist, 2.2);
    opponent.penguinTimer = 4.5;
    opponent.penguinStun = 0.42;
    opponent.attackPressed = false;
    opponent.attackHoldTime = 0;
    opponent.action = grounded(opponent) ? 'idle' : 'jump';
    opponent.actionTimer = 0;
    opponent.kbVx = 0;
    opponent.hitstunTimer = 0;
    addCallout(p, '咕咕嘎嘎！！', '#fff4cc', 0.95);
    addCallout(opponent, hadSkill ? '技能打断！变成臭企鹅了！' : '变成臭企鹅了！', '#ffe29a', 1.1);
    state.hitFreeze = 0.045;
    sfx.grab();
  } else {
    addCallout(p, '咕咕嘎嘎！(没抓到)', '#d8dee8', 0.7);
  }
  setPhaseCooldown(p, 8.5);
  return true;
}

function emitPenguinSongWave(p, opponent, offsetY = -54) {
  const freqs = [330, 523, 277, 622, 392];
  const f = freqs[Math.floor(Math.random() * freqs.length)];
  playTone('square', f, f * (Math.random() > 0.5 ? 1.18 : 0.76), 0.16, 0.06);
  addCallout(p, ['咕咕嘎嘎♪', '嘎嘎咕咕♫', '咕——嘎！'][Math.floor(Math.random() * 3)], '#fff4cc', 0.5);
  addBlastRing({
    x: gridToScreenX(p.x),
    y: gridToScreenY(p.y) + offsetY,
    radius: 14,
    maxRadius: 4.0 * CELL,
    duration: 0.42,
    color: '#ffe6a6',
  });
  if (
    opponent.respawnTimer <= 0 &&
    Math.hypot(opponent.x - p.x, opponent.y - p.y) <= 4.0 &&
    !counterPhase(opponent) &&
    opponent.baituBuffTimer <= 0
  ) {
    opponent.attackPressed = false;
    opponent.attackHoldTime = 0;
    if (opponent.penguinTimer > 0) {
      opponent.penguinStun = Math.max(opponent.penguinStun || 0, 0.4);
      const gain = hitGain(15);
      opponent.knockbackPercent += gain;
      gainGrit(opponent, 0.85);
      playTone('triangle', 490, 660, 0.14, 0.07);
      addBlastRing({
        x: gridToScreenX(opponent.x),
        y: gridToScreenY(opponent.y) - 54,
        radius: 12,
        maxRadius: 68,
        duration: 0.32,
        color: '#ffe6a6',
      });
      addCallout(opponent, `咕咕嘎嘎！ +${gain}%`, '#ffe29a', 0.7);
    } else {
      opponent.penguinStun = Math.max(opponent.penguinStun || 0, 0.52);
      addCallout(opponent, '太难听了！捂耳朵', '#ffcfcf', 0.6);
    }
  }
}

// 被变成臭企鹅的敌人：移速降低、无法普攻与放技能，但仍可二段跳/下穿挣扎回台
export function updateMorphedPenguin(p, direction, upJust, downJust, downHeld, atkJust, skillJust, dt) {
  if (atkJust) {
    playTone('triangle', 480, 620, 0.09, 0.08);
    addCallout(p, '咕咕嘎嘎♪', '#fff4cc', 0.55);
    addBlastRing({
      x: gridToScreenX(p.x),
      y: gridToScreenY(p.y) - 54,
      radius: 10,
      maxRadius: 48,
      duration: 0.25,
      color: '#fff4cc',
    });
  }
  if (skillJust) {
    addCallout(p, '企鹅形态无法用技能', '#ffe29a', 0.55);
  }
  const phys = getActiveJumpPhysics(p);
  tryDropOrFastFall(p, downJust, downHeld);
  if (upJust) performJump(p, direction, phys);

  const spd = getActiveMoveSpeed(p) * 0.6;
  if (direction) {
    p.facing = direction;
    p.x += direction * spd * dt;
    p.action = grounded(p) ? 'walk' : 'jump';
    p.walkPhase += dt * spd * 1.1;
  } else if (grounded(p)) {
    p.action = 'idle';
  }
  if (!grounded(p)) stepGravity(p, phys.g, dt);
}

export function updatePenguinSing(p, opponent, direction, atkDown, dt) {
  if (!atkDown) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.attackPressed = false;
    p.attackHoldTime = 0;
    return;
  }
  p.singTick = (p.singTick || 0) - dt;
  // 唱歌时允许缓慢微移走位
  if (direction) {
    p.facing = direction;
    p.x += direction * getActiveMoveSpeed(p) * 0.35 * dt;
  }
  if (!grounded(p)) stepGravity(p, getActiveJumpPhysics(p).g, dt);
  if (p.singTick <= 0) {
    p.singTick = 0.48;
    emitPenguinSongWave(p, opponent, -54);
  }
}

export function updatePenguinSlide(p, opponent, direction, upJust, atkDown, dt) {
  if (p.slideHitCooldown > 0) p.slideHitCooldown = Math.max(0, p.slideHitCooldown - dt);

  if (p.action === 'penguinSlide') {
    // 滑行中按跳跃键可带着高速滑行惯性飞跃浮冰裂谷！
    if (upJust && performJump(p, p.slideDir, getActiveJumpPhysics(p))) {
      p.airVx = p.slideDir * (getActiveMoveSpeed(p) * 1.1 + p.slidePower * 0.8);
      p.slidePower = 0;
      p.slideHold = 0;
      return true;
    }

    if (direction === 0) {
      p.slideReleaseTimer = (p.slideReleaseTimer || 0) + dt;
      if (p.slideReleaseTimer >= 0.22) {
        p.action = grounded(p) ? 'idle' : 'jump';
        p.airVx = p.slideDir * getActiveMoveSpeed(p) * 0.65;
        p.slidePower = 0;
        p.slideHold = 0;
        p.slideReleaseTimer = 0;
        playNoise(0.06, 0.06, 1500);
        return true;
      }
    } else {
      p.slideReleaseTimer = 0;
      if (direction !== p.slideDir) {
        p.slideDir = direction;
        p.facing = direction;
        playTone('triangle', 420, 560, 0.06, 0.04);
        addBlastRing({
          x: gridToScreenX(p.x),
          y: gridToScreenY(p.y) - 10,
          radius: 8,
          maxRadius: 34,
          duration: 0.18,
          color: '#d6f6fa',
          ground: true,
        });
      }
    }

    if (atkDown) {
      p.singTick = (p.singTick || 0) - dt;
      if (p.singTick <= 0) {
        p.singTick = 0.48;
        emitPenguinSongWave(p, opponent, -34);
      }
    }

    p.slidePower = Math.min(10, p.slidePower + dt * 2.5);
    const slideSpd = getActiveMoveSpeed(p) * 1.15 + p.slidePower * 0.95;
    p.facing = p.slideDir;
    p.x += p.slideDir * slideSpd * dt;
    if (!grounded(p)) stepGravity(p, getActiveJumpPhysics(p).g, dt);

    if (Math.random() < Math.min(0.85, 0.28 + p.slidePower * 0.06)) {
      addBlastRing({
        x: gridToScreenX(p.x - p.slideDir * 0.45),
        y: gridToScreenY(p.y) - 8,
        radius: 6,
        maxRadius: 24 + p.slidePower * 3,
        duration: 0.22,
        color: '#e6fbff',
        ground: true,
      });
    }

    if (
      opponent.respawnTimer <= 0 &&
      p.slideHitCooldown <= 0 &&
      Math.abs(opponent.x - p.x) <= 1.55 &&
      Math.abs(opponent.y - p.y) <= 1.45
    ) {
      const power = p.slidePower;
      const knockDist = 1.8 + power * 0.35;
      const hit = resolveValidHit(p, opponent, knockDist, p.slideDir, {
        liftY: 6.5 + power * 0.55,
        hopHeight: 0.3,
        percentGain: Math.round(18 + power * 1.8),
      });
      if (hit) {
        p.slideHitCooldown = 0.52;
        state.shakeTimer = Math.max(state.shakeTimer, 0.14 + power * 0.018);
        state.shakeAmp = Math.max(state.shakeAmp, 5 + power * 0.75);
        sfx.heavy();
        addCallout(opponent, `企鹅冲撞！ 滑力 ${Math.round(power * 10)}%`, '#d6f6fa', 0.85);
      }
    }
    return true;
  }

  if (grounded(p) && ['idle', 'walk'].includes(p.action) && direction !== 0) {
    if (p.slideDir !== direction) p.slideHold = 0;
    p.slideDir = direction;
    p.slideHold = (p.slideHold || 0) + dt;
    if (p.slideHold >= 0.3) {
      p.action = 'penguinSlide';
      p.actionTimer = 0;
      p.slidePower = 0;
      p.slideHitCooldown = 0;
      p.slideReleaseTimer = 0;
      p.facing = direction;
      playTone('triangle', 320, 620, 0.14, 0.06);
      addCallout(p, '肚皮滑行！', '#d6f6fa', 0.6);
      return true;
    }
  } else {
    p.slideHold = 0;
  }
  return false;
}
