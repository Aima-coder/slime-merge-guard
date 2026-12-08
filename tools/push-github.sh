#!/usr/bin/env bash
# ============================================================
# 一键推送到 GitHub（使用 .cache/gh-token.txt 里的 token）
# 仓库不存在会自动创建，然后推送 main 分支
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

OWNER="Aima-coder"
REPO="slime-merge-guard"
TOKEN="$(cat .cache/gh-token.txt)"
[ -n "$TOKEN" ] || { echo "缺少 .cache/gh-token.txt"; exit 1; }

code=$(curl -s -o /dev/null -w "%{http_code}" \
  -H "Authorization: Bearer $TOKEN" -H "User-Agent: workbuddy" \
  "https://api.github.com/repos/$OWNER/$REPO")

if [ "$code" = "404" ]; then
  echo "仓库不存在，创建 $OWNER/$REPO ..."
  curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "User-Agent: workbuddy" \
    -H "Content-Type: application/json" \
    "https://api.github.com/user/repos" \
    -d "{\"name\":\"$REPO\",\"description\":\"史莱姆合成守卫战 · 20 套画风的合成塔防\",\"private\":false,\"has_issues\":true}" \
    -o .cache/create-repo.json
  grep -o '"full_name": *"[^"]*"' .cache/create-repo.json || true
else
  echo "仓库已存在（HTTP $code），直接推送"
fi

git remote set-url origin "https://github.com/$OWNER/$REPO.git"
echo "推送 main ..."
git -c credential.helper= push "https://x-access-token:$TOKEN@github.com/$OWNER/$REPO.git" main:main --force
echo "完成：https://github.com/$OWNER/$REPO"
