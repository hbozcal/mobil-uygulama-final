# Opera GX'i CDP (port 9222) ile başlatır — Playwright/otomasyon için zorunlu.
# Kullanım: powershell -File scripts/opera-cdp-start.ps1
# Opsiyonel: -Url "https://play.google.com/console/..."

param(
  [int]$Port = 9222,
  [string]$Url = "https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445",
  [switch]$ForceRestart
)

$ErrorActionPreference = "Stop"
$opera = Join-Path $env:LOCALAPPDATA "Programs\Opera GX\opera.exe"
$profile = Join-Path $env:APPDATA "Opera Software\Opera GX Stable"

function Test-Cdp {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/json/version" -UseBasicParsing -TimeoutSec 2
    return $r.StatusCode -eq 200
  } catch {
    return $false
  }
}

if (-not (Test-Path $opera)) {
  Write-Error "Opera GX bulunamadı: $opera"
}

if ((Test-Cdp) -and -not $ForceRestart) {
  Write-Host "CDP zaten ayakta (port $Port). ForceRestart için -ForceRestart kullan."
  exit 0
}

Write-Host "Opera kapatılıyor (CDP için temiz başlatma)..."
Get-Process opera*, opera_crashreporter -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

$args = @(
  "--remote-debugging-port=$Port",
  "--remote-allow-origins=*",
  "--user-data-dir=$profile",
  $Url
)
Write-Host "Opera CDP başlatılıyor: port=$Port"
Start-Process -FilePath $opera -ArgumentList $args

$ok = $false
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Cdp) {
    $ok = $true
    Write-Host "CDP hazır ($($i + 1)s) http://127.0.0.1:$Port"
    break
  }
}

if (-not $ok) {
  Write-Error "CDP $Port üzerinde açılmadı. Opera GX güncellemesi bayrağı engelliyor olabilir."
  exit 1
}

# Hızlı sağlık: Play sekmesi var mı?
try {
  $list = (Invoke-WebRequest -Uri "http://127.0.0.1:$Port/json/list" -UseBasicParsing -TimeoutSec 5).Content
  if ($list -match "play\.google\.com") {
    Write-Host "Play Console sekmesi görünüyor."
  } else {
    Write-Host "Uyarı: Play sekmesi henüz yok; login gerekebilir."
  }
} catch {
  Write-Host "json/list okunamadı (yine de CDP ayakta)."
}
