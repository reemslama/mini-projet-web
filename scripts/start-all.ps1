<#
.SYNOPSIS
    Starts the Arène Spring Boot backend with selectable mode, services and replicas.

.DESCRIPTION
    Components and primary ports (replica ports in parentheses):
      eureka   discovery server      8761 (8762)
      gateway  API Gateway           8080, or GATEWAY_PORT (fallback 8088/8888/18080)
      ms1      Challenges            8081 (8091)
      ms2      Participants          8082 (8092)
      ms3      Soumissions           8083 (8093)
      ms4      Evaluation            8084 (8087)
      ms5      Verification          8085 (8095)
      ms6      Reputation            8086 (8096)

    Modes: -Mode Full (default, all components with replicas via Maven),
    -Mode Dev (alias for Full), -Mode Demo (low RAM: one instance per selected
    service, built jars via java -jar, capped heap, quiet logs).
    -Replicas / -NoReplicas override the mode default.
    -Services is an explicit comma-separated allowlist; eureka and gateway are
    NOT added implicitly. Aliases: api-gateway, challenges, participants,
    soumission/submission(s), evaluation, verification, reputation (case-insensitive).
    MySQL is started via Docker only when MS2 or MS4 is selected, unless -SkipDb.

.PARAMETER Mode
    Full (default), Dev (alias of Full) or Demo.

.PARAMETER Replicas
    Force replica instances ON, even in Demo mode.

.PARAMETER NoReplicas
    Force replica instances OFF, even in Full/Dev mode.

.PARAMETER Services
    Comma-separated list of services to start: eureka, gateway, ms1..ms6 or aliases.

.PARAMETER SkipDb
    Skip the MySQL check/startup.

.PARAMETER WaitTimeout
    Seconds to wait per service port (default: 300).

.PARAMETER Help
    Print full usage and exit. `Get-Help scripts\start-all.ps1 -Detailed` also works.

.EXAMPLE
    scripts\start-all.ps1
    Full stack with replicas, exactly as before.

.EXAMPLE
    scripts\start-all.ps1 -Mode Demo
    Low-RAM demo (~1.9 GB): one Eureka, one gateway, one instance per service.

.EXAMPLE
    scripts\start-all.ps1 -Mode Demo -Services eureka,gateway,ms3
    Start only Eureka, the gateway and MS3 in low-RAM mode.

.EXAMPLE
    scripts\start-all.ps1 -Mode Demo -Replicas -Services ms1,ms2
    Low-RAM mode with replicas for the selected services.

.EXAMPLE
    scripts\start-all.ps1 -Mode Dev -NoReplicas -Services eureka,gateway,ms5
    Full/Maven mode without replicas, limited to three components.

.NOTES
    Environment: GATEWAY_PORT (default 8080, falls back to 8088/8888/18080),
    WAIT_TIMEOUT (default 300), DEMO_HEAP (default 256m), NO_COLOR.
    Logs: scripts\logs\<service>.log   PIDs: scripts\run\<service>.pid
    Stop everything with: scripts\stop-all.ps1
    After a subset start, gateway routes may return 503 for 1-2 minutes while
    Eureka's client registry refreshes, then return 200.
