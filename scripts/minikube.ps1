<#
.SYNOPSIS
    Arène — Minikube launcher (Windows).

.DESCRIPTION
    Usage:
      .\scripts\minikube.ps1 start [dev|test|prod] [-Build] [-Recreate]
      .\scripts\minikube.ps1 stop [-Delete]

    Modes:
      dev   minimal slice (Keycloak, RabbitMQ, Eureka x2, MS3, MS5, MCP, Gateway, Frontend)
      test  full stack, single replica per deployment (Eureka x2)
      prod  full stack, 2 replicas per app/infra deployment; Eureka x2 (eureka1 + eureka2)
#>
param(
    [Parameter(Position=0)]
    [ValidateSet('start','up','stop','down','status')]
    [string]$Action = 'start',
    [Parameter(Position=1)]
    [ValidateSet('dev','test','prod')]
    [string]$Mode = 'test',
    [switch]$Build,
    [switch]$Recreate,
    [switch]$Delete,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = $PSScriptRoot
$RepoRoot = Split-Path -Parent $ScriptRoot
Set-Location $RepoRoot
$Namespace = 'arene'

if ($Help) { Get-Help $PSCommandPath -Detailed; exit 0 }


function Get-DotEnvValue([string]$Key) {
    $existing = [Environment]::GetEnvironmentVariable($Key)
    if ($existing) { return $existing }
    $envFile = Join-Path $RepoRoot '.env'
    if (Test-Path $envFile) {
        foreach ($line in Get-Content $envFile) {
            if ($line -match "^\s*$([regex]::Escape($Key))\s*=\s*(.*)$") { return $Matches[1].Trim() }
        }
    }
    return $null
}

function Configure-KeycloakIdps {
    $github = Get-DotEnvValue 'GITHUB_CLIENT_SECRET'
    $google = Get-DotEnvValue 'GOOGLE_CLIENT_SECRET'
    if (-not $github) { $github = '7107aebdcbe8c7614b244676fb0b293e0c3738f2' }
    if (-not $google) { $google = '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' }
    if (-not $github -and -not $google) { return }
    $adminPassword = Get-DotEnvValue 'KEYCLOAK_ADMIN_PASSWORD'
    if (-not $adminPassword) { $adminPassword = 'admin' }
    try {
        $tokenBody = @{ grant_type='password'; client_id='admin-cli'; username='admin'; password=$adminPassword }
        $tokenRes = Invoke-RestMethod -Method Post -Uri 'http://localhost:8180/realms/master/protocol/openid-connect/token' -Body $tokenBody -TimeoutSec 10
        $headers = @{ Authorization = "Bearer $($tokenRes.access_token)"; 'Content-Type' = 'application/json' }
        foreach ($pair in @(@('github', $github), @('google', $google))) {
            $alias = $pair[0]; $secret = $pair[1]
            if (-not $secret -or $secret -eq 'CHANGE_ME') { continue }
            $uri = "http://localhost:8180/admin/realms/arene/identity-provider/instances/$alias"
            $provider = Invoke-RestMethod -Method Get -Uri $uri -Headers $headers -TimeoutSec 10
            if (-not $provider.config) { $provider | Add-Member -NotePropertyName config -NotePropertyValue @{} }
            $provider.config.clientSecret = $secret
            $json = $provider | ConvertTo-Json -Depth 10
            Invoke-RestMethod -Method Put -Uri $uri -Headers $headers -Body $json -TimeoutSec 10 | Out-Null
            Write-Host "  Keycloak IdP configured: $alias"
        }
    } catch {
        Write-Warning "Could not configure Keycloak OAuth IdPs: $($_.Exception.Message)"
    }
}

function Need-Command([string]$Name) {
    if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
        throw "ERROR: '$Name' not found."
    }
}

function Start-Cluster([int]$Memory, [int]$Cpus) {
    $driver = if ($env:MINIKUBE_DRIVER) { $env:MINIKUBE_DRIVER } else { 'docker' }
    Write-Host "==> Starting Minikube (driver=$driver, memory=${Memory}MB, cpus=$Cpus)"
    & minikube start --driver=$driver --memory=$Memory --cpus=$Cpus --wait=all --wait-timeout=300s
    if ($LASTEXITCODE -ne 0) { throw "minikube start failed ($LASTEXITCODE)" }
    & minikube update-context *> $null
    & kubectl config use-context minikube *> $null
}

function Wait-Api {
    for ($i = 1; $i -le 60; $i++) {
        & kubectl get nodes --request-timeout=5s *> $null
        if ($LASTEXITCODE -eq 0) { return $true }
        Start-Sleep -Seconds 2
    }
    return $false
}

