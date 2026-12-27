// ===== 水门 (nail) 专属模块：飞雷神苦无、空间穿身线、三闪与金光防反螺旋丸 =====
import {
  NAIL_SKILL_CD,
  GOLD_HOLD,
  HIT_PERCENT,
} from '../config/constants.js';
import {
  state,
  keys,
  currentStage,
  hitGain,
  cooldownRate,
  skillOf,
  finishCopy,
  gridToScreenX,
  gridToScreenY,
  addCallout,
} from '../core/state.js';
import { sfx, skillCue, playTone } from '../core/audio.js';
import { tileAt, grounded, damageFloor } from '../core/stage.js';
import {
  autoAimFacing,
  skillArmor,
  counterPhase,
  gainGrit,
  reflectRitual,
  goldBurst,
  resolveValidHit,
} from '../core/combat.js';

function clampSafeX(x) {
  const st = currentStage();
  return Math.max(st.blastLeft + 3, Math.min(st.blastRight - 3, x));
}

export function traceStep(p, x, y, color) {
  p.stepTrace = { x: p.x, y: p.y, tx: x, ty: y, color, until: state.globalTime + 0.26 };
  p.x = x;
  p.y = y;
  p.iceSpeed = p.footSpeed = p.airVx = p.vy = p.attackHoldTime = 0;
  p.angelPadTimer = 0;
  p.attackPressed = false;
  sfx.throwWhoosh();
}

export function chargeGold(p) {
  p.goldCharges = Math.min(3, (p.goldCharges || 0) + 1);
  p.goldReady = p.goldCharges > 0;
  addCallout(p, `防反突进斩 ${p.goldCharges}/3`, '#ffe066', 0.55);
  goldBurst(p.x, p.y, '#ffcb32', 58);
  playTone('triangle', 720, 1550, 0.14, 0.07);
}

export function updateBlades(p, dt) {
  const now = state.globalTime;
  p.flashes = p.flashes.filter(t => now - t <= 3.2);
  p.blades = p.blades.filter(b => now < b.land || tileAt(b.x, b.y));
  if (p.charId === 'nail' && ['walk', 'idle', 'jump'].includes(p.action)) {
    const i = p.blades.findIndex(b => b.land <= now && Math.abs(p.x - b.x) < 0.85 && Math.abs(p.y - b.y) < 0.85);
    if (i >= 0) {
      p.blades.splice(i, 1);
      chargeGold(p);
    }
  }
  if (p.ammo < 3 && (p.recharge -= dt * cooldownRate()) <= 0) {
    p.ammo++;
    p.recharge = NAIL_SKILL_CD;
  }
}

export function throwBlade(p, dx, dy) {
  if (!p.ammo) {
    addCallout(p, '苦无装填中', '#ffda67', 0.4);
    return;
  }
  const dir = dx || p.facing;
  const maxY = dy > 0 ? p.y + 11 : dy < 0 ? p.y - 0.2 : p.y + 3.5;
  const tx = p.x + dir * (dy < 0 ? 4.5 : 9.5);
  let best = null;
  let score = Infinity;
  for (const tile of state.tiles) {
    if (tile.broken || tile.warning || tile.y > maxY) continue;
    const x = (tile.left + tile.right) / 2;
    const dist = (x - p.x) * dir;
    if (dist < 0.3 || dist > 16) continue;
    const cost = Math.abs(x - tx) + (dy > 0 ? -tile.y * 2.6 : dy < 0 ? tile.y * 2.2 : Math.abs(tile.y - p.y) * 1.6);
    if (cost < score) {
      best = { x, y: tile.y };
      score = cost;
    }
  }
  if (!best) {
    addCallout(p, '前方无落点', '#ffda67', 0.4);
    return;
  }
  if (p.ammo === 3) p.recharge = NAIL_SKILL_CD;
  p.ammo--;
  p.blades.push({ ...best, ox: p.x, oy: p.y + 1.5, land: state.globalTime + 0.24 });
  if (p.blades.length > 3) p.blades.shift();
  sfx.throwWhoosh();
}

function strikeBladeLine(p, q) {
  if (q.respawnTimer > 0) return;
  const tr = p.stepTrace;
  const line = (tr.line = {
    x: gridToScreenX(tr.x),
    y: gridToScreenY(tr.y) - 55,
    tx: gridToScreenX(tr.tx),
    ty: gridToScreenY(tr.ty) - 16,
  });
  const cx = gridToScreenX(q.x);
  const feet = gridToScreenY(q.y);
  let near = 0;
  let far = 1;
  for (const [start, delta, min, max] of [
    [line.x, line.tx - line.x, cx - 18, cx + 18],
    [line.y, line.ty - line.y, feet - 96, feet - 2],
  ]) {
    if (Math.abs(delta) < 0.001) {
      if (start < min || start > max) return;
      continue;
    }
    const a = (min - start) / delta;
    const b = (max - start) / delta;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return;
  }
  if (q.invulnTimer > 0 || skillArmor(q) || ['held', 'carry'].includes(q.action) || counterPhase(q)) return;
  const base = HIT_PERCENT;
  const gain = hitGain(base);
  q.knockbackPercent += gain;
  gainGrit(q, 0.85);
  state.validHits++;
  reflectRitual(p, q, base);
  const t = (near + far) / 2;
  line.hit = { x: line.x + (line.tx - line.x) * t, y: line.y + (line.ty - line.y) * t };
  addCallout(q, `穿身闪 +${gain}%`, '#ffdc64', 0.5);
  playTone('triangle', 1450, 530, 0.1, 0.06);
}