#>
param(
    [ValidateSet('Full', 'Dev', 'Demo')]
    [string]$Mode = 'Full',
    [switch]$Replicas,
    [switch]$NoReplicas,
    [string[]]$Services,
    [switch]$SkipDb,
    [int]$WaitTimeout = 300,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
if (-not $PSBoundParameters.ContainsKey('WaitTimeout') -and $env:WAIT_TIMEOUT) {
    $envTimeout = 0
    if ([int]::TryParse($env:WAIT_TIMEOUT, [ref]$envTimeout) -and $envTimeout -gt 0) { $WaitTimeout = $envTimeout }
}
$UseColor = -not $env:NO_COLOR
function Write-Colored {
    param([string]$Message, [string]$Color = '')
    if ($UseColor -and $Color) { Write-Host $Message -ForegroundColor $Color } else { Write-Host $Message }
}
$ScriptRoot = $PSScriptRoot
$Root = Split-Path -Parent $ScriptRoot
$GatewayPortExplicit = [bool]$env:GATEWAY_PORT
$GatewayPort = 8080
if ($GatewayPortExplicit) { $GatewayPort = [int]$env:GATEWAY_PORT }
$script:LastStartSkipped = $false
$LogDir = Join-Path $ScriptRoot 'logs'
$RunDir = Join-Path $ScriptRoot 'run'
New-Item -ItemType Directory -Force -Path $LogDir, $RunDir | Out-Null

$DemoHeap = if ($env:DEMO_HEAP) { $env:DEMO_HEAP } else { '256m' }
$DemoJvmArgs = @('-Xms32m', "-Xmx$DemoHeap", '-XX:+UseSerialGC', '-XX:ActiveProcessorCount=2', '-XX:TieredStopAtLevel=1', '-XX:-UsePerfData')
$DemoSpringArgs = @(
    '--eureka.client.service-url.defaultZone=http://localhost:8761/eureka/'
    '--logging.level.root=WARN'
    '--logging.level.org.springframework.cloud.gateway=WARN'
    '--logging.level.org.springframework.cloud.loadbalancer=WARN'
    '--logging.level.reactor.netty.http.client=WARN'
    '--logging.level.tn.arene.gateway=WARN'
    '--logging.level.tn.arene.loadbalancer=WARN'
)

function Show-Usage {
    Write-Host @'
Usage: scripts\start-all.ps1 [-Mode Full|Dev|Demo] [-Replicas] [-NoReplicas]
                             [-Services LIST] [-SkipDb] [-WaitTimeout SECONDS]

Starts the Arène Spring Boot backend: Eureka, API Gateway and MS1-MS6.
With no arguments it starts the full stack with replicas (original behaviour).

MODES (mutually exclusive):
  -Mode Full     All components, replicas ON, Maven spring-boot:run (default).
  -Mode Dev      Alias for Full.
  -Mode Demo     Low-RAM demo: one Eureka, one gateway, one instance per
                 selected service. Built jars via java -jar (no Maven JVM per
                 service), capped heap, SerialGC, quiet logs. Replicas OFF
                 unless -Replicas is also given.

OPTIONS (combinable with any mode):
  -Replicas        Force replicas ON (overrides the mode default).
  -NoReplicas      Force replicas OFF (overrides the mode default).
  -Services LIST   Comma-separated allowlist of components to start.
                   Selection is EXPLICIT: eureka/gateway are not added
                   implicitly. Aliases are accepted.
  -SkipDb          Skip the MySQL check/startup (needed only by MS2 and MS4).
  -WaitTimeout N   Seconds to wait per service port (default: 300).
  -Help            Show this help and exit. Get-Help -Detailed also works.

SERVICES (case-insensitive, whitespace trimmed):
  eureka           Discovery server          8761   replica 8762
  gateway          API Gateway                8080*  (see GATEWAY_PORT)
  ms1, challenges  Challenges                 8081   replica 8091
  ms2, participants Participants              8082   replica 8092
  ms3, soumission,
    submission(s)  Soumissions                8083   replica 8093
  ms4, evaluation  Evaluation                8084   replica 8087
  ms5, verification Verification             8085   replica 8095
  ms6, reputation  Reputation                8086   replica 8096
  gateway is also accepted as `api-gateway`.

EXAMPLES:
  scripts\start-all.ps1
  scripts\start-all.ps1 -Mode Demo
  $env:DEMO_HEAP='192m'; scripts\start-all.ps1 -Mode Demo
  scripts\start-all.ps1 -Mode Demo -Services eureka,gateway,ms3
  scripts\start-all.ps1 -Mode Demo -Replicas -Services ms1,ms2
  scripts\start-all.ps1 -Mode Dev -NoReplicas -Services eureka,gateway,ms5

ENVIRONMENT:
  GATEWAY_PORT   Gateway HTTP port (default: 8080). If occupied, falls back to
                 8088, 8888 or 18080; an explicit value wins.
  WAIT_TIMEOUT   Seconds to wait per service port (default: 300).
  DEMO_HEAP      Per-JVM max heap in demo mode (default: 256m).
  NO_COLOR       Disable coloured output.

NOTES:
  - MS2/MS4 need MySQL (user root, empty password); started via Docker if
    missing. The check is skipped when neither is selected, or with -SkipDb.
  - Eureka requires the `eureka1` host alias; the script adds it when possible.
  - Logs: scripts\logs\<service>.log   PIDs: scripts\run\<service>.pid
  - Stop all running services with: scripts\stop-all.ps1
'@
}
function Fail-Config {
    param([string]$Message)
    Write-Colored "ERROR: $Message" 'Red'
    Show-Usage
    exit 1
}

if ($Help) {
    Show-Usage
    exit 0
}

if ($Replicas -and $NoReplicas) {
    Fail-Config 'conflicting replica switches: -Replicas and -NoReplicas'
}
$ReplicasEnabled = if ($Replicas) { $true } elseif ($NoReplicas) { $false } else { $Mode -ne 'Demo' }
if ($Mode -eq 'Demo' -and -not $env:MAVEN_OPTS) {
    $env:MAVEN_OPTS = '-Xms64m -Xmx256m'
}

$script:AllServices = @('eureka', 'gateway', 'ms1', 'ms2', 'ms3', 'ms4', 'ms5', 'ms6')
$script:ServiceAliases = @{
    'eureka' = 'eureka'
    'gateway' = 'gateway'
    'api-gateway' = 'gateway'
    'ms1' = 'ms1'
    'challenges' = 'ms1'
    'ms2' = 'ms2'
    'participants' = 'ms2'
    'ms3' = 'ms3'
    'submission' = 'ms3'
    'submissions' = 'ms3'
    'soumission' = 'ms3'
    'ms4' = 'ms4'
    'evaluation' = 'ms4'
    'ms5' = 'ms5'
    'verification' = 'ms5'
    'ms6' = 'ms6'
    'reputation' = 'ms6'
}
$script:ValidServicesText = 'eureka, gateway, ms1, ms2, ms3, ms4, ms5, ms6 (aliases: api-gateway, challenges, participants, submissions, soumission, evaluation, verification, reputation)'
$SelectedServices = @{}
if ($PSBoundParameters.ContainsKey('Services')) {
    $names = @($Services | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ -ne '' })
    if ($names.Count -eq 0) { Fail-Config "-Services requires at least one service name (valid: $script:ValidServicesText)" }
    foreach ($name in $names) {
        if (-not $script:ServiceAliases.ContainsKey($name)) {
            Fail-Config "unknown service '$name' in -Services (valid: $script:ValidServicesText)"
        }
        $SelectedServices[$script:ServiceAliases[$name]] = $true
    }
} else {
    foreach ($key in $script:AllServices) { $SelectedServices[$key] = $true }
}

