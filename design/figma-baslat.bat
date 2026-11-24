@echo off
chcp 65001 >nul
echo KomşuKapısı Figma entegrasyonu
echo.
echo 1) Figma dosyasi aciliyor...
start "" "%LOCALAPPDATA%\Programs\Opera GX\opera.exe" "https://www.figma.com/design/new?editor_type=design"
timeout /t 2 >nul
echo 2) Eklenti klasoru aciliyor...
explorer "%~dp0figma-plugin"
echo.
echo Sonraki adimlar Figma icinde:
echo   Plugins ^> Development ^> Import plugin from manifest...
echo   Sec: design\figma-plugin\manifest.json
echo   Run
echo.
pause
