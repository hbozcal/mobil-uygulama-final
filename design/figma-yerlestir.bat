@echo off
chcp 65001 >nul
cd /d "%~dp0"

set BOARD=%~dp0figma-screens\00-board.png
set URL=https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled

echo.
echo === KomşuKapısı → Figma yerlestirme ===
echo.

REM Panoya board kopyala (STA)
powershell -STA -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; $p='%~dp0figma-screens\00-board.png'; $i=[System.Drawing.Image]::FromFile($p); [System.Windows.Forms.Clipboard]::SetImage($i); $i.Dispose(); Write-Host 'Pano: 00-board.png hazir'"

start "" "%URL%"
timeout /t 2 /nobreak >nul
explorer "%~dp0figma-screens"

echo.
echo YAP:
echo   1) Figma canvas'a bir kez tikla
echo   2) Ctrl+V  → 6 ekranli board yapisir
echo   YA DA figma-screens klasorunden 01..06 PNG surukle
echo.
echo Eklenti (opsiyonel): Plugins - Development - Import plugin from manifest
echo   Sec: design\figma-plugin\manifest.json - Run
echo.
pause
