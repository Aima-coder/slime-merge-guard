/* ============================================================
 * 画风注册表（V4.2）
 * 19 套画风：UI 主题 + 角色渲染参数 全部数据化
 * 每个风格内部必须自洽：UI 语言 / 角色造型 / 背景 / 装饰 同一套语法，
 * 不允许不同风格的视觉元素混进来（避免割裂感）
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};

  /* art 字段说明
   * shape   : 角色基础造型族  soft | pixel | voxel | lowpoly
   * ink     : 描边色（null = 用角色自身深色）
   * inkW    : 描边宽度
   * fill    : grad（渐变立体）| flat（平涂）| paper（纸片平涂）
   * sat     : 饱和度偏移 -1..1（0 原色）
   * hatch   : 交叉排线强度 0..1
   * grain   : 颗粒噪点 0..1
   * sticker : 贴纸白色厚边宽度（0 = 无）
   * wobble  : 手绘抖动幅度
   * cutEye  : 切角眼（橡皮管卡通风）
   * dots    : 印刷网点强度 0..1
   * rough   : 干刷边缘（水粉/水彩）
   * glow    : 外发光强度 0..1
   * scan    : 扫描线 0..1
   * shadowY : 落地投影偏移
   * outlineOnly / silhouette 等特殊表现
   */
  SG.STYLES = [
    /* ================= 免费三套 ================= */
    {
      id: 'cozy', name: '治愈温馨', sub: 'SOFT VECTOR', free: true,
      desc: '奶油柔光 · 薄荷青绿 · 果冻质感',
      style: 'soft',
      bg: 'garden',
      art: { shape: 'soft', body: 'blob', face: 'soft', mode: 'soft', inkW: 3.2, fill: 'grad', sat: -0.12, glow: 0.25, shadowY: 10, prop: [1.00, 1.00], gearFilter: null, rimLight: .35, charFilter: null, outfit: '#B98B5E'},
      theme: {
        radius: 16, bw: 2,
        bg1: '#E6F6F2', bg2: '#CFEAE4', sky3: '#FFF5E2',
        hill1: '#D2E8C4', hill2: '#B6DCA5', hill3: '#9DCF8A', dirt: '#E8D5B6',
        panel: '#FFFDF8', panel2: '#FAF3E7', field: '#F4EDE1', slot: '#ECE2D0',
        ink: '#6A5A48', inkStrong: '#463A2E', line: 'rgba(140,120,98,.26)',
        text: '#4C4034', soft: '#8B7A64', faint: '#B6A792',
        accent: '#66BFA4', accent2: '#EE9E80', gold: '#E3B85E', blue: '#84B6D6',
        purple: '#B098D8', bad: '#D97A6A', good: '#7CBF79', white: '#FFFDF8',
        btnText: '#FFFFFF', shadow: 'rgba(78,62,46,.13)'
      }
    },
    {
      id: 'pixel', name: '像素复古', sub: '8-BIT PIXEL', free: true,
      desc: '手点像素 · 硬边高对比 · 街机味',
      style: 'hard',
      bg: 'pixel',
      art: { shape: 'pixel', rows: 14, mode: 'pixel', ink: '#241C34', inkW: 9, fill: 'flat', sat: 0.08, shadowY: 6, prop: [1.00, 1.00], gearFilter: null, charFilter: 'saturate(1.08)', outfit: '#8A5A9C'},
      theme: {
        radius: 0, bw: 3,
        bg1: '#5EC6E8', bg2: '#8FDFF2', sky3: '#D8F6FF',
        hill1: '#3E8055', hill2: '#2F6A45', hill3: '#245538', dirt: '#7A5236',
        panel: '#F6E7C7', panel2: '#E7D2A6', field: '#D8BE90', slot: '#C6A878',
        ink: '#2A2038', inkStrong: '#2A2038', line: '#2A2038',
        text: '#2A2038', soft: '#5A4A68', faint: '#8A7A96',
        accent: '#EF9C33', accent2: '#4F9FE0', gold: '#F5C542', blue: '#4F9FE0',
        purple: '#9B6FE0', bad: '#E0574A', good: '#5CB85C', white: '#FFFAF0',
        btnText: '#FFFAF0', shadow: 'rgba(42,32,56,.45)'
      }
    },
    {
      id: 'voxel', name: '方块世界', sub: 'BLOCK WORLD', free: true,
      desc: '方块体素 · 草方块 · 像素方块世界',
      style: 'bevel',
      bg: 'voxel',
      art: { shape: 'voxel', mode: 'voxel', ink: '#2B2B2B', inkW: 8, fill: 'flat', shadowY: 8, prop: [1.00, 1.00], gearFilter: null, charFilter: null, outfit: '#7A5AA8'},
      theme: {
        radius: 2, bw: 2,
        bg1: '#7FB2F2', bg2: '#A9CFF8', sky3: '#DCEBFF',
        hill1: '#6FAE45', hill2: '#5A9438', hill3: '#4A7C2D', dirt: '#8B6244',
        panel: '#C6C6C6', panel2: '#B4B4B4', field: '#8E8E8E', slot: '#7C7C7C',
        ink: '#2B2B2B', inkStrong: '#1E1E1E', line: '#5A5A5A',
        text: '#262626', soft: '#4E4E4E', faint: '#6E6E6E',
        accent: '#6BA93C', accent2: '#9C7B4F', gold: '#F2C14E', blue: '#4A86B8',
        purple: '#7A5AA8', bad: '#A83A2C', good: '#5A9E3A', white: '#F2F2F2',
        btnText: '#F7F7F7', shadow: 'rgba(20,20,20,.30)'
      }
    },

    /* ================= 免费开放 ================= */
    {
      id: 'gothic', name: '哥特墨线', sub: 'GOTHIC INK', free: false,
      desc: '厚重黑线 · 交叉排线 · 低饱和暗调',
      style: 'soft',
      dark: 1,
      bg: 'ink',
      art: { shape: 'soft', body: 'inky', face: 'ink', mode: 'ink', ink: '#141018', inkW: 5.2, fill: 'flat', sat: -0.45, hatch: 0.60, grain: 0.10, wobble: 2.2, shadowY: 12, prop: [0.92, 1.10], gearFilter: 'grayscale(1) contrast(1.55) brightness(.88)', vignette: .55, rimLight: .18, charFilter: 'grayscale(.82) contrast(1.1) brightness(.92)', outfit: '#4A3A52'},
      theme: {
        radius: 4, bw: 3,
        bg1: '#2A2430', bg2: '#3A3140', sky3: '#4A3D4E',
        hill1: '#3E3546', hill2: '#332B3A', hill3: '#2A242E', dirt: '#463A40',
        panel: '#EDE6DA', panel2: '#DCD2C2', field: '#CFC4B2', slot: '#BFB3A0',
        ink: '#141018', inkStrong: '#0A080C', line: 'rgba(20,16,24,.55)',
        text: '#1E1822', soft: '#5E5460', faint: '#8E8490',
        accent: '#8E2233', accent2: '#5A4A62', gold: '#B08A3E', blue: '#4A5A78',
        purple: '#5E4472', bad: '#8E2233', good: '#4E6A4A', white: '#F6F1E8',
        btnText: '#F2ECE0', shadow: 'rgba(10,8,12,.55)'
      }
    },
    {
      id: 'lowpoly', name: '低多边形', sub: 'LOW POLY', free: false,
      desc: '面数极少 · 棱面可见 · 平涂渐变',
      style: 'bevel',
      bg: 'diorama',
      art: { shape: 'lowpoly', faces: 10, mode: 'soft', inkW: 1.6, fill: 'flat', sat: -0.05, shadowY: 10, prop: [1.04, 0.96], gearFilter: null, band: 0, fog: .35, charFilter: 'saturate(.9)', outfit: '#C08A5E'},
      theme: {
        radius: 3, bw: 1.5,
        bg1: '#B7C6D6', bg2: '#CBD8E4', sky3: '#E8F0F6',
        hill1: '#9CB08E', hill2: '#8AA07E', hill3: '#788E6E', dirt: '#C0AC96',
        panel: '#F3F5F7', panel2: '#E2E7EC', field: '#D5DBE1', slot: '#C4CBD2',
        ink: '#3E4A56', inkStrong: '#2A343E', line: 'rgba(62,74,86,.28)',
        text: '#2E3A44', soft: '#68757F', faint: '#96A2AC',
        accent: '#E08A54', accent2: '#5E86A8', gold: '#D8A84E', blue: '#5E86A8',
        purple: '#8E7AAE', bad: '#C4624A', good: '#6E9E6A', white: '#FBFAF8',
        btnText: '#FFFFFF', shadow: 'rgba(46,58,68,.16)'
      }
    },
    {
      id: 'y2k', name: '涂鸦 Y2K', sub: 'Y2K GRAFFITI', free: false,
      desc: '卡通城市 · 刺眼荧光 · 千禧街头态度',
      style: 'soft',
      bg: 'street',
      art: { shape: 'soft', body: 'blob', face: 'soft', mode: 'soft', ink: '#0E0E12', inkW: 5, fill: 'flat', sat: 0.35, sticker: 5, shadowY: 12, glow: 0.3, prop: [0.98, 1.02], gearFilter: 'saturate(1.7) contrast(1.2)', band: 1, rimLight: .3, charFilter: 'saturate(1.85) contrast(1.12) hue-rotate(8deg)', outfit: '#FF2E8A'},
      theme: {
        radius: 10, bw: 3,
        bg1: '#D8E8FF', bg2: '#F0D8FF', sky3: '#FFF0A8',
        hill1: '#9EE84A', hill2: '#6EE0A0', hill3: '#48C8D8', dirt: '#D0C0E0',
        panel: '#FFFDF6', panel2: '#F2E6FF', field: '#E4F4D8', slot: '#D8E4F8',
        ink: '#0E0E12', inkStrong: '#000000', line: 'rgba(14,14,18,.75)',
        text: '#12121A', soft: '#5A5570', faint: '#8E88A8',
        accent: '#FF2E8A', accent2: '#00D8A0', gold: '#FFD400', blue: '#00A8FF',
        purple: '#8A2BE2', bad: '#FF3B30', good: '#00E060', white: '#FFFFFF',
        btnText: '#FFFFFF', shadow: 'rgba(14,14,18,.42)'
      }
    },
    {
      id: 'candy', name: '软萌糖果', sub: 'CANDY POP', free: false,
      desc: '圆润软弹 · 糖果配色 · 一切都软乎乎',
      style: 'soft',
      bg: 'garden',
      art: { shape: 'soft', body: 'blob', face: 'soft', mode: 'soft', inkW: 0, fill: 'grad', sat: -0.05, glow: 0.55, shadowY: 12, prop: [1.14, 0.90], gearFilter: 'saturate(1.15) brightness(1.08)', rimLight: .6, squash: 1, charFilter: 'saturate(1.2) brightness(1.04)', outfit: '#FFA8CC'},
      theme: {
        radius: 22, bw: 0,
        bg1: '#FFE6F2', bg2: '#E6F0FF', sky3: '#FFF8DC',
        hill1: '#FFD0E4', hill2: '#FFC0D8', hill3: '#F6AACC', dirt: '#FFE0C0',
        panel: '#FFFFFF', panel2: '#FFF0F8', field: '#FFEAF4', slot: '#FFDCEC',
        ink: '#7A5A78', inkStrong: '#5A3A58', line: 'rgba(255,180,210,.5)',
        text: '#5E3E5E', soft: '#9A7A9A', faint: '#C8AEC8',
        accent: '#FF86C0', accent2: '#8ED6FF', gold: '#FFD86E', blue: '#8ED6FF',
        purple: '#C69AFF', bad: '#FF8A8A', good: '#8EE0A8', white: '#FFFFFF',
        btnText: '#FFFFFF', shadow: 'rgba(220,150,190,.24)'
      }
    },
    {
      id: 'hd2d', name: 'HD-2D', sub: 'PIXEL DIORAMA', free: false,
      desc: '像素精灵 · 体积光 · 景深粒子',
      style: 'hard',
      bg: 'diorama',
      art: { shape: 'pixel', rows: 19, mode: 'pixel', ink: '#2A2030', inkW: 8, fill: 'flat', glow: 0.55, scan: 0.2, shadowY: 8, prop: [1.00, 1.00], gearFilter: 'brightness(1.15) contrast(1.12)', tilt: 1, rimLight: .5, charFilter: 'brightness(1.12) saturate(1.05)', outfit: '#7A5A42'},
      theme: {
        radius: 3, bw: 2,
        bg1: '#3E5A72', bg2: '#5E7E96', sky3: '#F2C888',
        hill1: '#55704E', hill2: '#425A3E', hill3: '#354A32', dirt: '#6A5442',
        panel: '#2E3644', panel2: '#3A4452', field: '#26303C', slot: '#1E2732',
        ink: '#10161E', inkStrong: '#080C12', line: 'rgba(240,230,210,.22)',
        text: '#F0E8D8', soft: '#C0B8A8', faint: '#8A8878',
        accent: '#E8B060', accent2: '#7AA8C8', gold: '#F2C14E', blue: '#7AA8C8',
        purple: '#A88AC8', bad: '#D0685A', good: '#7AB868', white: '#FDF6E8',
        btnText: '#1A1E26', shadow: 'rgba(0,0,0,.5)'
      }
    },
    {
      id: 'pcanime', name: '像素动漫', sub: 'PC-98 CYBER', free: false,
      desc: '90 年代动画 · PC-98 像素 · 霓虹',
      style: 'hard',
      dark: 1,
      bg: 'pixel',
      art: { shape: 'pixel', rows: 16, mode: 'pixel', ink: '#08060E', inkW: 8, fill: 'flat', sat: 0.28, scan: 0.6, glow: 0.4, shadowY: 6, prop: [1.00, 1.00], gearFilter: 'saturate(1.5) hue-rotate(-12deg) contrast(1.2)', tilt: .5, band: 1, charFilter: 'hue-rotate(-38deg) saturate(1.6) brightness(.96)', outfit: '#7A2E9C'},
      theme: {
        radius: 2, bw: 2,
        bg1: '#1A1030', bg2: '#2A1848', sky3: '#4A2060',
        hill1: '#2A1E44', hill2: '#221838', hill3: '#1A122C', dirt: '#3A2450',
        panel: '#241838', panel2: '#2E2048', field: '#1A1230', slot: '#140D24',
        ink: '#08060E', inkStrong: '#000000', line: 'rgba(255,80,200,.35)',
        text: '#F0E8FF', soft: '#B09CD8', faint: '#7A6AA0',
        accent: '#FF3CA0', accent2: '#3CE0FF', gold: '#FFD24A', blue: '#3CE0FF',
        purple: '#A05CFF', bad: '#FF4060', good: '#3CFFA0', white: '#FFF4FF',
        btnText: '#12081C', shadow: 'rgba(255,60,160,.22)'
      }
    },
    {
      id: 'warmpixel', name: '温暖绘本像素', sub: 'COZY PIXEL', free: false,
      desc: '清楚方像素 · 温和配色 · 绘本亲和力',
      style: 'hard',
      bg: 'pixel',
      art: { shape: 'pixel', rows: 9, mode: 'pixel', ink: '#4A3A2E', inkW: 7, fill: 'flat', sat: -0.32, shadowY: 6, prop: [1.02, 0.98], gearFilter: 'saturate(.65) brightness(1.06)', band: .4, charFilter: 'sepia(.16) saturate(.85) brightness(1.04)', outfit: '#A87A4A'},
      theme: {
        radius: 0, bw: 3,
        bg1: '#F2E2C4', bg2: '#E8D4B0', sky3: '#FBF0D8',
        hill1: '#B8C48E', hill2: '#A2B07C', hill3: '#8C9A6A', dirt: '#C8AE86',
        panel: '#FBF2E2', panel2: '#EFE0C8', field: '#E4D2B6', slot: '#D6C0A0',
        ink: '#4A3A2E', inkStrong: '#33281E', line: '#7A6650',
        text: '#43341F', soft: '#7E6A50', faint: '#A8967C',
        accent: '#D08A5A', accent2: '#7EA88E', gold: '#E0B25C', blue: '#88A8B8',
        purple: '#A08AA8', bad: '#C06850', good: '#7AA068', white: '#FFFDF2',
        btnText: '#FFFDF2', shadow: 'rgba(74,58,46,.28)'
      }
    },
    {
      id: 'handdrawn', name: '手绘动画', sub: 'HAND DRAWN', free: false,
      desc: '手抖线条 · 纸纹 · 逐帧手绘味',
      style: 'soft',
      bg: 'paper',
      art: { shape: 'soft', body: 'inky', face: 'ink', mode: 'ink', ink: '#3A3230', inkW: 3.4, fill: 'paper', sat: -0.18, wobble: 2.4, grain: 0.12, shadowY: 8, prop: [1.06, 0.95], gearFilter: 'saturate(.7) brightness(1.04)', faceScale: .92, charFilter: 'sepia(.14) saturate(.82) brightness(1.02)', outfit: '#A8836A'},
      theme: {
        radius: 8, bw: 2,
        bg1: '#F7F0DE', bg2: '#EFE6CE', sky3: '#FCF8EC',
        hill1: '#C8D4A8', hill2: '#B4C490', hill3: '#9EB07C', dirt: '#E0CBA8',
        panel: '#FFFBF0', panel2: '#F4EBD6', field: '#EEE2C8', slot: '#E2D4B8',
        ink: '#3A3230', inkStrong: '#241E1C', line: 'rgba(58,50,48,.32)',
        text: '#39302C', soft: '#786A62', faint: '#A89A90',
        accent: '#7AA8B8', accent2: '#D08A6A', gold: '#D8B062', blue: '#7AA8B8',
        purple: '#9A82A8', bad: '#C46A5E', good: '#84A86A', white: '#FFFEF8',
        btnText: '#FFFFFF', shadow: 'rgba(58,50,48,.15)'
      }
    },
    {
      id: 'rubber', name: '橡皮管卡通', sub: 'RUBBER HOSE', free: false,
      desc: '弯曲四肢 · 切角眼 · 胶片颗粒',
      style: 'soft',
      bg: 'garden',
      art: { shape: 'soft', body: 'blob', face: 'soft', mode: 'ink', ink: '#111111', inkW: 5, fill: 'flat', sat: -0.2, cutEye: 1, grain: 0.22, wobble: 3.4, shadowY: 10, prop: [0.88, 1.14], gearFilter: 'grayscale(1) contrast(1.9) brightness(.95)', faceScale: .95, vignette: .4, rimLight: .2, charFilter: 'sepia(.22) saturate(.9) contrast(1.05)', outfit: '#8A4A3A'},
      theme: {
        radius: 18, bw: 3,
        bg1: '#E8E0C8', bg2: '#DCD2B4', sky3: '#F6EEDA',
        hill1: '#B8B89A', hill2: '#A6A688', hill3: '#929276', dirt: '#C8B896',
        panel: '#FBF6E6', panel2: '#EFE6CE', field: '#E4D9BC', slot: '#D6C8A6',
        ink: '#111111', inkStrong: '#000000', line: 'rgba(17,17,17,.5)',
        text: '#1A1712', soft: '#5C544A', faint: '#8E8478',
        accent: '#C0453C', accent2: '#2E5E8E', gold: '#C9A03C', blue: '#2E5E8E',
        purple: '#7A5A8E', bad: '#C0453C', good: '#5E8E5A', white: '#FFFCF0',
        btnText: '#FFFCF0', shadow: 'rgba(17,17,17,.35)'
      }
    },
    {
      id: 'comic', name: '彩绘漫画', sub: 'PAINTED COMIC', free: false,
      desc: '漫画墨线 · 绘画上色 · 大胆形体',
      style: 'soft',
      bg: 'comic',
      art: { shape: 'soft', body: 'inky', face: 'ink', mode: 'ink', ink: '#141018', inkW: 5, fill: 'flat', sat: 0.12, dots: 0.35, shadowY: 12, prop: [1.10, 0.93], gearFilter: 'saturate(1.35) contrast(1.35)', band: 1, faceScale: .96, charFilter: 'saturate(1.35) contrast(1.1)', outfit: '#D8402E'},
      theme: {
        radius: 3, bw: 3,
        bg1: '#F6E27A', bg2: '#F2C85E', sky3: '#FBF0C0',
        hill1: '#7EB068', hill2: '#6A9E56', hill3: '#568C46', dirt: '#D0A878',
        panel: '#FFFDF2', panel2: '#F6EED2', field: '#EFE2BC', slot: '#E0D0A6',
        ink: '#141018', inkStrong: '#000000', line: 'rgba(20,16,24,.7)',
        text: '#141018', soft: '#5E5460', faint: '#8E8490',
        accent: '#E8402E', accent2: '#2E6EC8', gold: '#E8B22E', blue: '#2E6EC8',
        purple: '#7A4EA8', bad: '#E8402E', good: '#4E9E48', white: '#FFFDF2',
        btnText: '#FFFDF2', shadow: 'rgba(20,16,24,.4)'
      }
    },
    {
      id: 'gouache', name: '水粉绘本', sub: 'GOUACHE', free: false,
      desc: '不透明水粉 · 干刷边缘 · 手作绘本',
      style: 'soft',
      bg: 'paper',
      art: { shape: 'soft', body: 'paper', face: 'paper', mode: 'paper', inkW: 2.0, fill: 'paper', sat: -0.22, rough: 0.7, grain: 0.08, flatPaper: 1, tone: '#5A5448', blush: '#C8847E', shadowY: 9, prop: [1.03, 1.00], gearFilter: 'saturate(.62) brightness(1.08)', faceScale: .78, charFilter: 'saturate(.7) brightness(1.05)', outfit: '#8A9A88'},
      theme: {
        radius: 12, bw: 1.5,
        bg1: '#D8E2E0', bg2: '#C8D6D4', sky3: '#F0E8DC',
        hill1: '#A8B8A0', hill2: '#96A88E', hill3: '#84967C', dirt: '#D6C0A0',
        panel: '#F6F2E8', panel2: '#E8E0D2', field: '#DFD6C6', slot: '#D0C4B0',
        ink: '#5A5448', inkStrong: '#3E3A32', line: 'rgba(90,84,72,.28)',
        text: '#48423A', soft: '#847A6C', faint: '#B0A698',
        accent: '#B8807A', accent2: '#8498A8', gold: '#C8A86A', blue: '#8498A8',
        purple: '#A08EB0', bad: '#B4706A', good: '#8AA07A', white: '#FBF8F0',
        btnText: '#FFFDF8', shadow: 'rgba(90,84,72,.16)'
      }
    },
    {
      id: 'nordic', name: '北欧水彩森林', sub: 'NORDIC WATERCOLOR', free: false,
      desc: '柔和晕染 · 自然色调 · 北欧绘本',
      style: 'soft',
      bg: 'paper',
      art: { shape: 'soft', body: 'paper', face: 'paper', mode: 'paper', inkW: 1.6, fill: 'paper', sat: -0.35, rough: 1, grain: 0.06, flatPaper: 1, tone: '#4A5850', blush: '#C89088', shadowY: 9, prop: [1.05, 0.97], gearFilter: 'saturate(.55) brightness(1.1)', faceScale: .74, charFilter: 'saturate(.42) hue-rotate(-14deg) brightness(1.08)', outfit: '#6A8A80'},
      theme: {
        radius: 14, bw: 1,
        bg1: '#DCE8E6', bg2: '#C8DCD8', sky3: '#EEF4F0',
        hill1: '#A8C0B0', hill2: '#94B09C', hill3: '#7E9E88', dirt: '#C8C6B4',
        panel: '#F4F8F4', panel2: '#E4EEE8', field: '#DAE6DE', slot: '#CCDAD2',
        ink: '#4A5850', inkStrong: '#32423A', line: 'rgba(74,88,80,.22)',
        text: '#3E4A44', soft: '#76847E', faint: '#A6B2AC',
        accent: '#5E8E86', accent2: '#B08A72', gold: '#B8A270', blue: '#7A96AA',
        purple: '#8A80A0', bad: '#A8706A', good: '#7A9E80', white: '#FAFCFA',
        btnText: '#FFFFFF', shadow: 'rgba(74,88,80,.14)'
      }
    },
    {
      id: 'papercut', name: '分层纸片', sub: 'PAPER THEATER', free: false,
      desc: '纸片剧场 · 层叠拼贴 · 硬投影',
      style: 'bevel',
      bg: 'paper',
      art: { shape: 'soft', body: 'paper', face: 'paper', mode: 'paper', inkW: 0, fill: 'paper', sat: -0.10, flatPaper: 1, tone: '#6A5440', blush: '#D88A72', shadowY: 16, prop: [1.06, 0.96], gearFilter: 'saturate(.8) contrast(1.05)', faceScale: .82, charFilter: 'saturate(.85)', outfit: '#C88A6A'},
      theme: {
        radius: 6, bw: 0,
        bg1: '#F2DCB8', bg2: '#E8CCA0', sky3: '#FBF0D8',
        hill1: '#C8B080', hill2: '#B49A6E', hill3: '#A0865E', dirt: '#D6B88E',
        panel: '#FDF4E2', panel2: '#F0E2C8', field: '#E6D4B4', slot: '#D8C29C',
        ink: '#6A5440', inkStrong: '#4A3828', line: 'rgba(106,84,64,.3)',
        text: '#4E3E2C', soft: '#887460', faint: '#B0A08A',
        accent: '#D87A5A', accent2: '#4E7A78', gold: '#D8A850', blue: '#6E8EA0',
        purple: '#9078A0', bad: '#C86850', good: '#7A9A6E', white: '#FFFBF0',
        btnText: '#FFFFFF', shadow: 'rgba(106,84,64,.24)'
      }
    },
    {
      id: 'sticker', name: '贴纸绘本拼贴', sub: 'STICKER SHEET', free: false,
      desc: '简洁讨喜轮廓 · 一枚枚贴纸',
      style: 'soft',
      bg: 'garden',
      art: { shape: 'soft', body: 'blob', face: 'soft', mode: 'soft', ink: '#2E2A38', inkW: 4, fill: 'flat', sat: 0.2, sticker: 7, shadowY: 10, prop: [1.02, 0.91], gearFilter: 'saturate(1.4) contrast(1.15)', rimLight: .4, charFilter: 'saturate(1.35) brightness(1.03)', outfit: '#4ECDA4'},
      theme: {
        radius: 18, bw: 2,
        bg1: '#FFFCF0', bg2: '#FFF4D8', sky3: '#FFFFFF',
        hill1: '#C8E4A8', hill2: '#B4D894', hill3: '#A0CC80', dirt: '#F0DCB8',
        panel: '#FFFFFF', panel2: '#FFF8E8', field: '#FFF2DC', slot: '#F8E8C8',
        ink: '#2E2A38', inkStrong: '#141020', line: 'rgba(46,42,56,.22)',
        text: '#2E2A38', soft: '#6E6A78', faint: '#A8A4B4',
        accent: '#4ECDA4', accent2: '#FF8A5C', gold: '#FFD24E', blue: '#5CA8E8',
        purple: '#A88AE8', bad: '#FF6A6A', good: '#5CE08A', white: '#FFFFFF',
        btnText: '#FFFFFF', shadow: 'rgba(46,42,56,.18)'
      }
    },
    {
      id: 'folk', name: '森林民间传说', sub: 'FOREST FOLKLORE', free: false,
      desc: '手绘纹样 · 木刻质感 · 古老森林',
      style: 'soft',
      dark: 1,
      bg: 'ink',
      art: { shape: 'soft', body: 'inky', face: 'ink', mode: 'ink', ink: '#2E2018', inkW: 4.4, fill: 'flat', sat: -0.30, hatch: 0.30, grain: 0.15, motif: 1, wobble: 1.8, shadowY: 10, prop: [0.94, 1.08], gearFilter: 'sepia(.35) saturate(.7) contrast(1.2)', faceScale: .84, vignette: .5, charFilter: 'sepia(.55) saturate(.9) contrast(1.08)', outfit: '#7A5A38'},
      theme: {
        radius: 6, bw: 2.5,
        bg1: '#2E3A2E', bg2: '#3A4A38', sky3: '#4E5A42',
        hill1: '#3E4E3A', hill2: '#323F30', hill3: '#283426', dirt: '#4A4232',
        panel: '#E8DCC0', panel2: '#DCCCAC', field: '#CEBE9C', slot: '#BEAE8C',
        ink: '#2E2018', inkStrong: '#1A1210', line: 'rgba(46,32,24,.45)',
        text: '#2A1E16', soft: '#6A5A48', faint: '#96866E',
        accent: '#9E5A32', accent2: '#5E7A4E', gold: '#C09A48', blue: '#5A6A7A',
        purple: '#7A5270', bad: '#9E3A2E', good: '#5E7A44', white: '#F2EADA',
        btnText: '#F6EEE0', shadow: 'rgba(26,18,16,.45)'
      }
    },
    {
      id: 'flatgeo', name: '极简几何 3D', sub: 'PASTEL GEOMETRY', free: false,
      desc: '粉彩几何体 · 极简面块 · 软阴影',
      style: 'bevel',
      bg: 'diorama',
      art: { shape: 'lowpoly', faces: 7, mode: 'soft', inkW: 0.8, fill: 'flat', sat: -0.2, glow: 0.15, shadowY: 12, prop: [1.08, 0.94], gearFilter: 'saturate(.5) brightness(1.08)', fog: .3, charFilter: 'saturate(.38) brightness(1.1) hue-rotate(12deg)', outfit: '#B8A0D8'},
      theme: {
        radius: 20, bw: 0,
        bg1: '#EDE8FF', bg2: '#E0E8FA', sky3: '#FFF2F8',
        hill1: '#D8DEF2', hill2: '#C8D0EC', hill3: '#B8C2E4', dirt: '#E4DCEE',
        panel: '#FFFFFF', panel2: '#F4F2FC', field: '#EDEAF8', slot: '#E2DEF4',
        ink: '#6E6A86', inkStrong: '#4E4A66', line: 'rgba(110,106,134,.2)',
        text: '#4E4A66', soft: '#84809A', faint: '#B4B0C8',
        accent: '#8E8AE8', accent2: '#F2A0B8', gold: '#F2C46E', blue: '#7AB0E8',
        purple: '#A88AEC', bad: '#F08A8A', good: '#8AD8B0', white: '#FFFFFF',
        btnText: '#FFFFFF', shadow: 'rgba(110,106,134,.18)'
      }
    }    ,
    {
      id: 'diorama', name: '自然微缩景', sub: 'LOW-RES DIORAMA', free: false,
      desc: '低细节 3D 户外 · 柔和像素尺度 · 掌心微缩世界',
      style: 'bevel',
      bg: 'diorama',
      art: { shape: 'voxel', mode: 'voxel', ink: '#3E4A3A', inkW: 6, fill: 'flat', sat: -0.18, glow: 0.35, shadowY: 14, chunk: 1, prop: [1.02, 0.98], gearFilter: 'saturate(.7) brightness(1.04)', fog: .45, tilt: .6, charFilter: 'sepia(.14) saturate(.82) brightness(1.02)', outfit: '#8A9A6A'},
      theme: {
        radius: 8, bw: 2,
        bg1: '#CFE2DC', bg2: '#E2EEE8', sky3: '#FBF6E6',
        hill1: '#A8C09A', hill2: '#93AE86', hill3: '#7E9A72', dirt: '#C8B08E',
        panel: '#F4F1E6', panel2: '#E6E2D2', field: '#DAD6C4', slot: '#CBC6B2',
        ink: '#4A5444', inkStrong: '#333C2E', line: 'rgba(74,84,68,.26)',
        text: '#3E4A38', soft: '#78846E', faint: '#A8B29C',
        accent: '#7FA86E', accent2: '#C89A6A', gold: '#D8B45E', blue: '#7EA8B8',
        purple: '#9586AC', bad: '#BE7466', good: '#7EA870', white: '#FBF9F0',
        btnText: '#FFFDF6', shadow: 'rgba(74,84,68,.18)'
      }
    }

  ];

  SG.styleById = function (id) {
    for (var i = 0; i < SG.STYLES.length; i++) if (SG.STYLES[i].id === id) return SG.STYLES[i];
    return SG.STYLES[0];
  };
  /* 免费风格 id 列表 */
  SG.FREE_STYLES = SG.STYLES.filter(function (s) { return s.free; }).map(function (s) { return s.id; });
})(typeof window !== 'undefined' ? window : globalThis);
