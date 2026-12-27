// ===== 全局手感与玩法总控台 (Phase 2: 混乱大枪战高速乱斗 + 3命淘汰制) =====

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

// ===== 3 命淘汰制规则（取消倒计时，击飞出界扣命） =====
export const DEFAULT_LIVES = 3;
export const RESPAWN_DELAY = 0.72;       // 破界光柱爆发后的重生等待
export const RESPAWN_INVULN = 1.85;      // 重生保护无敌时间（主动出招即提前解除）
export const ANGEL_PAD_DURATION = 2.2;   // 天使复活云台停留上限（移动/跳跃/出招即散去）
export const KO_OUTRO_DURATION = 0.92;   // 最后一命被轰出界时的慢动作高光停顿

// 地板破损与自动重生（无倒计时对局下，碎裂地板自动重建以保障多命战斗体验）
export const FIRST_WEAR = 7;
export const BREAK_DELAY = 0.52;
export const TILE_RESPAWN_CLASSIC = 9.0;
export const TILE_RESPAWN_RUSH = 16.0;
export const ORB_CD = 7.0;

// ===== 高速机动、自由二段跳与滞空操控 =====
export const MAX_JUMPS = 2;              // 全员基础自由二段跳（疾风靴道具可升为三段跳）
export const DOUBLE_JUMP_SCALE = 0.92;   // 二段跳高度系数
export const COYOTE_TIME = 0.12;         // 离台边缘土狼跳宽容时间
export const FAST_FALL_VY = -18.5;       // 空中按 S / ↓ 极速下坠速度
export const MAX_FALL_VY = -14.5;        // 常规最大下落终速
export const OFFSTAGE_FALL_VY = -10.5;   // 底层台面以下缓降终速（给足回台操作空间）
export const GROUND_ACCEL = 82;
export const GROUND_DECEL = 92;
export const ICE_ACCEL = 42;
export const ICE_DECEL = 16;
export const AIR_ACCEL = 58;             // 高空中转向加速度，100% 空中横移极速
export const AIR_DECEL = 26;
export const RUN_UP_DISTANCE = 1.0;

// ===== 近身智能自动瞄准与大范围招式判定 =====
export const AUTO_AIM_RANGE = 4.2;       // 4.2 格内按普攻/近战技能自动转向面朝敌人
export const AUTO_AIM_DY = 2.45;
export const STRAIGHT_RANGE = 3.8;       // 普攻距离由 2.75 扩大至 3.8 格
export const SPIN_RANGE = 3.9;           // 塞拉斯双链环扫前后范围
export const REACH = 8.2;                // 路飞橡胶直拳距离（原 6.5 -> 8.2）
export const burstReach = 9.0;           // 路飞五档连续手枪距离
export const HITBOX_DY = 1.85;           // 普攻纵向判定厚度（原 1.2 -> 1.85）
export const REAR_TOLERANCE = -0.85;     // 贴脸擦肩身后包容度
export const PUNCH_LUNGE = 0.55;         // 地面出拳顺势前滑突进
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

// ===== 炮弹出膛冲量 + 空气阻尼抛物线击飞 (Phase 2-A) =====
export const BASE_KNOCKBACK_LIMIT = 6.2;
export const KB_DRAG = 2.35;             // 水平指数空气阻力系数
export const KB_LAUNCH_ANGLE = 0.38;     // 默认斜上抛射仰角 (~22°)
export const KB_DI_ACCEL = 18.5;         // 受击飞行途中玩家反向微调刹车力 (DI)
export const KB_HITSTUN_BASE = 0.15;
export const KB_HITSTUN_SCALE = 0.0038;
export const KB_HITSTUN_MAX = 0.50;

// ===== 3 命制快节奏击退值经济（0%~90% 缠斗，120%~170% 危险，180%~240%+ 破界斩杀） =====
export const HIT_PERCENT = 18;           // 基础有效命中击退增长 +18%

