// ===== 《台边》ES Module 主循环入口：逻辑更新管线、1:30倒计时/暴走/超级疯狗模式、激光炮与空袭渲染管线 =====
import { W, H, BERSERK_TIME, MAD_DOG_TIME } from './config/constants.js';
import {
  state,
  camera,
  keys,
  justPressed,
  skillOf,
  addCallout,
} from './core/state.js';
import { initAudioListeners, syncMusic, sfx } from './core/audio.js';
import {
  grounded,
  updateTerrain,
  advanceWear,
  updateOrbs,
  updateCrates,
} from './core/stage.js';
import {
  perfectShield,
  spawnAirstrike,
  throwStickyBomb,
  updateProjectiles,
} from './core/combat.js';
import {
  getActiveJumpPhysics,
  stepGravity,
  updateBlastZonesAndRespawns,
} from './core/physics.js';
import {
  activateSkill,
  updatePreFrameFighterSystems,
  updatePostFrameFighterSystems,
} from './fighters/registry.js';
import { updatePlayer } from './core/playerController.js';
import { followPlayers } from './core/camera.js';
import { finishIntro, endRound, triggerFinishShowcase } from './core/matchFlow.js';
import { initInputListeners, repeatSelection } from './core/input.js';
import { ctx } from './render/canvas.js';
import {
  drawBackground,
  drawBlastZoneWarnings,
  drawUpdraft,
  drawPlatform,
  drawOrbs,
  drawBots,
  drawCratesAndProjectiles,
} from './render/stageView.js';
import {
  updateParticles,
  drawSmokePuffs,
  drawKOBlasts,
  drawBlastRings,
  drawRitual,
  drawRitualMarks,
  drawRitualSlashes,
  drawStorm,
  drawGoldDrop,
  drawBlades,
  drawEchoGhost,
  drawEchoEffects,
  drawWave,
  drawClock,
  drawShout,
  drawTossTarget,
  drawStarTarget,
  drawGiant,
  drawPhaseEye,
  drawCharacter,
  drawMegaLaser,
  drawCallouts,
} from './render/effects.js';
import {
  updateFinishCutscene,
  drawFinish,
  drawRitualFinish,
} from './render/finishes.js';
import { drawSelectScreen, drawVersus, drawUI } from './render/ui.js';

const HEAT_INTERVAL = 4.0;

initAudioListeners();
initInputListeners();