function Test-ServiceSelected {
    param([string]$Key)
    return $SelectedServices.ContainsKey($Key)
}

function Get-ServiceKey {
    param([string]$Name)
    if ($Name -like 'eureka-*') { return 'eureka' }
    if ($Name -eq 'api-gateway') { return 'gateway' }
    if ($Name -like 'ms1-*') { return 'ms1' }
    if ($Name -like 'ms2-*') { return 'ms2' }
    if ($Name -like 'ms3-*' -or $Name -like 'soumission*') { return 'ms3' }
    if ($Name -like 'ms4-*') { return 'ms4' }
    if ($Name -like 'ms5-*') { return 'ms5' }
    if ($Name -like 'ms6-*') { return 'ms6' }
    return ''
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
function Write-WarnMsg {
    param([string]$Message)
    Write-Colored "  ! $Message" 'Yellow'
}
function Write-Row {
    param([string]$Name, [string]$Port, [string]$Url)
    Write-Host ("  {0,-21} {1,-6} {2}" -f $Name, $Port, $Url)
}
function Write-FallbackRow {
    param([string]$Name, [string]$Port, [string]$Url)
    if ($ReplicasEnabled) {
        Write-Row -Name $Name -Port $Port -Url $Url
        return
    }
    $reason = if ($Mode -eq 'Demo') { 'demo mode' } else { 'replicas disabled' }
    Write-Row -Name $Name -Port $Port -Url "not started ($reason)"
}
function Write-Detail {
    param([string]$Label, [string]$Value)
    Write-Host ("  {0,-13} {1}" -f $Label, $Value)
}

function Test-PortOpen {
    param([int]$Port)
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $result = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
        if (-not $result.AsyncWaitHandle.WaitOne(300, $false)) { return $false }
        $client.EndConnect($result)
        return $true
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Get-PidFromFile {
    param([string]$Path)
    $value = 0
    if (Test-Path -LiteralPath $Path) {
        $raw = [string](Get-Content -LiteralPath $Path -Raw -ErrorAction SilentlyContinue)
        [void][int]::TryParse($raw.Trim(), [ref]$value)
    }
    return $value
}

function Wait-Port {
    param(
        [string]$Label,
        [int]$Port,
        [int]$TimeoutSec,
        [int]$ProcessId = 0,
        [string]$LogName = ''
    )
    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while ((Get-Date) -lt $deadline) {
        if (Test-PortOpen -Port $Port) {
            Write-Ok "$Label is listening on http://localhost:$Port"
            return $true
        }
        if ($ProcessId -gt 0 -and -not (Get-Process -Id $ProcessId -ErrorAction SilentlyContinue)) {
            Write-WarnMsg "$Label exited before opening port $Port (see $LogDir\$LogName.log)"
            return $false
        }
        Start-Sleep -Seconds 2
    }
    Write-WarnMsg "$Label did not open port $Port within ${TimeoutSec}s (see $LogDir\$LogName.log)"
    return $false
}

function Wait-Service {
    param([string]$Name, [string]$Label, [int]$Port)
    if (-not (Test-ServiceSelected -Key (Get-ServiceKey -Name $Name))) { return $true }
    $pidValue = Get-PidFromFile -Path (Join-Path $RunDir "$Name.pid")
    return (Wait-Port -Label $Label -Port $Port -TimeoutSec $WaitTimeout -ProcessId $pidValue -LogName $Name)
}

function Resolve-GatewayPort {
    if ($GatewayPortExplicit -or -not (Test-PortOpen -Port $GatewayPort)) { return }

    foreach ($candidate in @(8088, 8888, 18080)) {
        if (-not (Test-PortOpen -Port $candidate)) {
            Write-WarnMsg ("port {0} is already in use; using {1} for the API Gateway" -f $GatewayPort, $candidate)
            $script:GatewayPort = $candidate
            $env:GATEWAY_PORT = [string]$candidate
            return
        }
    }
    Write-WarnMsg "ports $GatewayPort, 8088, 8888 and 18080 are all in use; set GATEWAY_PORT explicitly"
}

function Test-HostAlias {
    param([string]$HostsPath, [string]$Alias)
    # Ignore commented-out lines such as "# 127.0.0.1 eureka1".
    $pattern = '^\s*[^#\s]\S*\s+(\S+\s+)*' + [regex]::Escape($Alias) + '(\s|$|#)'
    return [bool](Select-String -LiteralPath $HostsPath -Pattern $pattern -Quiet -ErrorAction SilentlyContinue)
}

function Ensure-HostAliases {
    $hostsPath = Join-Path $env:SystemRoot 'System32\drivers\etc\hosts'
    $missing = @()
    foreach ($alias in @('eureka1')) {
        if (-not (Test-HostAlias -HostsPath $hostsPath -Alias $alias)) {
            $missing += $alias
        }
    }
    if ($missing.Count -eq 0) {
        Write-Step 'host alias eureka1 is already configured'
        return $true
    }

    $entries = @($missing | ForEach-Object { "127.0.0.1 $_" })
    Write-Step "adding $($missing -join '/') to the hosts file"
    try {
        Add-Content -LiteralPath $hostsPath -Value (@('') + $entries) -ErrorAction Stop
    } catch {
        $tmpFile = Join-Path $env:TEMP "arene-hosts-$PID.txt"
        Set-Content -LiteralPath $tmpFile -Value (@('') + $entries)
        $elevatedArgs = '/c type "{0}" >> "{1}"' -f $tmpFile, $hostsPath
        try {
            $process = Start-Process -FilePath "$env:SystemRoot\System32\cmd.exe" -ArgumentList $elevatedArgs -Verb RunAs -Wait -PassThru
            if ($process.ExitCode -ne 0) { throw 'elevated hosts update failed' }
        } catch {
            Write-WarnMsg "could not update $hostsPath automatically; add these lines as Administrator:"
            foreach ($entry in $entries) { Write-Host "    $entry" }
            return $false
        } finally {
            Remove-Item -LiteralPath $tmpFile -ErrorAction SilentlyContinue
        }
    }

    foreach ($alias in $missing) {
        if (-not (Test-HostAlias -HostsPath $hostsPath -Alias $alias)) {
            Write-WarnMsg "host alias $alias is still missing from $hostsPath"
            return $false
        }
    }
    if (Get-Command Clear-DnsClientCache -ErrorAction SilentlyContinue) {
        Clear-DnsClientCache
    }
    Write-Step 'host aliases configured'
    return $true
}

function Ensure-Mysql {
    $ErrorActionPreference = 'Continue'   # docker writes progress to stderr
    if (Test-PortOpen -Port 3306) {
        Write-Step 'MySQL is already listening on port 3306'
        return $true
    }
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-WarnMsg 'MySQL is not running on port 3306 and Docker is unavailable.'
        Write-WarnMsg 'MS2 and MS4 need MySQL (root, empty password; databases are created automatically).'
        return $false
    }

    & docker info *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-WarnMsg 'Docker is installed but its daemon is not available.'
        return $false
    }

    $containers = @(& docker ps -a --format '{{.Names}}')
    if ($containers -contains 'arene-mysql') {
        Write-Step 'starting existing arene-mysql container'
        & docker start arene-mysql *> $null
    } else {
        Write-Step "starting MySQL 8 container 'arene-mysql'"
        & docker run -d --name arene-mysql -e MYSQL_ALLOW_EMPTY_PASSWORD=yes -e MYSQL_DATABASE=forge_evaluation -p 3306:3306 mysql:8 *> $null
    }
    if ($LASTEXITCODE -ne 0) {
        Write-WarnMsg 'could not start the MySQL container.'
        return $false
    }
    return (Wait-Port -Label 'MySQL' -Port 3306 -TimeoutSec 120)
}

