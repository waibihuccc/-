// ===== 界面 UI 层：选人台、VS 剪纸开场、3命心标 HUD、场外实时追踪放大镜与决胜面板 =====
import {
  W,
  H,
  PAPER,
  INK,
  RED,
  COLORS,
  song,
  sans,
  ROUND_DURATION,
  STOP_DURATION,
  KITE_SKILL_DURATION,
  RITUAL_DURATION,
  BAITU_PHASE_DURATION,
  STAR_CD,
  STAR_LOCK,
  GIANT_START,
  DRUM_THRESHOLD,
  RITUAL_KO,
  PRIME_JET_MAX,
  RAM_SPEED,
} from '../config/constants.js';
import { ROSTER, skillCost, skillTitle, rosterSlot } from '../config/roster.js';
import {
  state,
  keys,
  currentStage,
  isBerserk,
  isMadDog,
  bombRules,
  roundFighter,
  hitGain,
  cooldownRate,
  skillOf,
  canSteal,
} from '../core/state.js';
import { bgm } from '../core/audio.js';
import { grounded } from '../core/stage.js';
import {
  perfectShield,
  isPerfectWindow,
  ritualLocks,
  ritualMode,
  combinedKnockback,
  drumReady,
  giantReady,
  giantHint,
  wavePower,
} from '../core/combat.js';
import { computeOffscreenIndicator } from '../core/camera.js';
import { windRoute } from '../fighters/gust.js';
import { ctx, fiber, inkText, frame, paperBase, stamp } from './canvas.js';
import { drawStick, drawTruck, portrait } from './stickman.js';

export function drawSelectScreen() {
  ctx.save();
  paperBase();
  inkText('台 边', 56, 70, 54, INK, 'left', song, 900);
  inkText('选 择 角 色', 640, 68, 40, INK, 'center', song, 900);
  inkText('3命破界淘汰  ·  1:30倒计时  ·  1分钟暴走  ·  90秒超级疯狗神装空投雨', 640, 112, 16, INK);

  for (let side = 0; side < 2; side++) {
    const cfg = ROSTER[state.selectIndex[side]];
    const x = side ? 1062 : 218;
    const dir = side ? -1 : 1;
    ctx.save();
    ctx.translate(x, 340);
    ctx.rotate(-dir * 0.022);
    frame(-169, -205, 338, 409, '#f7f0dd');
    ctx.save();
    ctx.beginPath();
    ctx.rect(-168, -204, 336, 407);
    ctx.clip();
    ctx.fillStyle = cfg.color + '32';
    ctx.beginPath();
    ctx.arc(0, -65, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(fiber, -360, -300);
    portrait(cfg, 0, 57, 2.32, dir);
    ctx.restore();
    stamp('P' + (side + 1) + (state.selectReady[side] ? '  已锁定' : ''), -105, -193, 108, cfg.color);
    if (keys.has('KeyH')) {
      const detail = text =>
        text
          .replace(/(CD|冷却 )(\d+(?:\.\d+)?)/g, (_, prefix, n) => prefix + (Number(n) / cooldownRate()).toFixed(1).replace(/\.0$/, ''))
          .replace(/\+(\d+)%/g, (_, n) => '+' + hitGain(Number(n)) + '%');
      inkText(cfg.name + '  /  ' + cfg.skillName, 0, 80, 21, cfg.color, 'center', sans, 800, 307);
      [cfg.cardLine1, cfg.cardLine2, cfg.cardLine3].forEach((line, i) =>
        inkText(detail(line), 0, 113 + i * 30, 15.5, INK, 'center', sans, 600, 311)
      );
    } else {
      inkText(cfg.name, 0, 93, 39, INK, 'center', song, 900);
      inkText(cfg.trait + '  /  ' + cfg.skillName, 0, 137, 20, cfg.color);
      inkText(cfg.cardLine3, 0, 175, 15, INK, 'center', sans, 500, 312);
    }
    ctx.restore();
    inkText(side ? '↑ ↓ ← →  选人    回车  锁定' : 'W A S D  选人    F  锁定', x, 568, 15.5, INK);
  }

  ROSTER.forEach((cfg, i) => {
    const { x, y } = rosterSlot(i);
    const selected = state.selectIndex.includes(i);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((i % 5) - 2) * 0.009);
    frame(-36, -85, 72, 170, selected ? '#fffcf1' : '#e4dac1', selected ? cfg.color : '#766f62', selected ? 3 : 1);
    portrait(cfg, 0, 29, 0.66, 1);
    inkText(cfg.name, 0, 60, 15, INK, 'center', sans, 800, 67);
    state.selectIndex.forEach((index, slot) => {
      if (index !== i) return;
      const loc = slot ? 17 : -17;
      ctx.fillStyle = INK;
      ctx.fillRect(loc - 18, -84, 36, 22);
      inkText('P' + (slot + 1), loc, -72, 14, PAPER);
    });
    ctx.restore();
  });

  inkText('常驻神装空投(巨型激光炮/冲锋枪/超速/轰炸/三联重炮)  ·  超长雕塑主平台  ·  自由二段跳', 640, 550, 15, INK, 'center', song, 800);
  inkText(!bgm.ctx ? '按键或点击开启音乐' : 'B  音乐 ' + (bgm.muted ? '关' : '开'), 640, 575, 13, '#60584c');

  // 底部 3 个对称核心模式按钮（空投已常驻开启，移除旧开关）
  frame(344, 598, 190, 60, INK);
  inkText('经典对决', 439, 619, 21, PAPER, 'center', song, 900);
  inkText('SPACE · 神装乱斗', 439, 643, 13, '#ebd490');

  frame(545, 598, 190, 60, RED);
  inkText('爆爆大作战', 640, 619, 21, PAPER, 'center', song, 900);
  inkText('M · 七层爆破', 640, 643, 13, '#fff0bd');

  frame(746, 598, 190, 60, '#2d5955');
  inkText('训练场', 841, 619, 21, PAPER, 'center', song, 900);
  inkText('T · 无限练习', 841, 643, 13, '#d5f7f0');

  inkText(
    '极地冰原(暴风雪) / 火山熔岩(喷发+热流) / 血月古堡(失重潮汐)   /   按住 H 招式详情   /   点击立绘切换 P' +
      ((state.mouseSlot || 0) + 1),
    640,
    686,
    13.5,
    '#60584c'
  );
  ctx.restore();
}

