@echo off
setlocal
pushd "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. See README.md.
  pause
  exit /b 1
)
echo Open http://127.0.0.1:8070/ in your browser.
node scripts\preview-local.mjs
if errorlevel 1 pause
popd
exit /b
