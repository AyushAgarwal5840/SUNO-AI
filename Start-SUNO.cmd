@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "PORT=4180"
where.exe node >nul 2>&1 || goto :nonode
if not exist "node_modules\@cedar-policy\cedar-wasm\web\cedar_wasm_bg.wasm" (
  call npm.cmd ci --ignore-scripts --no-fund --no-audit
  if errorlevel 1 goto :failed
)
if not exist ".local-speech\Release\whisper-cli.exe" goto :install
if exist ".local-speech\ggml-small-q5_1.bin" goto :serve
:install
echo Preparing local speech. The first run downloads around 200 MB.
python scripts\setup-speech.py
if errorlevel 1 echo Local Whisper setup failed. Demo and browser speech remain available.
:serve
echo Open http://127.0.0.1:4180/ in Chrome. Keep this window open.
node server.js
if errorlevel 1 goto :failed
popd
exit /b 0
:nonode
echo Install Node.js 22 or newer first.
:failed
echo If port 4180 is in use, check the existing SUNO window.
pause
popd
exit /b 1
