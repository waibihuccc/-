// ===== 永恒佐助 (storm) 专属模块：斜向落雷、须佐骨爪抛投、长按强化双形态与假动作取消 =====
import {
  TILE_WIDTH,
  BOLT_DELAY,
  BOLT_END,
  STORM_HOLD,
} from '../config/constants.js';
import {
  state,
  keys,
  justPressed,
  currentStage,
  hitGain,
  skillOf,
  finishCopy,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
} from '../core/state.js';
import { sfx, playTone, playNoise } from '../core/audio.js';
import { tileAt, grounded, damageFloor } from '../core/stage.js';
import {
  autoAimFacing,
  perfectShield,
  skillArmor,
  counterPhase,
  gainGrit,
  resolveValidHit,
} from '../core/combat.js';
import { stepGravity } from '../core/physics.js';

function clampSafeX(x) {
  const st = currentStage();
  return Math.max(st.blastLeft + 3, Math.min(st.blastRight - 3, x));
}

export const boltX = (b, y) => b.x + b.slope * (b.y + 1.5 - y);

export function advanceStorm(p, q, dt) {
  p.shock = Math.max(0, p.shock - dt);
  if (p.burn > 0) {
    const ticks = Math.ceil(p.burn / 0.5);
    p.burn = Math.max(0, p.burn - dt);
    if (Math.ceil(p.burn / 0.5) < ticks && !perfectShield(p) && p.respawnTimer <= 0) {
      p.knockbackPercent += hitGain(5);
      gainGrit(p, 0.45);
      p.ember = 0.16;
    }
  }
  p.ember = Math.max(0, (p.ember || 0) - dt);
  if (p.stormTrail) {
    p.stormTrail.age += dt;
    if (p.stormTrail.age > p.stormTrail.dur) p.stormTrail = null;
  }

  const b = p.bolt;
  if (b) {
    b.age += dt;
    const bDelay = b.delay ?? BOLT_DELAY;
    const bEnd = b.end ?? BOLT_END;
    const bRange = b.range ?? 1.75;
    if (!b.hit && b.age >= bDelay) {
      b.hit = true;
      sfx.crack();
      playNoise(0.34, b.enhanced ? 0.18 : 0.13, 2200);
      state.shakeAmp = b.enhanced ? 10 : 6;
      state.shakeTimer = b.enhanced ? 0.24 : 0.16;
      const floors = state.levels.filter(y => tileAt(boltX(b, y), y)).slice(0, 2);
      for (const y of floors) {
        const tile = tileAt(boltX(b, y), y);
        const mid = (tile.left + tile.right) * 0.5;
        damageFloor(mid, y, b.enhanced ? 3 : 2);
        for (const d of [-1, 1]) damageFloor(mid + d * TILE_WIDTH, y, b.enhanced ? 2 : 1);
      }
      if (
        q.respawnTimer <= 0 &&
        Math.abs(q.x - boltX(b, q.y + 1.5)) <= bRange &&
        resolveValidHit(p, q, b.enhanced ? 2.1 : 1.8, Math.sign(q.x - p.x) || p.facing, {
          liftY: 6.5,
          percentGain: b.enhanced ? 22 : 20,
        })
      ) {
        q.shock = 3;
        if (b.enhanced) {
          // 强化雷刀：落雷麻痹定身停顿 0.36s 后，佐助瞬移切黑炎刀重斩
          p.boltFollowup = { age: 0, delay: 0.36, dir: Math.sign(q.x - p.x) || p.facing };
          q.shock = 3;
          q.penguinStun = Math.max(q.penguinStun || 0, 0.42);
          q.kbVx = 0;
          q.hitstunTimer = 0;
          q.vy = 0;
          state.hitFreeze = 0.048;
          state.shakeAmp = 11;
          state.shakeTimer = 0.22;
          addCallout(q, '麻痹定身！', '#7ee8ff', 0.55);
        } else {
          addCallout(q, '雷电麻痹', '#93ebff', 0.65);
        }
      }
    }
    if (b.age > bEnd) p.bolt = null;
  }

  // 强化雷刀二段：瞬移切黑炎刀抓取重斩
  if (p.boltFollowup) {
    const bf = p.boltFollowup;
    bf.age += dt;
    if (bf.age >= bf.delay) {
      p.boltFollowup = null;
      if (q.respawnTimer <= 0) {
        const fromX = p.x;
        const fromY = p.y;
        const dir = Math.sign(q.x - p.x) || bf.dir || p.facing;
        p.x = clampSafeX(q.x - dir * 1.15);
        p.y = q.y;
        p.vy = 0;
        p.airVx = 0;
        p.facing = dir;
        p.jumpsLeft = Math.max(1, p.jumpsLeft);
        p.stormTrail = {
          x0: fromX,
          y0: fromY,
          x1: p.x,
          y1: p.y,
          tx: q.x,
          ty: q.y,
          age: 0,
          dur: 0.34,
          color: '#58e2ff',
          accent: '#b15dff',
          cross: true,
        };
        p.flame = !p.borrowed;
        p.action = 'punch';
        p.actionTimer = 0;
        p.actionDuration = 0.28;
        const qx = gridToScreenX(q.x);
        const qy = gridToScreenY(q.y) - 54;
        addBlastRing({ x: qx, y: qy, radius: 12, maxRadius: 158, duration: 0.34, color: '#a855ff' });
        addBlastRing({ x: qx, y: qy, radius: 22, maxRadius: 98, duration: 0.24, color: '#6ceeff' });
        addBlastRing({ x: qx, y: qy, radius: 8, maxRadius: 64, duration: 0.18, color: '#1a0b2e' });
        q.invulnTimer = 0;
        q.hitProtection = false;
        q.penguinStun = 0;
        resolveValidHit(p, q, 3.0, dir, { isGrabThrow: true, liftY: 8.5, percentGain: 28 });
        q.burn = 3.5;
        state.hitFreeze = 0.065;
        state.shakeAmp = 13;
        state.shakeTimer = 0.26;
        sfx.heavy();
        sfx.crack();
        addCallout(q, '黑炎瞬斩 · 灼烧！', '#c588ff', 0.9);
      }
    }
  }

  // 黑炎强化抓取抛投后：飞出一段距离再瞬移追击三连组合拳
  if (p.stormCombo) {
    const sc = p.stormCombo;
    sc.age += dt;
    const hitTimes = [0.34, 0.47, 0.6];
    if (sc.hits < hitTimes.length && sc.age >= hitTimes[sc.hits]) {
      sc.hits++;
      if (q.respawnTimer <= 0) {
        const fromX = p.x;
        const fromY = p.y;
        const dir = sc.dir;
        p.x = clampSafeX(q.x - dir * 1.08);
        p.y = q.y;
        p.vy = 0;
        p.airVx = 0;
        p.facing = dir;
        p.jumpsLeft = Math.max(1, p.jumpsLeft);
        p.action = 'punch';
        p.actionTimer = 0;
        p.actionDuration = 0.16;
        q.invulnTimer = 0;
        q.hitProtection = false;
        const last = sc.hits === hitTimes.length;
        p.stormTrail = {
          x0: fromX,
          y0: fromY,
          x1: p.x,
          y1: p.y,
          tx: q.x,
          ty: q.y,
          age: 0,
          dur: last ? 0.38 : 0.22,
          color: last ? '#6ceeff' : '#c06dff',
          accent: last ? '#a855ff' : '#fff',
          cross: last,
        };
        resolveValidHit(p, q, last ? 2.9 : 0.95, dir, {
          liftY: last ? 9.5 : 5.2,
          percentGain: last ? 22 : 10,
        });
        const qx = gridToScreenX(q.x);
        const qy = gridToScreenY(q.y) - 54;
        addBlastRing({
          x: qx,
          y: qy,
          radius: 10,
          maxRadius: last ? 152 : 76,
          duration: last ? 0.34 : 0.22,
          color: last ? '#58e2ff' : '#b66dff',
        });
        if (last) {
          addBlastRing({ x: qx, y: qy, radius: 22, maxRadius: 112, duration: 0.28, color: '#b15dff' });
          addBlastRing({ x: qx, y: qy, radius: 6, maxRadius: 72, duration: 0.16, color: '#ffffff' });
          q.shock = 3.0;
          q.burn = Math.max(q.burn, 3);
          p.flame = false;
          state.hitFreeze = 0.065;
          state.shakeAmp = 13;
          state.shakeTimer = 0.26;
          sfx.heavy();
          sfx.crack();
          addCallout(q, '组合终结 · 麻痹！', '#93ebff', 0.9);
        } else {
          state.hitFreeze = 0.028;
          state.shakeAmp = 6;
          state.shakeTimer = 0.12;
          sfx.hit();
          addCallout(p, `追击连击 ${sc.hits}！`, '#e2baff', 0.48);
        }
      }
    }
    if (sc.age > 0.9 || (sc.hits >= hitTimes.length && sc.age > 0.7)) p.stormCombo = null;
  }

  const c = p.claw;
  if (!c) return;
  c.age += dt;
  if (!c.checked && c.age >= 0.2) {
    c.checked = true;
    if (
      q.respawnTimer > 0 ||
      !['idle', 'walk', 'jump', 'punch', 'airKick'].includes(p.action) ||
      Math.abs(q.x - p.x) > (c.enhanced ? 6.2 : 5.0) ||
      Math.abs(q.y - p.y) > 2.8 ||
      ['held', 'carry', 'pinned', 'pulled'].includes(q.action) ||
      q.invulnTimer > 0 ||
      skillArmor(q) ||
      q.baituBuffTimer > 0 ||
      counterPhase(q)
    ) {
      p.claw = null;
      return;
    }
    c.x = q.x;
    c.y = q.y;
    p.action = 'boneLift';
    q.action = 'boneCaught';
    p.attackPressed = q.attackPressed = false;
    p.actionTimer = q.actionTimer = 0;
    p.facing = c.dir;
    sfx.grab();
  }
  if (!c.checked) return;
  if (p.action !== 'boneLift' || q.action !== 'boneCaught') {
    if (q.action === 'boneCaught') q.action = 'jump';
    if (p.action === 'boneLift') p.action = 'jump';
    p.claw = null;
    return;
  }
  if (!grounded(p)) stepGravity(p, p.gravity, dt);
  const t = Math.min(1, (c.age - 0.2) / 0.36);
  const u = t * t * (3 - 2 * t);
  q.x = clampSafeX(c.x + (p.x + c.dir * 1.4 - c.x) * u);
  q.y = c.y + (p.y + 2.45 - c.y) * u;
  q.vy = 0;
  if (c.age < 0.68) return;
  const enhanced = c.enhanced;
  const dir = c.dir;
  p.claw = null;
  p.action = grounded(p) ? 'idle' : 'jump';
  q.action = 'jump';
  if (resolveValidHit(p, q, enhanced ? 2.4 : 3.1, dir, { isGrabThrow: true, percentGain: 24 }) && q.action === 'knockback') {
    q.burn = 3;
    sfx.heavy();
    if (enhanced) {
      // 强化抛投先飞出适中距离供佐助瞬移跟进三连拳
      q.kbVx = dir * 24;
      q.vy = 7.5;
      p.stormCombo = { age: 0, hits: 0, dir };
      addCallout(p, '须佐抛投 · 瞬移追击！', '#d39bff', 0.7);
    }
  }
}

