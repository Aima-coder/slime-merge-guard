/* 多平台适配：Web / 微信小游戏 / 抖音小游戏 / TapTap H5 */
(function (global) {
  'use strict';
  var SG = global.SG = global.SG || {};
  var env = global.wx ? 'wechat' : (global.tt ? 'douyin' : (global.taptap ? 'taptap' : 'web'));
  var native = env === 'wechat' || env === 'douyin';
  var api = {
    env: env,
    needsOffset: native,
    storage: {
      get: function (key, def) {
        try {
          if (native) {
            var v = (env === 'wechat' ? global.wx : global.tt).getStorageSync(key);
            return (v === '' || v === undefined || v === null) ? def : JSON.parse(v);
          }
          var s = global.localStorage.getItem(key);
          return s ? JSON.parse(s) : def;
        } catch (e) { return def; }
      },
      set: function (key, val) {
        try {
          var s = JSON.stringify(val);
          if (native) (env === 'wechat' ? global.wx : global.tt).setStorageSync(key, s);
          else global.localStorage.setItem(key, s);
        } catch (e) {}
      }
    },
    /* 兑换码输入：H5 用原生输入框，小游戏用平台弹窗 */
    promptCode: function (cb) {
      if (native) {
        var p = env === 'wechat' ? global.wx : global.tt;
        if (p.showModal) {
          p.showModal({
            title: '输入兑换码', editable: true, placeholderText: '例如 SLIME2026',
            success: function (r) { if (r.confirm) cb((r.content || '').trim()); }
          });
          return;
        }
        cb(''); return;
      }
      var v = global.prompt ? global.prompt('请输入兑换码（例如 SLIME2026）', '') : '';
      cb(v == null ? '' : ('' + v).trim());
    },
    vibrate: function () {
      try { if (env === 'wechat') global.wx.vibrateShort({ type: 'light' }); } catch (e) {}
      try { if (env === 'douyin') global.tt.vibrateShort({ type: 'light' }); } catch (e) {}
    },
    /* 统一取广告位：key 可以是 'revive' 或 'ad-revive' */
    adUnit: function (key) {
      var k = ('' + (key || '')).replace(/^ad-/, '');
      var t = (SG.AD_UNITS && (SG.AD_UNITS[env] || SG.AD_UNITS.web)) || {};
      return t[k] || '';
    },
    showRewardAd: function (adUnitId, onDone) {
      var p = env === 'wechat' ? global.wx : (env === 'douyin' ? global.tt : null);
      if (p && !adUnitId) adUnitId = api.adUnit('');
      if (p && adUnitId && p.createRewardedVideoAd) {
        try {
          var ad = p.createRewardedVideoAd({ adUnitId: adUnitId });
          var closed = false;
          var onClose = function (res) {
            if (closed) return; closed = true;
            if (ad.offClose) ad.offClose(onClose);
            onDone(!!(res && (res.isEnded || res.end)));
          };
          ad.onClose(onClose);
          ad.show().catch(function () { ad.load().then(function () { return ad.show(); }).catch(function () { onDone(false); }); });
          return;
        } catch (e) {}
      }
      SG.ui && SG.ui.showDemoAd(onDone);
    },
    /* 分享（微信/抖音右上角菜单 + 主动调用） */
    share: function (opts) {
      var sh = SG.SHARE || {};
      var o = {
        title: (opts && opts.title) || sh.title || '战斗吧！史莱姆',
        imageUrl: (opts && opts.image) || sh.image || '',
        query: (opts && opts.query) || ''
      };
      if (env === 'wechat' && global.wx) {
        try {
          if (global.wx.showShareMenu) global.wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
          if (global.wx.onShareAppMessage) global.wx.onShareAppMessage(function () { return o; });
          if (o.imageUrl && global.wx.onShareTimeline) global.wx.onShareTimeline(function () { return o; });
        } catch (e) {}
      }
      if (env === 'douyin' && global.tt) {
        try {
          if (global.tt.showShareMenu) global.tt.showShareMenu({});
          if (global.tt.onShareAppMessage) global.tt.onShareAppMessage(function () { return o; });
        } catch (e) {}
      }
      return o;
    },
    /* 隐私授权（微信小游戏 2023 后要求） */
    ensurePrivacy: function (cb) {
      cb = cb || function () {};
      if (env !== 'wechat' || !global.wx) { cb(); return; }
      try {
        if (!global.wx.requirePrivacyAuthorize) { cb(); return; }
        global.wx.requirePrivacyAuthorize({
          success: function () { cb(); },
          fail: function () { cb(); }
        });
      } catch (e) { cb(); }
    },
    /* 前后台：切后台自动暂停，回来提示 */
    onHide: function (fn) {
      try {
        if (env === 'wechat' && global.wx.onHide) global.wx.onHide(fn);
        if (env === 'douyin' && global.tt.onHide) global.tt.onHide(fn);
      } catch (e) {}
    },
    onShow: function (fn) {
      try {
        if (env === 'wechat' && global.wx.onShow) global.wx.onShow(fn);
        if (env === 'douyin' && global.tt.onShow) global.tt.onShow(fn);
      } catch (e) {}
    },
    /* 退出游戏（TapTap/安卓壳） */
    exit: function () {
      try {
        if (env === 'wechat' && global.wx.exitMiniProgram) global.wx.exitMiniProgram();
        if (env === 'douyin' && global.tt.exitMiniProgram) global.tt.exitMiniProgram();
      } catch (e) {}
    }
  };
  SG.platform = api;
})(typeof window !== 'undefined' ? window : globalThis);