# Hibernate cannot auto-detect the dialect on recent MariaDB releases.
function Get-DbDialectArg {
    $ErrorActionPreference = 'Continue'
    foreach ($client in @('mariadb', 'mysql')) {
        if (Get-Command $client -ErrorAction SilentlyContinue) {
            $version = (& $client -uroot -N -B -e 'SELECT VERSION()' 2>$null) -join ' '
            if ($version -match 'MariaDB') {
                return '--spring.jpa.database-platform=org.hibernate.dialect.MariaDBDialect'
            }
        }
    }
    return ''
}

function Get-MavenCmd {
    param([string]$Dir)
    $wrapper = Join-Path $Dir 'mvnw.cmd'
    if (Test-Path $wrapper) { return $wrapper }
    $maven = Get-Command mvn.cmd -ErrorAction SilentlyContinue
    if ($maven) { return $maven.Source }
    throw 'Maven was not found (no mvnw.cmd and no mvn.cmd on PATH).'
}

function Get-ServiceJar {
    param([string]$Dir)
    return Get-ChildItem -LiteralPath (Join-Path $Dir 'target') -Filter '*.jar' -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notlike '*original*' } |
        Select-Object -First 1
}

function Ensure-DemoJars {
    $ErrorActionPreference = 'Continue'   # Maven may write to stderr
    $modules = [ordered]@{
        eureka = 'eureka-server'
        gateway = 'api-gateway'
        ms1 = 'ms1-challenges'
        ms2 = 'ms2-participants'
        ms3 = 'soumission'
        ms4 = 'ms4-evaluation'
        ms5 = 'ms5-verification'
        ms6 = 'ms6-reputation'
    }
    foreach ($key in $modules.Keys) {
        if (-not (Test-ServiceSelected -Key $key)) { continue }
        $module = $modules[$key]
        $dir = Join-Path $Root "Backend\$module"
        if (Get-ServiceJar -Dir $dir) { continue }

        Write-Step "building $module jar for demo mode"
        $maven = Get-MavenCmd -Dir $dir
        $buildLog = Join-Path $LogDir "build-$module.log"
        $previousOpts = $env:MAVEN_OPTS
        $env:MAVEN_OPTS = '-Xmx512m'
        Push-Location -LiteralPath $dir
        try {
            & $maven -q -DskipTests package *> $buildLog
            if ($LASTEXITCODE -ne 0) { throw 'build failed' }
        } catch {
            Write-WarnMsg "$module build failed; see $buildLog"
            return $false
        } finally {
            Pop-Location
            $env:MAVEN_OPTS = $previousOpts
        }
    }
    return $true
}

