// ===== 全局手感与玩法总控台 (常驻神装空投 + 1:30倒计时/1分钟暴走/90秒超级疯狗模式) =====

export const W = 1280;
export const H = 720;
export const CELL = 32;
export const PLATFORM_Y = 450;
export const TILE_WIDTH = 1;

// 画卷配色与字体
export const PAPER = '#ede4cf';
export const INK = '#222732';
export const RED = '#bb4937';
export const song = '"Songti SC","STSong",Georgia,serif';
export const sans = '"PingFang SC","Helvetica Neue",sans-serif';

export const COLORS = {
  ink: '#222428',
  nail: '#E8833A',
  kite: '#3BA8A8',
  echo: '#7C6BD6',
  baitu: '#B34B3E',
  uiLight: '#F3F5F7',
  uiMuted: 'rgba(243, 245, 247, 0.76)',
};

// ===== 3 命淘汰制 + 1分30秒倒计时 + 暴走/超级疯狗模式 =====
export const DEFAULT_LIVES = 3;
export const ROUND_DURATION = 90;        // 1分30秒标准倒计时
export const BERSERK_TIME = 60;          // 1分钟后（最后30秒）进入【暴走状态】
export const MAD_DOG_TIME = 90;          // 90秒到点未分胜负进入【超级疯狗模式】
export const RESPAWN_DELAY = 0.72;       // 破界光柱爆发后的重生等待
export const RESPAWN_INVULN = 1.85;      // 重生保护无敌时间（主动出招即提前解除）
export const ANGEL_PAD_DURATION = 2.2;   // 天使复活云台停留上限
export const KO_OUTRO_DURATION = 0.90;   // 常规破界慢动作高光停顿

// 地板破损与自动凝结重建
export const FIRST_WEAR = 8;
export const BREAK_DELAY = 0.50;
export const TILE_RESPAWN_CLASSIC = 8.5;
export const TILE_RESPAWN_RUSH = 15.0;
export const ORB_CD = 6.5;

// ===== 高速机动、自由二段跳与滞空操控 =====
export const MAX_JUMPS = 2;
export const DOUBLE_JUMP_SCALE = 0.92;
export const COYOTE_TIME = 0.12;
export const FAST_FALL_VY = -18.5;
export const MAX_FALL_VY = -14.5;
export const OFFSTAGE_FALL_VY = -10.5;
export const GROUND_ACCEL = 82;
export const GROUND_DECEL = 92;
export const ICE_ACCEL = 42;
export const ICE_DECEL = 16;
export const AIR_ACCEL = 58;
export const AIR_DECEL = 26;
export const RUN_UP_DISTANCE = 1.0;

// ===== 近身智能自动瞄准与大范围招式判定 =====
export const AUTO_AIM_RANGE = 4.2;
export const AUTO_AIM_DY = 2.45;
export const STRAIGHT_RANGE = 3.8;
export const SPIN_RANGE = 3.9;
export const REACH = 8.2;
export const burstReach = 9.0;
export const HITBOX_DY = 1.85;
export const REAR_TOLERANCE = -0.85;
export const PUNCH_LUNGE = 0.55;
export const STRAIGHT_HOP_HEIGHT = 0.30;
export const STRAIGHT_LOCK = 0.13;
export const INVULN_DURATION = 0.34;

export const UP_KICK_KNOCK = 1.75;
export const UP_KICK_WINDUP = 0.12;
export const UP_KICK_RECOVER = 0.18;
export const UP_KICK_RANGE = 2.45;

export const SLAM_KNOCK = 2.05;
export const SLAM_WINDUP = 0.18;
export const SLAM_RECOVER = 0.20;
export const SLAM_RANGE = 2.55;

export const AIR_KICK_DURATION = 0.30;
export const AIR_KICK_RANGE = 2.75;

// ===== 炮弹出膛冲量 + 空气阻尼抛物线击飞 =====
export const BASE_KNOCKBACK_LIMIT = 6.5;
export const KB_DRAG = 2.35;
export const KB_LAUNCH_ANGLE = 0.38;
export const KB_DI_ACCEL = 18.5;
export const KB_HITSTUN_BASE = 0.15;
export const KB_HITSTUN_SCALE = 0.0038;
export const KB_HITSTUN_MAX = 0.50;

export const HIT_PERCENT = 18;

// ===== 常驻高震撼神装空投系统 =====
export const CRATE_INTERVAL_MIN = 7.8;
export const CRATE_INTERVAL_MAX = 10.2;
export const BERSERK_CRATE_INTERVAL = 4.0;   // 暴走状态每 4 秒一箱
export const MAD_DOG_CRATE_INTERVAL = 0.5;   // 超级疯狗模式 0.5 秒一箱狂掉不停！
export const CRATE_BEACON_TIME = 1.25;       // 常规/暴走空投落点金色信标预警时间
export const CRATE_FALL_SPEED = 5.6;
export const MAD_DOG_FALL_SPEED = 10.2;

// 5 大高统治力空投神装参数
export const LASER_DURATION = 2.35;          // 歼星巨型激光炮持续轰击时长
export const LASER_TURN_SPEED = 1.06;        // 方向键慢速旋转角速度 (rad/s)
export const SMG_DURATION = 9.0;             // 暴风冲锋枪持续时间
export const SMG_BURST_COUNT = 6;            // 每次普攻协同连射子弹数
export const SMG_BURST_INTERVAL = 0.044;     // 冲锋枪连射间隔
export const HYPER_SPEED_DURATION = 9.0;     // 超音速闪电神行持续时间

