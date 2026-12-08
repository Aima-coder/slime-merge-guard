// 设备码轮询：授权成功后把 token 写到 /tmp/gh-token.txt
const fs = require('fs');
const CLIENT = '178c6fc778ccc68e1d6a';
const dev = JSON.parse(fs.readFileSync(require('path').join(__dirname,'../.cache/gh-dev.json'), 'utf8'));

async function post(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'workbuddy' },
    body: JSON.stringify(body),
  });
  return res.json();
}

(async () => {
  let interval = (dev.interval || 5) * 1000 + 1000;
  const deadline = Date.now() + (dev.expires_in || 900) * 1000;
  console.log('polling for', dev.user_code);
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, interval));
    const j = await post('https://github.com/login/oauth/access_token', {
      client_id: CLIENT,
      device_code: dev.device_code,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    if (j.access_token) {
      fs.writeFileSync(require('path').join(__dirname,'../.cache/gh-token.txt'), j.access_token);
      console.log('AUTHORIZED scope=' + (j.scope || ''));
      process.exit(0);
    }
    if (j.error === 'authorization_pending') continue;
    if (j.error === 'slow_down') { interval += 5000; continue; }
    console.error('FAIL', j.error, j.error_description || '');
    process.exit(1);
  }
  console.error('EXPIRED');
  process.exit(1);
})();