function Start-ServiceProcess {
    param(
        [string]$Name,
        [string]$Dir,
        [int]$Port,
        [string]$RunArgs = ''
    )

    if (-not (Test-ServiceSelected -Key (Get-ServiceKey -Name $Name))) { return }
    $script:LastStartSkipped = $false
    $pidFile = Join-Path $RunDir "$Name.pid"
    $oldPid = Get-PidFromFile -Path $pidFile
    if ($oldPid -gt 0 -and (Get-Process -Id $oldPid -ErrorAction SilentlyContinue)) {
        Write-Step "$Name is already running (PID $oldPid)"
        return
    }
    if (Test-PortOpen -Port $Port) {
        Write-WarnMsg "port $Port is already in use; skipping $Name"
        $script:LastStartSkipped = $true
        return
    }

    if ($Mode -eq 'Demo') {
        # Demo mode runs the built jar directly: no extra Maven JVM per service.
        $jar = Get-ServiceJar -Dir $Dir
        if (-not $jar) {
            Write-WarnMsg "no jar found for $Name in $Dir\target (run without -Mode Demo once to build it)"
            return
        }
        $arguments = @() + $DemoJvmArgs + @('-jar', ('"{0}"' -f $jar.FullName))
        if ($RunArgs) { $arguments += @($RunArgs -split '\s+' | Where-Object { $_ }) }
        $arguments += $DemoSpringArgs
        $argumentLine = $arguments -join ' '
        $process = Start-Process -FilePath 'java' -ArgumentList $argumentLine -WorkingDirectory $Dir `
            -RedirectStandardOutput ( Join-Path $LogDir "$Name.log" ) `
            -RedirectStandardError  ( Join-Path $LogDir "$Name.err.log" ) `
            -WindowStyle Hidden -PassThru
        Set-Content -LiteralPath $pidFile -Value $process.Id
        Write-Ok "started $Name (PID $($process.Id), jar: $($jar.Name))"
        return
    }

    $maven = Get-MavenCmd -Dir $Dir
    $arguments = @('spring-boot:run')
    if ($RunArgs) {
        $arguments += ('-Dspring-boot.run.arguments="{0}"' -f $RunArgs)
    }
    # A batch file must be launched through cmd.exe when its output is redirected.
    $argumentLine = $arguments -join ' '
    $cmdArgs = '/d /c ""{0}" {1}"' -f $maven, $argumentLine
    $process = Start-Process -FilePath (Join-Path $env:SystemRoot 'System32\cmd.exe') -ArgumentList $cmdArgs -WorkingDirectory $Dir `
        -RedirectStandardOutput ( Join-Path $LogDir "$Name.log" ) `
        -RedirectStandardError  ( Join-Path $LogDir "$Name.err.log" ) `
        -WindowStyle Hidden -PassThru
    Set-Content -LiteralPath $pidFile -Value $process.Id
    Write-Ok "started $Name (PID $($process.Id))"
}

function Start-ServiceReplica {
    param([string]$Name, [string]$Dir, [int]$Port, [string]$RunArgs = '')
    if (-not $ReplicasEnabled) { return }
    Start-ServiceProcess -Name $Name -Dir $Dir -Port $Port -RunArgs $RunArgs
}

function Wait-ServiceReplica {
    param([string]$Name, [string]$Label, [int]$Port)
    if (-not $ReplicasEnabled) { return }
    [void](Wait-Service -Name $Name -Label $Label -Port $Port)
}

if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
    Write-Colored '  ! Java is not installed or not on PATH.' 'Red'
    exit 1
}

