// ===== 数据驱动多层立体地形、材质化物理破碎飞溅、自动修复地板、移动浮桥、热气流、风球与空投箱 =====
import {
  CELL,
  TILE_WIDTH,
  BREAK_DELAY,
  TILE_RESPAWN_CLASSIC,
  TILE_RESPAWN_RUSH,
  ORB_CD,
  TRUCK_LENGTH,
  CRATE_INTERVAL_MIN,
  CRATE_INTERVAL_MAX,
  CRATE_FALL_SPEED,
  CRATE_TYPES,
  calcJumpPhysics,
} from '../config/constants.js';
import {
  state,
  currentStage,
  gridToScreenX,
  gridToScreenY,
  addCallout,
  addBlastRing,
  spawnSmoke,
} from './state.js';
import { sfx, playTone } from './audio.js';

export function resetTerrain() {
  const stage = currentStage();
  state.tiles = [];
  state.rubble = [];
  state.crates = [];
  state.projectiles = [];
  state.stickyBombs = [];
  state.crateTimer = 7.5 + Math.random() * 3.5;
  state.updraftActive = false;

  const levelSet = new Set();
  for (const [left, right, y] of stage.spans) {
    levelSet.add(y);
    for (let x = left; x < right; x += TILE_WIDTH) {
      state.tiles.push({
        left: x,
        right: x + TILE_WIDTH,
        y,
        spanLeft: left,
        spanRight: right,
        seed: Math.abs(Math.sin(x * 12.9898 + y * 78.233)) * 100,
        windUntil: [0, 0],
        damage: 0,
        warning: 0,
        broken: false,
        respawnTimer: 0,
        justRebuilt: 0,
      });
    }
  }
  state.levels = [...levelSet].sort((a, b) => b - a);

  state.movingPlatforms = (stage.movingPlatforms || []).map(mp => ({
    ...mp,
    x: mp.baseX,
    dx: 0,
    left: mp.baseX - mp.width / 2,
    right: mp.baseX + mp.width / 2,
  }));

  state.orbs = (stage.orbPads || []).map(pad => ({
    side: pad.side,
    baseX: pad.x,
    x: pad.x,
    y: pad.y,
    cooldown: 0,
    hidden: false,
  }));
}

export function tileAt(x, y) {
  return (
    state.tiles.find(t => !t.broken && Math.abs(t.y - y) < 0.02 && x >= t.left && x < t.right) ||
    state.tiles.find(t => !t.broken && Math.abs(t.y - y) < 0.02 && x === t.right)
  );
}

export function movingPlatformAt(x, y, half = 0.45) {
  return state.movingPlatforms.find(
    mp => Math.abs(mp.y - y) < 0.02 && mp.left < x + half && mp.right > x - half
  );
}

export function surfaceBelow(x, y) {
  const candidates = [...state.levels];
  for (const mp of state.movingPlatforms) {
    if (!candidates.some(lv => Math.abs(lv - mp.y) < 0.02)) candidates.push(mp.y);
  }
  candidates.sort((a, b) => b - a);
  return candidates.find(level => level <= y + 0.02 && (tileAt(x, level) || movingPlatformAt(x, level, 0.2)));
}

export function supported(p, y) {
  if (p.dropIgnoreY !== null && Math.abs(y - p.dropIgnoreY) < 0.06 && p.dropThroughUntil > state.globalTime) {
    return false;
  }
  if (p.angelPadTimer > 0 && Math.abs(y - p.angelPadY) < 0.04 && Math.abs(p.x - p.angelPadX) <= 2.3) {
    return true;
  }
  const half = p.truck ? TRUCK_LENGTH / 2 - 0.36 : 0.54 * TILE_WIDTH;
  if (movingPlatformAt(p.x, y, half)) return true;
  return state.tiles.some(
    t => !t.broken && Math.abs(t.y - y) < 0.02 && t.left < p.x + half && t.right > p.x - half
  );
}

export function landingBelow(p, y) {
  const candidates = [...state.levels];
  for (const mp of state.movingPlatforms) {
    if (!candidates.some(lv => Math.abs(lv - mp.y) < 0.02)) candidates.push(mp.y);
  }
  if (p.angelPadTimer > 0 && !candidates.some(lv => Math.abs(lv - p.angelPadY) < 0.02)) {
    candidates.push(p.angelPadY);
  }
  candidates.sort((a, b) => b - a);
  return candidates.find(level => level <= y + 0.02 && supported(p, level));
}

