// ===== 全局对局状态、玩家标准化模型与特效队列中心 =====
import {
  W,
  H,
  CELL,
  PLATFORM_Y,
  FIRST_WEAR,
  DEFAULT_LIVES,
  MAX_JUMPS,
  PRIME_JET_MAX,
  PHASE_NORMAL,
  BOMB_RULES,
  PLAYER_KEYS,
  calcJumpPhysics,
} from '../config/constants.js';
import { STAGES, RUSH_WORLD } from '../config/stages.js';
import { ROSTER } from '../config/roster.js';

export const camera = { x: W / 2, y: PLATFORM_Y - 48, zoom: 0.58 };

export const keys = new Set();
export const justPressed = new Set();

export const state = {
  rush: false,
  training: false,
  cratesEnabled: true,
  phase: 'select',
  world: 0,
  introTime: 0,
  heatTicks: 0,
  selectIndex: [0, 1],
  selectReady: [false, false],
  mouseSlot: 0,
  roundWinner: null,
  matchWinner: null,
  scores: [0, 0],
  roundNumber: 1,
  validHits: 0,
  shakeTimer: 0,
  shakeAmp: 0,
  hitFreeze: 0,
  globalTime: 0,
  elapsed: 0,
  roundStarted: 0,
  nextWear: FIRST_WEAR,
  koOutroTimer: 0,
  crateTimer: 9.0,
  updraftActive: false,

  players: [],
  tiles: [],
  levels: [0],
  rubble: [],
  orbs: [],
  movingPlatforms: [],
  crates: [],
  projectiles: [],
  stickyBombs: [],

  callouts: [],
  blastRings: [],
  smokePuffs: [],
  koBlasts: [],

  timeStop: null,
  finish: null,
  ritualKO: null,
  finishReturnPhase: null,
};

export const currentStage = () => STAGES[state.world] || STAGES[0];
export const bombRules = () => (state.rush ? BOMB_RULES.rush : BOMB_RULES.classic);
export const roundFighter = slot =>
  state.rush ? ROSTER.find(c => c.id === 'bomb') : ROSTER[state.selectIndex[slot]];

// 血月地图：1.5倍击退增长与 1.5倍冷却加速（适配 3命制快节奏平衡）
export const hitGain = n => (state.world === 2 ? Math.round(n * 1.5) : n);
export const cooldownRate = () => (state.world === 2 ? 1.5 : 1);

export const skillOf = p => p.borrowed || p.charId;
export const canSteal = target => !['win'].includes(target.action) && target.respawnTimer <= 0;

export function finishCopy(p, base) {
  p.borrowed = null;
  p.cooldownTotal = p.skillCooldown = base + 1;
}

export function setPhaseCooldown(p, seconds) {
  if (p.charId === 'steal') finishCopy(p, seconds);
  else p.cooldownTotal = p.skillCooldown = seconds;
}

export function gridToScreenX(gx) {
  return W / 2 + gx * CELL;
}

export function gridToScreenY(gy) {
  return PLATFORM_Y - gy * CELL;
}

export function worldToViewport(gx, gy) {
  const sx = gridToScreenX(gx);
  const sy = gridToScreenY(gy);
  return {
    x: W / 2 + (sx - camera.x) * camera.zoom,
    y: 405 + (sy - camera.y) * camera.zoom,
  };
}

export function getHalfWidth() {
  const st = currentStage();
  return Math.max(Math.abs(st.blastLeft), Math.abs(st.blastRight));
}

export function addCallout(player, text, color = '#ffffff', duration = 0.82) {
  state.callouts = state.callouts.filter(c => c.owner !== player.id);
  state.callouts.push({
    owner: player.id,
    x: gridToScreenX(player.x),
    y: gridToScreenY(player.y) - 124,
    text,
    color,
    timer: duration,
    duration,
  });
}

export function addBlastRing(ring) {
  state.blastRings.push({
    radius: 16,
    ground: false,
    ...ring,
    timer: ring.timer ?? ring.duration ?? 0.28,
    duration: ring.duration ?? ring.timer ?? 0.28,
  });
}

export function spawnSmoke(gx, gy, count = 3, opts = {}) {
  const sx = gridToScreenX(gx);
  const sy = gridToScreenY(gy) + (opts.offsetY ?? -28);
  for (let i = 0; i < count; i++) {
    const angle = (opts.angle ?? Math.random() * Math.PI * 2) + (Math.random() - 0.5) * (opts.spread ?? Math.PI * 2);
    const spd = (opts.speed ?? 48) * (0.45 + Math.random() * 0.85);
    const dur = (opts.duration ?? 0.36) * (0.8 + Math.random() * 0.4);
    state.smokePuffs.push({
      x: sx + (Math.random() - 0.5) * (opts.jitter ?? 14),
      y: sy + (Math.random() - 0.5) * (opts.jitter ?? 14),
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - (opts.rise ?? 18),
      size: (opts.size ?? 12) * (0.7 + Math.random() * 0.65),
      grow: opts.grow ?? 26,
      color: opts.color || '#ffffff',
      alpha: opts.alpha ?? 0.72,
      timer: dur,
      duration: dur,
      streak: !!opts.streak,
    });
  }
}