function puzzleSide(side, offset) {
  const dir = side ? -1 : 1;
  const edge = side ? W + 4 : -4;
  const cfg = roundFighter(side);
  const cx = side ? 966 : 314;
  ctx.save();
  ctx.translate(-dir * offset, 0);
  ctx.beginPath();
  ctx.moveTo(edge, -4);
  ctx.lineTo(713, -4);
  ctx.lineTo(671, 201);
  ctx.bezierCurveTo(568, 107, 546, 318, 658, 264);
  ctx.lineTo(620, 457);
  ctx.bezierCurveTo(738, 397, 691, 593, 607, 522);
  ctx.lineTo(565, H + 4);
  ctx.lineTo(edge, H + 4);
  ctx.closePath();
  ctx.fillStyle = side ? '#e3dbca' : PAPER;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = cfg.color;
  ctx.beginPath();
  ctx.arc(cx, 336, 261, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d942';
  for (let row = 0; row < 38; row++) {
    for (let col = 0; col < 46; col++) {
      const x = col * 13 + cx - 300;
      const y = row * 13 + 60;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, 3.8 - row * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#fff7dc90';
  ctx.lineWidth = 1.6;
  for (let n = 0; n < 51; n++) {
    const a = n * 2.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 182, 347 + Math.sin(a) * 182);
    ctx.lineTo(cx + Math.cos(a) * 470, 347 + Math.sin(a) * 470);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(dir * -6, 4);
  ctx.globalAlpha = 0.32;
  portrait({ ...cfg, color: INK }, cx, 616, 5.25, dir);
  ctx.restore();
  portrait({ ...cfg, color: PAPER }, cx, 616, 5.25, dir);
  ctx.drawImage(fiber, 0, 0);
  ctx.translate(cx, 605);
  ctx.rotate(-dir * 0.06);
  frame(-245, -54, 490, 108, INK);
  inkText(cfg.name, 0, 0, 68, PAPER, 'center', song, 900);
  stamp('P' + (side + 1), -dir * 202, -50, 63, cfg.color);
  ctx.restore();
}

export function drawVersus() {
  const t = state.introTime;
  const clamp = v => Math.min(1, Math.max(0, v));
  const offset = 835 * (Math.pow(1 - clamp(t / 0.52), 3) + Math.pow(clamp((t - 1.58) / 0.56), 2));
  puzzleSide(0, offset);
  puzzleSide(1, offset);
  if (state.rush && t > 0.45 && t < 1.81) stamp('爆炸就是艺术！', 640, 134, 194);
  else if (t > 0.45 && t < 1.81) stamp(currentStage().name, 640, 134, 236, currentStage().accent);
  if (t >= 0.5 && t < 1.81) {
    ctx.save();
    ctx.translate(640, 363);
    ctx.rotate(-0.135);
    const size = (1 + 0.33 * Math.exp(-13 * (t - 0.5))) * (1 - clamp((t - 1.56) / 0.25));
    ctx.scale(size, size);
    ctx.fillStyle = INK;
    ctx.beginPath();
    for (let k = 0; k < 32; k++) {
      const a = (k * Math.PI) / 16;
      const r = k % 2 ? 85 : 110 + (k % 5) * 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    inkText('VS', 4, 7, 99, RED, 'center', 'Georgia', 900);
    inkText('VS', 0, 2, 99, PAPER, 'center', 'Georgia', 900);
    ctx.restore();
  }
}

function skillStatus(p) {
  if (p.respawnTimer > 0) return p.lives > 0 ? '重返战场准备中…' : '已破界淘汰';
  if (p.penguinTimer > 0) return '臭企鹅形态 ' + p.penguinTimer.toFixed(1) + 's · 可二段跳回台';
  if (p.charId === 'penguin' && p.action === 'penguinSlide') {
    return '肚皮滑行 · 滑力 ' + Math.round((p.slidePower || 0) * 10) + '% · 可跳跃飞扑';
  }
  if (p.charId === 'penguin' && p.action === 'penguinSing') return '唱歌中 · 咕咕嘎嘎♪';
  if (p.charId === 'bomb') {
    const rules = bombRules();
    if (state.rush) {
      return (
        '●'.repeat(p.stock) +
        '○'.repeat(rules.stock - p.stock) +
        '   场上 ' +
        p.bots.length +
        (p.stock < rules.stock ? '   补弹 ' + (rules.interval - p.refill).toFixed(1) + 's' : '   满仓')
      );
    }
    return (
      '●'.repeat(p.stock) +
      '○'.repeat(rules.stock - p.stock) +
      '   场上 ' +
      p.bots.length +
      '/' +
      rules.limit +
      (p.stock < rules.stock ? '   ' + (rules.interval - p.refill).toFixed(1) + 's' : '   满仓')
    );
  }
  if (skillOf(p) === 'storm') return p.flame ? '黑炎刀 · 骨手前抛并灼烧' : '雷刀 · 斜雷麻痹';
  if (p.windFlight) return '乘风回台 · 左右调整';
  const foe = state.players[1 - p.id];
  if (skillOf(p) === 'gust') {
    if (p.action === 'flurry') return '狂风绝息斩！！';
    const shield = p.charId === 'gust' ? ' · 风盾 ' + Math.floor(p.windCharge) + '/10' : '';
    return '穿身 ' + foe.crossings + '/3' + shield;
  }
  if (skillOf(p) === 'bellows') {
    if (p.action === 'drum') return '五档 · 解放之鼓';
    if (p.action === 'inflate') return p.actionTimer < GIANT_START ? '猿神枪 · 蓄势' : '猿神枪 · 天降';
    if (p.action === 'starDive') return p.actionTimer < STAR_LOCK ? '落星枪 · 追踪' : '落星枪 · 锁定';
    if (p.awake) return giantHint(p, foe);
    if (!drumReady(p, foe)) {
      return `五档 · 自身${Math.floor(p.knockbackPercent)}%/60% 或合计${Math.floor(combinedKnockback(p, foe))}%/${DRUM_THRESHOLD}%`;
    }
    return '解放之鼓 · 可开启五档！';
  }
  if (p.morph) return '变形中';
  if (p.truck) {
    const fuelPct = Math.round(((p.jetFuel ?? PRIME_JET_MAX) / PRIME_JET_MAX) * 100);
    const driveStr = p.jetting
      ? '喷气升空中'
      : p.ramLock
        ? '冲撞恢复'
        : p.action === 'walk' && grounded(p) && Math.abs(p.footSpeed) >= RAM_SPEED && p.runDistance > 0
          ? '冲撞就绪'
          : '极速冲撞';
    return driveStr + ' · 喷气 ' + fuelPct + '% · 技能还原';
  }
  if (p.borrowed) return '已夺取 · ' + skillTitle(p.borrowed);
  if (state.timeStop?.caster === p) return '三环时停中';
  if (p.bounceUntil > state.globalTime) return '按跳跃 · 弹起追击';
  if (p.springUntil > state.globalTime) return '按攻击 · 橡胶弹射近身';
  if (p.action === 'goldGuard') return '防反 · 按技能盖帽扣杀';
  if (p.goldReady) return '强化突进斩 ' + (p.goldCharges || 1) + '/3 · 苦无 ' + p.ammo + '/3';
  if (skillOf(p) === 'nail') {
    return (
      (p.flashUntil > state.globalTime
        ? p.triple
          ? '金色闪光'
          : '强化闪击'
        : p.markUntil > state.globalTime
          ? '追敌就绪'
          : '飞雷神') +
      ' · 苦无 ' +
      p.ammo +
      '/3 · 闪 ' +
      p.flashes.length +
      '/3'
    );
  }
  if (p.charId === 'ritual' || skillOf(p) === 'ritual' || p.ritualLeft > 0) {
    const ready = p.charId === 'ritual' && foe.knockbackPercent >= RITUAL_KO;
    if (p.ritualMark !== foe.id) return '先用镰刀命中 · 施加咒印';
    if (p.ritualLeft > 0) {
      const status = !ritualMode(p)
        ? '圈外 · 普攻'
        : !ritualLocks(p, foe)
          ? '目标在圈外'
          : ready
            ? '★ 下一击直接处决一命！'
            : '按住攻击狂刺传伤';
      return status + ' · ' + p.ritualLeft.toFixed(1) + 's';
    }
    return ready ? '★ 斩杀就绪 · 开域命中夺命！' : '已挂印 · 敌 ' + foe.knockbackPercent + '% / ' + RITUAL_KO + '%';
  }
  if (perfectShield(p) && p.action !== 'carry') {
    return '无敌 ' + p.baituBuffTimer.toFixed(1) + 's' + (p.absorbLeft > 0 ? ' · 可吸入' : '');
  }
  if (p.action === 'carry') return '可二段跳 · 攻击前甩 ' + p.absorbLeft.toFixed(1) + 's';
  if (p.baituPhaseTimer > 0) return isPerfectWindow(p) ? '完美虚化窗口' : '虚化中';
  if (p.baituBuffTimer > 0) return p.absorbLeft > 0 ? '神威可吸入' : '霸体中';
  if (p.action === 'windPunch' && !p.attackHitDone) {
    return p.pullChecked ? '强手猎颅 · 霸体' : (p.id ? '← →' : 'A D') + ' 选轰拳方向';
  }
  if (skillOf(p) === 'counter') {
    const g = Math.round(p.grit || 0);
    return (g >= 95 ? '★ 满豪意黄金真伤' : '豪意 ' + g + '%') + ' · 威力 ' + wavePower(p).toFixed(1);
  }
  if (p.charId === 'steal' && p.skillCooldown > 0) return '双链环扫 ' + (p.spinHits || 0) + '/3';
  if (p.charId === 'echo') return '三环刻度 ' + foe.echoMarks + '/3 · 残影 3 秒';
  if (p.charId === 'steal' && !p.skillCooldown) {
    if (!canSteal(foe)) return '等待夺取';
    if (foe.charId === 'steal') return '同步随机大招';
    return '可夺取 · ' + foe.skillName;
  }
  return p.skillName;
}

function drawHeartPip(x, y, size, filled, color, flash = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (flash > 0) {
    const s = 1 + flash * 0.45;
    ctx.scale(s, s);
  }
  ctx.beginPath();
  ctx.moveTo(0, size * 0.36);
  ctx.bezierCurveTo(-size, -size * 0.25, -size * 0.55, -size * 0.95, 0, -size * 0.38);
  ctx.bezierCurveTo(size * 0.55, -size * 0.95, size, -size * 0.25, 0, size * 0.36);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff8eb';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = flash > 0 ? 'rgba(255, 110, 95, 0.55)' : 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = flash > 0 ? '#ffd0b8' : 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStatus(p) {
  const side = p.id ? -1 : 1;
  const anchor = p.id ? W - 102 : 102;
  const cx = p.id ? W - 55 : 55;
  const cy = 55;
  const turn = Math.PI * 2;
  const key = p.id ? "'" : 'F';
  const active =
    state.timeStop?.caster === p
      ? state.timeStop.target.pinnedTimer
      : p.kiteWindTimer || p.ritualLeft || p.baituPhaseTimer;
  const duration =
    state.timeStop?.caster === p
      ? STOP_DURATION
      : p.kiteWindTimer
        ? KITE_SKILL_DURATION
        : p.ritualLeft
          ? RITUAL_DURATION
          : BAITU_PHASE_DURATION;
  const foe = state.players[1 - p.id];
  const star = skillOf(p) === 'bellows' && p.awake && !giantReady(p, foe);
  const cd = Math.max(p.skillCooldown, star ? p.starCooldown : 0);
  const total = star && p.starCooldown >= p.skillCooldown ? STAR_CD : p.cooldownTotal || skillCost[p.charId] || 1;
  const routeReady =
    skillOf(p) !== 'gust' ||
    windRoute(p, Number(keys.has(p.keys.right)) - Number(keys.has(p.keys.left)) || p.facing) !== null;
  const needMark = skillOf(p) === 'ritual' && p.ritualMark !== foe.id && !cd;
  const locked = needMark || (skillOf(p) === 'bellows' && !drumReady(p, foe));
  const progress = needMark ? 0 : Math.max(p.knockbackPercent / 60, combinedKnockback(p, foe) / DRUM_THRESHOLD);
  const ready =
    p.charId === 'bomb'
      ? p.stock > 0 || p.bots.length > 0
      : !locked &&
        p.action !== 'starDive' &&
        p.action !== 'drum' &&
        routeReady &&
        !cd &&
        !active &&
        !(p.charId === 'steal' && !p.borrowed && !canSteal(foe));
  const ratio = locked
    ? Math.min(1, Math.max(0, progress))
    : active
      ? active / duration
      : ready
        ? 1
        : cd
          ? Math.max(0, 1 - cd / total)
          : 0;

  ctx.save();
  ctx.fillStyle = 'rgba(25,33,45,.86)';
  ctx.beginPath();
  ctx.arc(cx, cy, 33, 0, turn);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#81909e';
  ctx.beginPath();
  ctx.arc(cx, cy, 29, 0, turn);
  ctx.stroke();
  ctx.strokeStyle = active ? '#ffe2a2' : ready ? '#a9efd3' : '#f4f1e7';
  ctx.lineCap = 'round';
  if (ratio > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, 29, -Math.PI / 2, turn * ratio - Math.PI / 2);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px -apple-system,sans-serif';
  ctx.fillStyle = '#fff';
  const seconds = active || cd / cooldownRate();
  ctx.fillText(
    locked ? '锁' : seconds ? (seconds < 1 ? seconds.toFixed(1) : Math.ceil(seconds)) : key,
    cx,
    cy + 1
  );

  // 玩家名 + 3 颗醒目生命心标 (♥♥♥)
  ctx.textAlign = side === 1 ? 'left' : 'right';
  ctx.font = 'bold 20px -apple-system,sans-serif';
  const nameStr = 'P' + (p.id + 1) + '  ' + p.name;
  ctx.fillText(nameStr, anchor, 27);

  if (!state.training) {
    const heartBaseX = anchor + side * 126;
    for (let i = 0; i < p.maxLives; i++) {
      const filled = i < p.lives;
      const justLost = i === p.lives && p.lifeLostFlash > 0 ? p.lifeLostFlash : 0;
      drawHeartPip(heartBaseX + side * i * 24, 27, 10.5, filled, p.id === 0 ? '#ff6454' : '#52cfff', justLost);
    }
  }

  ctx.font = '600 14.5px -apple-system,sans-serif';
  ctx.fillStyle = '#e0e8ef';
  const remaining = p.vulnerableUntil - state.globalTime;
  const count = p.charId === 'baitu' ? '  ·  ' + '●'.repeat(p.perfectCount) + '○'.repeat(3 - p.perfectCount) : '';
  ctx.fillText(skillStatus(p) + count, anchor, p.charId === 'counter' ? 90 : 85, 345);

  const effects = [];
  if (p.action === 'laserBeam') effects.push('⚡歼星激光扫射中！(方向键转向)');
  else if (p.laserAmmo > 0) effects.push('⚡巨型激光炮就绪(按普攻)');
  if (p.smgTimer > 0) effects.push(`🔫冲锋枪 ${p.smgTimer.toFixed(1)}s`);
  if (p.hyperSpeedTimer > 0) effects.push(`⚡超音速 ${p.hyperSpeedTimer.toFixed(1)}s`);
  if (p.rocketShots > 0) effects.push(`🚀三联重炮×${p.rocketShots}`);
  if (remaining > 0) effects.push('易伤×2 ' + remaining.toFixed(1) + 's');
  if (p.shock > 0) effects.push('麻痹 ' + p.shock.toFixed(1) + 's');
  if (p.burn > 0) effects.push('灼烧 ' + p.burn.toFixed(1) + 's');
  if (effects.length) {
    ctx.fillStyle =
      p.laserAmmo || p.action === 'laserBeam'
        ? '#ff6eb4'
        : p.smgTimer
          ? '#ffd15c'
          : p.hyperSpeedTimer
            ? '#65f8c8'
            : p.rocketShots
              ? '#ff9f6e'
              : '#ffba91';
    ctx.fillText(effects.join(' · '), anchor, p.charId === 'counter' ? 107 : 104, 345);
  }

  const value = p.knockbackPercent;
  const width = 302;
  const tier = Math.floor(value / 80); // 3命制每 80% 升一档警示色，160%+ 斩杀红光脉动！
  const colors = ['#ebd490', '#f4a261', '#f26457', '#ff2e55'];
  const lethal = value >= 165;

  ctx.save();
  ctx.translate(anchor, 48);
  ctx.scale(side, 1);
  ctx.fillStyle = '#252e39';
  ctx.fillRect(-2, -2, width + 4, 21);
  ctx.fillStyle = tier ? colors[Math.min(3, tier - 1)] : '#465467';
  ctx.fillRect(0, 0, width, 17);
  ctx.fillStyle = lethal
    ? Math.sin(state.globalTime * 18) > 0
      ? '#ff4769'
      : '#ffb563'
    : colors[Math.min(3, tier)];
  ctx.fillRect(0, 0, (width * (value % 80)) / 80, 17);
  ctx.fillStyle = 'rgba(27,35,45,.55)';
  for (let i = 1; i < 8; i++) ctx.fillRect((i * width) / 8, 0, 1, 17);
  ctx.fillStyle = p.color;
  ctx.fillRect(0, -8, 64, 3.5);

  if (p.charId === 'counter') {
    const gVal = p.action === 'windPunch' ? Math.max(p.lockedGrit || 0, p.grit || 0) : p.grit || 0;
    const fullG = gVal >= 95;
    ctx.fillStyle = '#1b222c';
    ctx.fillRect(-2, 20, width + 4, 8);
    ctx.fillStyle = fullG
      ? Math.sin(state.globalTime * 24) > 0
        ? '#fff3a8'
        : '#ffd026'
      : gVal >= 50
        ? '#ffcf6e'
        : '#f0ece1';
    ctx.fillRect(0, 21, width * Math.min(1, gVal / 100), 6);
  }
  ctx.restore();

  ctx.textAlign = side === 1 ? 'right' : 'left';
  ctx.font = 'bold 19px -apple-system,sans-serif';
  ctx.fillStyle = lethal ? '#ff8282' : '#fff';
  ctx.fillText((lethal ? '⚠ ' : '') + '击退 +' + value + '%', anchor + side * width, 27);
  ctx.restore();
}

// ===== 场外实时追踪放大镜（飞出镜头外未触死线时，在屏幕边缘显示角色动态缩略圆窗与指向箭头） =====
export function drawOffscreenMagnifiers() {
  if (state.phase !== 'playing') return;
  for (const p of state.players) {
    const info = computeOffscreenIndicator(p);
    if (!info) continue;
    const { bx, by, angle, dist } = info;
    const R = 32;

    ctx.save();
    ctx.translate(bx, by);

    // 指向场外实际方位的三角箭头
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(R + 13, 0);
    ctx.lineTo(R - 2, -10);
    ctx.lineTo(R - 2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 圆窗底盘
    ctx.fillStyle = 'rgba(22, 29, 40, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();

    // 裁剪圆窗内实时角色微缩姿态
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R - 2, 0, Math.PI * 2);
    ctx.clip();
    if (p.truck && p.penguinTimer <= 0) {
      drawTruck(p, 0, 14, 0.34);
    } else {
      drawStick(p, 0, 21, 0.46);
    }
    ctx.restore();

    // 圆窗高光边框与距离标牌
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();

    frame(-22, R - 7, 44, 16, INK, p.color, 1.5);
    inkText(`P${p.id + 1} ${dist > 0 ? dist + '格' : ''}`.trim(), 0, R + 1, 11, '#fff');
    ctx.restore();
  }
}

function drawKeyCard() {
  const cardW = 980;
  const cardH = 92;
  const cx = (W - cardW) / 2;
  const cy = H - cardH - 12;

  ctx.save();
  ctx.fillStyle = 'rgba(244, 242, 236, 0.93)';
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2;
  ctx.fillRect(cx, cy, cardW, cardH);
  ctx.strokeRect(cx, cy, cardW, cardH);

  ctx.beginPath();
  ctx.moveTo(W / 2, cy + 10);
  ctx.lineTo(W / 2, cy + cardH - 28);
  ctx.stroke();

  const [p0, p1] = state.players;
  ctx.textAlign = 'center';
  ctx.font = '700 13.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillStyle = p0.color;
  ctx.fillText(
    `P1 ${p0.name}：A/D 跑 · W 二段跳 · S 秒下穿/空中速降 · G ${
      p0.charId === 'bomb' ? '放机器人' : p0.charId === 'penguin' ? '砸石/长按唱' : '自动索敌普攻'
    }`,
    cx + cardW * 0.25,
    cy + 26
  );
  ctx.fillStyle = COLORS.ink;
  ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(
    p0.charId === 'ritual'
      ? `镰刀命中挂印 · F 开域 · 敌达 ${RITUAL_KO}% 圈内传伤处决一命`
      : p0.charId === 'bomb'
        ? 'F 脚下瞬放并全爆 · 空中也可投弹爆跳'
        : `F 技能(${p0.skillName}) · 空中 G 飞踢 · W+G 上挑 · S+G 砸地`,
    cx + cardW * 0.25,
    cy + 48
  );

  ctx.font = '700 13.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillStyle = p1.color;
  ctx.fillText(
    `P2 ${p1.name}：←/→ 跑 · ↑ 二段跳 · ↓ 秒下穿/空中速降 · 回车 ${
      p1.charId === 'bomb' ? '放机器人' : p1.charId === 'penguin' ? '砸石/长按唱' : '自动索敌普攻'
    }`,
    cx + cardW * 0.75,
    cy + 26
  );
  ctx.fillStyle = COLORS.ink;
  ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(
    p1.charId === 'ritual'
      ? `镰刀命中挂印 · 引号键 开域 · 敌达 ${RITUAL_KO}% 圈内传伤处决一命`
      : p1.charId === 'bomb'
        ? '引号键 脚下瞬放并全爆 · 空中也可投弹爆跳'
        : `' 引号键技能(${p1.skillName}) · 空中回车飞踢 · ↑+回车 上挑 · ↓+回车 砸地`,
    cx + cardW * 0.75,
    cy + 48
  );

  ctx.fillStyle = '#4a4e54';
  ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(
    '每人 3 命  ·  受击百分比越高抛物线轰飞越远，冲破左/右/下/高空死线扣 1 命  ·  受击飞出途中可反拉方向(DI) + 二段跳自救',
    W / 2,
    cy + cardH - 11
  );
  ctx.restore();
}

export function drawUI() {
  const [p1, p2] = state.players;
  if (!p1 || !p2) return;

  const berserk = isBerserk();
  const madDog = isMadDog();

  // 1分钟【暴走状态】与 90秒【超级疯狗模式】全屏四周赤焰气场边框
  if (state.phase === 'playing' && (berserk || madDog)) {
    ctx.save();
    const pulse = 0.55 + 0.45 * Math.sin(state.globalTime * (madDog ? 14 : 7));
    ctx.strokeStyle = madDog
      ? `rgba(255, 38, 92, ${0.42 + 0.28 * pulse})`
      : `rgba(255, 118, 42, ${0.28 + 0.2 * pulse})`;
    ctx.lineWidth = madDog ? 14 : 9;
    ctx.strokeRect(0, 0, W, H);
    ctx.restore();
  }

  drawOffscreenMagnifiers();

  ctx.save();
  ctx.fillStyle = '#19212dee';
  ctx.beginPath();
  ctx.moveTo(-15, -15);
  ctx.lineTo(W + 15, -15);
  ctx.lineTo(W + 15, 117);
  for (let x = W + 12; x >= -15; x -= 9) ctx.lineTo(x, 116 + 3 * Math.sin(x * 3.76));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawStatus(p1);
  drawStatus(p2);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  if (state.training) {
    inkText('训练场  ·  无限时间（空投体验开启）', W / 2, 24, 17, '#7ef2dc', 'center', song, 900);
    inkText('不碎台  ·  无虚空扣命', W / 2, 52, 13.5, '#d5f7f0', 'center', sans, 700);
    inkText('T 终结动画  |  Y 斩杀动画  |  K 重置木桩  |  P 选人', W / 2, 82, 12.5, '#ede9db', 'center', sans, 600);
  } else if (state.rush) {
    inkText(`第 ${state.roundNumber} 局  ·  ${currentStage().shortName}`, W / 2, 19, 13.5, '#dedacb');
    ctx.font = 'bold 30px -apple-system,sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.scores[0] + '  :  ' + state.scores[1], W / 2, 52);
    inkText('爆 爆 七 层 乱 斗', W / 2, 83, 15, '#ffdd98', 'center', song, 800);
  } else if (madDog) {
    // 90秒到点：超级疯狗模式 HUD！
    inkText(`第 ${state.roundNumber} 局   ·   比分 ${state.scores[0]} : ${state.scores[1]}`, W / 2, 18, 13.5, '#ffd4dd');
    const flash = Math.sin(state.globalTime * 18) > 0;
    inkText('🔥 超 级 疯 狗 模 式 🔥', W / 2, 51, 24, flash ? '#fff48f' : '#ff4d79', 'center', song, 900);
    inkText('0.5秒神装空投雨  ·  打飞即绝杀终结！', W / 2, 84, 13.5, '#ffb8cc', 'center', sans, 700);
  } else {
    // 01:30 倒计时 + 1分钟后最后30秒暴走状态
    const rem = Math.max(0, Math.ceil(ROUND_DURATION - state.elapsed));
    const mm = String(Math.floor(rem / 60)).padStart(2, '0');
    const ss = String(rem % 60).padStart(2, '0');
    inkText(
      `第 ${state.roundNumber} 局 · ${currentStage().shortName}  (${state.scores[0]} : ${state.scores[1]})`,
      W / 2,
      18,
      13,
      '#dedacb'
    );
    ctx.font = `900 ${berserk ? 35 : 32}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillStyle = berserk
      ? Math.sin(state.globalTime * 14) > 0
        ? '#ff5a3c'
        : '#ffd86b'
      : '#ffffff';
    ctx.fillText(`${mm}:${ss}`, W / 2, 52);

    const subLabel = berserk
      ? '🔥 暴走状态 · 击飞与空投加速！'
      : state.blizzardDir !== 0
        ? `❄ 极地暴风雪 ${state.blizzardDir > 0 ? '>>> 顺风向右' : '<<< 顺风向左'}`
        : state.world === 2 && state.eclipseActive
          ? '🌕 血月低重力月蚀开启'
          : '常驻神装空投 · 三命制';
    inkText(
      subLabel,
      W / 2,
      84,
      13.5,
      berserk ? '#ff9d78' : state.blizzardDir ? '#a8f0ff' : state.eclipseActive ? '#ffb3d1' : '#ffdd98',
      'center',
      sans,
      700
    );
  }

  // 阶段切换全屏高光横幅（1分钟暴走 / 90秒超级疯狗）
  if (state.phase === 'playing' && state.bannerTimer > 0) {
    ctx.save();
    const fade = Math.min(1, state.bannerTimer * 2.5);
    ctx.globalAlpha = fade;
    stamp(state.bannerText, W / 2, 152, 340, state.bannerColor);
    ctx.restore();
  }

  const stage = currentStage();
  if (state.phase === 'playing' && keys.has('KeyH')) {
    inkText(stage.name + '   /   ' + stage.rule, W / 2, H - 122, 15.5, PAPER);
  }
  if (state.phase === 'playing') {
    if (keys.has('KeyH')) {
      drawKeyCard();
    } else if (!state.players.some(p => p.respawnTimer <= 0 && p.y < -6.5)) {
      ctx.font = '600 13.5px -apple-system,sans-serif';
      ctx.fillStyle = '#f4ecd9';
      ctx.fillText(
        `${stage.name}   ·   自由二段跳 / 秒下穿   /   B 音乐${bgm.muted ? '关' : '开'}   /   按住 H 操作   ·   P 选人`,
        W / 2,
        H - 22
      );
    }
  }
  ctx.restore();

  // 3 命耗尽决胜结算面板（支持空格再战、按 T 欣赏胜者终结动画、按 P 选人）
  if (state.phase === 'roundOver' || state.phase === 'matchOver') {
    const winner = state.roundWinner !== null ? state.players[state.roundWinner] : null;
    if (state.ritualKO) stamp('决胜领域斩杀  ·  ' + state.ritualKO.value + '%', W / 2, H - 252, 246);
    ctx.save();
    ctx.fillStyle = '#17202df2';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, H - 224 + Math.sin(x * 0.71) * 3);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.drawImage(fiber, 0, H - 224, W, 224, 0, H - 224, W, 224);
    if (winner) stamp('P' + (winner.id + 1), W / 2 - 210, H - 116, 66, winner.color);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 224);
    ctx.lineTo(W, H - 224);
    ctx.stroke();

    inkText(winner ? winner.name + '  获胜！' : '同归于尽 · 平局', W / 2 + 12, H - 126, 60, PAPER, 'center', song, 900, 420);

    ctx.textAlign = 'center';
    ctx.font = '600 18px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#ffdf9e';
    const remLives = winner ? `剩余 ${winner.lives} 命  ·  ` : '';
    ctx.fillText(
      `${remLives}总战绩  ${p1.name} ${state.scores[0]} : ${state.scores[1]} ${p2.name}`,
      W / 2,
      H - 70
    );

    ctx.font = '600 16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = COLORS.uiLight;
    ctx.fillText(
      winner
        ? '空格 再战一局（随机立体新图）    ·    T 观看胜者终结动画    ·    P 返回选人'
        : '空格 再战一局（随机立体新图）    ·    P 返回选人',
      W / 2,
      H - 36
    );
    ctx.restore();
  }
}
