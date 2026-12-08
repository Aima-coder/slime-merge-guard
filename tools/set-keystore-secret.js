// 把 keystore 以 repo secret 形式写入 GitHub（libsodium sealed box）
const fs = require('fs');
const path = require('path');
const nacl = require(path.join(__dirname, '../.cache/tool/node_modules/tweetnacl'));

const TOKEN = fs.readFileSync(path.join(__dirname, '../.cache/gh-token.txt'), 'utf8').trim();
const REPO = 'Aima-coder/slime-merge-guard';
const H = { Authorization: 'Bearer ' + TOKEN, 'User-Agent': 'wb', Accept: 'application/vnd.github+json' };

const b64 = fs.readFileSync(path.join(__dirname, '../.cache/art/signing/release.keystore')).toString('base64');

(async () => {
  const kr = await fetch(`https://api.github.com/repos/${REPO}/actions/secrets/public-key`, { headers: H });
  const key = await kr.json();
  if (!key.key) { console.error('拿不到公钥', JSON.stringify(key)); process.exit(1); }

  const pk = Buffer.from(key.key, 'base64');
  const sealed = nacl.box.seal(Buffer.from(b64, 'utf8'), new Uint8Array(pk));
  const enc = Buffer.from(sealed).toString('base64');

  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/secrets/KS_B64`, {
    method: 'PUT',
    headers: { ...H, 'Content-Type': 'application/json' },
    body: JSON.stringify({ encrypted_value: enc, key_id: key.key_id }),
  });
  console.log('set secret KS_B64 ->', r.status);
  if (r.status !== 201 && r.status !== 204) console.log(await r.text());
})();
