# Yerel Play AAB — `mobile/` (EAS login gerekmez)
# UYARI: Windows'ta derin proje yolları CMake/ninja MAX_PATH (~260) limitine takılabilir.
# Tercih: kısa kök (ör. C:\kk\repo) veya EAS cloud build — bkz. mobile/docs/play-aab.md
$ErrorActionPreference = 'Stop'
$MobileDir = Split-Path $PSScriptRoot -Parent
$Repo = Split-Path $MobileDir -Parent
$Secrets = Join-Path $Repo 'secrets'
$Keystore = Join-Path $Secrets 'komsukapisi-upload.keystore'
$CredFile = Join-Path $Secrets 'credentials.local.txt'

if (-not (Test-Path $Keystore)) { throw "Keystore yok: $Keystore" }

$storePass = $null
$keyPass = $null
$alias = 'komsukapisi'
Get-Content $CredFile | ForEach-Object {
  if ($_ -match '^storePassword=(.+)$') { $storePass = $Matches[1] }
  if ($_ -match '^keyPassword=(.+)$') { $keyPass = $Matches[1] }
  if ($_ -match '^alias=(.+)$') { $alias = $Matches[1] }
}
if (-not $storePass -or -not $keyPass) { throw 'credentials.local.txt eksik' }

$env:ANDROID_HOME = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$env:JAVA_HOME = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { 'C:\Program Files\Android\Android Studio\jbr' }
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

Set-Location $MobileDir
Write-Host '== prebuild android (mobile) =='
npx expo prebuild -p android --clean --no-install

$androidDir = Join-Path $MobileDir 'android'
$keystoreProps = @"
storePassword=$storePass
keyPassword=$keyPass
keyAlias=$alias
storeFile=$($Keystore -replace '\\','/')
"@
Set-Content -Path (Join-Path $androidDir 'keystore.properties') -Value $keystoreProps -Encoding UTF8

Write-Host '== apply release signing =='
node (Join-Path $PSScriptRoot 'apply-release-signing.mjs')

Write-Host '== gradle bundleRelease =='
Set-Location $androidDir
.\gradlew.bat bundleRelease --no-daemon
$aab = Get-ChildItem -Path (Join-Path $androidDir 'app\build\outputs\bundle\release') -Filter '*.aab' | Select-Object -First 1
if (-not $aab) { throw 'AAB bulunamadı' }

$outDir = Join-Path $Repo 'docs\kanit\releases'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$dest = Join-Path $outDir 'komsukapisi-mobile-1.0.0.aab'
Copy-Item $aab.FullName $dest -Force
Write-Host "AAB hazır: $dest"
Write-Host 'Play Console → Dahili test → Bu dosyayı yükle (paket: com.hbozcal.komsukapisi.mobile).'