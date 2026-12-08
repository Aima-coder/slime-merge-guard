// 轮询某个 Actions run 直到结束，打印结果（后台跑，结束会通知）
const fs = require('fs');
const path = require('path');
const TOKEN = fs.readFileSync(path.join(__dirname, '../.cache/gh-token.txt'), 'utf8').trim();
const RUN = process.argv[2];
const REPO = 'Aima-coder/slime-merge-guard';
const H = { Authorization: 'Bearer ' + TOKEN, 'User-Agent': 'wb', Accept: 'application/vnd.github+json' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const deadline = Date.now() + 25 * 60 * 1000;
  let last = '';
  while (Date.now() < deadline) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${RUN}`, { headers: H });
    const j = await r.json();
    if (j.status !== last) { console.log('status=' + j.status); last = j.status; }
    if (j.status === 'completed') {
      console.log('CONCLUSION=' + j.conclusion);
      console.log('RUN=' + j.html_url);
      if (j.conclusion !== 'success') {
        const jr = await fetch(`https://api.github.com/repos/${REPO}/actions/runs/${RUN}/jobs`, { headers: H });
        const jj = await jr.json();
        (jj.jobs || []).forEach((job) => {
          console.log('JOB ' + job.name + ' ' + job.conclusion);
          (job.steps || []).forEach((s) => {
            if (s.conclusion && s.conclusion !== 'success') console.log('  FAILED STEP: ' + s.name);
          });
        });
      } else {
        const rr = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: H });
        const rel = await rr.json();
        console.log('RELEASE=' + rel.html_url);
        (rel.assets || []).forEach((a) => console.log('ASSET ' + a.name + ' ' + a.size + 'B ' + a.browser_download_url));
      }
      process.exit(0);
    }
    await sleep(15000);
  }
  console.log('TIMEOUT waiting');
  process.exit(1);
})();