export const CRATE_TYPES = [
  { id: 'laser', label: '歼星巨型激光炮！', color: '#ff2e88', badge: '⚡巨型激光炮' },
  { id: 'smg', label: '暴风冲锋枪 (9s)', color: '#ffb82e', badge: '🔫暴风冲锋枪' },
  { id: 'hyperSpeed', label: '超音速闪电神行 (9s)', color: '#36f5b8', badge: '⚡超音速神行' },
  { id: 'airstrike', label: '爆爆毁灭空袭！', color: '#ff4747', badge: '💣天降轰炸' },
  { id: 'tripleRocket', label: '三联装毁灭重炮 ×2', color: '#ff762e', badge: '🚀三联重炮×2' },
];

// ===== 各角色专属技能常量 =====
export const NAIL_SKILL_CD = 2.4;
export const GOLD_HOLD = 0.32;

export const PRIME_JET_MAX = 1.65;
export const TRUCK_SCALE = 1.78;
export const RAM_SPEED = 10.2;
export const TRUCK_LENGTH = (90 * TRUCK_SCALE) / CELL;

export const KITE_SKILL_DURATION = 7.0;
export const KITE_SKILL_CD = 5.0;
export const KITE_BUFF_SPEED = 9.4;
export const KITE_BUFF_JUMP_H = 5.6;
export const KITE_BUFF_AIR_TIME = 1.35;
export const KITE_SLAM_KNOCK = 3.2;
export const KITE_SLAM_RANGE = 3.4;

export const ECHO_REWIND_SEC = 3.0;
export const ECHO_SKILL_CD = 6.8;
export const ECHO_BLAST_RANGE = 3.2;
export const ECHO_BLAST_KNOCK = 2.8;
export const ECHO_PASSIVE_HITS = 3;
export const ECHO_PASSIVE_BONUS = 0.75;
export const ECHO_HASTE_DURATION = 1.5;
export const ECHO_HASTE_MULT = 1.32;
export const ECHO_DASH_DIST = 1.45;
export const STOP_DURATION = 0.8;
export const STOP_HIT_COST = 0.42;

export const BAITU_PHASE_DURATION = 0.55;
export const BAITU_PERFECT_WINDOW = 0.19;
export const BAITU_ATK_SPEED_MULT = 1.45;
export const BAITU_CD = 7.0;
export const BAITU_PERFECT_CD_REDUCE = 3.5;
export const BAITU_ROOTS_PERCENT = 110;
export const PHASE_NORMAL = { label: '普通虚化', hold: 1.0, armor: 2.4, reach: 3.4 };
export const PHASE_PERFECT = { label: '完美虚化', hold: 1.5, armor: 3.2, reach: 4.1 };
export const PHASE_DASH_TIME = 6.0;
export const PHASE_DASH_SPEED = 14.2;
export const ABSORB_SPEED = 3.6;
export const ABSORB_LIMIT = 1.5;
export const EMERGE_DURATION = 0.06;
export const TOSS_GRAVITY = 28;
export const TOSS_DRIFT = 14.5;
export const TOSS_STEER = 4.6;
export const BAITU_STEP_DIST = 0.85;

export const DRUM_THRESHOLD = 90;
export const FINISH_THRESHOLD = 240;
export const STAR_CD = 6.5;
export const STAR_LOCK = 0.48;
export const STAR_IMPACT = 0.76;
export const STAR_RADIUS = 2.6;
export const GIANT_CD = 9.5;
export const GIANT_RADIUS = 22;
export const GIANT_START = 1.35;
export const GIANT_IMPACT = 1.85;

export const WAVE_POWER = 2.6;
export const WAVE_MAX = 5.4;
export const PULL_WARNING = 0.25;
export const PULL_HEIGHT = 1.75;
export const PULL_TIME = PULL_WARNING + 0.065;
export const TURN_TIME = PULL_WARNING + 0.085;
export const WAVE_TIME = PULL_WARNING + 0.12;
export const WAVE_RANGE = 8.6;
export const PULL_RANGE = 4.6;

export const RITUAL_DURATION = 6.5;
export const RITUAL_RADIUS = 12.5;
export const RITUAL_KO = 220;
export const RITUAL_TRANSFER_PCT = 34;
export const RITUAL_CD = 7.5;
export const RITUAL_BEAT = 0.38;
export const RITUAL_CONTACT = 0.14;

export const BOLT_DELAY = 0.36;
export const BOLT_END = BOLT_DELAY + 0.22;
export const STORM_HOLD = 0.28;

export const BOMB_RULES = {
  classic: { stock: 3, interval: 4.2, limit: 6, deploy: 0.38, radius: 9.2, center: 52, outer: 36 },
  rush: { stock: 4, interval: 3.0, limit: Infinity, deploy: 0.24, radius: 10.2, center: 44, outer: 28 },
};

export const PLAYER_KEYS = [
  { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', attack: 'KeyG', skill: 'KeyF' },
  { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', attack: 'Enter', skill: 'Quote' },
];

export const CONTROL_CODES = new Set([
  ...Object.values(PLAYER_KEYS[0]),
  ...Object.values(PLAYER_KEYS[1]),
  'Space',
  'KeyP',
  'KeyT',
  'KeyY',
  'KeyK',
  'KeyM',
]);

export const selectMoves = {
  KeyW: [0, 0, -1], KeyS: [0, 0, 1], KeyA: [0, -1, 0], KeyD: [0, 1, 0],
  ArrowUp: [1, 0, -1], ArrowDown: [1, 0, 1], ArrowLeft: [1, -1, 0], ArrowRight: [1, 1, 0],
};

export function calcJumpPhysics(height, duration) {
  return {
    g: (8 * height) / (duration * duration),
    v0: (4 * height) / duration,
  };
}
