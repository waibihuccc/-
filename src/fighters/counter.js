// ===== 腕豪 (counter) 专属模块：强手猎颅拉回、豪意值黄金真伤轰拳与满豪意全程碎台 =====
import {
  BASE_KNOCKBACK_LIMIT,
  PULL_WARNING,
  PULL_HEIGHT,
  PULL_TIME,
  WAVE_TIME,
  WAVE_RANGE,
  PULL_RANGE,
} from '../config/constants.js';
import {
  state,
  hitGain,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
} from '../core/state.js';
import { sfx, playTone } from '../core/audio.js';
import { tileAt, grounded, damageFloor } from '../core/stage.js';
import {
  autoAimFacing,
  wavePower,
  skillArmor,
  counterPhase,
  resolveValidHit,
} from '../core/combat.js';

export function activateCounterSkill(p, opponent) {
  autoAimFacing(p, opponent, PULL_RANGE, PULL_HEIGHT + 0.5);
  p.action = 'windPunch';
  p.actionTimer = 0;
  p.actionDuration = WAVE_TIME + 0.24;
  p.lockedGrit = p.grit || 0;
  p.pull = null;
  p.pullChecked = false;
  p.attackHitDone = false;
  p.angelPadTimer = 0;
  p.vy = Math.max(0, p.vy * 0.2);
  p.airVx *= 0.25;
  p.skillCooldown = 7.5;
  playTone('triangle', 90, 330, WAVE_TIME, 0.08);
  return true;
}

export function beginPull(p, target) {
  p.pull = null;
  if (
    target.respawnTimer > 0 ||
    Math.abs(target.x - p.x) > PULL_RANGE ||
    target.y - p.y >= PULL_HEIGHT ||
    target.y < p.y - 1.45 ||
    ['held', 'carry', 'pinned'].includes(target.action) ||
    target.invulnTimer > 0 ||
    skillArmor(target) ||
    target.baituBuffTimer > 0 ||
    counterPhase(target)
  ) {
    return;
  }
  p.pull = { id: target.id, x: target.x, y: target.y };
  target.action = 'pulled';
  target.actionTimer = target.vy = target.kbVx = target.hitstunTimer = target.attackHoldTime = 0;
  target.attackPressed = false;
  sfx.grab();
  addCallout(p, '强手猎颅 · ×2！', '#ffe0ed', 0.65);
}

export function updateWindPunch(p, opponent, direction, dt) {
  if (!p.pullChecked && direction) p.facing = direction;
  p.actionTimer += dt;
  // 蓄拳期间短暂滞空悬停，支持多层浮岛空战释放
  if (!grounded(p)) p.vy = Math.max(-1.5, p.vy - 8 * dt);

  const caught = p.pull?.id === opponent.id && opponent.action === 'pulled';
  if (caught) {
    const progress =
      1 - Math.pow(1 - Math.min(1, (p.actionTimer - PULL_WARNING) / (PULL_TIME - PULL_WARNING)), 2);
    opponent.x = p.pull.x + (p.x + p.facing * 0.9 - p.pull.x) * progress;
    opponent.y = p.pull.y * (1 - progress) + p.y * progress;
    opponent.actionTimer = p.actionTimer;
  }
  if (!p.attackHitDone && p.actionTimer >= WAVE_TIME) {
    p.attackHitDone = true;
    const usedGrit = Math.max(p.lockedGrit || 0, p.grit || 0);
    p.grit = 0;
    p.gritHold = 0;
    p.lockedGrit = 0;
    p.wave = {
      x: p.x,
      y: p.y,
      dir: p.facing,
      caught,
      grit: usedGrit,
      power: wavePower(p, usedGrit) * (caught ? 1.55 : 1),
      travel: 0,
      spent: false,
      floor: grounded(p) ? p.y : null,
      originTile: tileAt(p.x, p.y),
    };
    if (caught) {
      opponent.action = 'idle';
      p.pull = null;
      advanceWave(p, opponent, 0.025);
    }
    sfx.throwWhoosh();
    playTone('sawtooth', usedGrit >= 95 ? 240 : 170, 38, 0.28, usedGrit >= 95 ? 0.13 : 0.09);
  }
  if (p.actionTimer >= p.actionDuration) {
    p.action = grounded(p) ? 'idle' : 'jump';
    p.actionTimer = 0;
  }
}

