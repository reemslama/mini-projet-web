<#
.SYNOPSIS
    Starts Arène using Docker Compose (Windows).

.DESCRIPTION
    Docker Compose launcher matching scripts/start-all.sh.
    Modes:
      -Mode Full      (default) infra + backend services + frontend
      -Mode Infra     only keycloak, rabbitmq, dbs, eureka
      -Mode Services  infra + backend services + gateway (no frontend)

.PARAMETER Mode
    Full (default), Infra, or Services.

.PARAMETER Build
    Rebuild images before starting.

.PARAMETER NoPull
    Pass --pull=never to docker compose build/up to avoid Docker Hub metadata checks.

.EXAMPLE
    .\scripts\start-all.ps1
    .\scripts\start-all.ps1 -Mode Services
    .\scripts\start-all.ps1 -Mode Infra
    .\scripts\start-all.ps1 -Build
    .\scripts\start-all.ps1 -Build -NoPull
#>
param(
    [ValidateSet('Full', 'Infra', 'Services', 'Demo', 'Dev')]
    [string]$Mode = 'Full',
    [switch]$Build,
    [switch]$NoPull,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = $PSScriptRoot
$RepoRoot = Split-Path -Parent $ScriptRoot
Set-Location $RepoRoot

function Show-Usage {
    Write-Host @'
Usage: .\scripts\start-all.ps1 [-Mode Full|Infra|Services] [-Build] [-NoPull]

  -Mode Full      infra + backend services + frontend (default)
  -Mode Infra     keycloak, rabbitmq, dbs, eureka only
  -Mode Services  infra + backend services + gateway (no frontend)
  -Build          rebuild images before starting
  -NoPull         avoid Docker Hub pulls/metadata checks (use local images)

Examples:
  .\scripts\start-all.ps1
  .\scripts\start-all.ps1 -Mode Services
  .\scripts\start-all.ps1 -Build -NoPull

If frontend image build fails because Docker Hub is unreachable, build locally and copy:
  cd Frontend; bun run build
  docker cp dist/. arene-frontend:/app/dist/
  docker cp src/index.ts arene-frontend:/app/src/index.ts
  docker cp src/index.html arene-frontend:/app/src/index.html
  docker restart arene-frontend
'@
}

if ($Help) { Show-Usage; exit 0 }

# Back-compat aliases
if ($Mode -eq 'Demo' -or $Mode -eq 'Dev') { $Mode = 'Services' }

$UseColor = -not $env:NO_COLOR
function Write-Section([string]$Message) { Write-Host ""; if ($UseColor) { Write-Host "==> $Message" -ForegroundColor Cyan } else { Write-Host "==> $Message" } }
function Write-Step([string]$Message) { Write-Host "  . $Message" }
function Write-Ok([string]$Message) { if ($UseColor) { Write-Host "  [ok] $Message" -ForegroundColor Green } else { Write-Host "  [ok] $Message" } }
function Write-WarnMsg([string]$Message) { if ($UseColor) { Write-Host "  [!] $Message" -ForegroundColor Yellow } else { Write-Host "  [!] $Message" } }

$InfraServices = @('keycloak-db','keycloak','rabbitmq','ms3-db','ms4-db','ms5-db','ms2-db','eureka1','eureka2')
$BackendServices = @('ms1-challenges-1','ms2-participants-1','ms3-soumissions-1','ms3-soumissions-2','ms4-evaluation-1','ms4-evaluation-2','ms5-verification-1','ms5-verification-2','ms6-reputation-1','api-gateway')
$FrontendServices = @('frontend')

switch ($Mode) {
    'Infra'    { $Services = $InfraServices }
    'Services' { $Services = $InfraServices + $BackendServices }
    'Full'     { $Services = $InfraServices + $BackendServices + $FrontendServices }
}

$compose = @('compose')
if (Test-Path (Join-Path $RepoRoot '.env')) { Write-Step 'using .env' }

Write-Section "Starting Arène (docker compose, mode=$Mode)"
Write-Step "services: $($Services -join ' ')"

if ($Build) {
    Write-Section 'Building images'
    $buildArgs = @('compose','build')
    if ($NoPull) { $buildArgs += '--pull=false' }
    $buildArgs += $Services
    & docker @buildArgs
    if ($LASTEXITCODE -ne 0) { throw "docker compose build failed ($LASTEXITCODE)" }
}

Write-Section 'Starting infra'
$upInfraArgs = @('compose','up','-d')
if ($NoPull) { $upInfraArgs += '--pull=never' }
$upInfraArgs += $InfraServices
& docker @upInfraArgs
if ($LASTEXITCODE -ne 0) { throw "docker compose up infra failed ($LASTEXITCODE)" }

Write-Section 'Waiting for Keycloak'
$ready = $false
for ($i = 1; $i -le 90; $i++) {
    try {
        $code = (Invoke-WebRequest -Uri 'http://localhost:8180/realms/arene/.well-known/openid-configuration' -UseBasicParsing -TimeoutSec 2).StatusCode
    } catch {
        $code = 0
    }
    if ($code -eq 200) {
        Write-Ok 'Keycloak ready at http://localhost:8180 (realm: arene)'
        $ready = $true
        break
    }
    if ($i -eq 90) { Write-WarnMsg "Keycloak not ready yet (last HTTP $code). Services may retry." }
    Start-Sleep -Seconds 2
}

if ($Mode -ne 'Infra') {
    Write-Section 'Starting services'
    $upArgs = @('compose','up','-d')
    if ($NoPull) { $upArgs += '--pull=never' }
    $upArgs += $Services
    & docker @upArgs
    if ($LASTEXITCODE -ne 0) { throw "docker compose up failed ($LASTEXITCODE)" }
}

Write-Section 'Status'
& docker compose ps

Write-Host ''
Write-Ok 'done'
Write-Step 'Frontend:  http://localhost:14200'
Write-Step 'Gateway:   http://localhost:18080'
Write-Step 'Keycloak:  http://localhost:8180 (admin/admin)'
Write-Step 'Eureka:    http://localhost:18761'
Write-Step 'Stop with: .\scripts\stop-all.ps1'