function update(rawDt) {
  const dt = Math.min(rawDt, 0.05);
  state.globalTime += dt;

  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  }

  // 1. VS 剪纸拼图开场过场
  if (state.phase === 'intro') {
    const before = state.introTime;
    state.introTime += dt;
    if (before < 0.52 && state.introTime >= 0.52) sfx.heavy();
    if (before < 1.58 && state.introTime >= 1.58) sfx.throwWhoosh();
    if (state.introTime >= 2.14) finishIntro();
    return;
  }

  // 2. 选人界面方向键连发检测
  if (state.phase === 'select') {
    repeatSelection();
    return;
  }

  // 3. 专属终结动画 / 领域斩杀过场推进
  if (updateFinishCutscene(dt)) {
    return;
  }

  // 4. 屏幕震动与全局粒子持续刷新
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }
  updateParticles(dt);

  // 5. 实战主循环
  if (state.phase === 'playing') {
    // 决胜最后一击破界慢动作过渡（若在 90s 超级疯狗模式获胜，慢动作结束后自动播放胜者专属终结动画！）
    if (state.koOutroTimer > 0) {
      state.koOutroTimer -= dt;
      const slowDt = dt * 0.28;
      updateTerrain(slowDt);
      for (const p of state.players) {
        if (p.respawnTimer <= 0 && p.action !== 'laserBeam' && !grounded(p)) {
          stepGravity(p, getActiveJumpPhysics(p).g, slowDt);
        }
      }
      if (state.koOutroTimer <= 0) {
        state.koOutroTimer = 0;
        if (state.madDogWin && state.roundWinner !== null) {
          state.madDogWin = false;
          triggerFinishShowcase(state.roundWinner, false, false);
        } else {
          endRound(state.roundWinner);
        }
      }
      justPressed.clear();
      return;
    }

    state.elapsed = (performance.now() - state.roundStarted) / 1000;

    // 阶段高潮 ①：满 1 分钟（剩余 30 秒）进入【暴走状态】！
    if (!state.training && !state.rush && !state.berserkShown && state.elapsed >= BERSERK_TIME) {
      state.berserkShown = true;
      state.bannerText = '🔥 暴走状态 · 击飞与空投全面加速！';
      state.bannerColor = '#d94826';
      state.bannerTimer = 2.4;
      state.crateTimer = Math.min(state.crateTimer, 0.8);
      state.shakeAmp = 10;
      state.shakeTimer = 0.25;
      sfx.berserkAlert();
    }

    // 阶段高潮 ②：满 1 分 30 秒（90 秒到点）开启【超级疯狗模式】！空投 0.5s 一个掉不停，打飞即播放终结动画！
    if (!state.training && !state.rush && !state.madDogShown && state.elapsed >= MAD_DOG_TIME) {
      state.madDogShown = true;
      state.bannerText = '💀 超级疯狗模式 · 空投雨绝杀终结！';
      state.bannerColor = '#c91852';
      state.bannerTimer = 3.0;
      state.crateBeacons = [];
      state.crateTimer = 0;
      state.shakeAmp = 14;
      state.shakeTimer = 0.35;
      sfx.madDogAlert();
    }

    // 火山环境炙烤升温
    if (state.world === 1 && !state.training) {
      while (state.elapsed >= (state.heatTicks + 1) * HEAT_INTERVAL) {
        state.heatTicks++;
        for (const p of state.players) {
          if (p.respawnTimer <= 0 && !perfectShield(p)) {
            p.knockbackPercent += 4;
            addCallout(p, '熔岩炙烤 +4%', '#ffb574', 0.52);
          }
        }
      }
    }

    // 打击顿帧 (Hitstop)
    if (state.hitFreeze > 0) {
      state.hitFreeze = Math.max(0, state.hitFreeze - dt);
      return;
    }

    // 地形破坏修复、移动黑曜石浮桥、三图特色机关与自然磨损
    updateTerrain(dt);
    if (!state.rush && !state.training && !state.timeStop) {
      advanceWear(state.elapsed);
    }

    updatePreFrameFighterSystems(dt);

    for (const p of state.players) {
      if (p.respawnTimer > 0 || p.action === 'laserBeam') continue;
      if (!grounded(p) && (p.action === 'idle' || p.action === 'walk')) {
        p.action = 'jump';
        p.actionTimer = 0;
      }
      if (p.action === 'drum' && !grounded(p)) {
        stepGravity(p, getActiveJumpPhysics(p).g, dt);
      }
    }

    // 带土神威虚化高优抢帧判定
    for (const p of state.players) {
      if (
        p.respawnTimer <= 0 &&
        p.penguinTimer <= 0 &&
        !(state.training && p.id === 1) &&
        skillOf(p) === 'baitu' &&
        justPressed.has(p.keys.skill) &&
        p.skillCooldown <= 0 &&
        ![
          'laserBeam',
          'knockback',
          'pinned',
          'held',
          'loft',
          'pulled',
          'boneCaught',
          'suspended',
          'carry',
          'release',
        ].includes(p.action)
      ) {
        justPressed.delete(p.keys.skill);
        activateSkill(p, state.players[1 - p.id]);
      }
    }

    const origins = state.players.map(p => p.x);

    updatePlayer(state.players[0], state.players[1], dt);
    if (state.phase === 'ritualFinish') {
      justPressed.clear();
      return;
    }

    if (state.training) {
      const p2KeyList = Object.values(state.players[1].keys);
      const heldBackup = p2KeyList.filter(k => keys.has(k));
      const justBackup = p2KeyList.filter(k => justPressed.has(k));
      for (const k of p2KeyList) {
        keys.delete(k);
        justPressed.delete(k);
      }
      updatePlayer(state.players[1], state.players[0], dt);
      for (const k of heldBackup) keys.add(k);
      for (const k of justBackup) justPressed.add(k);
    } else {
      updatePlayer(state.players[1], state.players[0], dt);
    }

    if (state.phase === 'ritualFinish') {
      justPressed.clear();
      return;
    }

    updatePostFrameFighterSystems(origins, dt);

    // 弹道（三联重炮、冲锋枪弹幕、爆爆毁灭空袭炸弹、火山火球）与常驻神装空投箱更新
    updateProjectiles(dt);
    updateCrates(dt, (picker, kind) => {
      if (kind === 'airstrike') {
        spawnAirstrike(picker, state.players[1 - picker.id]);
      } else if (kind === 'sticky') {
        throwStickyBomb(picker, state.players[1 - picker.id]);
      }
    });
    updateOrbs(dt);
    updateBlastZonesAndRespawns(dt);
  }

  justPressed.clear();
}

