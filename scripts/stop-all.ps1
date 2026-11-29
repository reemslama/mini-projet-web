<#
.SYNOPSIS
    Stops every service started by scripts\start-all.ps1.
#>
$ErrorActionPreference = 'Continue'
$RunDir = Join-Path $PSScriptRoot 'run'

function Write-Section {
    param([string]$Message)
    Write-Host ''
    Write-Host "==> $Message" -ForegroundColor Cyan
}
function Write-Step {
    param([string]$Message)
    Write-Host "  . $Message"
}
function Write-Ok {
    param([string]$Message)
    Write-Host "  ✓ $Message" -ForegroundColor Green
}
function Stop-ProcessTree {
    param([int]$Id)
    $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId = $Id" -ErrorAction SilentlyContinue)
    foreach ($child in $children) {
        Stop-ProcessTree -Id $child.ProcessId
    }
    Stop-Process -Id $Id -Force -ErrorAction SilentlyContinue
}

if (-not (Test-Path $RunDir)) {
    Write-Step "nothing to stop (no $RunDir directory)"
    exit 0
}

$pidFiles = @(Get-ChildItem -LiteralPath $RunDir -Filter '*.pid' -File)
if ($pidFiles.Count -eq 0) {
    Write-Step "nothing to stop (no PID files in $RunDir)"
    exit 0
}

Write-Section 'Stopping services'
$stopped = 0
foreach ($file in $pidFiles) {
    $name = $file.BaseName
    $pidValue = 0
    $rawPid = (Get-Content -LiteralPath $file.FullName -Raw).Trim()
    if ([int]::TryParse($rawPid, [ref]$pidValue) -and (Get-Process -Id $pidValue -ErrorAction SilentlyContinue)) {
        Stop-ProcessTree -Id $pidValue
        Write-Ok "stopped $name (PID $pidValue)"
        $stopped++
    } else {
        Write-Step "$name was not running"
    }
    Remove-Item -LiteralPath $file.FullName -Force
}

Write-Host ''
Write-Ok "done - $stopped/$($pidFiles.Count) service(s) stopped"