Write-Section 'Environment'
Write-Step "project root: $Root"
if ($Mode -eq 'Demo') {
    Write-Step "demo mode: heap $DemoHeap per JVM, replicas $(if ($ReplicasEnabled) { 'on' } else { 'off' })"
} elseif (-not $ReplicasEnabled) {
    Write-Step 'full mode: replicas disabled (-NoReplicas)'
}
if ($PSBoundParameters.ContainsKey('Services')) {
    $chosen = @($script:AllServices | Where-Object { $SelectedServices.ContainsKey($_) }) -join ', '
    Write-Step "selected services: $chosen"
}
if (Test-ServiceSelected -Key 'eureka') {
    if (-not (Ensure-HostAliases)) {
        Write-Colored '  ! Eureka needs the eureka1 host alias.' 'Red'
        exit 1
    }
} else {
    Write-Step 'host alias check skipped (Eureka not selected)'
}
$dbDialectArg = ''
$dbNeeded = (Test-ServiceSelected -Key 'ms2') -or (Test-ServiceSelected -Key 'ms4')
if ($SkipDb -or -not $dbNeeded) {
    if (-not $dbNeeded -and -not $SkipDb) {
        Write-Step 'MySQL check skipped (MS2/MS4 not selected)'
    }
} else {
    if (-not (Ensure-Mysql)) {
        Write-WarnMsg 'continuing without MySQL; MS4 will report itself DOWN until a database is available'
    } else {
        $dbDialectArg = Get-DbDialectArg
    }
}

if ($Mode -eq 'Demo' -and -not (Ensure-DemoJars)) {
    Write-Colored '  ! Demo mode needs built jars; fix the build or run without -Mode Demo.' 'Red'
    exit 1
}