// 天降乱斗空投补给箱
export const CRATE_INTERVAL_MIN = 10.5;
export const CRATE_INTERVAL_MAX = 14.0;
export const CRATE_FALL_SPEED = 3.8;
export const CRATE_TYPES = [
  { id: 'rocket', label: '轰天火箭筒 ×2', color: '#ff7b47', badge: '🚀×2' },
  { id: 'boots', label: '疾风三段靴 (10s)', color: '#65f2b3', badge: '⚡三段跳' },
  { id: 'sticky', label: '黏性定时雷！', color: '#ffcc4d', badge: '💣定时雷' },
  { id: 'pulseShield', label: '脉冲反震盾', color: '#68e4ff', badge: '🛡️反震盾' },
];

// ===== 各角色专属技能常量（已针对 3 命高速节奏全面重平衡） =====

// 水门 (nail)
export const NAIL_SKILL_CD = 2.4;
export const GOLD_HOLD = 0.32;

// 擎天柱 (prime)
export const PRIME_JET_MAX = 1.65;
export const TRUCK_SCALE = 1.78;
export const RAM_SPEED = 10.2;
export const TRUCK_LENGTH = (90 * TRUCK_SCALE) / CELL;

// 岚隼 / 借风 (塞拉斯或保留机制)
export const KITE_SKILL_DURATION = 7.0;
export const KITE_SKILL_CD = 5.0;
export const KITE_BUFF_SPEED = 9.4;
export const KITE_BUFF_JUMP_H = 5.6;
export const KITE_BUFF_AIR_TIME = 1.35;
export const KITE_SLAM_KNOCK = 3.2;
export const KITE_SLAM_RANGE = 3.4;

// 艾克·dio (echo)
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

// 带土 (baitu)
export const BAITU_PHASE_DURATION = 0.55;
export const BAITU_PERFECT_WINDOW = 0.19;
export const BAITU_ATK_SPEED_MULT = 1.45;
export const BAITU_CD = 7.0;
export const BAITU_PERFECT_CD_REDUCE = 3.5;
export const BAITU_ROOTS_PERCENT = 110;  // 3命制下树刺重平衡为 +110% + 强挑飞 + 5秒易伤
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

// 路飞 (bellows) — 适配 3 命制快节奏觉醒与猿神枪终结
export const DRUM_THRESHOLD = 90;        // 合计 90%（或自身 60%）即可开启五档
export const FINISH_THRESHOLD = 240;     // 敌方 170% 或合计 240% 即可解放猿神枪
export const STAR_CD = 6.5;
export const STAR_LOCK = 0.48;
export const STAR_IMPACT = 0.76;
export const STAR_RADIUS = 2.6;
export const GIANT_CD = 9.5;
export const GIANT_RADIUS = 22;
export const GIANT_START = 1.35;
export const GIANT_IMPACT = 1.85;

// 腕豪 (counter)
export const WAVE_POWER = 2.6;
export const WAVE_MAX = 5.4;
export const PULL_WARNING = 0.25;
export const PULL_HEIGHT = 1.75;
export const PULL_TIME = PULL_WARNING + 0.065;
export const TURN_TIME = PULL_WARNING + 0.085;
export const WAVE_TIME = PULL_WARNING + 0.12;
export const WAVE_RANGE = 8.6;
export const PULL_RANGE = 4.6;

// 飞段 (ritual) — 适配 3 命制领域传伤与 220% 咒术处决
export const RITUAL_DURATION = 6.5;
export const RITUAL_RADIUS = 12.5;
export const RITUAL_KO = 220;            // 敌方达 220% 在圈内传伤直接处决当前一命！
export const RITUAL_TRANSFER_PCT = 34;   // 每次自刺传伤 +34%
export const RITUAL_CD = 7.5;
export const RITUAL_BEAT = 0.38;
export const RITUAL_CONTACT = 0.14;

// 永恒佐助 (storm)
export const BOLT_DELAY = 0.36;
export const BOLT_END = BOLT_DELAY + 0.22;
export const STORM_HOLD = 0.28;

// 爆爆 (bomb)
export const BOMB_RULES = {
  classic: { stock: 3, interval: 4.2, limit: 6, deploy: 0.38, radius: 9.2, center: 52, outer: 36 },
  rush: { stock: 4, interval: 3.0, limit: Infinity, deploy: 0.24, radius: 10.2, center: 44, outer: 28 },
};

// 键位映射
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
  'KeyC',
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