export function grounded(p) {
  return p.vy <= 0 && supported(p, p.y);
}

export function nearestFloorLevel(y) {
  let best = null;
  let minDiff = Infinity;
  for (const lv of state.levels) {
    const d = Math.abs(y - lv);
    if (d < minDiff) {
      minDiff = d;
      best = lv;
    }
  }
  return minDiff <= 1.5 ? best : null;
}

export function damageFloor(x, y, amount = 1) {
  if (state.training) return;
  const level = nearestFloorLevel(y);
  if (level === null || y < level - 0.15 || y - level > 1.65) return;
  const tile = tileAt(x, level);
  if (!tile || tile.warning) return;
  const prev = tile.damage;
  tile.damage = Math.min(3, tile.damage + amount);
  if (tile.damage > prev) {
    // 受创时崩飞少量材质小碎屑与烟尘，消除生硬跳色感
    const theme = currentStage().theme;
    const dustColor =
      theme === 'ice' ? '#dff9ff' : theme === 'fire' ? '#ffb37a' : theme === 'moon' ? '#dcd0f2' : '#ffe3a8';
    spawnSmoke((tile.left + tile.right) * 0.5, level, 2, {
      offsetY: 4,
      size: 6,
      speed: 44,
      duration: 0.22,
      color: dustColor,
    });
    for (let i = 0; i < 3; i++) {
      state.rubble.push({
        x: gridToScreenX((tile.left + tile.right) * 0.5) + (Math.random() - 0.5) * 22,
        y: gridToScreenY(level) + 4,
        vx: (Math.random() - 0.5) * 140,
        vy: -50 - Math.random() * 110,
        spin: (Math.random() - 0.5) * 9,
        angle: Math.random() * Math.PI * 2,
        scale: 0.45 + Math.random() * 0.35,
        theme,
        shapeKind: i % 3,
      });
    }
  }
  if (tile.damage === 3) tile.warning = BREAK_DELAY;
  sfx.crack();
}

export function breakTile(tile) {
  if (state.training || tile.broken) return;
  tile.broken = true;
  tile.warning = 0;
  tile.respawnTimer = state.rush ? TILE_RESPAWN_RUSH : TILE_RESPAWN_CLASSIC;

  const theme = currentStage().theme;
  const midX = (tile.left + tile.right) * 0.5;
  const sx = gridToScreenX(midX);
  const sy = gridToScreenY(tile.y) + 10;

  // 材质化爆裂烟云 + 冲击波纹
  const smokeCol =
    theme === 'ice' ? '#e3fbff' : theme === 'fire' ? '#ff9d5c' : theme === 'moon' ? '#d4c6eb' : '#f5d49c';
  spawnSmoke(midX, tile.y, 4, {
    offsetY: 6,
    size: 11,
    speed: 78,
    duration: 0.34,
    color: smokeCol,
    alpha: 0.62,
  });

  // 10 块大小错落、带水平放射飞溅与上抛初速的主题材质碎块（冰晶/熔岩玄武岩/古堡青石/钢梁残片）
  const count = 9;
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count - 0.5;
    state.rubble.push({
      x: sx + u * TILE_WIDTH * CELL + (Math.random() - 0.5) * 8,
      y: sy + (Math.random() - 0.5) * 12,
      vx: u * 230 + (Math.random() - 0.5) * 95,
      vy: -75 - Math.random() * 145 + Math.abs(u) * 60,
      spin: (u * 7 + (Math.random() - 0.5) * 5),
      angle: Math.random() * Math.PI * 2,
      scale: i % 3 === 0 ? 1.15 + Math.random() * 0.35 : 0.62 + Math.random() * 0.45,
      theme,
      shapeKind: i % 3,
    });
  }
}

export function advanceWear(elapsed) {
  const stage = currentStage();
  if (!stage.wear || stage.wear <= 0) return;
  while (elapsed >= state.nextWear) {
    const at = state.nextWear;
    state.nextWear += (at < 20 ? 1.9 : at < 45 ? 1.35 : 0.95) / stage.wear;
    const candidates = state.tiles.filter(t => !t.broken && !t.warning && t.damage < 2);
    if (!candidates.length) {
      state.nextWear = elapsed + 4;
      break;
    }
    const tile = candidates[Math.floor(Math.random() * candidates.length)];
    damageFloor((tile.left + tile.right) / 2, tile.y, 1);
  }
}