if (Test-ServiceSelected -Key 'eureka') {
    Write-Section 'Discovery'
    # Discovery server first, so clients can register as soon as it is up.
    $eurekaArgs = ''
    if ($Mode -ne 'Demo') { $eurekaArgs = '--spring.profiles.active=peer1' }
    Start-ServiceProcess -Name 'eureka-1' -Dir (Join-Path $Root 'Backend\eureka-server') -Port 8761 -RunArgs $eurekaArgs
    [void](Wait-Service -Name 'eureka-1' -Label 'Eureka peer1' -Port 8761)
    Start-ServiceReplica -Name 'eureka-2' -Dir (Join-Path $Root 'Backend\eureka-server') -Port 8762 -RunArgs '--spring.profiles.active=peer2'
    Wait-ServiceReplica -Name 'eureka-2' -Label 'Eureka peer2' -Port 8762
}

$gatewaySkipped = $false
if (Test-ServiceSelected -Key 'gateway') {
    Write-Section 'API Gateway'
    Resolve-GatewayPort
    Start-ServiceProcess -Name 'api-gateway' -Dir (Join-Path $Root 'Backend\api-gateway') -Port $GatewayPort
    $gatewaySkipped = $script:LastStartSkipped
    if ($gatewaySkipped) {
        Write-WarnMsg "API Gateway was NOT started: port $GatewayPort is already in use."
        Write-WarnMsg "Set GATEWAY_PORT to a free port and rerun, e.g.: `$env:GATEWAY_PORT=8088; scripts\start-all.ps1"
    } else {
        [void](Wait-Service -Name 'api-gateway' -Label 'API Gateway' -Port $GatewayPort)
    }
}

$anyMsSelected = @(@('ms1', 'ms2', 'ms3', 'ms4', 'ms5', 'ms6') | Where-Object { $SelectedServices.ContainsKey($_) })
if ($anyMsSelected.Count -gt 0) {
    Write-Section 'Microservices'
    if (Test-ServiceSelected -Key 'ms1') {
        Start-ServiceProcess -Name 'ms1-challenges' -Dir (Join-Path $Root 'Backend\ms1-challenges') -Port 8081
    }
    if (Test-ServiceSelected -Key 'ms2') {
        Start-ServiceProcess -Name 'ms2-participants-1' -Dir (Join-Path $Root 'Backend\ms2-participants') -Port 8082
        [void](Wait-Service -Name 'ms2-participants-1' -Label 'MS2 Participants 1' -Port 8082)
        Start-ServiceReplica -Name 'ms2-participants-2' -Dir (Join-Path $Root 'Backend\ms2-participants') -Port 8092 -RunArgs '--server.port=8092'
        Wait-ServiceReplica -Name 'ms2-participants-2' -Label 'MS2 Participants 2' -Port 8092
    }
    if (Test-ServiceSelected -Key 'ms4') {
        Start-ServiceProcess -Name 'ms4-evaluation-1' -Dir (Join-Path $Root 'Backend\ms4-evaluation') -Port 8084 -RunArgs ("--server.port=8084 $dbDialectArg").Trim()
    }
    if (Test-ServiceSelected -Key 'ms3') {
        Start-ServiceProcess -Name 'ms3-soumission' -Dir (Join-Path $Root 'Backend\soumission') -Port 8083
    }
    if (Test-ServiceSelected -Key 'ms5') {
        Start-ServiceProcess -Name 'ms5-verification' -Dir (Join-Path $Root 'Backend\ms5-verification') -Port 8085
    }
    if (Test-ServiceSelected -Key 'ms6') {
        Start-ServiceProcess -Name 'ms6-reputation-1' -Dir (Join-Path $Root 'Backend\ms6-reputation') -Port 8086 -RunArgs '--server.port=8086'
    }

    # Fallback instances: wait for the primary before starting a second Maven
    # process in the same directory.
    if (Test-ServiceSelected -Key 'ms1') {
        [void](Wait-Service -Name 'ms1-challenges' -Label 'MS1 Challenges' -Port 8081)
        Start-ServiceReplica -Name 'ms1-challenges-2' -Dir (Join-Path $Root 'Backend\ms1-challenges') -Port 8091 -RunArgs '--server.port=8091'
        Wait-ServiceReplica -Name 'ms1-challenges-2' -Label 'MS1 Challenges fallback' -Port 8091
    }
    if (Test-ServiceSelected -Key 'ms3') {
        [void](Wait-Service -Name 'ms3-soumission' -Label 'MS3 Soumission' -Port 8083)
        Start-ServiceReplica -Name 'ms3-soumission-2' -Dir (Join-Path $Root 'Backend\soumission') -Port 8093 -RunArgs '--server.port=8093'
        Wait-ServiceReplica -Name 'ms3-soumission-2' -Label 'MS3 Soumission fallback' -Port 8093
    }
    if (Test-ServiceSelected -Key 'ms5') {
        [void](Wait-Service -Name 'ms5-verification' -Label 'MS5 Verification' -Port 8085)
        Start-ServiceReplica -Name 'ms5-verification-2' -Dir (Join-Path $Root 'Backend\ms5-verification') -Port 8095 -RunArgs '--server.port=8095'
        Wait-ServiceReplica -Name 'ms5-verification-2' -Label 'MS5 Verification fallback' -Port 8095
    }
    if (Test-ServiceSelected -Key 'ms4') {
        [void](Wait-Service -Name 'ms4-evaluation-1' -Label 'MS4 Evaluation 1' -Port 8084)
        Start-ServiceReplica -Name 'ms4-evaluation-2' -Dir (Join-Path $Root 'Backend\ms4-evaluation') -Port 8087 -RunArgs ("--server.port=8087 $dbDialectArg").Trim()
        Wait-ServiceReplica -Name 'ms4-evaluation-2' -Label 'MS4 Evaluation 2' -Port 8087
    }
    if (Test-ServiceSelected -Key 'ms6') {
        [void](Wait-Service -Name 'ms6-reputation-1' -Label 'MS6 Reputation 1' -Port 8086)
        Start-ServiceReplica -Name 'ms6-reputation-2' -Dir (Join-Path $Root 'Backend\ms6-reputation') -Port 8096 -RunArgs '--server.port=8096'
        Wait-ServiceReplica -Name 'ms6-reputation-2' -Label 'MS6 Reputation 2' -Port 8096
    }
}

