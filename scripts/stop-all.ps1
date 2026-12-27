<#
.SYNOPSIS
    Stops Arène Docker Compose services (Windows).

.DESCRIPTION
    Default: stops containers (keeps volumes).
    -Down: removes containers/network (keeps named volumes).
    -Volumes: also removes named volumes (destructive).

.EXAMPLE
    .\scripts\stop-all.ps1
    .\scripts\stop-all.ps1 -Down
    .\scripts\stop-all.ps1 -Down -Volumes
#>
param(
    [switch]$Down,
    [switch]$Volumes,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = $PSScriptRoot
$RepoRoot = Split-Path -Parent $ScriptRoot
Set-Location $RepoRoot

function Show-Usage {
    Write-Host @'
Usage: .\scripts\stop-all.ps1 [-Down] [-Volumes]

  (default)  docker compose stop
  -Down      docker compose down
  -Volumes   docker compose down -v (removes named volumes/data)
'@
}

if ($Help) { Show-Usage; exit 0 }

$UseColor = -not $env:NO_COLOR
function Write-Section([string]$Message) { Write-Host ""; if ($UseColor) { Write-Host "==> $Message" -ForegroundColor Cyan } else { Write-Host "==> $Message" } }
function Write-Ok([string]$Message) { if ($UseColor) { Write-Host "  [ok] $Message" -ForegroundColor Green } else { Write-Host "  [ok] $Message" } }

if ($Volumes) {
    Write-Section 'Removing containers, network, and volumes'
    & docker compose down -v
    if ($LASTEXITCODE -ne 0) { throw "docker compose down -v failed ($LASTEXITCODE)" }
    Write-Ok 'done (volumes removed)'
    exit 0
}

if ($Down) {
    Write-Section 'Removing containers and network'
    & docker compose down
    if ($LASTEXITCODE -ne 0) { throw "docker compose down failed ($LASTEXITCODE)" }
    Write-Ok 'done'
    exit 0
}

Write-Section 'Stopping services'
& docker compose stop
if ($LASTEXITCODE -ne 0) { throw "docker compose stop failed ($LASTEXITCODE)" }
Write-Ok 'done (containers kept; use -Down to remove)'
