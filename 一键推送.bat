@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==========================================
echo   推送到 GitHub: Aima-coder/slime-merge-guard
echo ==========================================
git remote remove origin 2>nul
git remote add origin https://github.com/Aima-coder/slime-merge-guard.git
git branch -M main
echo.
echo 即将推送。如果弹出 GitHub 登录窗口，请登录并点 Authorize。
echo.
git push -u origin main
echo.
if %errorlevel%==0 (
  echo ✓ 推送成功
  echo   仓库: https://github.com/Aima-coder/slime-merge-guard
  echo   构建: https://github.com/Aima-coder/slime-merge-guard/actions
  echo   等 3-5 分钟，在 Actions 里下载 slime-merge-apk
) else (
  echo × 推送失败，请把上面的红字发我
)
echo.
pause
