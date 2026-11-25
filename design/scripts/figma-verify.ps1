# Figma Personal Access Token dogrulama — repo kokundeki .env
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$envPath = Join-Path $repoRoot ".env"
if (-not (Test-Path $envPath)) {
  Write-Error ".env bulunamadi ($envPath). .env.example dosyasini kopyalayip token ekleyin."
}

$map = @{}
Get-Content $envPath | ForEach-Object {
  if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
  $k, $v = $_.Split('=', 2)
  $map[$k.Trim()] = $v.Trim()
}

$token = $map["FIGMA_ACCESS_TOKEN"]
$fileKey = $map["FIGMA_FILE_KEY"]
if (-not $token) { Write-Error "FIGMA_ACCESS_TOKEN eksik" }

$headers = @{ "X-Figma-Token" = $token }

Write-Host "== Figma /v1/me =="
$me = Invoke-RestMethod -Uri "https://api.figma.com/v1/me" -Headers $headers
Write-Host ("OK  {0} <{1}>" -f $me.handle, $me.email)

if ($fileKey) {
  Write-Host ("== Figma /v1/files/{0} ==" -f $fileKey)
  try {
    $file = Invoke-RestMethod -Uri ("https://api.figma.com/v1/files/{0}?depth=1" -f $fileKey) -Headers $headers
    Write-Host ("OK  name={0} pages={1} modified={2}" -f $file.name, $file.document.children.Count, $file.lastModified)
    $file.document.children | ForEach-Object { Write-Host ("   page: {0}" -f $_.name) }
  } catch {
    Write-Host "FAIL dosya 404/erisim yok — Figma'da dosya ac, URL'deki KEY'i .env FIGMA_FILE_KEY'e yaz."
    Write-Host $_.Exception.Message
  }
} else {
  Write-Host "FIGMA_FILE_KEY bos — dosya okuma atlandi."
}

Write-Host "Not: REST API canvas'a yazamaz. Yerlesim icin design/figma-plugin (Import plugin from manifest)."
