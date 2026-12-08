/* ============================================================
 * 广告位与平台配置（上架前只需改这一个文件）
 * 留空 = 走「演示广告」遮罩，正式包必须填写真实广告位 ID
 * 广告位在：微信 mp 后台 → 流量主 → 激励视频；抖音开发者后台 → 变现能力
 * ============================================================ */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  SG.AD_UNITS = {
    /* 微信小游戏：广告位 ID 形如 adunit-xxxxxxxxxxxxxxxx */
    wechat: {
      revive: '',   // 阵亡复活
      double: '',   // 结算三倍
      coin: '',     // 领金币
      gem: '',      // 领钻石
      slot: '',     // 老虎机免 CD
      hero: '',     // 领最高级史莱姆
      gene: '',     // 基因 +钻石
      style: ''     // 解锁画风
    },
    /* 抖音小游戏：广告位 ID 为纯数字串 */
    douyin: {
      revive: '',
      double: '',
      coin: '',
      gem: '',
      slot: '',
      hero: '',
      gene: '',
      style: ''
    },
    /* H5 / TapTap：没有官方激励视频时留空，会走演示遮罩 */
    web: {
      revive: '', double: '', coin: '', gem: '', slot: '', hero: '', gene: '', style: ''
    }
  };
  /* 分享文案（微信/抖音右上角菜单与主动分享都用这套） */
  SG.SHARE = {
    title: '史莱姆合成守卫战 · 20 套画风',
    desc: '合成史莱姆、守住城堡，看看你能打到第几关',
    image: ''
  };
})(typeof window !== 'undefined' ? window : globalThis);
