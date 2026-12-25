@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Оновлюю файли з GitHub...
git pull --ff-only || goto bad
echo Оновлюю сервер...
call npm install --no-audit --no-fund || goto bad
call npx wrangler deploy || goto bad
echo.
echo Готово. Сервер оновлено.
pause
exit /b 0
:bad
echo.
echo Не вийшло. Зробіть знімок цього вікна й покажіть його Claude.
pause
exit /b 1