export function updateTerrain(dt) {
  if (state.timeStop) return;
  const stage = currentStage();

  // 1. 往复移动黑曜石浮桥
  for (const mp of state.movingPlatforms) {
    const oldX = mp.x;
    const oldLeft = mp.left;
    const oldRight = mp.right;
    mp.x = mp.baseX + Math.sin(state.globalTime * mp.speed) * mp.amp;
    mp.dx = mp.x - oldX;
    mp.left = mp.x - mp.width / 2;
    mp.right = mp.x + mp.width / 2;
    for (const p of state.players) {
      if (
        p.respawnTimer <= 0 &&
        p.vy <= 0 &&
        Math.abs(p.y - mp.y) < 0.05 &&
        p.x + 0.54 > oldLeft &&
        p.x - 0.54 < oldRight
      ) {
        p.x += mp.dx;
      }
    }
  }

  // 2. 火山中央间歇上升热气流
  if (stage.updraft) {
    const u = stage.updraft;
    const phase = state.globalTime % u.cycle;
    state.updraftActive = phase < u.activeDur;
    if (state.updraftActive) {
      for (const p of state.players) {
        if (
          p.respawnTimer <= 0 &&
          p.x >= u.left &&
          p.x <= u.right &&
          p.y >= u.bottom &&
          p.y <= u.top &&
          !['knockback', 'pinned', 'held', 'pulled', 'boneCaught', 'suspended', 'kiteSlam', 'starDive', 'inflate'].includes(p.action)
        ) {
          p.vy = Math.min(u.maxVy, p.vy + u.accel * dt);
          if (p.y > p.angelPadY || p.angelPadTimer <= 0) {
            if (['idle', 'walk'].includes(p.action)) p.action = 'jump';
          }
          p.jumpsLeft = Math.max(1, p.jumpsLeft);
        }
      }
    }
  } else {
    state.updraftActive = false;
  }

  // 3. 地板坍塌预警抖落碎屑 & 9 秒自然凝结重建
  let bursts = 0;
  for (const tile of state.tiles) {
    if (tile.justRebuilt > 0) tile.justRebuilt = Math.max(0, tile.justRebuilt - dt);
    if (tile.broken) {
      if (tile.respawnTimer > 0) {
        tile.respawnTimer -= dt;
        if (tile.respawnTimer <= 0) {
          tile.broken = false;
          tile.damage = 0;
          tile.warning = 0;
          tile.justRebuilt = 0.5;
          addBlastRing({
            x: gridToScreenX((tile.left + tile.right) / 2),
            y: gridToScreenY(tile.y),
            radius: 6,
            maxRadius: 28,
            duration: 0.28,
            color: stage.tile,
            ground: true,
          });
        }
      }
      continue;
    }
    if (!tile.warning) continue;
    // 濒临坍塌时不断从底部抖落细小砂砾/冰渣
    if (Math.random() < dt * 12) {
      state.rubble.push({
        x: gridToScreenX((tile.left + tile.right) * 0.5) + (Math.random() - 0.5) * 24,
        y: gridToScreenY(tile.y) + 18,
        vx: (Math.random() - 0.5) * 40,
        vy: 15 + Math.random() * 35,
        spin: (Math.random() - 0.5) * 6,
        angle: Math.random() * 6.28,
        scale: 0.35 + Math.random() * 0.25,
        theme: stage.theme,
        shapeKind: 1,
      });
    }
    tile.warning = Math.max(0, tile.warning - dt);
    if (!tile.warning) {
      breakTile(tile);
      bursts++;
    }
  }
  if (bursts) sfx.crack();

  // 4. 材质碎块抛物线飞溅步进
  const bottomScreenY = gridToScreenY(stage.blastBottom) + 80;
  for (const piece of state.rubble) {
    piece.vy += 940 * dt;
    piece.vx = (piece.vx || 0) * Math.exp(-1.2 * dt);
    piece.x += (piece.vx || 0) * dt;
    piece.y += piece.vy * dt;
    piece.angle += piece.spin * dt;
  }
  state.rubble = state.rubble.filter(piece => piece.y < bottomScreenY);
}

