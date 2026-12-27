// ===== 键盘与鼠标交互监听中心：选人 6x2 导航、模式/空投开关、训练场快捷键与战斗按键 =====
import { W, H, CONTROL_CODES, selectMoves } from '../config/constants.js';
import { ROSTER, rosterSlot } from '../config/roster.js';
import { state, keys, justPressed } from './state.js';
import { bgm, sfx, unlockMusic, syncMusic } from './audio.js';
import {
  enterSelectPhase,
  startMatchFromSelect,
  startTrainingFromSelect,
  startNextRound,
  finishIntro,
  triggerFinishShowcase,
  resetTrainingDummy,
} from './matchFlow.js';
import { canvas } from '../render/canvas.js';

const selectRepeat = [null, null];

function shiftSelection([slot, dx, dy]) {
  if (state.selectReady[slot]) return;
  const count = ROSTER.length; // 12 位角色，6x2 布局
  let idx = state.selectIndex[slot];
  if (dy !== 0 && count >= 12) {
    idx = (idx + 6) % 12;
  } else if (dx !== 0) {
    idx = (idx + dx + count) % count;
  }
  state.selectIndex[slot] = idx;
  sfx.uiTick();
}

export function repeatSelection() {
  const now = performance.now();
  selectRepeat.forEach((hold, slot) => {
    if (!hold || !keys.has(hold.code) || state.selectReady[slot]) {
      selectRepeat[slot] = null;
      return;
    }
    if (now >= hold.next) {
      shiftSelection(selectMoves[hold.code]);
      hold.next = now + 95;
    }
  });
}

export function initInputListeners() {
  window.addEventListener('keydown', e => {
    unlockMusic();
    if (CONTROL_CODES.has(e.code) || e.code === 'KeyB' || e.code === 'KeyH') {
      e.preventDefault();
    }

    if (e.code === 'KeyB' && !e.repeat) {
      bgm.muted = !bgm.muted;
      syncMusic();
      sfx.uiTick();
      return;
    }

    if (e.code === 'KeyP' && !e.repeat && state.phase !== 'select') {
      enterSelectPhase();
      return;
    }

    if (state.phase === 'select') {
      keys.add(e.code);
      if (e.repeat) return;

      if (e.code === 'KeyM') {
        startMatchFromSelect(true);
        return;
      }
      if (e.code === 'KeyT') {
        startTrainingFromSelect();
        return;
      }
      if (e.code === 'KeyC') {
        state.cratesEnabled = !state.cratesEnabled;
        sfx.uiTick();
        return;
      }

      const move = selectMoves[e.code];
      if (move) {
        shiftSelection(move);
        selectRepeat[move[0]] = { code: e.code, next: performance.now() + 255 };
        return;
      }

      if (e.code === 'KeyF' || e.code === 'Enter') {
        const slot = e.code === 'KeyF' ? 0 : 1;
        state.selectReady[slot] = !state.selectReady[slot];
        sfx.uiConfirm();
        if (state.selectReady[0] && state.selectReady[1]) {
          startMatchFromSelect(false);
        }
        return;
      }

      if (e.code === 'Space') {
        startMatchFromSelect(false);
        return;
      }
      return;
    }

    keys.add(e.code);
    if (!e.repeat) {
      if (state.phase === 'intro' && e.code === 'Space') {
        finishIntro();
        return;
      }

      if (state.phase === 'roundOver' || state.phase === 'matchOver') {
        if (e.code === 'Space') {
          startNextRound();
          return;
        }
        if (e.code === 'KeyT' && state.roundWinner !== null) {
          triggerFinishShowcase(state.roundWinner, false, true);
          return;
        }
      }

      if (state.training && state.phase === 'playing') {
        if (e.code === 'KeyT') {
          triggerFinishShowcase(0, false, false);
          return;
        }
        if (e.code === 'KeyY') {
          triggerFinishShowcase(0, true, false);
          return;
        }
        if (e.code === 'KeyK') {
          resetTrainingDummy();
          return;
        }
      }

      if (state.phase === 'playing') {
        justPressed.add(e.code);
      }
    }
  });

  window.addEventListener('keyup', e => {
    keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keys.clear();
    justPressed.clear();
  });

  canvas.addEventListener('click', e => {
    unlockMusic();
    if (state.phase === 'intro') {
      finishIntro();
      return;
    }
    if (state.phase === 'roundOver' || state.phase === 'matchOver') {
      startNextRound();
      return;
    }
    if (state.phase !== 'select') return;

    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * W) / rect.width;
    const y = ((e.clientY - rect.top) * H) / rect.height;

    // 底部 4 个对称功能按钮 (y: 598..658)
    if (y >= 598 && y <= 658) {
      if (x >= 266 && x <= 446) {
        startMatchFromSelect(false);
        return;
      }
      if (x >= 458 && x <= 638) {
        startMatchFromSelect(true);
        return;
      }
      if (x >= 650 && x <= 830) {
        startTrainingFromSelect();
        return;
      }
      if (x >= 842 && x <= 1014) {
        state.cratesEnabled = !state.cratesEnabled;
        sfx.uiTick();
        return;
      }
    }

    // 点击左右大立绘切换鼠标选人槽位 P1 / P2
    if (x < 416 && y > 130 && y < 560) {
      state.mouseSlot = 0;
      sfx.uiTick();
      return;
    }
    if (x > 864 && y > 130 && y < 560) {
      state.mouseSlot = 1;
      sfx.uiTick();
      return;
    }

    // 点击中间 6x2 角色卡牌
    ROSTER.forEach((_, i) => {
      const slot = rosterSlot(i);
      if (Math.abs(x - slot.x) < 36 && Math.abs(y - slot.y) < 85) {
        const side = state.mouseSlot || 0;
        state.selectIndex[side] = i;
        state.selectReady[side] = false;
        sfx.uiTick();
      }
    });
  });
}