function Ensure-Image([string]$Image, [string]$Context, [string]$Dockerfile) {
    if (-not $Build) {
        $existing = & minikube image ls 2>$null
        if ($existing -match [regex]::Escape($Image)) {
            Write-Host "  image already in minikube: $Image"
            return
        }
        & docker image inspect $Image *> $null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "  loading existing host image into minikube: $Image"
            & minikube image load $Image
            if ($LASTEXITCODE -ne 0) { throw "minikube image load failed for $Image" }
            return
        }
    }
    Write-Host "  building $Image from $Context"
    & docker build -t $Image -f $Dockerfile $Context
    if ($LASTEXITCODE -ne 0) { throw "docker build failed for $Image" }
    & minikube image load $Image
    if ($LASTEXITCODE -ne 0) { throw "minikube image load failed for $Image" }
}


function Ensure-BaseImage([string]$Image) {
    $existing = & minikube image ls 2>$null
    if ($existing -match [regex]::Escape($Image)) {
        Write-Host "  image already in minikube: $Image"
        return
    }
    & docker image inspect $Image *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  pulling $Image on host"
        & docker pull $Image
        if ($LASTEXITCODE -ne 0) { throw "docker pull failed for $Image" }
    }
    Write-Host "  loading base image into minikube: $Image"
    & minikube image load $Image
    if ($LASTEXITCODE -ne 0) { throw "minikube image load failed for $Image" }
}

function Start-PortForward([string]$Name, [string]$Mapping) {
    $runDir = Join-Path $RepoRoot 'run'
    New-Item -ItemType Directory -Force -Path $runDir | Out-Null
    $proc = Start-Process -FilePath kubectl -ArgumentList @('-n', $Namespace, 'port-forward', "svc/$Name", $Mapping) -WindowStyle Hidden -PassThru
    Set-Content -Path (Join-Path $runDir "minikube-pf-$Name.pid") -Value $proc.Id
}

function Stop-PortForwards {
    $runDir = Join-Path $RepoRoot 'run'
    if (Test-Path $runDir) {
        Get-ChildItem -Path $runDir -Filter 'minikube-pf-*.pid' -ErrorAction SilentlyContinue | ForEach-Object {
            try {
                $pidValue = [int](Get-Content $_.FullName)
                Stop-Process -Id $pidValue -Force -ErrorAction SilentlyContinue
            } catch {}
            Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
        }
    }
}

