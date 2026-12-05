<#
.SYNOPSIS
    Stops every service started by scripts\start-all.ps1.
#>
$ErrorActionPreference = 'Continue'
$RunDir = Join-Path $PSScriptRoot 'run'
$UseColor = -not $env:NO_COLOR

function Write-Colored {
    param([string]$Message, [string]$Color = '')
    if ($UseColor -and $Color) { Write-Host $Message -ForegroundColor $Color } else { Write-Host $Message }
}

function Write-Section {
    param([string]$Message)
    Write-Host ''
    Write-Colored "==> $Message" 'Cyan'
}
function Write-Step {
    param([string]$Message)
    Write-Host "  . $Message"
}
function Write-Ok {
    param([string]$Message)
    Write-Colored "  [ok] $Message" 'Green'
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
    $rawPid = [string](Get-Content -LiteralPath $file.FullName -Raw -ErrorAction SilentlyContinue)
    $proc = $null
    if ([int]::TryParse($rawPid.Trim(), [ref]$pidValue) -and $pidValue -gt 0) {
        $proc = Get-Process -Id $pidValue -ErrorAction SilentlyContinue
    }
    # Guard against PID reuse: a stale PID file must not kill an unrelated process.
    if ($proc -and $proc.ProcessName -notin @('cmd', 'java', 'javaw')) {
        Write-Step "$name has a stale PID file (PID $pidValue is now '$($proc.ProcessName)'); not touching it"
        $proc = $null
    }
    if ($proc) {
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