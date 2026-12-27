// ===== 角色插件调度注册中心：统一技能分发与帧末多角色协同系统步进 =====
import { PULL_WARNING } from '../config/constants.js';
import { COLORS } from '../config/constants.js';
import {
  state,
  skillOf,
  finishCopy,
  addCallout,
} from '../core/state.js';
import { skillCue } from '../core/audio.js';
import { summonRoots } from '../core/combat.js';
import { updateBlades } from './nail.js';
import { advanceStar, advanceFinal, activateBellowsSkill } from './bellows.js';
import { advanceStorm } from './storm.js';
import { beginGlide } from './gust.js';
import { activateCounterSkill, beginPull, advanceWave } from './counter.js';
import { tickBots } from './bomb.js';
import { activatePenguinSkill } from './penguin.js';
import {
  updateEcho,
  activateEchoSkill,
  activateBaituSkill,
  activateRitualSkill,
  activatePrimeSkill,
  checkTruckRam,
  takeSkill,
  activateKiteSkill,
} from './specials.js';

export function activateSkill(p, opponent) {
  const skill = skillOf(p);
  p.respawnShield = false;
  p.angelPadTimer = 0;

  if (skill === 'penguin') return activatePenguinSkill(p, opponent);
  if (skill === 'nail') return false;  // 由 bladeInput 长短按托管
  if (skill === 'storm') return false; // 由 stormSkillInput 长短按托管
  if (skill === 'gust') return p.skillCooldown <= 0 && beginGlide(p, opponent);
  if (skill === 'steal') return p.baituPhaseTimer <= 0 && p.skillCooldown <= 0 && takeSkill(p, opponent);

  if (p.skillCooldown > 0) return false;
  if (skill === 'bellows') return activateBellowsSkill(p, opponent);

  p.attackPressed = false;
  p.attackHoldTime = 0;

  let casted = false;
  if (skill === 'ritual') casted = activateRitualSkill(p, opponent);
  else if (skill === 'counter') casted = activateCounterSkill(p, opponent);
  else if (skill === 'prime') return activatePrimeSkill(p);
  else if (skill === 'kite') casted = activateKiteSkill(p);
  else if (skill === 'echo') casted = activateEchoSkill(p, opponent);
  else if (skill === 'baitu') casted = activateBaituSkill(p);

  if (!casted) return false;
  skillCue(skill);
  if (p.borrowed) {
    if (skill !== 'baitu') finishCopy(p, p.skillCooldown);
    else p.borrowed = null;
  }
  return true;
}

export function updatePreFrameFighterSystems(dt) {
  if (!state.timeStop) {
    for (const p of state.players) {
      if (p.charId === 'bomb' && p.respawnTimer <= 0) tickBots(p, dt);
    }
  }
  const [p0, p1] = state.players;
  advanceWave(p0, p1, dt);
  advanceWave(p1, p0, dt);
}

export function updatePostFrameFighterSystems(origins, dt) {
  for (const player of state.players) {
    if (player.respawnTimer > 0) continue;
    if (player.charId === 'gust' && ['walk', 'jump', 'glide', 'idle'].includes(player.action)) {
      player.windCharge = Math.min(10, player.windCharge + Math.abs(player.x - origins[player.id]));
    }
  }

  for (const p of state.players) {
    checkTruckRam(p, origins, dt);
  }

  for (const p of state.players) {
    if (p.respawnTimer > 0) continue;
    if (p.action === 'starDive') advanceStar(p, state.players[1 - p.id], dt);
    else if (p.action === 'inflate') advanceFinal(p, state.players[1 - p.id], dt);
  }

  for (const p of state.players) {
    updateEcho(p, state.players[1 - p.id]);
    updateBlades(p, dt);
  }

  for (const p of state.players) {
    advanceStorm(p, state.players[1 - p.id], dt);
  }

  // 双方完成位移后再统一结算腕豪拉人与带土树刺
  for (const p of state.players) {
    if (
      state.phase !== 'playing' ||
      p.action !== 'windPunch' ||
      p.pullChecked ||
      p.actionTimer < PULL_WARNING
    ) {
      continue;
    }
    p.pullChecked = true;
    beginPull(p, state.players[1 - p.id]);
  }

  for (const p of state.players) {
    if (!p.summonPending || state.phase !== 'playing') continue;
    p.summonPending = false;
    summonRoots(state.players[1 - p.id]);
  }

  for (const p of state.players) {
    if (p.baituPhaseTimer <= 0 || p.action === 'pinned') continue;
    p.baituPhaseTimer = Math.max(0, p.baituPhaseTimer - dt);
    if (p.baituPhaseTimer === 0) {
      addCallout(p, '虚化落空', COLORS.uiMuted, 0.55);
    }
  }
}
