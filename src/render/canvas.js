// ===== Canvas 2D 画布上下文、固定种子宣纸纹理与水墨/剪纸基础图元 =====
import { W, H, PAPER, INK, RED, song, sans } from '../config/constants.js';

export const canvas = document.getElementById('game');
export const ctx = canvas.getContext('2d');

export function randomStream(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export function layer() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  return c;
}

export const fiber = layer();
{
  const g = fiber.getContext('2d');
  const rand = randomStream(342);
  for (let n = 0; n < 85000; n++) {
    g.fillStyle = n % 3 ? '#241b1914' : '#fffbe725';
    g.fillRect(rand() * W, rand() * H, rand() * 2 + 0.35, rand() + 0.25);
  }
  for (let n = 0; n < 3500; n++) {
    const x = rand() * W;
    const y = rand() * H;
    g.strokeStyle = '#372f2610';
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + rand() * 9, y + rand() * 3 - 1);
    g.stroke();
  }
}

export function inkText(text, x, y, size, color = INK, align = 'center', face = sans, weight = 700, width = W) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = weight + ' ' + size + 'px ' + face;
  ctx.fillText(text, x, y, width);
}

export function frame(x, y, w, h, fill, line = INK, stroke = 2) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = line;
  ctx.lineWidth = stroke;
  ctx.strokeRect(x, y, w, h);
}

export function paperBase() {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#65533313';
  for (let y = 20; y < H; y += 32) ctx.fillRect(0, y, W, 1);
  ctx.drawImage(fiber, 0, 0);
  ctx.strokeStyle = '#2d303c60';
  ctx.lineWidth = 1;
  ctx.strokeRect(19, 18, W - 38, H - 36);
}

export function stamp(text, x, y, w, color = RED) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.055);
  frame(-w / 2, -17, w, 34, color, color, 1);
  inkText(text, 0, 1, 17, PAPER, 'center', song, 900);
  ctx.restore();
}
