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
  /* Capacitor 模板自带 screenOrientation="unspecified"，必须覆盖而不是跳过 */
  if (/android:screenOrientation="[^"]*"/.test(m)) {
    m = m.replace(/android:screenOrientation="[^"]*"/, 'android:screenOrientation="sensorLandscape"');
  } else {
    m = m.replace(
      /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*)/,
      '$1\n            android:screenOrientation="sensorLandscape"'
    );
  }
  fs.writeFileSync(manifestPath, m);
  console.log('横屏 -> ' + (m.includes('sensorLandscape') ? 'sensorLandscape 已写入' : '注入失败'));
}

/* ---------- 5. 隐藏状态栏 / 导航栏（原生沉浸式全屏） ----------
   网页在浏览器里没法去掉系统状态栏，但 APK 是原生 Activity，可以彻底隐藏。 */
const fullItems = `
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowNoTitle">true</item>
        <item name="android:windowActionBar">false</item>
        <item name="android:windowContentOverlay">@null</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowTranslucentNavigation">false</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
`;
const stylesPath = path.join(valuesDir, 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let st = fs.readFileSync(stylesPath, 'utf8');
  let matched = false;
  const inject = (m, open, body, close) => {
    matched = true;
    if (!body.includes('android:windowFullscreen')) body += fullItems;
    return open + body + close;
  };
  st = st.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)([\s\S]*?)(<\/style>)/, inject);
  if (!matched) st = st.replace(/(<style name="AppTheme"[^>]*>)([\s\S]*?)(<\/style>)/, inject);
  if (!matched) {
    /* 兜底：在 resources 里新建全屏主题（manifest 已指向 AppTheme.NoActionBar） */
    st = st.replace('</resources>',
      '    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">' +
      fullItems + '    </style>\n</resources>');
  }
  fs.writeFileSync(stylesPath, st);
  console.log('全屏主题 -> ' + (st.includes('android:windowFullscreen') ? 'windowFullscreen 已写入' : '注入失败'));
}

/* MainActivity 里加 IMMERSIVE_STICKY：状态栏和手势导航条都隐藏，
   上滑临时唤出后会自动再隐藏，不打断游戏。 */
const javaRoot = path.join(android, 'app/src/main/java');
function findMain(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const f of fs.readdirSync(dir)) {
    const fp = path.join(dir, f);
    if (fs.statSync(fp).isDirectory()) {
      const hit = findMain(fp);
      if (hit) return hit;
    } else if (f === 'MainActivity.java') return fp;
  }
  return null;
}
const mainJava = findMain(javaRoot);
if (mainJava) {
  let j = fs.readFileSync(mainJava, 'utf8');
  if (!j.includes('IMMERSIVE_STICKY')) {
    const inject = `
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    private void hideSystemBars() {
        if (android.os.Build.VERSION.SDK_INT >= 19) {
            getWindow().getDecorView().setSystemUiVisibility(
                android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN);
        }
        if (android.os.Build.VERSION.SDK_INT >= 28) {
            android.view.WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
    }
`;
    const at = j.lastIndexOf('}');
    if (at > 0) {
      j = j.slice(0, at) + inject + j.slice(at);
      fs.writeFileSync(mainJava, j);
      console.log('沉浸式全屏 -> ' + path.relative(root, mainJava));
    }
  } else {
    console.log('沉浸式全屏已存在，跳过');
  }
} else {
  console.log('未找到 MainActivity.java（仅靠主题全屏，不影响构建）');
}

console.log('安卓工程补丁完成');