export function spawnKOBlast(victim, exitSide) {
  const vp = worldToViewport(victim.x, victim.y);
  let bx = Math.max(24, Math.min(W - 24, vp.x));
  let by = Math.max(36, Math.min(H - 24, vp.y));
  let angle = -Math.PI / 2;
  if (exitSide === 'left') {
    bx = 0;
    angle = 0;
  } else if (exitSide === 'right') {
    bx = W;
    angle = Math.PI;
  } else if (exitSide === 'bottom') {
    by = H;
    angle = -Math.PI / 2;
  } else if (exitSide === 'top') {
    by = 0;
    angle = Math.PI / 2;
  }
  const sparks = [];
  for (let i = 0; i < 34; i++) {
    const spread = angle + (Math.random() - 0.5) * 1.18;
    const speed = 420 + Math.random() * 880;
    sparks.push({
      x: bx,
      y: by,
      vx: Math.cos(spread) * speed,
      vy: Math.sin(spread) * speed,
      size: 4 + Math.random() * 8,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 14,
      color: i % 3 === 0 ? '#fff9dc' : i % 2 === 0 ? victim.color : '#ff5e4d',
    });
  }
  state.koBlasts.push({
    x: bx,
    y: by,
    angle,
    color: victim.color,
    name: victim.name,
    slot: victim.id,
    timer: 0.92,
    duration: 0.92,
    sparks,
  });
}

// 一键安全打断/重置角色所有专属技能激活态，根除漏清字段导致的无敌或锁死 Bug
export function interruptFighterSkills(p) {
  p.truck = false;
  p.morph = 0;
  p.drive = 0;
  p.ramLock = 0;
  p.jetting = false;
  p.rally = 0;

  p.baituPhaseTimer = 0;
  p.baituBuffTimer = 0;
  p.dashLeft = 0;
  p.absorbLeft = 0;
  p.absorbTimer = 0;
  p.summonPending = false;

  p.ritualLeft = 0;
  p.ritualMark = null;
  p.slashFx = null;

  p.kiteWindTimer = 0;
  p.windFlight = 0;
  p.echoHasteTimer = 0;

  p.bolt = null;
  p.boltFollowup = null;
  p.stormCombo = null;
  p.stormPress = null;
  p.claw = null;
  p.flame = false;

  p.goldReady = false;
  p.goldCharges = 0;
  p.bladePress = null;
  p.dropBlade = null;

  p.pull = null;
  p.pullChecked = false;
  p.wave = null;
  p.glide = null;
  p.cut = null;
  p.borrowed = null;
  p.springUntil = 0;
  p.bounceUntil = 0;
}

export function resetPlayerForRespawn(p) {
  const st = currentStage();
  const [rx, ry] = st.respawn || [0, 10];
  interruptFighterSkills(p);
  p.blades = [];
  p.bots = [];
  p.stock = bombRules().stock;
  p.refill = 0;
  p.awake = false;
  p.resetAwake = false;
  p.grit = 0;
  p.gritHold = 0;
  p.lockedGrit = 0;
  p.jetFuel = PRIME_JET_MAX;

  p.x = rx + (p.id === 0 ? -1.4 : 1.4);
  p.y = ry;
  p.vy = 0;
  p.airVx = 0;
  p.footSpeed = 0;
  p.iceSpeed = 0;
  p.kbVx = 0;
  p.kbRemaining = 0;
  p.hitstunTimer = 0;
  p.hitShake = 0;
  p.launchAxis = null;
  p.kbShatter = null;
  p.ramFlight = false;
  p.ritualPush = false;
  p.dropImpact = false;

  p.knockbackPercent = 0;
  p.pendingStackAfterKb = false;
  p.vulnerableUntil = 0;
  p.burn = 0;
  p.shock = 0;
  p.penguinTimer = 0;
  p.penguinStun = 0;
  p.pinnedTimer = 0;
  p.pinnedEnergy = 0;

  p.rocketShots = 0;
  p.bootsTimer = 0;
  p.pulseShieldTimer = 0;
  p.maxJumps = MAX_JUMPS;
  p.jumpsLeft = MAX_JUMPS;
  p.coyoteTimer = 0;
  p.fastFalling = false;

  p.action = 'idle';
  p.actionTimer = 0;
  p.actionDuration = 0;
  p.attackPressed = false;
  p.attackHoldTime = 0;
  p.punchQueue = false;

  p.angelPadX = p.x;
  p.angelPadY = ry;
  p.angelPadTimer = 2.2;
  p.respawnShield = true;
}

