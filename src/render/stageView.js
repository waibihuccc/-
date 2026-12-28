// ===== 远景水墨卷轴、去网格化一体雕塑感悬浮岛材质、锯齿断口与材质飞溅破坏渲染 =====
import {
  W,
  H,
  CELL,
  ORB_CD,
  PAPER,
  INK,
  COLORS,
} from '../config/constants.js';
import { RUSH_WORLD } from '../config/stages.js';
import {
  state,
  camera,
  currentStage,
  gridToScreenX,
  gridToScreenY,
} from '../core/state.js';
import { ctx, fiber, randomStream, layer, inkText, frame } from './canvas.js';

const artwork = [];

export function landscape(id) {
  if (artwork[id]) return artwork[id];
  const c = layer();
  const g = c.getContext('2d');
  const rnd = randomStream(7757 + id);

  if (id === RUSH_WORLD) {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#263346');
    sky.addColorStop(0.57, '#aa6863');
    sky.addColorStop(1, '#edab78');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffce86';
    g.beginPath();
    g.arc(955, 270, 99, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#995954';
    for (let i = 0; i < 9; i++) g.fillRect(850, 271 + i * 11, 210, i * 0.83 + 1);
    for (let ly = 0; ly < 3; ly++) {
      const ink = ['#72505b', '#493e50', '#282f42'][ly];
      g.fillStyle = ink;
      g.strokeStyle = ink;
      for (let x = -50; x < W; ) {
        const w = 52 + rnd() * 117;
        const y = 345 + ly * 105 + rnd() * 121;
        g.fillRect(x, y, w + 1, H - y);
        if (rnd() > 0.44) {
          const chimney = y - 60 - rnd() * 126;
          g.fillRect(x + 17, chimney, 21, y - chimney);
          g.fillRect(x + 14, chimney, 27, 6);
          for (let i = 0; i < 3; i++) {
            g.fillStyle = '#dd987c80';
            g.fillRect(x + 17, chimney + 12 + i * 15, 21, 7);
          }
          g.fillStyle = ink;
        }
        for (let dx = 7; dx < w - 9; dx += 16) {
          for (let dy = 12; dy < 88; dy += 20) {
            if (rnd() > 0.67) {
              g.fillStyle = '#f8b87955';
              g.fillRect(x + dx, y + dy, 7, 11);
            }
          }
        }
        g.fillStyle = ink;
        x += w;
      }
    }
    g.strokeStyle = '#202a3c';
    g.lineWidth = 3;
    for (const [x, d] of [[84, 1], [1168, -1]]) {
      g.save();
      g.translate(x, 193);
      g.scale(d, 1);
      g.stroke(
        new Path2D(
          'M0 385 L0 0 L28 0 L28 385 M-55 67 L269 67 L250 44 L-55 44 Z M-55 44 L14 0 L242 44 M188 67 L188 167 Q188 184 200 172'
        )
      );
      for (let i = 0; i < 10; i++) {
        g.beginPath();
        g.moveTo(0, 38 * i);
        ctx.lineTo(28, 38 * i + 19);
        g.lineTo(28, 38 * i + 19);
        g.lineTo(0, 38 * i + 38);
        g.stroke();
      }
      g.restore();
    }
    g.drawImage(fiber, 0, 0);
    artwork[id] = c;
    return c;
  }

  const ice = id === 0;
  const fire = id === 1;
  const sky = g.createLinearGradient(0, 0, 0, H);
  const colors = [
    ['#6791a7', '#dee7df', '#a2bcc4'],
    ['#573044', '#fdad70', '#ab493c'],
    ['#253050', '#8982a5', '#d6acb5'],
  ][id];
  sky.addColorStop(0, colors[0]);
  sky.addColorStop(0.55, colors[1]);
  sky.addColorStop(1, colors[2]);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  function poly(points, fill, stroke, width = 1) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.lineWidth = width;
      g.strokeStyle = stroke;
      g.stroke();
    }
  }
  function disc(x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function rough(ax, ay, bx, by, color, jitter = 2) {
    g.strokeStyle = color;
    g.lineWidth = 0.55 + rnd();
    g.beginPath();
    g.moveTo(ax, ay);
    for (let n = 1; n <= 14; n++) {
      g.lineTo(ax + ((bx - ax) * n) / 14 + rnd() * jitter, ay + ((by - ay) * n) / 14 + rnd() * jitter);
    }
    g.stroke();
  }

  const sunX = ice ? 766 : fire ? 442 : 641;
  const sunY = ice ? 185 : fire ? 231 : 221;
  const radius = ice ? 56 : fire ? 82 : 106;
  disc(sunX, sunY, radius, fire ? '#ffe1a0' : ice ? '#fff0cf' : '#ed605c');
  if (id === 2) {
    for (let n = 0; n < 45; n++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 79;
      disc(sunX + Math.cos(a) * r, sunY + Math.sin(a) * r, rnd() * 18, '#871e3430');
    }
    for (let n = 0; n < 160; n++) disc(rnd() * W, rnd() * 330, rnd() * 1.4, '#fff1db99');
  }
  for (let n = 0; n < 64; n++) {
    const x = rnd() * W;
    const y = 120 + rnd() * 245;
    g.fillStyle = fire ? '#6628371c' : '#fff9ec2e';
    g.beginPath();
    g.ellipse(x, y, 25 + rnd() * 172, 1 + rnd() * 6, -0.04, 0, Math.PI * 2);
    g.fill();
  }

  function ridge(base, amplitude, paint, phase) {
    const points = [[0, H]];
    for (let x = 0; x <= W; x += 5) {
      const y =
        base +
        amplitude *
          (0.49 * Math.sin(x / 79 + phase) +
            0.29 * Math.sin(x / 31) +
            0.14 * Math.sin(x / 13 + phase) +
            rnd() * 0.11);
      points.push([x, y]);
    }
    poly([...points, [W, H]], paint, '#20223235');
  }
  ridge(365, 100, ice ? '#a5bcc2' : fire ? '#bc6860' : '#7b7697', 0.2);

  function peak(x, y, size) {
    const left = x - size;
    const right = x + size * 0.93;
    const base = y + size * 0.78;
    const side = ice ? '#819fab' : '#686381';
    poly(
      [[left, base], [x - size * 0.38, y + size * 0.27], [x, y], [x + size * 0.16, y + size * 0.11], [right, base]],
      ice ? '#dce4de' : '#a3a0b5',
      side
    );
    poly([[x, y], [x + size * 0.16, y + size * 0.11], [right, base], [x - size * 0.17, base], [x + size * 0.07, y + size * 0.27]], side);
    poly(
      [
        [x - size * 0.38, y + size * 0.27],
        [x, y],
        [x + size * 0.21, y + size * 0.16],
        [x + size * 0.1, y + size * 0.125],
        [x + size * 0.12, y + size * 0.22],
        [x - 0.04 * size, y + 0.1 * size],
        [x - 0.25 * size, y + 0.24 * size],
        [x - 0.2 * size, y + 0.17 * size],
      ],
      ice ? '#faf4df' : '#e5ddea'
    );
    for (let i = 0; i < 95; i++) {
      const t = rnd() * 0.55;
      const px = x + t * size;
      const py = y + size * (t * 0.8 + 0.08 + rnd() * 0.24);
      rough(px, py, px + size * 0.17, py + size * 0.18, '#323d532c', 5);
    }
  }

  if (fire) {
    for (let n = 0; n < 84; n++) {
      const t = n / 83;
      disc(699 + t * 177 + rnd() * 75, 247 - t * 270, 12 + rnd() * 36 + t * 38, '#4529402a');
    }
    poly(
      [[177, 536], [489, 380], [604, 294], [672, 221], [774, 229], [852, 315], [1100, 449], [1280, 572]],
      '#6a3842',
      '#452b38',
      3
    );
    poly([[370, 482], [597, 302], [672, 221], [701, 232], [655, 331]], '#985045');
    for (let n = 0; n < 95; n++) {
      const x = 670 + rnd() * 105;
      const y = 235 + rnd() * 38;
      rough(x, y, x + 3 * (x - 726), y + 150 + rnd() * 76, '#2c203c44', 14);
    }
    for (let n = 0; n < 7; n++) {
      let x = 679 + n * 14;
      let y = 230;
      for (let k = 0; k < 13; k++) {
        const nx = x + (n - 3) * 4 + rnd() * 23 - 12;
        const ny = y + 8 + rnd() * 12;
        rough(x, y, nx, ny, k < 5 ? '#ffb054' : '#e56d44', 2);
        x = nx;
        y = ny;
      }
    }
    poly([[670, 221], [776, 229], [754, 243], [709, 236]], '#ffb760');
  } else {
    peak(ice ? 376 : 225, ice ? 198 : 273, ice ? 405 : 346);
    peak(ice ? 1060 : 1010, ice ? 240 : 306, 340);
    if (ice) peak(566, 272, 260);
  }

  ridge(466, 75, ice ? '#6b899a' : fire ? '#703740' : '#565575', 2.3);
  ridge(549, 58, ice ? '#516e80' : fire ? '#492a35' : '#393c59', 5);
  if (!fire) {
    const tree = (x, y, h) => {
      g.fillStyle = ice ? '#344e61' : '#30324c';
      g.fillRect(x - 2, y - h, 4, h);
      for (let i = 0; i < 6; i++) {
        const top = y - h + h * i * 0.125;
        const w = h * (0.055 + i * 0.025);
        poly([[x, top], [x - w, top + h * 0.24], [x, top + h * 0.19], [x + w, top + h * 0.24]], g.fillStyle);
        rough(x, top, x - w, top + h * 0.24, '#d4dfdf88', 2);
      }
    };
    for (let n = 0; n < 130; n++) {
      const x = rnd() * W;
      tree(x, 616 + Math.sin(x / 128) * 22, 36 + rnd() * 84 + Math.pow(Math.abs(x - 640) / 640, 5) * 210);
    }
  }
  ridge(608, 41, ice ? '#233b4b' : fire ? '#301e2b' : '#23243b', 1);
  if (fire) {
    for (let n = 0; n < 35; n++) {
      const x = rnd() * W;
      const y = 592 + rnd() * 82;
      rough(x, y, x + rnd() * 132, y - 11, '#eb714878', 6);
    }
  }
  for (let n = 0; n < 170; n++) {
    const x = rnd() * W;
    const y = 620 + rnd() * 95;
    rough(x, y, x + 38, y - 17, '#10162140');
  }
  g.drawImage(fiber, 0, 0);
  artwork[id] = c;
  return c;
}

