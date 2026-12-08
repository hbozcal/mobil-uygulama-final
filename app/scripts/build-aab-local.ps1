# Yerel Play AAB (EAS login gerekmez)
$ErrorActionPreference = 'Stop'
$Root = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
if (-not (Test-Path (Join-Path $PSScriptRoot '..\package.json'))) {
  $AppDir = Join-Path (Split-Path $PSScriptRoot -Parent) ''
} else {
  $AppDir = Split-Path $PSScriptRoot -Parent
}
$Repo = Split-Path $AppDir -Parent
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

Set-Location $AppDir
Write-Host '== prebuild android =='
npx expo prebuild -p android --clean --no-install

$androidDir = Join-Path $AppDir 'android'
$keystoreProps = @"
storePassword=$storePass
keyPassword=$keyPass
keyAlias=$alias
storeFile=$($Keystore -replace '\\','/')
"@
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText(
  (Join-Path $androidDir 'keystore.properties'),
  $keystoreProps,
  $utf8NoBom
)

# Expo şablonu + keystore: BOM'suz Node enjeksiyonu (PowerShell UTF8 BOM Gradle'ı bozar)
Write-Host '== apply release signing =='
node (Join-Path $PSScriptRoot 'apply-release-signing.mjs')

Write-Host '== gradle bundleRelease =='
Set-Location $androidDir
.\gradlew.bat bundleRelease --no-daemon
$aab = Get-ChildItem -Path (Join-Path $androidDir 'app\build\outputs\bundle\release') -Filter '*.aab' | Select-Object -First 1
if (-not $aab) { throw 'AAB bulunamadı' }

$outDir = Join-Path $Repo 'docs\kanit\releases'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$dest = Join-Path $outDir 'komsukapisi-1.0.0.aab'
Copy-Item $aab.FullName $dest -Force
Write-Host "AAB hazır: $dest"
Write-Host 'Play Console → Dahili test → Bu dosyayı yükle.'