export function createPlayer(slot, cfg) {
  const st = currentStage();
  const spawn = st.spawns?.[slot] || [slot ? 12 : -12, 0];
  const facing = slot === 0 ? 1 : -1;
  const jumpPhys = calcJumpPhysics(cfg.jumpHeight, cfg.jumpDuration);

  return {
    id: slot,
    charId: cfg.id,
    name: cfg.name,
    trait: cfg.trait,
    color: cfg.color,
    skillName: cfg.skillName,
    keys: PLAYER_KEYS[slot],

    // 3 命制核心属性
    lives: DEFAULT_LIVES,
    maxLives: DEFAULT_LIVES,
    lifeLostFlash: 0,
    respawnTimer: 0,
    respawnShield: false,
    angelPadX: spawn[0],
    angelPadY: spawn[1],
    angelPadTimer: 0,

    // 高速机动与自由二段跳属性
    baseMoveSpeed: state.rush ? 9.6 : cfg.moveSpeed,
    baseJumpHeight: cfg.jumpHeight,
    baseJumpDuration: cfg.jumpDuration,
    kbTakenMult: cfg.kbTakenMult,
    straightKnock: cfg.straightKnock,
    attackDistMult: cfg.attackDistMult,

    x: spawn[0],
    y: spawn[1],
    vy: 0,
    airVx: 0,
    footSpeed: 0,
    iceSpeed: 0,
    gravity: jumpPhys.g,
    facing,

    maxJumps: MAX_JUMPS,
    jumpsLeft: MAX_JUMPS,
    coyoteTimer: 0,
    fastFalling: false,
    dropThroughUntil: 0,
    dropIgnoreY: null,

    // 挤压拉伸与受击震颤视觉反馈
    squash: 0,
    hitShake: 0,
    smokeTick: 0,

    // 受击与抛物线冲量击飞
    knockbackPercent: 0,
    invulnTimer: 0,
    hitProtection: false,
    kbVx: 0,
    kbRemaining: 0,
    kbTotalDist: 0,
    kbDir: 0,
    kbGravity: jumpPhys.g,
    hitstunTimer: 0,
    launchAxis: null,
    pendingStackAfterKb: false,

    // 空投补给道具增益
    rocketShots: 0,
    bootsTimer: 0,
    pulseShieldTimer: 0,

    // 技能通用与各角色状态
    skillCooldown: 0,
    cooldownTotal: 0,
    borrowed: null,

    // 爆爆
    bots: [],
    stock: bombRules().stock,
    refill: 0,
    deployWait: 0,
    blastJump: false,

    // 水门
    blades: [],
    ammo: 3,
    recharge: 0,
    markUntil: 0,
    marks: 0,
    flashes: [],
    flashUntil: 0,
    flashCharges: 0,
    triple: false,
    bladePress: null,
    goldCharges: 0,
    goldReady: false,
    dropBlade: null,

    // 擎天柱
    truck: false,
    morph: 0,
    ramLock: 0,
    drive: 0,
    jetFuel: PRIME_JET_MAX,
    jetting: false,
    jetSound: 0,
    rally: 0,
    ramFlight: false,

    // 艾克·dio
    history: [],
    replay: [],
    echoMarks: 0,
    echoHasteTimer: 0,
    pinnedTimer: 0,
    pinnedEnergy: 0,
    pinnedDir: 1,
    pinnedHitCooldown: 0,

    // 带土
    perfectCount: 0,
    vulnerableUntil: 0,
    phaseReward: PHASE_NORMAL,
    dashLeft: 0,
    absorbLeft: 0,
    absorbTimer: 0,
    emergeTimer: 0,
    baituPhaseTimer: 0,
    baituBuffTimer: 0,
    summonPending: false,

    // 路飞
    awake: false,
    resetAwake: false,
    starCooldown: 0,
    springUntil: 0,

    // 腕豪
    grit: 0,
    gritHold: 0,
    lockedGrit: 0,
    kbShatter: null,
    chasing: false,
    pull: null,
    pullChecked: false,
    wave: null,

    // 飞段
    ritualLeft: 0,
    ritualX: 0,
    ritualY: 0,
    ritualMark: null,
    slashFx: null,
    ritualPush: false,

    // 疾风剑客 / 岚隼借风
    windCharge: 0,
    crossings: 0,
    glide: null,
    cut: null,
    kiteWindTimer: 0,
    bounceUntil: 0,
    windFlight: 0,

    // 永恒佐助
    flame: false,
    shock: 0,
    burn: 0,
    ember: 0,
    bolt: null,
    boltFollowup: null,
    claw: null,
    stormPress: null,
    stormCombo: null,
    stormTrail: null,

    // 臭企鹅
    penguinTimer: 0,
    penguinStun: 0,
    singTick: 0,
    slideHold: 0,
    slidePower: 0,
    slideDir: 1,
    slideHitCooldown: 0,
    slideReleaseTimer: 0,

    // 动作动画机
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    attackHitDone: false,
    attackHoldTime: 0,
    attackPressed: false,
    cross: false,
    punchQueue: false,

    runDistance: 0,
    runDirection: 0,
    jumpDirection: 0,
    walkPhase: 0,
    jumpLandTimer: 0,
  };
}

export { RUSH_WORLD };
