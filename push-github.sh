#!/bin/bash
# 一键推到 GitHub（先在 github.com/new 建一个空仓库，名字必须叫 slime-merge-guard）
# 用法：bash push-github.sh 你的GitHub用户名 [仓库名]
set -e
USER_NAME=${1:?用法: bash push-github.sh Aima-coder}
REPO=${2:-slime-merge-guard}
URL="https://github.com/$USER_NAME/$REPO.git"

echo "→ 目标仓库: $URL"
git remote remove origin 2>/dev/null || true
git remote add origin "$URL"
git branch -M main

echo "→ 开始推送（如果弹出 GitHub 登录窗口，请登录并授权）"
git push -u origin main

echo ""
echo "✓ 推送完成"
echo "  仓库地址: https://github.com/$USER_NAME/$REPO"
echo "  Actions:  https://github.com/$USER_NAME/$REPO/actions  （APK 会自动开始构建）"