export function advanceWave(p, target, dt) {
  const w = p.wave;
  if (!w || state.timeStop) return;
  const last = w.travel;
  w.travel = Math.min(WAVE_RANGE, w.travel + dt * 36);
  const gritRatio = (w.grit || 0) / 100;
  const fullGrit = (w.grit || 0) >= 95;

  if (w.floor !== null && !(w.caught && fullGrit)) {
    const maxTiles = 1 + Math.floor(gritRatio * 2);
    w.brokenTiles = w.brokenTiles || new Set();
    if (w.brokenTiles.size < maxTiles) {
      for (const tile of state.tiles) {
        if (w.brokenTiles.size >= maxTiles) break;
        if (
          Math.abs(tile.y - w.floor) > 0.04 ||
          tile.broken ||
          tile === w.originTile ||
          w.brokenTiles.has(tile)
        ) {
          continue;
        }
        const d = w.dir > 0 ? tile.left - w.x : w.x - tile.right;
        if (d >= 0 && d <= w.travel) {
          w.brokenTiles.add(tile);
          damageFloor((tile.left + tile.right) / 2, tile.y, fullGrit ? 3 : gritRatio >= 0.5 ? 2 : 1);
        }
      }
    }
  }

  const dx = (target.x - w.x) * w.dir;
  const dy = Math.abs(target.y - w.y);
  if (target.respawnTimer <= 0 && !w.spent && dx >= last - 0.5 && dx <= w.travel + 0.6 && dy <= 1.75) {
    w.spent = true;
    const centerTrue = (w.caught || dy <= 0.85) && (w.grit || 0) >= 20;
    const waveLimit =
      w.caught && fullGrit ? 9.5 : Math.max(w.power, BASE_KNOCKBACK_LIMIT * (w.caught ? 1.45 : 1.15));
    const bonusRaw = centerTrue ? Math.round(24 + 44 * gritRatio) : Math.round(14 + 22 * gritRatio);

    const hit = resolveValidHit(p, target, w.power, w.dir, {
      liftY: 7.5,
      waveLimit,
      ignoreDefense: centerTrue,
      noPercent: true,
    });
    if (hit) {
      const bonusPct = hitGain(bonusRaw);
      target.knockbackPercent += bonusPct;
      if (centerTrue) {
        addCallout(
          target,
          (fullGrit && w.caught ? '满豪意黄金真伤！ +' : '中心真伤 +') + bonusPct + '%',
          '#ffd84d',
          0.95
        );
      } else {
        addCallout(target, '蓄意轰拳 +' + bonusPct + '%', '#ffacc7', 0.7);
      }
      if (target.action === 'knockback' && w.caught && fullGrit && w.floor !== null) {
        target.kbShatter = { floor: w.floor, lastX: w.x };
      }
      state.shakeTimer = fullGrit ? 0.3 : 0.18;
      state.shakeAmp = (fullGrit ? 9 : 4) + w.power * 0.75;
      state.hitFreeze = centerTrue ? 0.08 : 0.055;
      sfx.heavy();
      if (centerTrue) sfx.crack();
      addBlastRing({
        x: gridToScreenX(target.x),
        y: gridToScreenY(target.y) - 48,
        radius: 18,
        maxRadius: 34 * w.power,
        duration: 0.32,
        color: centerTrue ? '#ffd84d' : '#ffacc7',
      });
      if (fullGrit) {
        addBlastRing({
          x: gridToScreenX(target.x),
          y: gridToScreenY(target.y) - 48,
          radius: 10,
          maxRadius: 22 * w.power,
          duration: 0.22,
          color: '#ffffff',
        });
      }
    }
  }
  if (w.travel >= WAVE_RANGE) p.wave = null;
}