export function blink(p, q, dx, dy) {
  const now = state.globalTime;
  let x;
  let y;
  const chase = !dx && !dy && p.markUntil > now && (p.marks || 0) > 0 && q.respawnTimer <= 0;
  if (chase) {
    p.marks = Math.max(0, (p.marks || 0) - 1);
    if (p.marks === 0) p.markUntil = 0;
    else addCallout(p, `追击 · 剩${p.marks}印`, '#ffe066', 0.5);
    const sign = Math.sign(q.x - p.x) || p.facing;
    x = q.x + sign * 0.95;
    y = q.y;
  } else {
    let best = null;
    let score = Infinity;
    for (const b of p.blades) {
      if (b.land > now || !tileAt(b.x, b.y)) continue;
      const u = b.x - p.x;
      const v = b.y - p.y;
      if ((dx && u * dx <= 0) || (dy && v * dy <= 0)) continue;
      const cost = Math.hypot(u, v);
      if (cost < score) {
        score = cost;
        best = b;
      }
    }
    if (!best) {
      addCallout(p, '长按投苦无 · 普攻挂印追击', '#ffda67', 0.5);
      return;
    }
    x = best.x;
    y = best.y;
    p.blades.splice(p.blades.indexOf(best), 1);
  }

  traceStep(p, clampSafeX(x), y, '#ffdc64');
  p.jumpsLeft = Math.max(1, p.jumpsLeft);
  if (!chase) {
    strikeBladeLine(p, q);
    if (p.charId === 'nail') chargeGold(p);
  }
  p.facing = Math.sign(q.x - p.x) || p.facing;
  p.action = grounded(p) ? 'idle' : 'jump';
  p.actionTimer = p.windFlight = 0;
  p.invulnTimer = Math.max(0.1, p.invulnTimer);
  p.flashes.push(now);
  p.triple = p.flashes.length >= 3;
  if (p.triple) p.flashes = [];
  if (p.flashUntil <= now) p.flashCharges = 0;
  p.flashCharges = Math.min(3, (p.flashCharges || 0) + 1);
  p.flashUntil = now + 3.2;
  addCallout(p, `强化闪击 ${p.flashCharges}/3`, '#ffe066', 0.55);
  p.skillCooldown = 0.16;
  if (p.borrowed === 'nail') {
    finishCopy(p, 0.4);
    p.blades = [];
    p.markUntil = 0;
    p.marks = 0;
  }
  skillCue('nail');
}

export function bladeInput(p, q, pressed, free) {
  if (skillOf(p) !== 'nail' || !free || p.skillCooldown > 0) {
    p.bladePress = null;
    return false;
  }
  const k = p.keys;
  const now = state.globalTime;
  const dx = Number(keys.has(k.right)) - Number(keys.has(k.left));
  const dy = Number(keys.has(k.up)) - Number(keys.has(k.down));
  if (pressed) {
    p.respawnShield = false;
    p.invulnTimer = p.respawnShield ? p.invulnTimer : Math.min(p.invulnTimer, 0.12);
    p.bladePress = { t: now, dx, dy };
  }
  const press = p.bladePress;
  if (!press) return false;
  if (now - press.t >= 0.23) {
    p.bladePress = null;
    throwBlade(p, dx || press.dx, dy || press.dy);
  } else if (!keys.has(k.skill)) {
    p.bladePress = null;
    blink(p, q, dx || press.dx, dy || press.dy);
    return true;
  }
  return false;
}