switch ($Action) {
    { $_ -in @('start','up') } {
        Need-Command docker; Need-Command minikube; Need-Command kubectl
        & docker info *> $null
        if ($LASTEXITCODE -ne 0) { throw 'ERROR: Docker daemon is not reachable.' }

        $memory = if ($env:MINIKUBE_MEMORY) { [int]$env:MINIKUBE_MEMORY } elseif ($Mode -eq 'prod') { 6144 } elseif ($Mode -eq 'dev') { 3072 } else { 4096 }
        $cpus = if ($env:MINIKUBE_CPUS) { [int]$env:MINIKUBE_CPUS } elseif ($Mode -eq 'prod') { 6 } elseif ($Mode -eq 'dev') { 2 } else { 4 }

        if ($Recreate) {
            Write-Host '==> Recreating Minikube profile'
            & minikube delete *> $null
        }
        $ok = $false
        try {
            Start-Cluster $memory $cpus
            $ok = Wait-Api
        } catch { $ok = $false }
        if (-not $ok) {
            Write-Host 'WARNING: Minikube API is not healthy; recreating the cluster once...'
            & minikube delete *> $null
            Start-Cluster $memory $cpus
            if (-not (Wait-Api)) { throw 'ERROR: Minikube cluster is still not reachable.' }
        }

        $images = @(
            @{ Image='arene-eureka-server:1.0'; Context='Backend/eureka-server'; Dockerfile='Backend/eureka-server/Dockerfile' }
        )
        if ($Mode -eq 'dev') {
            $images += @(
                @{ Image='arene-ms3-soumissions:1.0'; Context='Backend/soumission'; Dockerfile='Backend/soumission/Dockerfile' },
                @{ Image='arene-ms5-verification:1.0'; Context='Backend/ms5-verification'; Dockerfile='Backend/ms5-verification/Dockerfile' },
                @{ Image='arene-ms8-mcp-server:1.0'; Context='Backend/ms8-mcp-server'; Dockerfile='Backend/ms8-mcp-server/Dockerfile' },
                @{ Image='arene-api-gateway:1.0'; Context='Backend/api-gateway'; Dockerfile='Backend/api-gateway/Dockerfile' },
                @{ Image='arene-frontend:2.0'; Context='Frontend'; Dockerfile='Frontend/Dockerfile' }
            )
        } else {
            $images += @(
                @{ Image='arene-ms1-challenges:1.0'; Context='Backend/ms1-challenges'; Dockerfile='Backend/ms1-challenges/Dockerfile' },
                @{ Image='arene-ms2-participants:1.0'; Context='Backend/ms2-participants'; Dockerfile='Backend/ms2-participants/Dockerfile' },
                @{ Image='arene-ms3-soumissions:1.0'; Context='Backend/soumission'; Dockerfile='Backend/soumission/Dockerfile' },
                @{ Image='arene-ms4-evaluation:1.0'; Context='Backend/ms4-evaluation'; Dockerfile='Backend/ms4-evaluation/Dockerfile' },
                @{ Image='arene-ms5-verification:1.0'; Context='Backend/ms5-verification'; Dockerfile='Backend/ms5-verification/Dockerfile' },
                @{ Image='arene-ms6-reputation:1.0'; Context='Backend/ms6-reputation'; Dockerfile='Backend/ms6-reputation/Dockerfile' },
                @{ Image='arene-ms8-mcp-server:1.0'; Context='Backend/ms8-mcp-server'; Dockerfile='Backend/ms8-mcp-server/Dockerfile' },
                @{ Image='arene-api-gateway:1.0'; Context='Backend/api-gateway'; Dockerfile='Backend/api-gateway/Dockerfile' },
                @{ Image='arene-frontend:2.0'; Context='Frontend'; Dockerfile='Frontend/Dockerfile' }
            )
        }

        Write-Host '==> Loading base infrastructure images into Minikube'
        foreach ($baseImage in @('postgres:16-alpine','quay.io/keycloak/keycloak:26.8.3','rabbitmq:3.13-management-alpine','mysql:8.4','pgvector/pgvector:pg16')) {
            Ensure-BaseImage $baseImage
        }

        Write-Host '==> Ensuring local application images are available in Minikube'
        foreach ($item in $images) {
            Ensure-Image $item.Image $item.Context $item.Dockerfile
        }

        Write-Host "==> Applying k8s overlay: k8s/overlays/$Mode"
        & kubectl delete namespace $Namespace --ignore-not-found --wait=true --timeout=120s *> $null
        & kubectl apply -k "k8s/overlays/$Mode"
        if ($LASTEXITCODE -ne 0) { throw "kubectl apply failed ($LASTEXITCODE)" }

        Write-Host '==> Waiting for deployments to become available...'
        & kubectl -n $Namespace wait --for=condition=available deployment --all --timeout=600s
        if ($LASTEXITCODE -ne 0) {
            & kubectl -n $Namespace get pods -o wide
            throw 'Some deployments are not ready.'
        }

        Write-Host '==> Starting port-forwards'
        Stop-PortForwards
        Start-PortForward frontend '14200:80'
        Start-PortForward api-gateway '18080:8080'
        Start-PortForward keycloak '8180:8080'
        Start-PortForward eureka1 '18761:8761'
        Start-PortForward eureka2 '18762:8762'

        Write-Host '==> Waiting for Keycloak realm arene through port-forward...'
        $ready = $false
        for ($i = 1; $i -le 60; $i++) {
            try {
                $code = (Invoke-WebRequest -Uri 'http://localhost:8180/realms/arene/.well-known/openid-configuration' -UseBasicParsing -TimeoutSec 2).StatusCode
                if ($code -eq 200) { $ready = $true; break }
            } catch {}
            Start-Sleep -Seconds 2
        }
        if (-not $ready) { Write-Warning 'Keycloak realm not ready yet; check kubectl -n arene logs deploy/keycloak.' } else { Configure-KeycloakIdps }

        Write-Host ''
        Write-Host "Mode '$Mode' is ready on Minikube."
        Write-Host 'Frontend: http://localhost:14200'
        Write-Host 'Gateway:  http://localhost:18080'
        Write-Host 'Keycloak: http://localhost:8180 (admin/admin)'
        Write-Host 'Eureka:   http://localhost:18761 and http://localhost:18762'
        Write-Host 'Stop:     .\scripts\minikube.ps1 stop [-Delete]'
    }
    { $_ -in @('stop','down') } {
        Write-Host '==> Stopping Arène port-forwards'
        Stop-PortForwards
        if (Get-Command kubectl -ErrorAction SilentlyContinue) {
            & kubectl delete namespace $Namespace --ignore-not-found --wait=true --timeout=120s *> $null
        }
        if ($Delete) {
            Need-Command minikube
            Write-Host '==> Deleting Minikube cluster'
            & minikube delete
        } else {
            Write-Host "Cluster kept. Use '.\scripts\minikube.ps1 stop -Delete' to remove it."
        }
    }
    'status' {
        Need-Command kubectl
        & kubectl -n $Namespace get pods,svc
    }
}
