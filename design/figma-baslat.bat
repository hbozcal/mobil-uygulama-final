@echo off
chcp 65001 >nul
echo KomşuKapısı — Figma eklenti klasoru aciliyor...
start "" "https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled"
explorer "%~dp0figma-plugin"
echo.
echo 1) Figma dosyasi acildi
echo 2) Plugins - Development - Import plugin from manifest
echo 3) Sec: design\figma-plugin\manifest.json
echo 4) Run
pause