export function advanceGold(p, q, dt, skillJust) {
  const t = (p.actionTimer += dt);
  if (p.action === 'goldRush') {
    p.x = clampSafeX(p.goldOrigin + p.facing * 4.2 * Math.min(1, t / 0.2));
    const along = (q.x - p.goldOrigin) * p.facing;
    if (
      q.respawnTimer <= 0 &&
      along >= -0.6 &&
      along <= Math.abs(p.x - p.goldOrigin) + 1.6 &&
      Math.abs(q.y - p.y) < 2.2
    ) {
      p.goldContact = true;
    }
    if (t < 0.2) return;
    if (p.goldContact) {
      resolveValidHit(p, q, p.goldTriple ? 3.6 : 1.75, p.facing, {
        basic: true,
        liftY: 7.5,
        percentGain: p.goldTriple ? 32 : 22,
      });
    }
  } else if (p.action === 'goldGuard') {
    p.goldChoice = p.goldChoice || skillJust;
    if (p.goldChoice && p.skillCooldown <= 0) {
      p.action = 'goldDrop';
      p.actionTimer = 0;
      p.skillCooldown = p.cooldownTotal = NAIL_SKILL_CD;
      p.dropBlade = { x: p.x, y: p.y };
      p.invulnTimer = 0.62;
      sfx.throwWhoosh();
      return;
    }
    if (t < 0.3) return;
    const side = -(q.facing || 1);
    traceStep(p, clampSafeX(q.x + side * 1.15), q.y, '#fff18a');
    p.facing = -side;
    p.goldCut = state.globalTime + 0.25;
    resolveValidHit(p, q, 2.5, p.facing, { basic: true, liftY: 8, percentGain: 26 });
    goldBurst(q.x, q.y, '#ffe663', 68);
    p.invulnTimer = 0.14;
  } else {
    const b = p.dropBlade;
    if (t < 0.22) return;
    if (!b.locked) {
      b.locked = true;
      p.actionTimer = 0.22;
      state.hitFreeze = GOLD_HOLD;
      playTone('triangle', 1720, 880, 0.27, 0.095);
      playTone('sine', 112, 38, 0.24, 0.14);
      return;
    }
    if (!b.warped) {
      b.warped = true;
      traceStep(p, clampSafeX(q.x - p.facing * 0.65), q.y + 3.6, '#ffe352');
      goldBurst(p.x, p.y, '#fff4a0', 62);
      playTone('sine', 270, 1200, 0.24, 0.095);
    }
    const dive = Math.min(1, Math.max(0, (t - 0.4) / 0.16)) ** 2;
    p.x = clampSafeX(q.x - p.facing * 0.65);
    p.y = q.y + 3.6 - 1.65 * dive;
    if (t < 0.56) return;
    if (resolveValidHit(p, q, 3.6, p.facing, { flash: true, percentGain: 34 }) && q.action === 'knockback') {
      damageFloor(q.x, q.y, 2);
      if (!grounded(q)) q.vy = -16;
    }
    for (const c of ['#52cfff', '#fff']) goldBurst(q.x, q.y, c, c === '#fff' ? 84 : 156);
    state.hitFreeze = 0.08;
    state.shakeAmp = 11;
    state.shakeTimer = 0.22;
    sfx.heavy();
    sfx.crack();
    p.vy = 6.5;
    p.jumpsLeft = Math.max(1, p.jumpsLeft);
    p.dropBlade = null;
  }
  p.action = grounded(p) ? 'idle' : 'jump';
  p.actionTimer = 0;
}

export function flashAttack(p, q) {
  autoAimFacing(p, q);
  const triple = p.triple;
  const air = !grounded(p);
  p.flashCharges = Math.max(0, (p.flashCharges || 1) - 1);
  if (p.flashCharges === 0) {
    p.flashUntil = 0;
    p.triple = false;
  } else {
    p.flashUntil = state.globalTime + 3.2;
    if (triple) p.triple = false;
    addCallout(p, `剩强化 ${p.flashCharges}/3`, '#ffe066', 0.45);
  }
  const k = p.keys;
  const dir = Number(keys.has(k.right)) - Number(keys.has(k.left)) || Math.sign(q.x - p.x) || p.facing;
  const down = triple ? keys.has(k.down) : air && keys.has(k.down);
  p.facing = Math.sign(q.x - p.x) || dir;
  p.attackPressed = false;
  p.action = air ? 'airKick' : 'punch';
  p.actionDuration = 0.22;
  p.actionTimer = 0.07;
  p.attackHitDone = true;
  p.kickAngle = down ? 0.9 : 0;
  p.flashEffect = { until: state.globalTime + 0.24, triple, x: p.x, y: p.y };
  sfx.throwWhoosh();
  if (q.respawnTimer > 0 || Math.abs(q.x - p.x) > 3.6 || Math.abs(q.y - p.y) > 2.6) return;
  if (
    resolveValidHit(p, q, triple ? 3.5 : 1.4, triple ? dir : p.facing, {
      basic: true,
      flash: true,
      liftY: down ? 0 : 6.5,
      percentGain: triple ? 32 : 20,
    }) &&
    q.action === 'knockback'
  ) {
    if (down) {
      if (!grounded(q)) q.vy = -15;
      damageFloor(q.x, q.y, triple ? 2 : 1);
    }
    if (triple) {
      sfx.heavy();
      state.shakeAmp = 7;
      state.shakeTimer = 0.16;
    }
  }
}