Write-Section 'Endpoints'
Write-Row 'SERVICE' 'PORT' 'URL'
Write-Row '-------' '----' '---'
if (Test-ServiceSelected -Key 'eureka') {
    Write-Row 'Eureka' '8761' 'http://localhost:8761  (registry: /eureka/apps)'
    Write-FallbackRow 'Eureka peer2' '8762' 'http://localhost:8762  (peer2 / eureka-server)'
}
if (Test-ServiceSelected -Key 'gateway') {
    if ($gatewaySkipped) {
        Write-Row 'API Gateway' "$GatewayPort" 'SKIPPED - port in use (try $env:GATEWAY_PORT=8088)'
    } else {
        Write-Row 'API Gateway' "$GatewayPort" "http://localhost:$GatewayPort/actuator/health  docs: /swagger-ui.html"
    }
}
if (Test-ServiceSelected -Key 'ms1') {
    Write-Row 'MS1 Challenges' '8081' 'http://localhost:8081/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS1 fallback' '8091' 'http://localhost:8091/actuator/health'
}
if (Test-ServiceSelected -Key 'ms2') {
    Write-Row 'MS2 Participants' '8082' 'http://localhost:8082/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS2 fallback' '8092' 'http://localhost:8092/actuator/health'
}
if (Test-ServiceSelected -Key 'ms3') {
    Write-Row 'MS3 Soumission' '8083' 'http://localhost:8083/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS3 fallback' '8093' 'http://localhost:8093/actuator/health'
}
if (Test-ServiceSelected -Key 'ms4') {
    Write-Row 'MS4 Evaluation' '8084' 'http://localhost:8084/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS4 fallback' '8087' 'http://localhost:8087/actuator/health'
}
if (Test-ServiceSelected -Key 'ms5') {
    Write-Row 'MS5 Verification' '8085' 'http://localhost:8085/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS5 fallback' '8095' 'http://localhost:8095/actuator/health'
}
if (Test-ServiceSelected -Key 'ms6') {
    Write-Row 'MS6 Reputation' '8086' 'http://localhost:8086/actuator/health  docs: /swagger-ui.html'
    Write-FallbackRow 'MS6 fallback' '8096' 'http://localhost:8096/actuator/health  docs: /swagger-ui.html'
}

Write-Host ''
if (Test-ServiceSelected -Key 'ms5') {
    Write-Detail 'MS5 OpenAPI' 'http://localhost:8085/v3/api-docs'
    Write-Detail 'MS5 Eureka' 'http://localhost:8761/eureka/apps/MS5-VERIFICATION'
    Write-Detail 'MS5 requests' (Join-Path $Root 'Backend\ms5-verification\verifications.http')
}
Write-Detail 'Logs' $LogDir
Write-Detail 'Stop' 'scripts\stop-all.ps1'