export function drawBackground() {
  const id = state.world;
  const t = state.globalTime;
  ctx.drawImage(landscape(id), 0, 0);

  // 血月低重力月蚀潮汐：天幕绽放妖异猩红月蚀光晕与上浮血雾微粒
  if (id === 2 && state.eclipseActive) {
    ctx.save();
    const pulse = 0.75 + 0.25 * Math.sin(t * 4.5);
    const halo = ctx.createRadialGradient(888, 174, 42, 888, 174, 340);
    halo.addColorStop(0, `rgba(255, 56, 92, ${0.36 * pulse})`);
    halo.addColorStop(0.45, `rgba(176, 36, 112, ${0.22 * pulse})`);
    halo.addColorStop(1, 'rgba(60, 12, 54, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = `rgba(255, 110, 145, ${0.55 * pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(888, 174, 108 + Math.sin(t * 3) * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (state.timeStop) return;
  ctx.save();
  const ash = id === 1 || id === RUSH_WORLD;
  const wind = id === 0 ? state.blizzardDir : 0;

  // 极地暴风雪触发时：漫天高速横向风雪流线
  if (wind !== 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 248, 255, 0.48)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 48; i++) {
      const len = 65 + (i % 5) * 28;
      const spd = 920 + (i % 7) * 140;
      const rawX = (i * 197 + t * spd * wind) % (W + 240);
      const sx = rawX < -120 ? rawX + W + 240 : rawX;
      const sy = ((i * 139 + t * 140) % (H + 60)) - 30;
      ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - wind * len, sy - 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < (ash ? 65 : 105); i++) {
    const period = H + 80;
    const y = ((i * 211 + t * (18 + (i % 37))) % period) - 40;
    const windDrift = wind * t * 380;
    const rawX = (i * 421 + windDrift + t * (6 + (i % 12)) + 14 * Math.sin(i + t * 0.8)) % (W + 60);
    const x = (rawX < 0 ? rawX + W + 60 : rawX) - 30;
    const floatUp = ash || (id === 2 && state.eclipseActive);
    ctx.fillStyle = ash ? '#ffd093ba' : id === 2 && state.eclipseActive ? '#ff9eb5bb' : '#faf7ebaa';
    ctx.beginPath();
    ctx.ellipse(x, floatUp ? H - y : y, 0.7 + (i % 3) * 0.45, ash ? 2.6 : 1 + (i % 3) * 0.43, wind ? -wind * 0.9 : 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBlastZoneWarnings() {
  const stage = currentStage();
  const bottom = gridToScreenY(stage.blastBottom);
  const left = gridToScreenX(stage.blastLeft);
  const right = gridToScreenX(stage.blastRight);

  ctx.save();
  if (405 + (bottom - camera.y) * camera.zoom < H + 80) {
    const mist = ctx.createLinearGradient(0, bottom - 75, 0, bottom + 40);
    mist.addColorStop(0, 'rgba(135,28,36,0)');
    mist.addColorStop(1, 'rgba(92,16,28,0.72)');
    ctx.fillStyle = mist;
    ctx.fillRect(left - 400, bottom - 75, right - left + 800, H * 2);
    ctx.strokeStyle = '#ff846e';
    ctx.lineWidth = 2.5 / camera.zoom;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 118, 96, 0.55)';
  ctx.lineWidth = 2.5 / camera.zoom;
  ctx.setLineDash([16, 12]);
  for (const bx of [left, right]) {
    ctx.beginPath();
    ctx.moveTo(bx, gridToScreenY(stage.blastTop));
    ctx.lineTo(bx, bottom);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawUpdraft() {
  const stage = currentStage();
  if (!stage.updraft) return;
  const u = stage.updraft;
  const t = state.globalTime;
  const active = state.updraftActive;
  const left = gridToScreenX(u.left);
  const right = gridToScreenX(u.right);
  const top = gridToScreenY(u.top);
  const bottom = gridToScreenY(u.bottom);

  ctx.save();
  if (active) {
    const grad = ctx.createLinearGradient(0, bottom, 0, top);
    grad.addColorStop(0, 'rgba(255, 115, 42, 0.32)');
    grad.addColorStop(0.5, 'rgba(255, 186, 82, 0.16)');
    grad.addColorStop(1, 'rgba(255, 224, 140, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, right - left, bottom - top);

    ctx.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const prog = (t * 1.45 + i * 0.17) % 1;
      const x = left + ((i + 0.5) / 11) * (right - left) + Math.sin(t * 7 + i * 2) * 9;
      const y = bottom - prog * (bottom - top);
      ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.72;
      ctx.strokeStyle = i % 2 ? '#ffd984' : '#ff8c42';
      ctx.lineWidth = i % 3 === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(x, y + 36);
      ctx.quadraticCurveTo(x + Math.sin(t * 9 + i) * 10, y + 12, x, y - 16);
      ctx.stroke();
    }
  } else {
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = '#ff9a52';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeRect(left, bottom - 60, right - left, 60);
  }
  ctx.restore();
}

// ===== 将相邻未碎裂的逻辑格子实时聚合为无缝一体浮岛片段 =====
function buildContiguousSegments() {
  const byLevel = new Map();
  for (const tile of state.tiles) {
    if (tile.broken) continue;
    const key = tile.y.toFixed(2);
    if (!byLevel.has(key)) byLevel.set(key, []);
    byLevel.get(key).push(tile);
  }
  const segments = [];
  for (const list of byLevel.values()) {
    list.sort((a, b) => a.left - b.left);
    let cur = null;
    for (const tile of list) {
      if (!cur || Math.abs(tile.left - cur.right) > 0.02) {
        if (cur) segments.push(cur);
        cur = {
          y: tile.y,
          left: tile.left,
          right: tile.right,
          spanLeft: tile.spanLeft,
          spanRight: tile.spanRight,
          tiles: [tile],
        };
      } else {
        cur.right = tile.right;
        cur.tiles.push(tile);
      }
    }
    if (cur) segments.push(cur);
  }
  return segments;
}

// 计算浮岛底部自然起伏的岩石/冰川下腹轮廓深度
function bellyDepthAt(gx, y, spanLeft, spanRight, isMain, theme) {
  const spanW = Math.max(2, spanRight - spanLeft);
  const u = Math.max(0, Math.min(1, (gx - spanLeft) / spanW));
  // 两端自然向内收拢的船底/悬浮山体包络曲线
  const arch = Math.sin(u * Math.PI) ** 0.58;
  const baseDepth = isMain ? 48 : 34;
  const wave =
    theme === 'ice'
      ? Math.sin(gx * 0.85 + y) * 7.5 + Math.cos(gx * 1.7 - y) * 4.5
      : theme === 'fire'
        ? Math.sin(gx * 0.95 + y * 2) * 9 + Math.cos(gx * 2.1) * 5
        : Math.sin(gx * 0.65 + y) * 5.5 + Math.cos(gx * 1.35) * 3;
  return Math.max(14, (14 + baseDepth * arch + wave * arch));
}

// 绘制一整块无缝有机悬浮岛（彻底告别一格一格的方框拼接！）
function drawIslandSegment(seg, theme, t) {
  const sx0 = gridToScreenX(seg.left);
  const sx1 = gridToScreenX(seg.right);
  const sy = gridToScreenY(seg.y);
  const widthPx = sx1 - sx0;
  const isMain = Math.abs(seg.y) < 0.05;
  const brokenLeft = seg.left > seg.spanLeft + 0.02;
  const brokenRight = seg.right < seg.spanRight - 0.02;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // ==================== 主题 4：爆爆工坊（一体铆接钢桁架栈桥） ====================
  if (theme === 'rush') {
    const deckH = 14;
    const trussH = 26;
    // 底部镂空交叉钢桁架（连续贯穿，无 32px 方格框）
    ctx.strokeStyle = '#252e40';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(sx0 + 3, sy + deckH + trussH);
    ctx.lineTo(sx1 - 3, sy + deckH + trussH);
    for (let px = sx0; px < sx1 - 4; px += 28) {
      const nx = Math.min(sx1, px + 28);
      ctx.moveTo(px, sy + deckH);
      ctx.lineTo(nx, sy + deckH + trussH);
      ctx.moveTo(nx, sy + deckH);
      ctx.lineTo(px, sy + deckH + trussH);
    }
    ctx.stroke();

    // 连续钢甲板顶梁（左右被炸断处呈扭曲撕裂钢口）
    const deckGrad = ctx.createLinearGradient(0, sy, 0, sy + deckH);
    deckGrad.addColorStop(0, '#ffebb0');
    deckGrad.addColorStop(0.55, '#e2a659');
    deckGrad.addColorStop(1, '#8c5336');
    ctx.beginPath();
    ctx.moveTo(sx0, sy);
    ctx.lineTo(sx1, sy);
    if (brokenRight) {
      ctx.lineTo(sx1 + 4, sy + 5);
      ctx.lineTo(sx1 - 3, sy + 10);
      ctx.lineTo(sx1 + 2, sy + deckH);
    } else {
      ctx.lineTo(sx1 + 3, sy + 4);
      ctx.lineTo(sx1 + 1, sy + deckH);
    }
    ctx.lineTo(sx0 - 1, sy + deckH);
    if (brokenLeft) {
      ctx.lineTo(sx0 + 3, sy + 9);
      ctx.lineTo(sx0 - 4, sy + 4);
    } else {
      ctx.lineTo(sx0 - 3, sy + 4);
    }
    ctx.closePath();
    ctx.fillStyle = deckGrad;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 工业斜向警示纹与铆钉点（跨格自然延展）
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(42, 34, 36, 0.22)';
    for (let px = sx0 - 16; px < sx1 + 16; px += 22) {
      ctx.beginPath();
      ctx.moveTo(px, sy + deckH);
      ctx.lineTo(px + 9, sy + deckH);
      ctx.lineTo(px + 17, sy + 5);
      ctx.lineTo(px + 8, sy + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  } else {
    // ==================== 主题 1/2/3：有机自然浮空岛（极地冰山 / 熔岩玄武岩 / 血月古堡） ====================
    const stepCount = Math.max(3, Math.ceil((seg.right - seg.left) * 1.4));
    const cliffPath = new Path2D();
    const bottomPts = [];

    const topLipL = brokenLeft ? sx0 : sx0 - 5;
    const topLipR = brokenRight ? sx1 : sx1 + 5;
    cliffPath.moveTo(topLipL, sy + 6);
    cliffPath.lineTo(topLipR, sy + 6);

    // 右侧边缘：若因爆炸断裂则画不规则锯齿断崖，否则画自然圆润内收山壁
    const rightDepth = bellyDepthAt(seg.right, seg.y, seg.spanLeft, seg.spanRight, isMain, theme);
    if (brokenRight) {
      cliffPath.lineTo(sx1 + 5, sy + 6 + rightDepth * 0.28);
      cliffPath.lineTo(sx1 - 6, sy + 6 + rightDepth * 0.56);
      cliffPath.lineTo(sx1 + 3, sy + 6 + rightDepth * 0.82);
      cliffPath.lineTo(sx1 - 4, sy + 6 + rightDepth);
    } else {
      cliffPath.quadraticCurveTo(sx1 + 6, sy + 12, sx1 - 6, sy + 8 + rightDepth * 0.85);
    }

    // 底部连续起伏山腹轮廓
    for (let i = stepCount; i >= 0; i--) {
      const gx = seg.left + ((seg.right - seg.left) * i) / stepCount;
      const px = gridToScreenX(gx);
      const d = bellyDepthAt(gx, seg.y, seg.spanLeft, seg.spanRight, isMain, theme);
      const py = sy + 7 + d;
      bottomPts.push([px, py, gx, d]);
      cliffPath.lineTo(px, py);
    }

    // 左侧边缘：锯齿断崖 vs 自然山壁
    const leftDepth = bellyDepthAt(seg.left, seg.y, seg.spanLeft, seg.spanRight, isMain, theme);
    if (brokenLeft) {
      cliffPath.lineTo(sx0 - 5, sy + 6 + leftDepth * 0.76);
      cliffPath.lineTo(sx0 + 6, sy + 6 + leftDepth * 0.48);
      cliffPath.lineTo(sx0 - 4, sy + 6 + leftDepth * 0.22);
    } else {
      cliffPath.quadraticCurveTo(sx0 - 6, sy + 12, topLipL, sy + 6);
    }
    cliffPath.closePath();

    // 填充山腹立体渐变材质
    const maxD = isMain ? 66 : 48;
    const bellyGrad = ctx.createLinearGradient(0, sy + 4, 0, sy + maxD);
    if (theme === 'ice') {
      bellyGrad.addColorStop(0, '#8ad5ea');
      bellyGrad.addColorStop(0.45, '#4e8ca8');
      bellyGrad.addColorStop(1, '#264d66');
    } else if (theme === 'fire') {
      bellyGrad.addColorStop(0, '#5e3129');
      bellyGrad.addColorStop(0.5, '#361d21');
      bellyGrad.addColorStop(1, '#1c1118');
    } else {
      bellyGrad.addColorStop(0, '#6a598c');
      bellyGrad.addColorStop(0.55, '#41355c');
      bellyGrad.addColorStop(1, '#241d38');
    }
    ctx.fillStyle = bellyGrad;
    ctx.fill(cliffPath);

    // 裁剪在山腹内部绘制岩石折面、冰晶折射或熔岩脉络（完全跨格自然生长！）
    ctx.save();
    ctx.clip(cliffPath);
    if (theme === 'ice') {
      // 冰川内部斜向晶体折光面
      ctx.fillStyle = 'rgba(214, 250, 255, 0.22)';
      for (let gx = Math.floor(seg.left); gx < seg.right; gx += 2.3) {
        const px = gridToScreenX(gx);
        ctx.beginPath();
        ctx.moveTo(px, sy + 6);
        ctx.lineTo(px + 26, sy + 6);
        ctx.lineTo(px + 8, sy + 68);
        ctx.lineTo(px - 14, sy + 68);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'fire') {
      // 火山玄武岩内部呼吸脉动的炽热岩浆裂脉
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.5);
      ctx.strokeStyle = `rgba(255, 118, 42, ${0.55 * pulse})`;
      ctx.lineWidth = 3.2;
      for (let gx = Math.ceil(seg.left) + 0.6; gx < seg.right - 0.4; gx += 2.4) {
        const px = gridToScreenX(gx);
        const seed = Math.sin(gx * 7.3);
        ctx.beginPath();
        ctx.moveTo(px, sy + 12);
        ctx.lineTo(px + seed * 14, sy + 27);
        ctx.lineTo(px - seed * 9, sy + 46);
        ctx.stroke();
      }
    } else if (theme === 'moon') {
      // 古堡石雕拱券暗影与符文砖缝（错缝大石块而非 32px 小格子）
      ctx.fillStyle = 'rgba(22, 16, 36, 0.34)';
      for (let gx = Math.ceil(seg.left) + 1.0; gx < seg.right - 1.0; gx += 3.2) {
        const px = gridToScreenX(gx);
        ctx.beginPath();
        ctx.arc(px, sy + 38, 22, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(218, 194, 255, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx0, sy + 20);
      ctx.lineTo(sx1, sy + 20);
      ctx.stroke();
    }

    // 若左右是刚被炸裂的断口，在断崖边缘绘制高亮破碎材质（熔岩红热切面 / 碎冰白茬）
    if (brokenLeft || brokenRight) {
      ctx.strokeStyle = theme === 'fire' ? '#ff7b36' : theme === 'ice' ? '#ebfcff' : '#bca9e0';
      ctx.lineWidth = 5;
      if (brokenLeft) {
        ctx.beginPath();
        ctx.moveTo(sx0, sy + 4);
        ctx.lineTo(sx0 + 4, sy + 60);
        ctx.stroke();
      }
      if (brokenRight) {
        ctx.beginPath();
        ctx.moveTo(sx1, sy + 4);
        ctx.lineTo(sx1 - 4, sy + 60);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 勾勒山腹水墨外轮廓线
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.stroke(cliffPath);

    // 极地浮冰底部天然垂挂的冰锥群
    if (theme === 'ice') {
      ctx.fillStyle = '#c8f3fc';
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.6;
      for (const [px, py, gx, d] of bottomPts) {
        if (Math.sin(gx * 5.1) > 0.45 && px > sx0 + 10 && px < sx1 - 10) {
          const spikeLen = 9 + (Math.abs(Math.cos(gx * 9.7)) * 13) * (d / 45);
          ctx.beginPath();
          ctx.moveTo(px - 5, py - 2);
          ctx.lineTo(px, py + spikeLen);
          ctx.lineTo(px + 5, py - 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    // ==================== 连续无缝地表覆层（积雪冠 / 熔岩黑曜石板 / 古堡月光石台） ====================
    const capH = isMain ? 12 : 10;
    const capL = brokenLeft ? sx0 - 1 : sx0 - 7;
    const capR = brokenRight ? sx1 + 1 : sx1 + 7;
    const capPath = new Path2D();
    capPath.moveTo(capL, sy + 3);
    if (!brokenLeft) capPath.quadraticCurveTo(capL, sy - 1, capL + 8, sy - 1);
    else capPath.lineTo(capL + 2, sy);

    // 顶部平滑微起伏曲线
    const topSteps = Math.max(2, Math.ceil((seg.right - seg.left) * 0.9));
    for (let i = 1; i < topSteps; i++) {
      const u = i / topSteps;
      const px = capL + (capR - capL) * u;
      const undulate = theme === 'ice' ? Math.sin(px * 0.045) * 1.4 : Math.sin(px * 0.03) * 0.7;
      capPath.lineTo(px, sy + undulate);
    }

    if (!brokenRight) {
      capPath.lineTo(capR - 8, sy - 1);
      capPath.quadraticCurveTo(capR, sy - 1, capR, sy + 4);
    } else {
      capPath.lineTo(capR, sy);
    }

    // 地表覆层下沿自然垂落弧线（积雪垂边 / 石板雕花檐口）
    for (let i = topSteps; i >= 0; i--) {
      const u = i / topSteps;
      const px = capL + (capR - capL) * u;
      const drip =
        theme === 'ice'
          ? Math.sin(px * 0.075 + 1.2) * 2.8 + Math.cos(px * 0.14) * 1.5
          : theme === 'fire'
            ? Math.sin(px * 0.09) * 1.8
            : 0.6;
      capPath.lineTo(px, sy + capH + drip);
    }
    capPath.closePath();

    const capGrad = ctx.createLinearGradient(0, sy - 2, 0, sy + capH + 4);
    if (theme === 'ice') {
      capGrad.addColorStop(0, '#ffffff');
      capGrad.addColorStop(0.6, '#e2f9fd');
      capGrad.addColorStop(1, '#a9e2f0');
    } else if (theme === 'fire') {
      capGrad.addColorStop(0, '#ffe0b2');
      capGrad.addColorStop(0.5, '#e89864');
      capGrad.addColorStop(1, '#9e4c36');
    } else {
      capGrad.addColorStop(0, '#f7f0ff');
      capGrad.addColorStop(0.55, '#d8caec');
      capGrad.addColorStop(1, '#9483b5');
    }
    ctx.fillStyle = capGrad;
    ctx.fill(capPath);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.2;
    ctx.stroke(capPath);

    // 顶部一抹高光描边，提升立体质感
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(capL + 8, sy + 1.8);
    ctx.lineTo(capR - 8, sy + 1.8);
    ctx.stroke();
  }

  // ==================== 局部受创裂纹、濒塌震颤与踏风流光（无方框自然融合！） ====================
  for (const tile of seg.tiles) {
    const tx = gridToScreenX(tile.left);
    const midX = tx + CELL * 0.5;

    // 刚重生的柔和亮光过渡
    if (tile.justRebuilt > 0) {
      const rg = ctx.createRadialGradient(midX, sy + 10, 2, midX, sy + 10, 28);
      rg.addColorStop(0, `rgba(255,255,255,${tile.justRebuilt * 1.3})`);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(tx - 12, sy - 6, CELL + 24, 42);
    }

    // 疾风剑客踏风流光轨迹（柔和流线，不画黑框）
    tile.windUntil.forEach((until, id) => {
      const left = (until - t) / 3;
      if (left <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, left * 1.4);
      ctx.strokeStyle = id ? '#ffc37a' : '#65f6ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tx + 2, sy + 3 + id * 4);
      ctx.lineTo(tx + 2 + (CELL - 4) * left, sy + 3 + id * 4);
      ctx.stroke();
      ctx.restore();
    });

    // 有机放射状地质裂纹与灼痕/冰裂（彻底取代整格变色！）
    if (tile.damage > 0 || tile.warning > 0) {
      const wobble = tile.warning ? Math.sin(tile.warning * 75) * 2.5 : 0;
      ctx.save();
      ctx.translate(midX + wobble, sy);

      // 弹坑柔和焦痕/霜裂晕染（圆形径向过渡，绝无方形边界！）
      const craterR = 14 + tile.damage * 6;
      const cg = ctx.createRadialGradient(0, 8, 2, 0, 8, craterR);
      if (tile.warning > 0) {
        const pulse = 0.55 + 0.35 * Math.cos(t * 24);
        cg.addColorStop(0, `rgba(255, 76, 36, ${pulse})`);
        cg.addColorStop(0.6, `rgba(255, 130, 56, ${pulse * 0.55})`);
        cg.addColorStop(1, 'rgba(255, 76, 36, 0)');
      } else {
        const alpha = 0.16 * tile.damage;
        cg.addColorStop(0, theme === 'ice' ? `rgba(32,78,108,${alpha * 1.5})` : `rgba(82,28,22,${alpha * 1.7})`);
        cg.addColorStop(1, 'rgba(0,0,0,0)');
      }
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 8, craterR, 0, Math.PI * 2);
      ctx.fill();

      // 自然分叉裂隙线条（随损伤等级向深处与两侧蔓延）
      const s = tile.seed || 1;
      for (let i = 0; i < tile.damage; i++) {
        const ox = ((i - 1) * 8) + Math.sin(s + i * 3) * 4;
        const depth = 11 + tile.damage * 7 + i * 4;
        // 裂缝内发光（重伤或濒临崩塌时透出熔火/冰芒）
        if (tile.damage >= 2 || tile.warning > 0) {
          ctx.strokeStyle =
            tile.warning > 0 ? '#ffe082' : theme === 'ice' ? '#bff8ff' : theme === 'fire' ? '#ff7338' : '#d6b0ff';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(ox, 1);
          ctx.lineTo(ox - 5, depth * 0.45);
          ctx.lineTo(ox + 3, depth * 0.78);
          ctx.lineTo(ox - 3, depth);
          ctx.stroke();
        }
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(ox, 1);
        ctx.lineTo(ox - 5, depth * 0.45);
        ctx.lineTo(ox + 3, depth * 0.78);
        ctx.lineTo(ox - 3, depth);
        ctx.moveTo(ox - 5, depth * 0.45);
        ctx.lineTo(ox - 12, depth * 0.62);
        ctx.stroke();
      }

      if (tile.warning > 0) {
        ctx.strokeStyle = '#fff2d2';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-6, -11);
        ctx.lineTo(0, -5);
        ctx.lineTo(6, -11);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawPlatform() {
  const stage = currentStage();
  const theme = stage.theme || 'ice';
  const t = state.globalTime;
  ctx.save();

  // 1. 绘制即将自动凝结重生的灵气微粒（无生硬虚线方框！）
  for (const tile of state.tiles) {
    if (!tile.broken || tile.respawnTimer <= 0 || tile.respawnTimer > 2.4) continue;
    const prog = 1 - tile.respawnTimer / 2.4;
    const midX = gridToScreenX((tile.left + tile.right) * 0.5);
    const sy = gridToScreenY(tile.y);
    ctx.save();
    ctx.globalAlpha = prog * (0.55 + 0.25 * Math.sin(t * 14));
    const glowCol = theme === 'ice' ? '#aef4ff' : theme === 'fire' ? '#ff9b54' : '#decaff';
    const rg = ctx.createRadialGradient(midX, sy + 8, 2, midX, sy + 8, 22);
    rg.addColorStop(0, glowCol);
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(midX, sy + 8, 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // 向上汇聚的结晶微粒
    ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 3; k++) {
      const rise = ((t * 2.2 + k * 0.33 + tile.seed) % 1);
      const px = midX + Math.sin(tile.seed + k * 2.4) * 12 * (1 - rise);
      const py = sy + 26 * (1 - rise) + 4;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 * prog, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. 绘制实时聚合后的无缝有机悬浮岛
  const segments = buildContiguousSegments();
  for (const seg of segments) {
    drawIslandSegment(seg, theme, t);
  }

  // 3. 绘制火山中央往复移动黑曜石浮桥（雕塑感符文浮台）
  for (const mp of state.movingPlatforms) {
    const px = gridToScreenX(mp.left);
    const py = gridToScreenY(mp.y);
    const pw = mp.width * CELL;
    ctx.save();
    ctx.translate(px, py);
    // 浮桥锥形玄武岩底座
    ctx.fillStyle = '#2b1c24';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(pw + 4, 4);
    ctx.lineTo(pw - 14, 28);
    ctx.lineTo(14, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 浮桥顶面熔金石板
    ctx.fillStyle = '#ffab66';
    ctx.beginPath();
    ctx.roundRect(-5, 0, pw + 10, 10, 5);
    ctx.fill();
    ctx.stroke();

    // 底部两侧反重力熔火核心
    for (const gx of [24, pw - 24]) {
      const fl = 5 + Math.sin(t * 16 + gx) * 1.8;
      ctx.fillStyle = '#ffd97d';
      ctx.beginPath();
      ctx.arc(gx, 18, fl, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. 绘制重生玩家的天使光环复活浮台
  for (const p of state.players) {
    if (p.angelPadTimer > 0 && p.respawnTimer <= 0) {
      const ax = gridToScreenX(p.angelPadX);
      const ay = gridToScreenY(p.angelPadY);
      const fade = Math.min(1, p.angelPadTimer * 2.2);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.globalAlpha = fade;
      ctx.shadowColor = '#7ef7e6';
      ctx.shadowBlur = 14;
      ctx.fillStyle = 'rgba(130, 252, 236, 0.32)';
      ctx.strokeStyle = '#c4fff7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 6, 74, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 5. 绘制材质化多形态飞溅碎块（冰晶棱柱 / 熔红焦岩 / 古堡残石 / 扭曲钢片）
  for (const piece of state.rubble) {
    const sc = piece.scale || 0.85;
    const th = piece.theme || theme;
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.scale(sc, sc);

    ctx.beginPath();
    if (th === 'ice') {
      // 尖锐冰晶棱片
      ctx.moveTo(0, -11);
      ctx.lineTo(7, -2);
      ctx.lineTo(3, 10);
      ctx.lineTo(-6, 5);
    } else if (piece.shapeKind === 0) {
      ctx.moveTo(-8, -6);
      ctx.lineTo(6, -8);
      ctx.lineTo(9, 4);
      ctx.lineTo(-2, 9);
      ctx.lineTo(-9, 3);
    } else if (piece.shapeKind === 1) {
      ctx.moveTo(-6, -7);
      ctx.lineTo(7, -3);
      ctx.lineTo(4, 8);
      ctx.lineTo(-7, 5);
    } else {
      ctx.moveTo(-9, -3);
      ctx.lineTo(5, -7);
      ctx.lineTo(8, 5);
      ctx.lineTo(-4, 6);
    }
    ctx.closePath();

    ctx.fillStyle =
      th === 'ice' ? '#c5f4fc' : th === 'fire' ? '#422628' : th === 'moon' ? '#6c5c8f' : '#c9935b';
    ctx.fill();
    ctx.strokeStyle = th === 'fire' ? '#ff7a38' : th === 'ice' ? '#244b63' : COLORS.ink;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (th === 'ice') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2, -7);
      ctx.lineTo(3, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawOrbs() {
  for (const orb of state.orbs) {
    if (orb.hidden) continue;
    ctx.save();
    const t = state.globalTime;
    ctx.translate(gridToScreenX(orb.x), gridToScreenY(orb.y) - 24 + 3 * Math.sin(t * 4));
    if (orb.cooldown > 0) {
      ctx.fillStyle = '#142733';
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#83eff0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 13, -Math.PI / 2, Math.PI * (1.5 - (2 * orb.cooldown) / ORB_CD));
      ctx.stroke();
      inkText(String(Math.ceil(orb.cooldown)), 0, 0, 14, '#fff');
    } else {
      ctx.lineCap = 'round';
      ctx.fillStyle = '#b4ffff';
      ctx.strokeStyle = '#173d4a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#177d91';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(2, 0);
      ctx.bezierCurveTo(13, 0, 8, -12, 2, -7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7, 5);
      ctx.lineTo(4, 5);
      ctx.quadraticCurveTo(10, 6, 6, 10);
      ctx.stroke();
      ctx.strokeStyle = '#edffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = t * 3 + i * 2.1;
        ctx.beginPath();
        ctx.arc(0, 0, 19, a, a + 1.32);
        ctx.stroke();
      }
      ctx.scale(-orb.side, 1);
      ctx.strokeStyle = '#92ffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(10, -21);
      ctx.lineTo(24, -35);
      ctx.lineTo(15, -35);
      ctx.moveTo(24, -35);
      ctx.lineTo(24, -26);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawBots(p) {
  for (const b of p.bots) {
    ctx.save();
    ctx.translate(gridToScreenX(b.x), gridToScreenY(b.y));
    const tint = p.id ? '#69caff' : '#ff7863';
    const blink = Math.sin(state.globalTime * 7 + b.x);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(4, -31);
    ctx.stroke();
    ctx.fillStyle = blink > 0 ? '#fff6ad' : tint;
    ctx.beginPath();
    ctx.arc(4, -31, 4, 0, 7);
    ctx.fill();
    ctx.stroke();
    frame(-12, -7, 24, 6, INK);
    ctx.rotate(0.07 * blink);
    frame(-15, -23, 30, 17, tint, INK, 3);
    frame(-10, -19, 20, 9, INK);
    ctx.fillStyle = PAPER;
    for (const x of [-6, 3]) ctx.fillRect(x, -17, 3, blink < -0.95 ? 1 : 5);
    ctx.restore();
  }
}

export function drawCratesAndProjectiles() {
  const t = state.globalTime;

  // 1. 空投降落前落点金色信标光柱预警（鼓励双方提前飞往落点抢夺神装！）
  for (const b of state.crateBeacons) {
    const bx = gridToScreenX(b.x);
    const by = gridToScreenY(b.targetY);
    const prog = 1 - Math.max(0, b.timer / (b.duration || 1.2));
    const col = b.kind?.color || '#ffd54f';
    ctx.save();
    ctx.translate(bx, by);
    const grad = ctx.createLinearGradient(0, 0, 0, -420);
    grad.addColorStop(0, col + '88');
    grad.addColorStop(1, col + '00');
    ctx.fillStyle = grad;
    const w = 22 * (1 - prog * 0.45);
    ctx.fillRect(-w, -420, w * 2, 420);

    ctx.strokeStyle = col;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -420);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.ellipse(0, -2, 26 * (1.2 - prog * 0.4), 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    frame(-42, -96 - Math.sin(t * 10) * 5, 84, 24, '#1b222ee8', col, 2);
    inkText(b.kind?.badge || '⚡神装空投', 0, -84 - Math.sin(t * 10) * 5, 12, '#fff');
    ctx.restore();
  }

  // 2. 降落伞神装补给箱
  for (const c of state.crates) {
    const cx = gridToScreenX(c.x);
    const cy = gridToScreenY(c.y);
    ctx.save();
    ctx.translate(cx, cy);
    const sway = c.landed ? 0 : Math.sin(t * 4.5 + c.swaySeed) * 0.14;
    ctx.rotate(sway);

    // 冲天彩色品质光柱
    ctx.save();
    const beam = ctx.createLinearGradient(0, 0, 0, -175);
    beam.addColorStop(0, c.color + '66');
    beam.addColorStop(1, c.color + '00');
    ctx.fillStyle = beam;
    ctx.fillRect(-15, -175, 30, 175);
    ctx.restore();

    if (!c.landed) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      for (const sx of [-26, -9, 9, 26]) {
        ctx.beginPath();
        ctx.moveTo(sx, -56);
        ctx.lineTo(sx * 0.45, -32);
        ctx.stroke();
      }
      ctx.fillStyle = c.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -56, 28, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.shadowColor = c.color;
    ctx.shadowBlur = 12;
    frame(-17, -34, 34, 34, '#232a36', c.color, 2.8);
    ctx.shadowBlur = 0;
    frame(-12, -29, 24, 24, c.color, INK, 1.8);
    const icon =
      c.id === 'laser'
        ? '⚡'
        : c.id === 'smg'
          ? '🔫'
          : c.id === 'hyperSpeed'
            ? '👟'
            : c.id === 'airstrike'
              ? '💣'
              : '🚀';
    inkText(icon, 0, -17, 16, '#fff');
    if (c.landed) {
      inkText(c.badge || '', 0, -44, 11.5, '#fff8dc');
    }
    ctx.restore();
  }

  // 3. 暴风冲锋枪高频火舌曳光弹
  for (const bl of state.bullets) {
    const x1 = gridToScreenX(bl.x);
    const y1 = gridToScreenY(bl.y);
    const ang = Math.atan2(-bl.vy, bl.vx);
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);
    ctx.shadowColor = '#ffae00';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#ff9d1c';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.strokeStyle = '#fffde6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    ctx.restore();
  }

  // 4. 三联装重型毁灭火箭弹
  for (const pr of state.projectiles) {
    const px = gridToScreenX(pr.x);
    const py = gridToScreenY(pr.y);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(-pr.vy, pr.vx));
    ctx.shadowColor = '#ff6a1a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff9a38';
    ctx.beginPath();
    ctx.moveTo(-16, -7);
    ctx.lineTo(-42 - Math.sin(t * 65) * 10, 0);
    ctx.lineTo(-16, 7);
    ctx.closePath();
    ctx.fill();
    frame(-16, -7, 25, 14, '#353e4c', INK, 2.2);
    ctx.fillStyle = '#ff4726';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, -8);
    ctx.lineTo(23, 0);
    ctx.lineTo(9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 5. 天降爆爆毁灭空袭炸弹 & 火山熔岩火球（带高空红外激光锁定线 + 地面闪烁轰炸圈 + 巨型炸弹外观）
  for (const b of state.airstrikeBombs) {
    const bx = gridToScreenX(b.x);
    const by = gridToScreenY(b.y);
    const ty = gridToScreenY(b.targetY);

    // 地面预警靶圈 + 从炸弹直连落点的红外锁定激光线
    ctx.save();
    const warnCol = b.isLava ? 'rgba(255, 118, 38, 0.85)' : 'rgba(255, 46, 76, 0.9)';
    if (!b.landed) {
      ctx.strokeStyle = b.isLava ? 'rgba(255, 140, 56, 0.45)' : 'rgba(255, 58, 88, 0.62)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const pulseR = 32 + Math.sin(t * 20 + b.x) * 6;
    ctx.fillStyle = b.isLava ? 'rgba(255, 102, 26, 0.18)' : 'rgba(255, 38, 68, 0.22)';
    ctx.beginPath();
    ctx.ellipse(bx, ty - 2, pulseR, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = warnCol;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(bx, by);
    if (b.isLava) {
      // 炽热火山熔岩火球
      ctx.fillStyle = 'rgba(255, 92, 22, 0.36)';
      ctx.beginPath();
      ctx.arc(0, -6, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff6a1a';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(0, -48 - Math.sin(t * 45) * 8);
      ctx.lineTo(18, 0);
      ctx.arc(0, 0, 18, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fff3a8';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 醒目大号爆爆空袭机器人炸弹 + 尾焰/小伞
      const flash = Math.sin(t * (b.landed ? 38 : 18)) > 0;
      if (!b.landed) {
        ctx.fillStyle = '#ff6242';
        ctx.beginPath();
        ctx.moveTo(-11, -34);
        ctx.lineTo(0, -64 - Math.sin(t * 50) * 9);
        ctx.lineTo(11, -34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = flash ? 'rgba(255, 48, 78, 0.38)' : 'rgba(255, 160, 48, 0.22)';
      ctx.beginPath();
      ctx.arc(0, -18, 30, 0, Math.PI * 2);
      ctx.fill();

      frame(-20, -34, 40, 28, flash ? '#ff2e4c' : '#262c38', INK, 3);
      frame(-15, -28, 30, 14, '#141820', flash ? '#ffe770' : '#ff5268', 1.8);
      ctx.fillStyle = flash ? '#fff699' : '#ff4d68';
      ctx.fillRect(-10, -25, 7, 8);
      ctx.fillRect(3, -25, 7, 8);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -47);
      ctx.stroke();
      ctx.fillStyle = flash ? '#ffee58' : '#ff2e4c';
      ctx.beginPath();
      ctx.arc(0, -49, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
