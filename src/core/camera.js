// ===== 大视野平滑动态镜头与场外边缘放大镜坐标解算 (Phase 2-D) =====
import { W, H, CELL, GIANT_RADIUS } from '../config/constants.js';
import {
  state,
  camera,
  gridToScreenX,
  gridToScreenY,
  worldToViewport,
} from './state.js';
import { giantPose } from '../fighters/bellows.js';

export function followPlayers(dt) {
  if (state.phase !== 'playing') return;
  const active = state.players.filter(p => p.respawnTimer <= 0);
  if (!active.length) return;

  // 镜头追踪锚点限制在浮岛主交战区，场外远飞由“场外实时追踪放大镜”接力呈现，防止画面缩成蚂蚁
  const maxTrackX = state.rush ? 48 : 39;
  const minTrackY = state.rush ? -11.5 : -6.5;
  const maxTrackY = state.rush ? 12.5 : 15.5;

  const xs = active.map(p => Math.max(-maxTrackX, Math.min(maxTrackX, p.x)));
  const ys = active.map(p => Math.max(minTrackY, Math.min(maxTrackY, p.y)));
  if (active.length === 1) {
    xs.push(0);
    ys.push(2);
  }

  const left = gridToScreenX(Math.min(...xs));
  const right = gridToScreenX(Math.max(...xs));
  const high = gridToScreenY(Math.max(2, ...ys)) - 148;
  const low = gridToScreenY(Math.min(0, ...ys)) + 68;

  const spanX = Math.max(1, right - left);
  const spanY = Math.max(1, low - high);
  const fitZoom = Math.min((W - 180) / spanX, 520 / spanY);

  const slam = active.find(p => p.action === 'inflate');
  const minZoom = state.rush ? 0.44 : 0.52;
  const maxZoom = state.rush ? 0.78 : 0.92;

  let targetZoom = slam
    ? Math.min(fitZoom, (W * 0.88) / (2 * GIANT_RADIUS * CELL))
    : Math.min(maxZoom, W / (spanX + (state.rush ? 820 : 620)), 520 / (spanY + 210), fitZoom);
  targetZoom = Math.max(minZoom, Math.min(maxZoom, targetZoom));

  const ease = 1 - Math.exp(-dt * (slam ? 8.5 : 5.5));
  camera.zoom += (targetZoom - camera.zoom) * ease;

  const aimX = slam ? gridToScreenX(slam.strikeX * 0.5) : (left + right) * 0.5;
  const aimY = slam ? gridToScreenY(slam.y) + 96 + 108 * giantPose(slam).reach : (high + low) * 0.5;
  camera.x += (aimX - camera.x) * ease;
  camera.y += (aimY - camera.y) * ease;
}

// 当角色飞出当前镜头可视画面（但尚未触碰场外死线）时，计算屏幕边缘圆形追踪放大镜的位置与指向角
export function computeOffscreenIndicator(p) {
  if (!p || p.respawnTimer > 0) return null;
  const vp = worldToViewport(p.x, p.y + 1.2);
  const padLeft = 46;
  const padRight = W - 46;
  const padTop = 148; // 避开顶部 116px HUD 状态栏
  const padBottom = H - 52;

  if (vp.x >= -18 && vp.x <= W + 18 && vp.y >= 112 && vp.y <= H + 26) {
    return null;
  }

  const cx = W / 2;
  const cy = (padTop + padBottom) / 2;
  const dx = vp.x - cx;
  const dy = vp.y - cy;
  const angle = Math.atan2(dy, dx);

  let bx = Math.max(padLeft, Math.min(padRight, vp.x));
  let by = Math.max(padTop, Math.min(padBottom, vp.y));

  // 计算离主舞台边缘的距离（单位：格）
  const stageEdgeX = state.rush ? 46 : 34;
  const outDist = Math.max(
    0,
    Math.abs(p.x) - stageEdgeX,
    p.y < -4.5 ? -4.5 - p.y : 0,
    p.y > 14 ? p.y - 14 : 0
  );

  return {
    bx,
    by,
    angle,
    dist: Math.round(outDist),
  };
}
