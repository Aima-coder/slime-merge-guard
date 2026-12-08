/* 把图标 / 横屏 / 应用名 写进 Capacitor 生成的安卓工程
 * 用法：node tools/patch-android-project.js
 * 前置：已执行 npx cap add android && npx cap sync
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const android = path.join(root, 'platforms/taptap/android');
const res = path.join(android, 'app/src/main/res');

if (!fs.existsSync(res)) {
  console.error('找不到 ' + res + '，请先 npx cap add android');
  process.exit(1);
}

/* ---------- 1. 图标 ---------- */
let copied = 0;
const iconRoot = path.join(root, 'assets/icons/android');
for (const dir of fs.readdirSync(iconRoot)) {
  const src = path.join(iconRoot, dir);
  if (!fs.statSync(src).isDirectory()) continue;
  const dst = path.join(res, dir);
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
    copied++;
  }
}
console.log('图标已写入 ' + copied + ' 个文件');

/* ---------- 2. 自适应图标背景色（与图标底色一致） ---------- */
const valuesDir = path.join(res, 'values');
fs.mkdirSync(valuesDir, { recursive: true });
const bgXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#5EC6E8</color>
</resources>
`;
fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'), bgXml);
console.log('自适应图标背景色 -> #5EC6E8');

/* ---------- 3. 应用名 ---------- */
const stringsPath = path.join(valuesDir, 'strings.xml');
if (fs.existsSync(stringsPath)) {
  let s = fs.readFileSync(stringsPath, 'utf8');
  s = s.replace(/<string name="app_name">[^<]*<\/string>/, '<string name="app_name">史莱姆合成守卫战</string>')
       .replace(/<string name="title_activity_main">[^<]*<\/string>/, '<string name="title_activity_main">史莱姆合成守卫战</string>');
  fs.writeFileSync(stringsPath, s);
  console.log('应用名 -> 史莱姆合成守卫战');
}

/* ---------- 4. 强制横屏 + 全屏主题 ---------- */
const manifestPath = path.join(android, 'app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let m = fs.readFileSync(manifestPath, 'utf8');
  if (!/android:screenOrientation=/.test(m)) {
    m = m.replace(
      /(<activity\b[^>]*android:name="\.MainActivity")/,
      '$1\n            android:screenOrientation="sensorLandscape"'
    );
  }
  fs.writeFileSync(manifestPath, m);
  console.log('横屏 -> sensorLandscape');
}

/* ---------- 5. 状态栏 / 沉浸模式（可选，失败不阻断） ---------- */
const stylesPath = path.join(valuesDir, 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let st = fs.readFileSync(stylesPath, 'utf8');
  if (!st.includes('windowLayoutInDisplayCutoutMode')) {
    st = st.replace(/<style name="AppTheme\.NoActionBar"[^>]*>/, (m0) => m0)
           .replace(
             /(<item name="android:windowBackground">[^<]*<\/item>)/,
             '$1\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>'
           );
    fs.writeFileSync(stylesPath, st);
    console.log('刘海屏 -> shortEdges');
  }
}

console.log('安卓工程补丁完成');
