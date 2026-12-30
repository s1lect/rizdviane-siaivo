@echo off
chcp 65001 >nul
title Новорічне диво: сервер голосування
set "D=%USERPROFILE%\siaivo-dyvo-%RANDOM%"
where git >nul 2>nul || (echo Немає програми Git. & goto bad)
where npx >nul 2>nul || (echo Немає програми Node.js. & goto bad)
echo 1/2. Завантажую файли...
git clone --depth 1 https://github.com/s1lect/rizdviane-siaivo "%D%" || goto bad
cd /d "%D%" || goto bad
echo 2/2. Оновлюю сервер. Якщо відкриється сторінка Cloudflare, увійдіть і натисніть Allow...
call npx --yes wrangler@4 deploy || goto bad
echo.
echo ГОТОВО. Сервер "Новорічного дива" працює.
pause
exit /b 0
:bad
echo.
echo НЕ ВИЙШЛО. Зробіть знімок цього вікна й надішліть Claude.
pause
exit /b 1
