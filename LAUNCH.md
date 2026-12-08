# 上架手册（微信小游戏 / 抖音小游戏 / TapTap）

> 这份文档只讲**要做什么、谁来做**。技术侧已经全部就绪，卡点基本都在资质。

---

## 0. 先看这一段：国内上架的真实门槛

国内三个渠道（微信小游戏、抖音小游戏、TapTap 安卓包）都属于「网络游戏」范畴，上架**游戏类目**需要：

| 材料 | 谁能提供 | 说明 |
|---|---|---|
| 《网络游戏出版物号》（版号 / ISBN） | 企业主体 + 有资质的出版单位申报 | 个人无法申报；周期通常 6–12 个月；费用数万起 |
| 软件著作权（软著） | 个人或企业都可申请 | 30 个工作日左右，可加急；TapTap 与各渠道都要 |
| 营业执照 | 企业 | 个人主体无法开通小游戏「游戏」类目 |
| ICP 备案（H5 域名） | 企业 | TapTap H5 / 自建站需要 |

**结论：没有版号，国内三端都上不了「游戏」类目。** 这不是代码问题，我也无法代办。

因此有两条路，建议**同时推进**：

- **路线 A（立刻能上线）**：海外 / 网页渠道，不需要版号。
- **路线 B（国内正式发行）**：找有版号的发行商代理，或自己走企业申报。

下面两条都给步骤。

---

## 1. 技术侧：已经做完的部分

```
platforms/wechat/     game.js  game.json  project.config.json  sitemap.json  js/
platforms/douyin/     game.js  game.json  project.config.json  js/
platforms/taptap/     index.html  manifest.webmanifest  capacitor.config.json  js/
```

- **入口适配**：小游戏没有 DOM，`game.js` 里造了 `canvas / document / 触摸 / resize` 适配层，游戏代码零改动即可跑。
- **广告**：`js/ad-units.js` 里按平台填 8 个激励视频位（复活 / 三倍 / 金币 / 钻石 / 老虎机 / 最高级史莱姆 / 基因 / 画风解锁）。留空时自动走演示遮罩。
- **分享**：`SG.platform.share()` 已接微信/抖音右上角菜单。
- **隐私**：`SG.platform.ensurePrivacy()` 已封装微信 2023 后的隐私授权。
- **前后台**：`onHide / onShow` 已封装，可挂自动暂停。
- **验证**：`node test-minigame.js --plat=wx|tt` 会在 Node 里模拟小游戏环境跑通入口与开局（11 项断言全过）。

改完代码只需：

```bash
node build-platforms.js      # 重新生成三端
```

要填真实 AppID：编辑 `launch.config.json` → 再执行上面这条。

---

## 2. 路线 A：海外 / 网页（无版号，1–3 天可上线）

| 渠道 | 门槛 | 广告 | 备注 |
|---|---|---|---|
| **itch.io** | 无 | 无内置激励视频 | 适合先放 demo 收反馈，可挂「打赏」 |
| **Poki** | 需审核，无版号要求 | Poki SDK（有自己的激励视频） | 只收 HTML5，需要按要求接 SDK |
| **CrazyGames** | 需审核 | CrazyGames SDK | 同上，审核比 Poki 慢一点 |
| **Google Play** | 开发者账号 $25 一次性 | AdMob 激励视频 | 需要 AAB 包，套壳方案见下 |
| **App Store** | 开发者账号 $99/年 | AdMob | 审核较严，建议先上 Google Play |

**套壳打包（TapTap / Google Play 共用一套代码）**：

```bash
cd platforms/taptap
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/android
npx cap init "史莱姆合成守卫战" com.yourname.slimemerge --web-dir=.
npx cap add android
npx cap sync
# 用 Android Studio 打开 platforms/taptap/android，Build → Generate Signed Bundle
```

> 需要本机装 Android Studio + JDK 17。如果你没有环境，我可以改成 GitHub Actions 云端出包（你只需要提供 keystore 的两个密码）。

---

## 3. 路线 B：国内三端（需要版号）

### 3.1 账号与资质

| 渠道 | 注册地址 | 主体 | 关键材料 |
|---|---|---|---|
| 微信小游戏 | mp.weixin.qq.com → 小程序 → 小游戏 | 企业 | 营业执照、软著、版号批文、对公账户 |
| 抖音小游戏 | developer.open-douyin.com | 企业 | 同上 + 抖音开放平台认证 |
| TapTap | developer.taptap.cn | 个人/企业 | 软著、版号（国内安卓渠道要求） |

### 3.2 上传步骤

**微信**

1. 微信开发者工具 → 导入项目 → 目录选 `platforms/wechat`。
2. AppID 填 `launch.config.json` 里那个（或直接改 `project.config.json`）。
3. 本地预览：模拟器应直接进入首页，触摸可玩。
4. 点「上传」→ 版本号 1.0.0 → 到 mp 后台「版本管理」提交审核。
5. 审核通过后「发布」。

**抖音**

1. 抖音开发者工具 → 导入 `platforms/douyin`。
2. 填 AppID，真机预览。
3. 上传 → 开放平台提交审核（需要先完成「小游戏类目」资质审核）。