export function updateOrbs(dt) {
  if (state.timeStop) return;
  for (const orb of state.orbs) {
    orb.cooldown = Math.max(0, orb.cooldown - dt);
    const pad = state.tiles
      .filter(t => Math.abs(t.y - orb.y) < 0.04 && !t.broken && Math.sign(t.left + 0.5) === orb.side)
      .sort((a, b) => Math.abs(a.left + 0.5 - orb.baseX) - Math.abs(b.left + 0.5 - orb.baseX))[0];
    orb.hidden = !pad;
    if (!pad) continue;
    orb.x = pad.left + TILE_WIDTH / 2;
    if (orb.cooldown > 0) continue;
    const p = state.players.find(
      pl =>
        pl.respawnTimer <= 0 &&
        Math.abs(pl.y - orb.y) < 0.65 &&
        Math.abs(pl.x - orb.x) <= 1.15 &&
        ['idle', 'walk', 'jump', 'airKick'].includes(pl.action)
    );
    if (!p) continue;
    orb.cooldown = ORB_CD;
    p.action = 'jump';
    p.attackPressed = false;
    p.actionTimer = p.iceSpeed = 0;
    p.blastJump = false;
    p.windFlight = p.facing = -orb.side;
    const phys = calcJumpPhysics(p.baseJumpHeight, p.baseJumpDuration);
    p.vy = Math.sqrt(2 * phys.g * 9.6);
    p.jumpsLeft = p.maxJumps;
    p.y += 0.02;
    sfx.skillKite();
    addBlastRing({
      x: gridToScreenX(orb.x),
      y: gridToScreenY(orb.y),
      radius: 18,
      maxRadius: 78,
      duration: 0.35,
      color: '#8cffff',
    });
  }
}

export function spawnSupplyCrate() {
  const stage = currentStage();
  const validTiles = state.tiles.filter(
    t => !t.broken && t.y >= -1 && t.left >= stage.crateRange[0] && t.right <= stage.crateRange[1]
  );
  if (!validTiles.length) return;
  const pick = validTiles[Math.floor(Math.random() * validTiles.length)];
  const kind = CRATE_TYPES[Math.floor(Math.random() * CRATE_TYPES.length)];
  state.crates.push({
    x: (pick.left + pick.right) / 2,
    y: 22,
    vy: -CRATE_FALL_SPEED,
    landed: false,
    life: 16.0,
    swaySeed: Math.random() * 10,
    ...kind,
  });
  playTone('sine', 740, 980, 0.14, 0.05);
}

export function updateCrates(dt, onCrateGrant) {
  if (!state.cratesEnabled || state.rush || state.training || state.timeStop) return;
  if (state.crates.length === 0) {
    state.crateTimer -= dt;
    if (state.crateTimer <= 0) {
      state.crateTimer = CRATE_INTERVAL_MIN + Math.random() * (CRATE_INTERVAL_MAX - CRATE_INTERVAL_MIN);
      spawnSupplyCrate();
    }
  }

  for (let i = state.crates.length - 1; i >= 0; i--) {
    const c = state.crates[i];
    c.life -= dt;
    if (c.life <= 0 || c.y < currentStage().blastBottom) {
      state.crates.splice(i, 1);
      continue;
    }
    const floor = surfaceBelow(c.x, c.y);
    if (floor !== undefined && Math.abs(c.y - floor) < 0.04) {
      c.y = floor;
      c.landed = true;
    } else {
      c.landed = false;
      const before = c.y;
      c.y -= CRATE_FALL_SPEED * dt;
      const land = surfaceBelow(c.x, before);
      if (land !== undefined && c.y <= land) {
        c.y = land;
        c.landed = true;
        spawnSmoke(c.x, c.y, 4, { offsetY: -4, size: 9, speed: 36, duration: 0.28, color: '#fff6dc' });
      }
    }

    const picker = state.players.find(
      p =>
        p.respawnTimer <= 0 &&
        !['held', 'pinned', 'win'].includes(p.action) &&
        Math.abs(p.x - c.x) <= 1.35 &&
        Math.abs(p.y + 1.0 - (c.y + 0.6)) <= 1.65
    );
    if (picker) {
      sfx.cratePickup();
      addBlastRing({
        x: gridToScreenX(c.x),
        y: gridToScreenY(c.y) - 24,
        radius: 14,
        maxRadius: 78,
        duration: 0.32,
        color: c.color,
      });
      addCallout(picker, `拾取 · ${c.label}`, c.color, 1.05);
      if (c.id === 'rocket') {
        picker.rocketShots = 2;
      } else if (c.id === 'boots') {
        picker.bootsTimer = 10.0;
        picker.maxJumps = 3;
        picker.jumpsLeft = Math.max(picker.jumpsLeft + 1, 2);
      } else if (c.id === 'pulseShield') {
        picker.pulseShieldTimer = 10.0;
      } else if (c.id === 'sticky' && onCrateGrant) {
        onCrateGrant(picker, 'sticky');
      }
      state.crates.splice(i, 1);
    }
  }
}
