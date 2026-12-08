/* ============================================================
 * 给 Capacitor 生成的 android 工程注入 release 签名配置
 * 用法：node tools/patch-android-signing.js
 * 依赖：android-sign/release.keystore（CI 首次构建时自动生成）
 * ============================================================ */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const gradlePath = path.join(rootDir, 'platforms/taptap/android/app/build.gradle');
const ksPath = path.join(rootDir, 'android-sign/release.keystore').replace(/\\/g, '/');

if (!fs.existsSync(gradlePath)) {
  console.error('找不到 ' + gradlePath + '，请先执行 npx cap add android');
  process.exit(1);
}
if (!fs.existsSync(path.join(rootDir, 'android-sign/release.keystore'))) {
  console.error('找不到 android-sign/release.keystore');
  process.exit(1);
}

let s = fs.readFileSync(gradlePath, 'utf8');
if (s.includes('signingConfigs.release')) {
  console.log('已注入过签名配置，跳过');
  process.exit(0);
}

const block = `
    signingConfigs {
        release {
            storeFile file("${ksPath}")
            storePassword System.getenv("KS_PASS") ?: "slime2026"
            keyAlias System.getenv("KS_ALIAS") ?: "slime"
            keyPassword System.getenv("KS_PASS") ?: "slime2026"
        }
    }
`;

const before = s;
s = s.replace(/\n(\s*)buildTypes\s*\{/, (m, sp) => `\n${sp}${block.trim()}\n${sp}buildTypes {`);
if (s === before) {
  console.error('未找到 buildTypes 块，签名注入失败');
  process.exit(1);
}

s = s.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{)/, '$1\n            signingConfig signingConfigs.release');

/* 版本号：允许用环境变量覆盖，方便每次上架自增 */
const vc = process.env.APP_VERSION_CODE;
const vn = process.env.APP_VERSION_NAME;
if (vc) s = s.replace(/versionCode\s+\d+/, 'versionCode ' + vc);
if (vn) s = s.replace(/versionName\s+"[^"]*"/, 'versionName "' + vn + '"');

fs.writeFileSync(gradlePath, s);
console.log('签名配置注入完成（alias=slime, versionCode=' + (vc || 'keep') + ' versionName=' + (vn || 'keep') + '）');
