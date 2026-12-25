/* ============================================================
 * 战斗吧！史莱姆 V4 · 数据配置
 * 100 只差异化史莱姆 / 14 只差异化哥布林 / 难度 / 运营系统
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};

  SG.FMT = function (n) {
    n = Math.floor(n || 0);
    if (n >= 1e12) return (n / 1e12).toFixed(2) + '万亿';
    if (n >= 1e8) return (n / 1e8).toFixed(2) + '亿';
    if (n >= 1e4) return (n / 1e4).toFixed(1) + '万';
    return '' + n;
  };
  SG.clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  SG.CONFIG = {
    /* 设计基准：横版 1334×750（≈16:9）。
       内部绘制沿用 720 高为 1 个单位制，1334/750 ≈ 1280/720，
       渲染时按屏幕高度等比放大，宽度随屏幕比例动态延伸。 */
    W: 1334, H: 750,
    SLOT_COST_BASE: 30, SLOT_COST_STEP: 15, SLOT_CD: 60,
    MAX_STAGE: 100,
    SAVE_KEY: 'slime_merge_guard_v4_save',
    RARITY: ['普通', '稀有', '精英', '传说'],
    RARITY_EN: ['COMMON', 'RARE', 'EPIC', 'LEGEND']
  };

  /* ------------------------------------------------------------
   * 三套画风
   * ---------------------------------------------------------- */

  /* ------------------------------------------------------------
   * 材质：24 把武器 × 10 种材质（决定剪影与配色）
   * ---------------------------------------------------------- */
  SG.MAT = {
    wood:    { hi: '#C08B52', mid: '#A06F3C', lo: '#6E4A25', edge: '#4A3018' },
    stone:   { hi: '#AEB5BC', mid: '#8B9299', lo: '#5F666D', edge: '#3A4046' },
    bronze:  { hi: '#E6A25D', mid: '#C07C36', lo: '#8A5620', edge: '#5C3913' },
    iron:    { hi: '#D5DBE2', mid: '#AFB7C0', lo: '#7A828C', edge: '#4E555E' },
    steel:   { hi: '#EEF3F8', mid: '#C7D1DB', lo: '#8A95A2', edge: '#5A636E' },
    gold:    { hi: '#FFE08A', mid: '#F0BE3F', lo: '#B4861B', edge: '#7C5A0C' },
    diamond: { hi: '#B9FFF4', mid: '#63E2CF', lo: '#2E9F92', edge: '#1A6A61' },
    dark:    { hi: '#6E6876', mid: '#4B4553', lo: '#2B2732', edge: '#17141C' },
    candy:   { hi: '#FFC9D9', mid: '#F58EB0', lo: '#C95C82', edge: '#963D5D' },
    leaf:    { hi: '#B7E88C', mid: '#7FC851', lo: '#4E9130', edge: '#2F5C1B' }
  };
  SG.MAT_NAME = {
    wood: '木质', stone: '石质', bronze: '青铜', iron: '精铁', steel: '精钢',
    gold: '黄金', diamond: '钻石', dark: '黑铁', candy: '糖果', leaf: '青叶'
  };

  /* cls: club 钝器 / blade 剑 / dagger 短刃 / axe 斧 / spear 长矛 / bow 弓
   *      staff 法杖 / shield 盾 / gun 枪 / cannon 炮 / scythe 镰 / wand 星杖 */
  SG.WEAPONS = [
    { id: 'club',       name: '小木棒',  mat: 'wood',    cls: 'club' },
    { id: 'dagger',     name: '小匕首',  mat: 'steel',   cls: 'dagger' },
    { id: 'woodsword',  name: '桃木剑',  mat: 'wood',    cls: 'blade' },
    { id: 'stonesword', name: '碎石剑',  mat: 'stone',   cls: 'blade' },
    { id: 'bronzesword',name: '青铜剑',  mat: 'bronze',  cls: 'blade' },
    { id: 'ironsword',  name: '精铁剑',  mat: 'iron',    cls: 'blade' },
    { id: 'steelsword', name: '精钢剑',  mat: 'steel',   cls: 'blade' },
    { id: 'diamondsword',name: '钻石剑', mat: 'diamond', cls: 'blade' },
    { id: 'axe',        name: '小斧头',  mat: 'iron',    cls: 'axe' },
    { id: 'halberd',    name: '战戟',    mat: 'steel',   cls: 'axe' },
    { id: 'scythe',     name: '收割镰',  mat: 'iron',    cls: 'scythe' },
    { id: 'spear',      name: '长枪',    mat: 'wood',    cls: 'spear' },
    { id: 'fork',       name: '草叉',    mat: 'iron',    cls: 'spear' },
    { id: 'trident',    name: '三叉戟',  mat: 'diamond', cls: 'spear' },
    { id: 'bow',        name: '小长弓',  mat: 'wood',    cls: 'bow' },
    { id: 'crossbow',   name: '十字弓',  mat: 'bronze',  cls: 'bow' },
    { id: 'staff',      name: '木法杖',  mat: 'wood',    cls: 'staff' },
    { id: 'crystalstaff',name: '水晶杖', mat: 'diamond', cls: 'staff' },
    { id: 'wand',       name: '星辰杖',  mat: 'gold',    cls: 'wand' },
    { id: 'hammer',     name: '战锤',    mat: 'iron',    cls: 'club' },
    { id: 'shield',     name: '糖果盾',  mat: 'candy',   cls: 'shield' },
    { id: 'ironshield', name: '铁盾',    mat: 'iron',    cls: 'shield' },
    { id: 'pistol',     name: '玩具枪',  mat: 'dark',    cls: 'gun' },
    { id: 'cannon',     name: '小炮筒',  mat: 'dark',    cls: 'cannon' }
  ];
  SG.weaponById = function (id) {
    for (var i = 0; i < SG.WEAPONS.length; i++) if (SG.WEAPONS[i].id === id) return SG.WEAPONS[i];
    return SG.WEAPONS[0];
  };
  SG.GEAR_NAME = {
    club: '钝器', blade: '长剑', dagger: '短刃', axe: '战斧', spear: '长矛',
    bow: '弓箭', staff: '法杖', shield: '盾牌', gun: '火枪', cannon: '火炮',
    scythe: '镰刀', wand: '魔杖'
  };

  /* ------------------------------------------------------------
   * 100 只史莱姆：颜色 / 体型 / 眼睛 / 嘴 / 头饰 / 衣服 / 武器
   * 20 色 × 5 阶体型，相邻等级颜色必然不同，剪影靠武器与头饰区分
   * ---------------------------------------------------------- */
  var PAL = [
    ['#BDF2C4', '#8ADC96', '#4E9F5E'], ['#FFD3DE', '#FF9DB6', '#C2566F'],
    ['#FFEFB8', '#FFD764', '#B8862A'], ['#D7CBFF', '#AE9AF5', '#6A55B8'],
    ['#C7E6FF', '#82BEF0', '#3E75A8'], ['#FFDAC2', '#FFB07C', '#B4703F'],
    ['#C6F5EF', '#79DFD2', '#3A948C'], ['#F7D4FF', '#D89BEC', '#8E4EA6'],
    ['#E7F7BE', '#C2E36A', '#7F9C2B'], ['#FFD6D0', '#FF9A8C', '#B85747'],
    ['#D2E2FF', '#90AEF0', '#4A6AA8'], ['#FFE3F5', '#F6A6D4', '#A85584'],
    ['#C8F0DA', '#7FD9AE', '#3C8C68'], ['#FFEBD0', '#F7C989', '#A87B3C'],
    ['#DCD7FF', '#B3A8F2', '#6151A8'], ['#FFCFE2', '#F58FB8', '#A64A72'],
    ['#C3F0E6', '#6FD6C2', '#2E8B7C'], ['#F4E8C8', '#E4CE8E', '#96803F'],
    ['#CFE0F7', '#93B4E4', '#49699B'], ['#FAD6C4', '#EFA183', '#9E5C41']
  ];

  var PREFIX = ['薄荷', '蜜桃', '柠檬', '葡萄', '蓝莓', '草莓', '抹茶', '可可', '椰子', '樱桃',
    '布丁', '棉花', '奶油', '巧克力', '西瓜', '芒果', '百香', '荔枝', '苏打', '彩虹'];
  var TIER_NAME = ['团子', '学徒', '卫士', '骑士', '王者'];
  var SHAPES = ['round', 'egg', 'wide', 'tall', 'royal'];
  var EYES = ['big', 'big', 'sparkle', 'happy', 'wink', 'big', 'sleepy', 'angry'];
  var MOUTHS = ['smile', 'open', 'tiny', 'cat', 'grin', 'o'];
  var HATS = ['none', 'leaf', 'sprout', 'flower', 'straw', 'hood', 'horn', 'crown',
    'wizard', 'helmet', 'headphone', 'ribbon', 'icecream', 'mushroom', 'cat', 'band', 'antenna'];
  var CLOTH = ['none', 'scarf', 'cape', 'apron', 'vest', 'armor', 'bell', 'bib', 'tie', 'overall', 'none'];
  // 服装配色：与身体色拉开对比，避免衣服"糊"进身体
  var CLOTH_COLORS = ['#E86A5B', '#F2A85C', '#6FA8DC', '#9B7EDE', '#E86FA0', '#59C3A8', '#E5C05A'];
  var PATTERN = ['plain', 'plain', 'spots', 'stripe', 'heart', 'bubble', 'star'];
  var ELEMENTS = ['heal', 'fire', 'ice', 'poison', 'light', 'shock'];
  var DESCS = [
    '软乎乎的一小团，被摸头会咕噜咕噜地响',
    '走路一弹一弹，最喜欢在阳光下打盹',
    '把武器举得高高的，其实有点怕疼',
    '果冻身体能弹开大部分攻击，很可靠',
    '偷偷练了一手好武器，想被夸奖',
    '据说抱着睡会有好梦'
  ];

  SG.SLIMES = [];
  for (var i = 0; i < 100; i++) {
    var lv = i + 1;
    var tier = Math.ceil(lv / 20);           // 1..5
    var p = PAL[i % 20];
    var wp = SG.WEAPONS[(i * 11) % 24];
    SG.SLIMES.push({
      level: lv, tier: tier,
      name: PREFIX[i % 20] + TIER_NAME[tier - 1],
      fullName: PREFIX[i % 20] + TIER_NAME[tier - 1] + '史莱姆',
      c1: p[0], c2: p[1], c3: p[2],
      shape: SHAPES[tier - 1],
      eyes: EYES[(i * 3) % EYES.length],
      mouth: MOUTHS[(i * 5) % MOUTHS.length],
      hat: HATS[(i * 5) % HATS.length],
      cloth: CLOTH[(i * 3) % CLOTH.length],
      clothColor: CLOTH_COLORS[(i * 5) % CLOTH_COLORS.length],
      pattern: PATTERN[(i * 2) % PATTERN.length],
      weapon: wp,
      weaponName: wp.name,
      element: ELEMENTS[(i * 5) % 6],
      rarity: lv >= 76 ? 3 : (lv >= 51 ? 2 : (lv >= 26 ? 1 : 0)),
      desc: DESCS[i % DESCS.length]
    });
  }
  SG.slimeInfo = function (level) {
    return SG.SLIMES[Math.max(0, Math.min(99, (level || 1) - 1))];
  };

  /* ------------------------------------------------------------
   * 哥布林：14 种，胖/瘦/高/矮 + 服装 + 表情 + 武器，剪影完全不同
   * body: normal / slim / fat / tall / short
   * ---------------------------------------------------------- */
  /* ------------------------------------------------------------
   * 哥布林：100 只，体型 / 肤色 / 表情 / 帽子 / 衣服 / 配饰 / 武器 全组合
   * ---------------------------------------------------------- */
  var GO_NAMES = [
    '木棒小子','草叉农夫','胖肚力士','瘦竹竿弓手','矮盾卫兵','长袍巫师','红巾狂战','铁头盔卫','骨头萨满','双斧莽夫',
    '睡帽懒汉','铁钩海盗','破锣鼓手','独眼斥候','苔藓小卒','藤蔓猎人','泥巴胖墩','石皮守卫','稻草人','烂牙厨子',
    '背篓小贩','挖矿矮子','撑杆跳高','蘑菇帽客','蜥蜴皮匠','蜂巢养蜂人','锅盖骑士','木桶壮汉','风车小子','铜铃摇手',
    '砂锅法师','蛛网织工','锈剑浪人','羊角术士','铁铲苦工','蜡烛僧','水桶小工','蓝莓嘴','番茄脸','黑炭工',
    '灰袍隐者','麻绳捆手','铁链囚徒','小丑哥布','面具刺客','漏斗帽军师','顶锅勇士','长鞭驯兽','铁锅厨神','破布流浪汉',
    '水晶占卜','狼牙哨兵','酸液投手','毒蘑菇客','冰镐登山','火把夜巡','雷鼓手','雪帽猎人','蜂刺快枪','藤甲游侠',
    '骨盾老兵','铁矿监工','蚯蚓农夫','南瓜头','橡果小弟','松针猎户','桦皮哨兵','蛇牙刺客','龟壳重甲','乌鸦信使',
    '蝙蝠斗篷','夜莺笛手','铜锅盾卫','铁叉渔夫','芦苇斗笠','陶罐药师','沙袋拳王','铜铃祭司','铁钉锤手','锯齿屠夫',
    '双刀浪客','战旗旗手','号角传令','弩车手','火油投掷','铁笼猛兽','磁石怪力','弹簧跳跳','陀螺小子','木马骑士',
    '铁皮鼓手','空心菜','豆芽身板','砖头脸','水泥墩','铁塔巨人','矮冬瓜','瘦干柴','驼背老哥','红眼疯狗'
  ];
  var GO_BODIES = ['normal', 'slim', 'fat', 'tall', 'short'];
  var GO_SKINS = [
    ['#A8DE72', '#5E9B36'], ['#B4E37C', '#6AA83C'], ['#9BD06A', '#57902F'],
    ['#A6D98E', '#5C8F52'], ['#97C99B', '#4C7F58'], ['#B9CE72', '#738A34'],
    ['#8FC9A8', '#4A8566'], ['#C2D97A', '#7C9440'], ['#A9C88A', '#5F7E45'],
    ['#7FB88C', '#3F6E4E']
  ];
  var GO_HATS = ['none', 'none', 'band', 'hood', 'straw', 'helmet', 'knight', 'horn', 'crown',
    'wizard', 'visor', 'plume', 'goggles', 'horncrown', 'dragon'];
  var GO_GEAR = ['club', 'blade', 'dagger', 'axe', 'spear', 'bow', 'staff', 'shield', 'gun', 'cannon', 'scythe', 'wand'];
  var GO_OUTFIT = ['#B98B5E', '#8A6A46', '#4F7D46', '#9C7C4E', '#6B5AA8', '#B04A3E',
    '#3F6E8A', '#7A5A3A', '#5E7A3C', '#A05A2E', '#4A4A5E', '#8A3A5A'];
  var GO_ACC = ['none', 'belt', 'armor', 'quiver', 'orb', 'straw', 'cape', 'wings', 'pouch', 'scarf'];
  var GO_EXPR = ['grin', 'smile', 'angry', 'wink', 'sleepy', 'grin', 'angry', 'smile'];
  var GO_DESC = [
    '它的木棒比它自己还旧', '耳朵上挂着一串偷来的牙', '肚子是它最大的武器',
    '从来没人见过它洗干净的样子', '走路会先迈左脚，据说这样不倒霉',
    '帽子是捡的，脾气是自带的', '打不过就跑，跑不过就装死',
    '每天数一遍自己的金币，虽然只有三枚', '哥布林里少见的早起鸟',
    '据说它曾在城堡门口睡了一整晚'
  ];

  SG.GOBLINS = GO_NAMES.map(function (nm, i) {
    var body = GO_BODIES[i % GO_BODIES.length];
    var rar = i < 50 ? 0 : (i < 80 ? 1 : (i < 95 ? 2 : 3));
    return {
      id: 'g' + (i + 1), name: nm, rarity: rar,
      body: body,
      skin: GO_SKINS[(i * 3) % GO_SKINS.length],
      hat: GO_HATS[(i * 5) % GO_HATS.length],
      gear: GO_GEAR[(i * 7) % GO_GEAR.length],
      expr: GO_EXPR[(i * 3) % GO_EXPR.length],
      outfit: GO_OUTFIT[(i * 5) % GO_OUTFIT.length],
      acc: GO_ACC[(i * 3) % GO_ACC.length],
      hp: 1.0 + i * 0.085,
      def: Math.floor(i / 5),
      spd: 34 + (i % 5) * 3,
      atk: 7 + i * 0.55,
      reward: 4 + i * 0.42,
      unlock: Math.max(1, Math.floor(i * 0.92) + 1),
      desc: GO_DESC[i % GO_DESC.length]
    };
  });
  SG.goblinById = function (id) {
    for (var i = 0; i < SG.GOBLINS.length; i++) if (SG.GOBLINS[i].id === id) return SG.GOBLINS[i];
    return SG.GOBLINS[0];
  };

  /* ------------------------------------------------------------
   * 六元素 Buff：全部统一为「实心圆 + 单字」
   * ---------------------------------------------------------- */
  SG.BUFFS = [
    { id: 'hp',     name: '生命', color: '#4FC67A', ring: '#2C7F4A', mark: '生', fx: '持续回血' },
    { id: 'fire',   name: '烈火', color: '#FF7A45', ring: '#A83A1A', mark: '火', fx: '灼烧掉血' },
    { id: 'ice',    name: '寒冰', color: '#4FA8F0', ring: '#1E5C93', mark: '冰', fx: '减速敌人' },
    { id: 'poison', name: '剧毒', color: '#93D63A', ring: '#4F7A0D', mark: '毒', fx: '持续中毒' },
    { id: 'light',  name: '圣光', color: '#FFC93C', ring: '#B07A00', mark: '光', fx: '穿透净化' },
    { id: 'shock',  name: '雷电', color: '#9C7BF5', ring: '#4F35A8', mark: '电', fx: '连锁麻痹' }
  ];
  SG.buffById = function (id) {
    for (var i = 0; i < SG.BUFFS.length; i++) if (SG.BUFFS[i].id === id) return SG.BUFFS[i];
    return SG.BUFFS[0];
  };

  /* ------------------------------------------------------------
   * 难度：普通 / 困难 / 地狱 / 无尽
   * ---------------------------------------------------------- */
  SG.DIFFS = [
    { id: 'normal', name: '普通', tag: '悠闲', color: '#5FB98C', hp: 1.0, atk: 1.0, reward: 1.0,
      desc: '轻松推图，适合先解锁图鉴', unlockStage: 0 },
    { id: 'hard', name: '困难', tag: '紧张', color: '#E8A33D', hp: 1.7, atk: 1.35, reward: 1.4,
      desc: '哥布林更硬更疼，奖励 +40%', unlockStage: 5 },
    { id: 'hell', name: '地狱', tag: '硬核', color: '#D9574C', hp: 3.0, atk: 1.8, reward: 2.1,
      desc: '血厚伤害高，奖励翻倍', unlockStage: 12 },
    { id: 'endless', name: '无尽', tag: '排行', color: '#8B6EE0', hp: 1.2, atk: 1.1, reward: 1.6,
      desc: '一波比一波强，冲杀敌榜', unlockStage: 20 }
  ];
  SG.diffById = function (id) {
    for (var i = 0; i < SG.DIFFS.length; i++) if (SG.DIFFS[i].id === id) return SG.DIFFS[i];
    return SG.DIFFS[0];
  };

  /* ------------------------------------------------------------
   * 基因树：3 链 × 3 级，钻石解锁，永久生效
   * ---------------------------------------------------------- */
  SG.GENES = [
    { id: 'atk', name: '力量之根', desc: '史莱姆攻击力', effect: '攻击 +8%', color: '#F2705F', row: 0, col: 0, parent: null, cost: 2, per: 0.08, value: '攻击力' },
    { id: 'crit', name: '暴击之芽', desc: '暴击概率', effect: '暴击 +4%', color: '#F5A93D', row: 1, col: 0, parent: 'atk', cost: 4, per: 0.04, value: '暴击率' },
    { id: 'spd', name: '迅捷之叶', desc: '攻击速度', effect: '攻速 +6%', color: '#6FA8F0', row: 2, col: 0, parent: 'atk', cost: 4, per: 0.06, value: '攻速' },
    { id: 'hp', name: '生命之根', desc: '城堡生命上限', effect: '生命 +12%', color: '#5FC98A', row: 0, col: 1, parent: null, cost: 2, per: 0.12, value: '城堡生命' },
    { id: 'def', name: '坚韧之皮', desc: '受到的伤害', effect: '减伤 6%', color: '#45C0A0', row: 1, col: 1, parent: 'hp', cost: 4, per: 0.06, value: '减伤' },
    { id: 'regen', name: '再生之芽', desc: '城堡每秒回复', effect: '回复 +3', color: '#A5D97A', row: 2, col: 1, parent: 'hp', cost: 4, per: 3, value: '每秒回复' },
    { id: 'luck', name: '幸运之根', desc: '元素触发概率', effect: '幸运 +5%', color: '#B79DD8', row: 0, col: 2, parent: null, cost: 2, per: 0.05, value: '元素触发' },
    { id: 'coin', name: '财富之芽', desc: '金币收益', effect: '金币 +15%', color: '#F0A85C', row: 1, col: 2, parent: 'luck', cost: 4, per: 0.15, value: '金币收益' },
    { id: 'elem', name: '元素之叶', desc: '元素威力', effect: '元素 +12%', color: '#EE8FC8', row: 2, col: 2, parent: 'luck', cost: 4, per: 0.12, value: '元素威力' }
  ];
  SG.GENE_MAX = 10;
  SG.GENE_COST = function (g, lv) { return Math.max(1, Math.ceil(g.cost * Math.pow(1.34, lv))); };

  /* ------------------------------------------------------------
   * 成就
   * ---------------------------------------------------------- */
  SG.ACHIEVEMENTS = [
    { id: 'first_merge', name: '第一次合体', desc: '完成第一次合成', gem: 2, cat: 'grow', stat: 'merges', goal: 1, icon: '◆' },
    { id: 'lv10', name: '小有名气', desc: '解锁 Lv.10 史莱姆', gem: 3, cat: 'grow', stat: 'maxLevel', goal: 10, icon: '★' },
    { id: 'lv25', name: '稀有伙伴', desc: '解锁 Lv.25 史莱姆', gem: 5, cat: 'grow', stat: 'maxLevel', goal: 25, icon: '★' },
    { id: 'lv50', name: '精英队长', desc: '解锁 Lv.50 史莱姆', gem: 8, cat: 'grow', stat: 'maxLevel', goal: 50, icon: '★' },
    { id: 'lv75', name: '传说将至', desc: '解锁 Lv.75 史莱姆', gem: 12, cat: 'grow', stat: 'maxLevel', goal: 75, icon: '♛' },
    { id: 'lv100', name: '百兽之王', desc: '解锁全部 100 个英雄', gem: 30, cat: 'grow', stat: 'maxLevel', goal: 100, icon: '♛' },
    { id: 'stage3', name: '初露锋芒', desc: '通过第 3 关', gem: 3, cat: 'battle', stat: 'stage', goal: 3, icon: '⚑' },
    { id: 'stage10', name: '地牢征服者', desc: '通过第 10 关', gem: 6, cat: 'battle', stat: 'stage', goal: 10, icon: '⚑' },
    { id: 'stage30', name: '哥布林克星', desc: '通过第 30 关', gem: 12, cat: 'battle', stat: 'stage', goal: 30, icon: '⚑' },
    { id: 'stage60', name: '地牢之王', desc: '通过第 60 关', gem: 20, cat: 'battle', stat: 'stage', goal: 60, icon: '♛' },
    { id: 'stage100', name: '百日领主', desc: '通过第 100 关', gem: 40, cat: 'battle', stat: 'stage', goal: 100, icon: '♛' },
    { id: 'kill50', name: '清扫小兵', desc: '累计击败 50 个哥布林', gem: 3, cat: 'battle', stat: 'kills', goal: 50, icon: '⚔' },
    { id: 'kill500', name: '百人斩', desc: '累计击败 500 个哥布林', gem: 8, cat: 'battle', stat: 'kills', goal: 500, icon: '⚔' },
    { id: 'kill3000', name: '屠魔勇士', desc: '累计击败 3000 个哥布林', gem: 18, cat: 'battle', stat: 'kills', goal: 3000, icon: '⚔' },
    { id: 'kill10000', name: '万人敌', desc: '累计击败 10000 个哥布林', gem: 35, cat: 'battle', stat: 'kills', goal: 10000, icon: '☠' },
    { id: 'merge100', name: '合成狂魔', desc: '累计合成 100 次', gem: 5, cat: 'grow', stat: 'merges', goal: 100, icon: '◆' },
    { id: 'merge500', name: '合成宗师', desc: '累计合成 500 次', gem: 15, cat: 'grow', stat: 'merges', goal: 500, icon: '◆' },
    { id: 'slot10', name: '三连共鸣', desc: '摇出三个相同 Buff', gem: 5, cat: 'grow', flag: 'slot10', icon: '✦' },
    { id: 'slot30', name: '元素大师', desc: '累计拉动老虎机 30 次', gem: 8, cat: 'grow', stat: 'spins', goal: 30, icon: '✦' },
    { id: 'gene1', name: '基因觉醒', desc: '任意基因升到 3 级', gem: 6, cat: 'grow', stat: 'geneLv', goal: 3, icon: '❖' },
    { id: 'gene5', name: '基因大师', desc: '任意基因升到满级', gem: 12, cat: 'grow', stat: 'geneLv', goal: 5, icon: '❖' },
    { id: 'gallery30', name: '收藏家', desc: '解锁 30 个英雄图鉴', gem: 8, cat: 'collect', stat: 'gallery', goal: 30, icon: '▣' },
    { id: 'gallery60', name: '博物学家', desc: '解锁 60 个英雄图鉴', gem: 15, cat: 'collect', stat: 'gallery', goal: 60, icon: '▣' },
    { id: 'goblin7', name: '怪物观察家', desc: '图鉴收录 7 种哥布林', gem: 6, cat: 'collect', stat: 'goblins', goal: 7, icon: '▣' },
    { id: 'goblin14', name: '哥布林学者', desc: '收录全部 14 种哥布林', gem: 20, cat: 'collect', stat: 'goblins', goal: 14, icon: '▣' },
    { id: 'perfect', name: '铜墙铁壁', desc: '满血通过一关', gem: 6, cat: 'battle', flag: 'perfect', icon: '⛨' },
    { id: 'recall', name: '收放自如', desc: '撤回一次战斗史莱姆', gem: 3, cat: 'grow', flag: 'recall', icon: '↺' },
    { id: 'sell', name: '会过日子', desc: '出售一只史莱姆换金币', gem: 3, cat: 'grow', flag: 'sell', icon: '◈' },
    { id: 'combo20', name: '连击达人', desc: '达成 20 连击', gem: 8, cat: 'battle', stat: 'bestCombo', goal: 20, icon: '≫' },
    { id: 'ad', name: '免费补给', desc: '免费领取一次道具', gem: 3, cat: 'collect', flag: 'free', icon: '✦' },
    { id: 'rich', name: '小富翁', desc: '拥有 20000 金币', gem: 6, cat: 'collect', stat: 'coins', goal: 20000, icon: '◉' },
    { id: 'wave50', name: '波次达人', desc: '累计通过 50 波', gem: 8, cat: 'battle', stat: 'waves', goal: 50, icon: '≋' },
    { id: 'boss1', name: '屠龙者', desc: '击败一只 BOSS 哥布林', gem: 10, cat: 'battle', flag: 'boss1', icon: '☠' },
    { id: 'endless10', name: '无尽之路', desc: '无尽模式通过 10 波', gem: 10, cat: 'battle', stat: 'endlessWaves', goal: 10, icon: '∞' },
    { id: 'daily7', name: '七日之约', desc: '连续签到 7 天', gem: 12, cat: 'collect', stat: 'dailyStreak', goal: 7, icon: '◷' }
  ];

  /* 图鉴里程碑 */
  SG.MILESTONES = [
    { n: 10, gem: 5 }, { n: 25, gem: 12 }, { n: 40, gem: 20 },
    { n: 60, gem: 30 }, { n: 80, gem: 45 }, { n: 100, gem: 80 }
  ];

  /* 每日任务池 */
  SG.QUEST_POOL = [
    { id: 'q_kill', text: '击败 120 个哥布林', stat: 'dayKills', goal: 120, coin: 300, gem: 2, icon: '⚔' },
    { id: 'q_merge', text: '合成 20 次', stat: 'dayMerges', goal: 20, coin: 260, gem: 2, icon: '◆' },
    { id: 'q_stage', text: '通过 2 个关卡', stat: 'dayStages', goal: 2, coin: 400, gem: 3, icon: '⚑' },
    { id: 'q_spin', text: '拉动老虎机 3 次', stat: 'daySpins', goal: 3, coin: 240, gem: 1, icon: '✦' },
    { id: 'q_deploy', text: '派出史莱姆 5 次', stat: 'dayDeploys', goal: 5, coin: 200, gem: 1, icon: '⇥' },
    { id: 'q_new', text: '解锁 1 个新图鉴', stat: 'dayUnlocks', goal: 1, coin: 350, gem: 3, icon: '▣' }
  ];

  /* 排行榜昵称池（本地模拟全球玩家，按周期确定性生成） */
  SG.RIVAL_NAMES = [
    '史莱姆饲养员', '薄荷不加冰', '哥布林终结者', '凌晨三点半', '弹弹弹', '奶油大福',
    '一只小软糖', '图鉴收集狂', '手速怪', '零氪战神', '打工人别打我', '布丁骑士',
    '会飞的土豆', '柠檬精本精', '夜跑的猫', '蓝莓味的风', '肝帝本帝', '小马甲',
    '不氪也能玩', '摆烂冠军', '西瓜太郎', '键盘上的手', '早睡失败', '史莱姆之王',
    '月卡党', '无限连击', '免费玩家', '软糖工厂', '冲鸭小分队', '银河系玩家',
    '云端存档', '一只咕咕', '糖果罐子', '番茄炒蛋', '周末战士', '拍照的鱼',
    '沉默的羔羊', '半夜上头', '微氪玩家', '首充党'
  ];

  /* ------------------------------------------------------------
   * 数值曲线
   * ---------------------------------------------------------- */
  SG.SLIME_ATK = function (level) {
    var s = SG.state || {}; var g = s.genes || {};
    var rarity = SG.slimeInfo(level).rarity;
    var mul = 1 + rarity * 0.35;
    return Math.round((9 * Math.pow(1.29, level - 1) + level * 7) * mul * (1 + (g.atk || 0) * 0.045));
  };
  SG.SLIME_HP = function (level) {
    return Math.round(90 * Math.pow(1.21, level - 1) + level * 26);
  };
  SG.SLIME_SELL = function (level) {
    return Math.round(5 * Math.pow(1.20, level - 1) + level * 3);
  };
  /* 敌人生命：随关卡指数增长（1.33），并额外叠波次系数，
     让"越往后越吃力"成为真实体验，逼玩家用基因/元素/阵容 */
  SG.ENEMY_HP = function (stage, mul, diffMul, wave) {
    var waveMul = 1 + Math.max(0, (wave || 1) - 1) * 0.17;
    return Math.round((54 * Math.pow(1.30, stage - 1) + stage * 34) * waveMul * (mul || 1) * (diffMul || 1));
  };
  SG.ENEMY_DEF = function (stage, def, diffMul) {
    return Math.round((3.0 * Math.pow(1.27, stage - 1) + (def || 0) * (1 + stage * 0.5)) * Math.pow(diffMul || 1, 0.7));
  };
})(typeof window !== 'undefined' ? window : globalThis);