**TapTap**

1. 用 `platforms/taptap` 打 APK（见路线 A 的套壳命令）。
2. developer.taptap.cn → 创建游戏 → 上传 APK + 截图 + 版号/软著。
3. 提审（TapTap 人工审核，通常 1–3 个工作日）。

---

## 4. 广告接入对照

| 场景 | 代码里的 key | 微信 | 抖音 | H5/TapTap |
|---|---|---|---|---|
| 阵亡复活 | `revive` | 流量主→激励视频 | 变现能力→激励视频 | AdMob |
| 结算三倍 | `double` | 同上 | 同上 | AdMob |
| 领金币 | `coin` | 同上 | 同上 | AdMob |
| 领钻石 | `gem` | 同上 | 同上 | AdMob |
| 老虎机免 CD | `slot` | 同上 | 同上 | AdMob |
| 领最高级史莱姆 | `hero` | 同上 | 同上 | AdMob |
| 基因 +钻石 | `gene` | 同上 | 同上 | AdMob |
| 解锁画风 | `style` | 同上 | 同上 | AdMob |

**开通条件（重要）**

- 微信流量主：小游戏**累计独立访客 ≥ 1000** 才能开通；开通后创建「激励视频」广告位，把 `adunit-xxx` 填进 `js/ad-units.js`。
- 抖音：需先通过「变现能力」审核，通常要求已上线且有稳定 DAU。
- 因此**第一版可以先不带广告上线**（`ad-units.js` 留空就是演示遮罩），有量之后再开，避免审核时被问「广告位无效」。

---

## 5. 审核常见驳回（提前避坑）

| 驳回原因 | 处理 |
|---|---|
| 无版号 / 类目不符 | 只能走发行商或海外 |
| 诱导分享 / 强制看广告 | 我们所有广告都是「可选增益」，不要加「不看不能玩」 |
| 隐私政策缺失 | 微信要求在小游戏后台填隐私协议，并声明收集的信息（本项目只存本地存档，不采集个人信息） |
| 画面含第三方 IP | 我们的美术是程序绘制，无外部素材，风险低 |
| 首包体积超限 | 微信主包 ≤ 4MB；当前 js 约 300KB，远低于限制 |
| 横屏适配异常 | `game.json` 已设 `deviceOrientation: landscape` |

---

## 6. 分工表

**我已经做完**：三端入口与适配层、广告位配置化、分享/隐私/前后台封装、构建脚本、入口自动化测试、套壳配置。

**需要你来做（我无法代办）**：

1. 决定主体：企业还是个人（个人只能走海外）。
2. 注册对应开发者账号（微信 / 抖音 / TapTap / Google Play）。
3. 申请软著（如走国内）。
4. 版号：找发行商代理，或自己走企业申报。
5. 拿到 AppID / 广告位 ID 后填进两个文件：`launch.config.json`、`js/ad-units.js`。
6. 在开发者工具里点「上传」并提交审核（账号登录态只能你操作）。

---

## 7. 如果你想最快看到「能装到手机上」

不用等版号，可以直接做 **PWA**：

1. 把 `platforms/taptap` 部署到任意静态托管（GitHub Pages / Vercel / 自己的服务器）。
2. 手机浏览器打开 → 「添加到主屏幕」→ 全屏横版运行，和 APK 体验接近。
3. 需要 HTTPS 域名（GitHub Pages 自带）。

这一步我可以帮你做完，只要告诉我用哪个托管。


---

## 8. 小游戏端的已知差异（提前知道，别当成 bug）

| 项目 | 表现 | 处理 |
|---|---|---|
| `ctx.filter` | 部分基础库不支持，20 套画风的滤镜叠加会**静默失效**，颜色退回原色 | 不影响玩法；如需完全一致，可改成"预先调好的色板"而不是运行时滤镜 |
| WebAudio | 微信小游戏需 `wx.createWebAudioContext`，老基础库没有 | 已经做了 try/catch，没音频时静默静音，不报错 |
| 竖屏锁 | `game.json` 已设横屏，但部分机型会先闪一下竖屏 | 正常现象 |
| 首帧白屏 | 小游戏启动比 H5 慢 200–500ms | 可在 `game.js` 里先画一张 loading 底图 |
| 本地存档 | `wx.setStorageSync` 单 key 有大小限制（1MB） | 当前存档约 1–3KB，安全 |

## 9. 云端出 APK（不用装 Android Studio）

仓库里已带 `.github/workflows/android-apk.yml`：

1. 把 `slime-merge-defense-v4` 推到 GitHub（私有库也行）。
2. 仓库 → Actions → `build-android` → Run workflow。
3. 跑完在 Artifacts 下载 `slime-merge-apk`，得到 `app-debug.apk`，可直接装到安卓手机测试。
4. 正式上架再把 debug 换成 signed release（需要 keystore，在仓库 Secrets 里配 4 个变量）。

> 这条路我可以帮你把仓库建好、workflow 跑通，但 GitHub 账号授权必须你点。
