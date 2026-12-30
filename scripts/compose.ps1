<#
.SYNOPSIS
    Arène — Docker Compose launcher (Windows).

.DESCRIPTION
    Usage:
      .\scripts\compose.ps1 start [dev|test|prod] [-Build]
      .\scripts\compose.ps1 stop [-Volumes]

    Modes:
      dev   minimal slice (Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MCP, Gateway, Frontend)
      test  full stack, single replica per service (Eureka x2)
      prod  full stack, 2 containers per app image (MS1-MS6, MS8, Gateway, Frontend, Keycloak), Eureka x2
#>
param(
    [Parameter(Position=0)]
    [ValidateSet('start','up','stop','down','status')]
    [string]$Action = 'start',
    [Parameter(Position=1)]
    [ValidateSet('dev','test','prod')]
    [string]$Mode = 'test',
    [switch]$Build,
    [switch]$Volumes,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = $PSScriptRoot
$RepoRoot = Split-Path -Parent $ScriptRoot
Set-Location $RepoRoot

if ($Help) {
    Get-Help $PSCommandPath -Detailed
    exit 0
}

function Need-Command([string]$Name) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "ERROR: '$Name' not found."
    }
}

function Wait-Keycloak {
    Write-Host '==> Waiting for Keycloak realm arene...'
    for ($i = 1; $i -le 90; $i++) {
        try {
            $code = (Invoke-WebRequest -Uri 'http://localhost:8180/realms/arene/.well-known/openid-configuration' -UseBasicParsing -TimeoutSec 2).StatusCode
        } catch { $code = 0 }
        if ($code -eq 200) {
            Write-Host '  Keycloak ready: http://localhost:8180'
            return
        }
        Start-Sleep -Seconds 2
    }
    Write-Warning "Keycloak did not become ready in time (last HTTP $code)."
}

Need-Command docker
& docker compose version *> $null
if ($LASTEXITCODE -ne 0) { throw 'ERROR: docker compose v2 is required.' }

switch ($Action) {
    { $_ -in @('start','up') } {
        & docker info *> $null
        if ($LASTEXITCODE -ne 0) { throw 'ERROR: Docker daemon is not reachable.' }
        if ($Build) {
            Write-Host '==> Building images once (all app containers reuse these images)...'
            & docker compose --profile prod build
            if ($LASTEXITCODE -ne 0) { throw "docker compose build failed ($LASTEXITCODE)" }
        }
        switch ($Mode) {
            'dev' {
                Write-Host '==> Starting dev mode (minimal slice, single replicas)'
                & docker compose up -d keycloak-db keycloak rabbitmq ms3-db ms5-db eureka1 eureka2
                if ($LASTEXITCODE -ne 0) { throw "docker compose up infra failed ($LASTEXITCODE)" }
                Wait-Keycloak
                & docker compose up -d --no-deps ms3-soumissions-1 ms5-verification-1 ms8-mcp-server api-gateway frontend
                if ($LASTEXITCODE -ne 0) { throw "docker compose up apps failed ($LASTEXITCODE)" }
            }
            'test' {
                Write-Host '==> Starting test mode (full stack, single replica per service)'
                & docker compose up -d
                if ($LASTEXITCODE -ne 0) { throw "docker compose up failed ($LASTEXITCODE)" }
                Wait-Keycloak
            }
            'prod' {
                Write-Host '==> Starting prod mode (Eureka x2 + 2 containers per app image)'
                & docker compose --profile prod up -d
                if ($LASTEXITCODE -ne 0) { throw "docker compose up failed ($LASTEXITCODE)" }
                Wait-Keycloak
            }
        }
        Write-Host '==> Containers:'
        & docker compose --profile prod ps
        Write-Host ''
        Write-Host 'Frontend: http://localhost:14200 / 14201 (prod)'
        Write-Host 'Gateway:  http://localhost:18080 / 18081 (prod)'
        Write-Host 'Eureka:   http://localhost:18761 and http://localhost:18762'
        Write-Host 'Keycloak: http://localhost:8180'
        Write-Host 'Stop:     .\scripts\compose.ps1 stop'
    }
    { $_ -in @('stop','down') } {
        if ($Volumes) {
            Write-Host '==> Stopping Arène and removing volumes (destructive)...'
            & docker compose --profile prod down --remove-orphans -v
        } else {
            Write-Host '==> Stopping Arène (containers/network removed, volumes kept)...'
            & docker compose --profile prod down --remove-orphans
        }
        if ($LASTEXITCODE -ne 0) { throw "docker compose down failed ($LASTEXITCODE)" }
    }
    'status' {
        & docker compose --profile prod ps
    }
}