function render() {
  if (state.phase === 'select') {
    drawSelectScreen();
    return;
  }

  if (state.ritualKO && ['ritualFinish', 'roundOver', 'matchOver'].includes(state.phase)) {
    drawRitualFinish(state.ritualKO);
    if (state.phase !== 'ritualFinish') drawUI();
    return;
  }

  if (state.finish && ['finish', 'roundOver', 'matchOver'].includes(state.phase)) {
    drawFinish(state.finish);
    if (state.phase !== 'finish') drawUI();
    return;
  }

  ctx.save();
  if (state.shakeTimer > 0) {
    const k = state.shakeTimer / 0.2;
    const dx = (Math.random() * 2 - 1) * state.shakeAmp * Math.min(1, k);
    const dy = (Math.random() * 2 - 1) * state.shakeAmp * Math.min(1, k);
    ctx.translate(dx, dy);
  }

  // 1. 远景国风山水（含极地暴风雪流线 / 血月失重猩红光晕）
  drawBackground();
  if (state.timeStop) drawClock();

  // 2. 动态相机世界空间渲染
  ctx.save();
  ctx.translate(W / 2, 405);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawBlastZoneWarnings();
  drawUpdraft();
  drawRitual();
  drawPlatform();
  drawOrbs();
  drawSmokePuffs();

  for (const player of state.players) {
    drawBots(player);
  }
  drawCratesAndProjectiles();

  for (const player of state.players) {
    drawStorm(player, state.players[1 - player.id]);
    drawTossTarget(player);
    drawBlades(player, state.players[1 - player.id]);
    drawEchoGhost(player);
    drawEchoEffects(player);
    drawWave(player.wave);
  }

  for (const player of state.players) {
    if (player.action === 'starDive') drawStarTarget(player);
    if (player.action === 'starDive' || player.action === 'inflate') drawGiant(player);
  }

  drawBlastRings();

  const drop = state.players.find(p => p.respawnTimer <= 0 && p.action === 'goldDrop');
  if (drop) {
    const dim = drop.dropBlade?.warped ? Math.max(0, 1 - (drop.actionTimer - 0.22) * 3) : 1;
    if (dim > 0) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(11, 14, 28, ${0.5 * dim})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  for (const player of state.players) {
    drawPhaseEye(player);
    drawCharacter(player);
    // 渲染贯穿全图、摧毁地形的 136px 巨型歼星激光炮光柱！
    drawMegaLaser(player);
  }
  if (drop) {
    drawGoldDrop(drop, state.players[1 - drop.id]);
  }

  drawRitualSlashes();
  drawRitualMarks();
  drawCallouts();
  if (state.timeStop) drawShout();

  ctx.restore(); // 结束世界镜头空间

  // 3. 屏幕边缘破界淘汰冲天光柱
  drawKOBlasts();

  ctx.restore(); // 结束屏幕震动空间

  // 4. 顶层 UI / VS 开场 / 场外追踪放大镜 / 倒计时与疯狗模式提示 / 决胜结算
  if (state.phase === 'intro') {
    drawVersus();
  } else {
    drawUI();
  }
}

let lastTimestamp = performance.now();
function loop(timestamp) {
  const dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  update(dt);
  syncMusic();
  followPlayers(Math.min(0.05, dt));
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
