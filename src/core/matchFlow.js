// ===== 对局生命周期、3命决胜流转、选人切场与训练场/结算终结特写回放 =====
import { W, PLATFORM_Y, FIRST_WEAR, RITUAL_KO } from '../config/constants.js';
import { CLASSIC_STAGE_COUNT, RUSH_WORLD } from '../config/stages.js';
import { ROSTER } from '../config/roster.js';
import {
  state,
  camera,
  keys,
  justPressed,
  roundFighter,
  createPlayer,
  interruptFighterSkills,
  addCallout,
} from './state.js';
import { sfx, playTone } from './audio.js';
import { resetTerrain } from './stage.js';

export function enterSelectPhase() {
  state.phase = 'select';
  state.world = 0;
  state.rush = false;
  state.training = false;
  state.koOutroTimer = 0;
  state.finishReturnPhase = null;
  keys.clear();
  justPressed.clear();
  state.mouseSlot = 0;
  state.selectIndex = state.selectIndex.map(i => Math.min(ROSTER.length - 1, i));
  state.selectReady = [false, false];
  state.callouts = [];
  state.blastRings = [];
  state.smokePuffs = [];
  state.koBlasts = [];
  state.timeStop = null;
}

export function resetRound() {
  state.ritualKO = null;
  state.finish = null;
  state.finishReturnPhase = null;
  state.koOutroTimer = 0;
  state.world = state.rush
    ? RUSH_WORLD
    : state.training
      ? 0
      : Math.floor(Math.random() * CLASSIC_STAGE_COUNT);
  resetTerrain();
  Object.assign(camera, { x: W / 2, y: PLATFORM_Y - 64, zoom: state.rush ? 0.52 : 0.58 });
  state.roundStarted = performance.now();
  state.elapsed = 0;
  state.nextWear = FIRST_WEAR;
  state.heatTicks = 0;
  state.phase = 'playing';
  state.roundWinner = null;
  state.matchWinner = null;
  state.validHits = 0;
  state.shakeTimer = 0;
  state.shakeAmp = 0;
  state.hitFreeze = 0;
  state.callouts = [];
  state.blastRings = [];
  state.smokePuffs = [];
  state.koBlasts = [];
  state.timeStop = null;
  state.players = [
    createPlayer(0, roundFighter(0)),
    createPlayer(1, roundFighter(1)),
  ];
}

export function initializeMatch() {
  state.scores = [0, 0];
  state.roundNumber = 1;
  state.matchWinner = null;
  resetRound();
}

export function startNextRound() {
  state.roundNumber += 1;
  resetRound();
}

export function startMatchFromSelect(rush = false) {
  state.rush = rush;
  state.training = false;
  initializeMatch();
  state.phase = 'intro';
  state.introTime = 0;
  justPressed.clear();
  sfx.throwWhoosh();
}

export function startTrainingFromSelect() {
  state.rush = false;
  state.training = true;
  initializeMatch();
  state.phase = 'playing';
  state.elapsed = 0;
  state.roundStarted = performance.now();
  keys.clear();
  justPressed.clear();
  sfx.uiConfirm();
}

export function finishIntro() {
  state.phase = 'playing';
  state.roundStarted = performance.now();
  keys.clear();
  justPressed.clear();
}

export function endRound(winner) {
  if (state.training) {
    state.finish = null;
    state.ritualKO = null;
    state.phase = 'playing';
    state.hitFreeze = state.shakeTimer = 0;
    if (state.players.length === 2) {
      state.players[0].x = -8;
      state.players[0].y = 0;
      state.players[0].vy = 0;
      state.players[0].action = 'idle';
      state.players[1].x = 8;
      state.players[1].y = 0;
      state.players[1].vy = 0;
      state.players[1].action = 'idle';
    }
    justPressed.clear();
    return;
  }

  // 若是从决胜结算界面按 T 欣赏胜者终结动画，播放完原路返回决胜结算界面，不重复计分
  if (state.finishReturnPhase === 'matchOver') {
    state.finishReturnPhase = null;
    state.finish = null;
    state.ritualKO = null;
    state.phase = 'matchOver';
    state.hitFreeze = state.shakeTimer = 0;
    justPressed.clear();
    return;
  }

  state.roundWinner = winner;
  state.matchWinner = winner;
  if (winner !== null) {
    state.scores[winner] += 1;
  }
  state.phase = 'matchOver';
  state.hitFreeze = state.shakeTimer = 0;
  justPressed.clear();
}

// 支持在【训练场 (按 T / Y)】或【3命决胜结算画面 (按 T)】一键欣赏胜者专属终结动画！
export function triggerFinishShowcase(winnerSlot = 0, exec = false, returnToMatchOver = false) {
  if (!state.players.length) return;
  const w = winnerSlot ?? 0;
  const pWin = state.players[w];
  const pLose = state.players[1 - w];

  state.finishReturnPhase = returnToMatchOver ? 'matchOver' : null;
  for (const pl of state.players) {
    pl.penguinTimer = 0;
    pl.penguinStun = 0;
    pl.respawnTimer = 0;
    pl.x = Math.max(-14, Math.min(14, pl.x));
    pl.y = Math.max(0, Math.min(6, pl.y));
    pl.vy = 0;
    pl.kbVx = 0;
    if (pl.action === 'laserBeam' || pl.action === 'knockback') pl.action = 'idle';
  }

  if (exec && pWin.charId === 'ritual') {
    pLose.knockbackPercent = Math.max(pLose.knockbackPercent, RITUAL_KO);
    state.ritualKO = { winner: w, value: pLose.knockbackPercent, t: 0 };
    state.phase = 'ritualFinish';
    state.hitFreeze = state.shakeTimer = 0;
    justPressed.clear();
    playTone('sine', 175, 36, 0.54, 0.15);
    return;
  }

  const values = [0, 0];
  values[w] = pWin.knockbackPercent;
  values[1 - w] = Math.max(pLose.knockbackPercent, pWin.knockbackPercent + 120);

  state.finish = {
    t: 0,
    values,
    winner: w,
    giantPunch: pWin.charId === 'bellows',
    awakened: pWin.awake,
    blink: pWin.charId === 'nail',
    warp: pWin.charId === 'baitu',
    ritual: pWin.charId === 'ritual',
    bomb: pWin.charId === 'bomb',
    penguin: pWin.charId === 'penguin',
    storm: pWin.charId === 'storm',
  };
  state.phase = 'finish';
  state.hitFreeze = state.shakeTimer = 0;
  state.timeStop = null;
  justPressed.clear();
}

export function resetTrainingDummy() {
  if (!state.training || state.players.length < 2) return;
  const p0 = state.players[0];
  const p1 = state.players[1];
  p0.skillCooldown = 0;
  p0.cooldownTotal = 0;
  p0.starCooldown = 0;
  interruptFighterSkills(p1);
  p1.x = Math.max(-24, Math.min(24, p0.x + p0.facing * 4.5));
  p1.y = p0.y;
  p1.vy = 0;
  p1.airVx = 0;
  p1.kbVx = 0;
  p1.hitstunTimer = 0;
  p1.knockbackPercent = 0;
  p1.action = 'idle';
  p1.actionTimer = 0;
  p1.invulnTimer = 0;
  p1.hitProtection = false;
  p1.pinnedTimer = 0;
  p1.pinnedEnergy = 0;
  p1.grit = 0;
  p1.gritHold = 0;
  p1.penguinTimer = 0;
  p1.penguinStun = 0;
  addCallout(p1, '木桩已重置 · CD清零', '#ffe8a3', 0.7);
  sfx.uiConfirm();
}