export function castStormSkill(p, opponent, charged) {
  if (!['idle', 'walk', 'jump', 'punch'].includes(p.action)) return false;
  autoAimFacing(p, opponent, 6.2, 3.2);
  const fire = p.flame;
  const cd = fire ? (charged ? 10.0 : 6.5) : charged ? 10.5 : 7.5;
  p.flame = !fire && !p.borrowed;
  p.skillCooldown = cd;
  if (p.borrowed === 'storm') finishCopy(p, cd);
  if (fire) {
    p.claw = { age: 0, dir: p.facing, enhanced: charged };
    playTone('sawtooth', charged ? 90 : 110, 42, 0.31, charged ? 0.09 : 0.065);
    if (charged) addCallout(p, '须佐强化抓取！', '#c588ff', 0.7);
  } else {
    const delay = charged ? 0.15 : BOLT_DELAY;
    p.bolt = {
      age: 0,
      delay,
      end: delay + 0.22,
      range: charged ? 3.1 : 1.75,
      enhanced: charged,
      x: opponent.x,
      y: opponent.y,
      slope: 0.62 * (Math.sign(opponent.x - p.x) || p.facing),
    };
    playTone('triangle', charged ? 560 : 420, charged ? 1800 : 1450, delay, charged ? 0.11 : 0.085);
    if (charged) addCallout(p, '强化神速落雷！', '#7ee8ff', 0.7);
  }
  return true;
}

