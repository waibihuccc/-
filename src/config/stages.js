// ===== 数据驱动多层立体地图池 (Phase 2-D: 致敬《混乱大枪战》多维悬空岛 + 四向淘汰死线) =====

const RUSH_STEP_Y = 3.6;
const RUSH_ROWS = [
  [[6, 16], [28, 36]],
  [[0, 8], [14, 22], [38, 46]],
  [[4, 19], [25, 37]],
  [[2, 17], [21, 31], [38, 45]],
  [[0, 14], [18, 28], [32, 42]],
  [[7, 22], [27, 41]],
  [[0, 20], [24, 32], [40, 48]],
];

function buildRushSpans() {
  const spans = [];
  RUSH_ROWS.forEach((row, i) => {
    const y = (3 - i) * RUSH_STEP_Y;
    for (const [a, b] of row) {
      spans.push([a, b, y]);
      if (a === 0) {
        spans.push([-b, 0, y]);
      } else {
        spans.push([-b, -a, y]);
      }
    }
  });
  return spans;
}

export const STAGES = [
  {
    id: 0,
    theme: 'ice',
    name: '冰雪 · 极地浮冰群岛',
    shortName: '极地浮冰',
    tag: '冰渊裂谷 · 四层浮岛',
    rule: '冰面滑行惯性 · 臭企鹅加速滑行 · 底层风球回台',
    wear: 0.68,
    accent: '#396c84',
    tile: '#d6f6fa',
    underTile: '#6f9cb4',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 32,
    spawns: [[-15, 0], [15, 0]],
    respawn: [0, 9.6],
    crateRange: [-30, 30],
    // 4 层错落悬浮冰岛 + 中央 6 格冰渊裂谷
    spans: [
      // 高空极光冰冠 (y = 8.8)
      [-8, 8, 8.8],
      // 中层三浮岛 (y = 4.4)
      [-35, -20, 4.4],
      [-10, 10, 4.4],
      [20, 35, 4.4],
      // 主层双冰山 + 中央裂谷 (y = 0)
      [-28, -3, 0],
      [3, 28, 0],
      // 底层救援浮冰与渊底冰柱 (y = -4.2)
      [-34, -22, -4.2],
      [-4, 4, -4.2],
      [22, 34, -4.2],
    ],
    orbPads: [
      { side: -1, x: -28, y: -4.2 },
      { side: 1, x: 28, y: -4.2 },
    ],
  },
  {
    id: 1,
    theme: 'fire',
    name: '火山 · 双峰熔岩高塔',
    shortName: '熔岩双塔',
    tag: '移动黑曜桥 · 熔岩热气流',
    rule: '中央往复移动浮桥 · 间歇上升热气流 · 灼热持续升温',
    wear: 1.22,
    accent: '#a43d25',
    tile: '#ffcc91',
    underTile: '#592922',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 32,
    spawns: [[-18, 0], [18, 0]],
    respawn: [0, 11.4],
    crateRange: [-28, 28],
    // 左右三层对称熔岩高塔 + 中央深渊天顶石
    spans: [
      // 天顶孤石 (y = 10.6)
      [-5, 5, 10.6],
      // 塔顶双台 (y = 8.8)
      [-23, -13, 8.8],
      [13, 23, 8.8],
      // 中塔双台 (y = 4.4)
      [-27, -11, 4.4],
      [11, 27, 4.4],
      // 主堡双台 (y = 0) — 中央 [-8, 8] 为 16 格熔岩深渊
      [-31, -8, 0],
      [8, 31, 0],
      // 外侧下层礁石 (y = -4.2)
      [-38, -28, -4.2],
      [28, 38, -4.2],
    ],
    // 中央深渊往复移动黑曜石浮桥
    movingPlatforms: [
      { baseX: 0, y: -1.4, width: 8, amp: 5.2, speed: 1.15, color: '#3b2832', topColor: '#ff9d5c' },
    ],
    // 中央深渊间歇喷发上升热气流
    updraft: {
      left: -4.6,
      right: 4.6,
      bottom: -15.5,
      top: 7.8,
      cycle: 7.0,
      activeDur: 5.0,
      accel: 46,
      maxVy: 11.6,
    },
    orbPads: [
      { side: -1, x: -33, y: -4.2 },
      { side: 1, x: 33, y: -4.2 },
    ],
  },
  {
    id: 2,
    theme: 'moon',
    name: '血月 · 悬空古堡棋盘',
    shortName: '血月古堡',
    tag: '五层梅花浮岛 · 狂暴血月',
    rule: '受击增长 ×1.5 · 技能冷却加速 ×1.5 · 经典五岛空战',
    wear: 0.95,
    accent: '#675184',
    tile: '#ede3fa',
    underTile: '#4a3d63',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 32,
    spawns: [[-22, 0], [22, 0]],
    respawn: [0, 13.2],
    crateRange: [-31, 31],
    // 经典《混乱大枪战》梅花棋盘交错悬空岛
    spans: [
      // 至高血月祭坛 (y = 12.4)
      [-9, 9, 12.4],
      // 上层左右钟楼浮岛 (y = 8.6)
      [-32, -19, 8.6],
      [19, 32, 8.6],
      // 中层双天桥 (y = 4.3)
      [-21, -5, 4.3],
      [5, 21, 4.3],
      // 主层三庭院浮岛 (y = 0)
      [-33, -15, 0],
      [-8, 8, 0],
      [15, 33, 0],
      // 底层古堡暗阶 (y = -4.3)
      [-26, -15, -4.3],
      [15, 26, -4.3],
    ],
    orbPads: [
      { side: -1, x: -20.5, y: -4.3 },
      { side: 1, x: 20.5, y: -4.3 },
    ],
  },
  {
    id: 3,
    theme: 'rush',
    name: '爆爆大作战 · 爆破工坊',
    shortName: '爆破工坊',
    tag: '爆炸就是艺术！',
    rule: '3.0 秒补一台 · 场上数量不限 · 七层立体爆跳工坊 · 3命决胜',
    wear: 0,
    accent: '#b85038',
    tile: '#ffe29b',
    underTile: '#69473c',
    blastLeft: -68,
    blastRight: 68,
    blastBottom: -22,
    blastTop: 36,
    spawns: [[-13, 0], [13, 0]],
    respawn: [0, 11.5],
    crateRange: [-36, 36],
    spans: buildRushSpans(),
    orbPads: [],
  },
];

export const RUSH_WORLD = 3;
export const CLASSIC_STAGE_COUNT = 3;
