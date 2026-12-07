# EFRA HARNESS & EFRA CUSTOM UI — One-Click Setup & Sync Script
# Run this in your own PowerShell (outside Antigravity agent) to deploy EFRA CUSTOM UI & EFRA HARNESS.
$ErrorActionPreference = 'Stop'

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoDir = Split-Path -Parent (Split-Path -Parent $ScriptDir)
$PluginDir = Join-Path $env:USERPROFILE '.gemini\config\plugins\obsidian-prism'

Write-Host '[EFRA HARNESS] Deploying EFRA CUSTOM UI & EFRA HARNESS from source...' -ForegroundColor Green
Push-Location $RepoDir
try {
  # Clear stale bundle cache so new CSS/ASCII/colors recompile cleanly
  Remove-Item -Path (Join-Path $RepoDir '.bundle-cache.json') -Force -ErrorAction SilentlyContinue
  Remove-Item -Path (Join-Path $RepoDir '.bundle-cache') -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item -Path (Join-Path $PluginDir '.bundle-cache.json') -Force -ErrorAction SilentlyContinue
  Remove-Item -Path (Join-Path $PluginDir '.bundle-cache') -Recurse -Force -ErrorAction SilentlyContinue

  npm run install:plugin
  if ($LASTEXITCODE -ne 0) { throw "install:plugin failed with exit code $LASTEXITCODE" }

  # Apply EFRA HARNESS Hacker-Green + ASCII defaults to plugin config.json
  $cfgPath = Join-Path $PluginDir 'config.json'
  $cfg = @{}
  if (Test-Path $cfgPath) {
    try {
      $raw = Get-Content -Path $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
      foreach ($p in $raw.PSObject.Properties) { $cfg[$p.Name] = $p.Value }
    } catch {}
  }

  $cfg['palette'] = 'obsidian'
  $cfg['accentTone'] = 'follow'
  $cfg['cornerStyle'] = 'sharp'
  $cfg['homeLayout'] = 'studio'
  $cfg['homeMode'] = 'studio'
  $cfg['homeRipple'] = $true
  $cfg['ripple'] = 'on'
  $cfg['homeGlow'] = $true
  $cfg['convRipple'] = 'full'
  $cfg['ambientIntensity'] = '100'
  $cfg['darkAura'] = 'vivid'
  $cfg['autoUpdate'] = 'off'

  $utf8NoBom = New-Object System.Text.UTF8Encoding $false
  $cfgJson = ($cfg | ConvertTo-Json -Depth 6) + "`n"
  [System.IO.File]::WriteAllText($cfgPath, $cfgJson, $utf8NoBom)
  Write-Host "[EFRA HARNESS] Wrote hacker-green config -> $cfgPath" -ForegroundColor Green

  # Re-run install:plugin once more so daemon picks up updated config & fresh bundle
  npm run install:plugin
  node tools/install-plugin.cjs --status

  Write-Host ''
  Write-Host '+============================================================+' -ForegroundColor Green
  Write-Host '|  [EFRA HARNESS] SETUP COMPLETE                             |' -ForegroundColor Green
  Write-Host '|  If UI does not refresh immediately:                       |' -ForegroundColor Green
  Write-Host '|  Close Antigravity completely, then reopen from Desktop /  |' -ForegroundColor Green
  Write-Host '|  Start Menu shortcut (with --remote-debugging-port=0).     |' -ForegroundColor Green
  Write-Host '+============================================================+' -ForegroundColor Green
} finally {
  Pop-Location
}
