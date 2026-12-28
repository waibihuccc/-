// ===== 数据驱动立体地图池：每张图均配超长一体主平台 + 错落浮空岛 + 轻量特色动态机关 =====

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
    name: '冰雪 · 极地巨川雪原',
    shortName: '极地冰原',
    tag: '52格超长雪原 · 呼啸暴风雪',
    rule: '52格超长冰川主台 · 周期性横向暴风雪推力 · 臭企鹅极速滑行',
    wear: 0.65,
    accent: '#396c84',
    tile: '#d6f6fa',
    underTile: '#6f9cb4',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 33,
    spawns: [[-15, 0], [15, 0]],
    respawn: [0, 9.6],
    crateRange: [-28, 28],
    // 52格超长一体冰川主平台 + 4座错落浮空冰岛 + 外侧救援台
    spans: [
      [-10, 10, 9.2],
      [-31, -17, 4.6],
      [-6, 6, 4.8],
      [17, 31, 4.6],
      // 超长一体冰川主大陆 (52 格！)
      [-26, 26, 0],
      // 侧翼底层救援浮冰
      [-36, -27, -4.2],
      [27, 36, -4.2],
    ],
    // 极地特色小机制：周期性横向呼啸暴风雪（顺风加速助推、逆风减速）
    blizzard: {
      cycle: 12.5,
      activeDur: 5.5,
      force: 5.4,
    },
    orbPads: [
      { side: -1, x: -31, y: -4.2 },
      { side: 1, x: 31, y: -4.2 },
    ],
  },
  {
    id: 1,
    theme: 'fire',
    name: '火山 · 熔岩黑曜长桥',
    shortName: '火山熔岩',
    tag: '48格熔岩主台 · 火山喷发',
    rule: '48格熔岩主台 · 中央上升热气流 · 周期性火山火球喷发',
    wear: 1.05,
    accent: '#a43d25',
    tile: '#ffcc91',
    underTile: '#592922',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 33,
    spawns: [[-15, 0], [15, 0]],
    respawn: [0, 10.6],
    crateRange: [-27, 27],
    // 48格超长熔岩主台 + 左右高塔浮岛 + 高空移动黑曜桥
    spans: [
      [-23, -12, 9.2],
      [12, 23, 9.2],
      [-30, -15, 4.6],
      [15, 30, 4.6],
      // 超长一体玄武岩主平台 (48 格！)
      [-24, 24, 0],
      // 外侧底层礁石
      [-35, -26, -4.2],
      [26, 35, -4.2],
    ],
    movingPlatforms: [
      { baseX: 0, y: 5.2, width: 9, amp: 7.5, speed: 1.15, color: '#3b2832', topColor: '#ff9d5c' },
    ],
    // 中央间歇喷发上升热气流（直通高空移动桥与塔顶）
    updraft: {
      left: -4.5,
      right: 4.5,
      bottom: 0,
      top: 10.2,
      cycle: 7.2,
      activeDur: 5.0,
      accel: 48,
      maxVy: 12.2,
    },
    // 火山特色小机制：周期性天降熔岩火球
    eruption: {
      interval: 10.0,
      count: 3,
    },
    orbPads: [
      { side: -1, x: -30, y: -4.2 },
      { side: 1, x: 30, y: -4.2 },
    ],
  },
  {
    id: 2,
    theme: 'moon',
    name: '血月 · 猩红古堡长廊',
    shortName: '血月古堡',
    tag: '50格古堡主台 · 血月失重潮汐',
    rule: '50格古堡主长桥 · 血月低重力月蚀潮汐 · 技能冷却加速',
    wear: 0.85,
    accent: '#675184',
    tile: '#ede3fa',
    underTile: '#4a3d63',
    blastLeft: -60,
    blastRight: 60,
    blastBottom: -19,
    blastTop: 34,
    spawns: [[-16, 0], [16, 0]],
    respawn: [0, 11.4],
    crateRange: [-28, 28],
    // 50格超长古堡青石主桥 + 半空错落钟楼与中央祭坛浮岛
    spans: [
      [-23, -13, 10.2],
      [13, 23, 10.2],
      [-9, 9, 7.2],
      [-29, -14, 4.4],
      [14, 29, 4.4],
      // 超长一体古堡主长桥 (50 格！)
      [-25, 25, 0],
      // 外侧古堡暗阶
      [-35, -26, -4.2],
      [26, 35, -4.2],
    ],
    // 血月特色小机制：周期性血月失重月蚀（低重力高飞大抛物线）
    eclipse: {
      cycle: 12.0,
      activeDur: 6.0,
      gravityMult: 0.62,
    },
    orbPads: [
      { side: -1, x: -30, y: -4.2 },
      { side: 1, x: 30, y: -4.2 },
    ],
  },
  {
    id: 3,
    theme: 'rush',
    name: '爆爆大作战 · 七层炼金工坊',
    shortName: '七层工坊',
    tag: '爆炸就是艺术！',
    rule: '七层 96 格立体钢架 · 无限爆跳轰炸',
    wear: 0,
    accent: '#c84b31',
    tile: '#f2c17e',
    underTile: '#4a332d',
    blastLeft: -64,
    blastRight: 64,
    blastBottom: -22,
    blastTop: 34,
    spawns: [[-14, 0], [14, 0]],
    respawn: [0, 11.2],
    crateRange: [-40, 40],
    spans: buildRushSpans(),
    orbPads: [],
  },
];

export const CLASSIC_STAGE_COUNT = 3;
export const RUSH_WORLD = 3;