export function stormSkillInput(p, q, pressed, free) {
  if (skillOf(p) !== 'storm' || !free || p.skillCooldown > 0) {
    p.stormPress = null;
    return false;
  }
  const now = state.globalTime;
  if (pressed) {
    p.respawnShield = false;
    p.stormPress = { t: now, notified: false };
  }
  const press = p.stormPress;
  if (!press) return false;
  if (keys.has(p.keys.skill)) {
    // 按攻击键零 CD 假动作取消蓄力
    if (justPressed.has(p.keys.attack)) {
      p.stormPress = null;
      p.attackPressed = false;
      p.attackHoldTime = 0;
      playTone('triangle', 520, 240, 0.08, 0.05);
      addBlastRing({
        x: gridToScreenX(p.x),
        y: gridToScreenY(p.y) - 50,
        radius: 10,
        maxRadius: 46,
        duration: 0.2,
        color: '#dcd6e8',
      });
      addCallout(p, '取消蓄力', '#d8d2e6', 0.5);
      return true;
    }
    if (!press.notified && now - press.t >= STORM_HOLD) {
      press.notified = true;
      playTone('sine', p.flame ? 620 : 880, p.flame ? 980 : 1320, 0.09, 0.06);
      addCallout(p, '强化就绪！', p.flame ? '#d096ff' : '#7ee8ff', 0.5);
    }
    return false;
  }
  const charged = now - press.t >= STORM_HOLD;
  p.stormPress = null;
  return castStormSkill(p, q, charged);
}
