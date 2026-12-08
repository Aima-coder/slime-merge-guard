/* GitHub API 直推：当 git push 走 github.com 被 TLS / 代理 502 挡住时使用。
 * 只推「最近一次本地提交涉及的文件」，其余文件保持远端不动。
 * 走 api.github.com（与 git 协议不同的链路），提交后同样会触发 Actions。
 * 用法：node tools/push-github-api.js ["提交信息"]
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const tokenFile = path.join(root, '.cache/gh-token.txt');
if (!fs.existsSync(tokenFile)) {
  console.error('缺少 .cache/gh-token.txt（设备码授权后生成）');
  process.exit(1);
}
const TOKEN = fs.readFileSync(tokenFile, 'utf8').trim();
const REPO = 'Aima-coder/slime-merge-guard';
const H = {
  Authorization: 'Bearer ' + TOKEN,
  'User-Agent': 'workbuddy',
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json'
};

async function api(method, url, body) {
  const r = await fetch('https://api.github.com' + url, {
    method,
    headers: H,
    body: body ? JSON.stringify(body) : undefined
  });
  const t = await r.text();
  if (r.status >= 300) throw new Error(method + ' ' + url + ' -> ' + r.status + ' ' + t.slice(0, 400));
  return t ? JSON.parse(t) : {};
}

function changedFiles() {
  let out = '';
  try { out = execSync('git -c core.quotePath=false diff --name-status HEAD~1 HEAD', { cwd: root, encoding: 'utf8' }); }
  catch (e) { out = ''; }
  if (!out.trim()) {
    try { out = execSync('git -c core.quotePath=false diff --name-status HEAD', { cwd: root, encoding: 'utf8' }); }
    catch (e) { out = ''; }
  }
  return out.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const parts = l.split(/\s+/);
    return { status: parts[0], path: parts.slice(1).join(' ') };
  }).filter(x => x.path && !x.path.startsWith('.cache/') && !x.path.startsWith('node_modules/'))
    .filter(x => x.status.startsWith('D') ||
      (fs.existsSync(path.join(root, x.path)) && fs.statSync(path.join(root, x.path)).isFile()));
}

(async () => {
  const files = changedFiles();
  if (!files.length) { console.log('没有需要推送的文件'); return; }
  files.forEach(f => { if (f.status.startsWith('D')) console.log('  -', f.path, '(删除)'); });
  const message = process.argv[2] || execSync('git log -1 --pretty=%s', { cwd: root, encoding: 'utf8' }).trim();

  const ref = await api('GET', `/repos/${REPO}/git/ref/heads/main`);
  const baseSha = ref.object.sha;
  const baseCommit = await api('GET', `/repos/${REPO}/git/commits/${baseSha}`);

  const tree = [];
  for (const f of files) {
    const p = f.path.split(path.sep).join('/');
    if (f.status.startsWith('D')) {
      tree.push({ path: p, mode: '100644', type: 'blob', sha: null });
      continue;
    }
    const buf = fs.readFileSync(path.join(root, f.path));
    const blob = await api('POST', `/repos/${REPO}/git/blobs`, {
      content: buf.toString('base64'), encoding: 'base64'
    });
    tree.push({ path: p, mode: '100644', type: 'blob', sha: blob.sha });
    console.log('  +', p, (buf.length / 1024).toFixed(1) + 'KB');
  }

  const newTree = await api('POST', `/repos/${REPO}/git/trees`, {
    base_tree: baseCommit.tree.sha, tree
  });
  const newCommit = await api('POST', `/repos/${REPO}/git/commits`, {
    message,
    tree: newTree.sha,
    parents: [baseSha],
    author: { name: 'Aima-coder', email: 'aima@users.noreply.github.com' },
    committer: { name: 'Aima-coder', email: 'aima@users.noreply.github.com' }
  });
  await api('PATCH', `/repos/${REPO}/git/refs/heads/main`, { sha: newCommit.sha });

  // 本地分支指到同一个 sha，避免后续 git push 分叉
  try {
    execSync('git update-ref refs/heads/main ' + newCommit.sha, { cwd: root, stdio: 'ignore' });
    execSync('git reset --mixed HEAD', { cwd: root, stdio: 'ignore' });
  } catch (e) {}

  console.log('API 推送完成 ->', newCommit.sha.slice(0, 7), files.length + ' 个文件');
})().catch(e => { console.error('API 推送失败:', e.message); process.exit(1); });
