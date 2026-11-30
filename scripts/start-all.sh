#!/usr/bin/env bash
# Launch backend services of the Arène project.
# Usage: scripts/start-all.sh [--full|--dev|--demo] [--replicas|--no-replicas]
#                             [--services LIST] [--skip-db]
#   Eureka peer1 (8761) and peer2 (8762)
#   API Gateway (8080 or $GATEWAY_PORT)
#   MS1 Challenges (8081, 8091), MS2 Participants (8082, 8092)
#   MS4 Evaluation (8084, 8087)
#   MS3 Soumission (8083, 8093)
#   MS5 Verification (8085, 8095)
#   MS6 Reputation (8086, 8096)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_DIR="$SCRIPT_DIR/logs"
RUN_DIR="$SCRIPT_DIR/run"
MS2_DIR="$REPO_ROOT/Backend/ms2-participants"
GATEWAY_PORT_EXPLICIT=0
[[ -n "${GATEWAY_PORT:-}" ]] && GATEWAY_PORT_EXPLICIT=1
GATEWAY_PORT="${GATEWAY_PORT:-8080}"
WAIT_TIMEOUT="${WAIT_TIMEOUT:-300}"
SKIP_DB=0
MODE=full                 # full (with --dev as an alias) or demo
REPLICAS=1                # mode default, overridden by --replicas / --no-replicas
REPLICAS_FLAG=''
MODE_FLAG=''
SERVICES_EXPLICIT=0
SERVICES_RAW=''
declare -A SELECTED_SERVICES=()
VALID_SERVICES='eureka, gateway, ms1, ms2, ms3, ms4, ms5, ms6 (aliases: api-gateway, challenges, participants, submissions, soumission, evaluation, verification, reputation)'
DEMO_HEAP="${DEMO_HEAP:-256m}"
DEMO_JVM_ARGS="-Xms32m -Xmx$DEMO_HEAP -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1 -XX:-UsePerfData"
DEMO_SPRING_ARGS="--eureka.client.service-url.defaultZone=http://localhost:8761/eureka/ --logging.level.root=WARN --logging.level.org.springframework.cloud.gateway=WARN --logging.level.org.springframework.cloud.loadbalancer=WARN --logging.level.reactor.netty.http.client=WARN --logging.level.tn.arene.gateway=WARN --logging.level.tn.arene.loadbalancer=WARN"
LAST_START_SKIPPED=0

usage() {
    cat <<'EOF'
Usage: scripts/start-all.sh [MODE] [OPTIONS]

Starts the Arène Spring Boot backend: Eureka, API Gateway and MS1–MS6.
With no arguments it starts the full stack with replicas (original behaviour).

MODES (mutually exclusive):
  --full     All components, replicas ON, launched with Maven spring-boot:run
             (default when no mode is given).
  --dev      Alias for --full.
  --demo     Low-RAM demonstration mode: one Eureka, one gateway, one instance
             per selected service. Uses built jars via `java -jar` (no Maven
             JVM per service), a capped heap, SerialGC and quiet logs.
             Replicas are OFF unless --replicas is also given.

OPTIONS (combinable with any mode):
  --replicas       Force replicas ON (overrides the mode default).
  --no-replicas    Force replicas OFF (overrides the mode default).
  --services LIST  Comma-separated allowlist of components to start.
                   Selection is EXPLICIT: eureka/gateway are not added
                   implicitly. Repeatable; aliases are accepted.
  --skip-db        Skip the MySQL check/startup (needed only by MS2 and MS4,
                   so use it when those services are not selected).
  -h, --help       Show this help and exit.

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
  scripts/start-all.sh                                        # full stack, as before
  scripts/start-all.sh --demo                                 # low-RAM demo (~1.9 GB)
  DEMO_HEAP=192m scripts/start-all.sh --demo                  # smaller per-JVM heap
  scripts/start-all.sh --demo --services eureka,gateway,ms3   # subset only
  scripts/start-all.sh --demo --replicas --services ms1,ms2   # demo + replicas
  scripts/start-all.sh --dev --no-replicas --services eureka,gateway,ms5

ENVIRONMENT:
  GATEWAY_PORT   Gateway HTTP port (default: 8080). If occupied, the script
                 falls back to 8088, 8888 or 18080; an explicit value wins.
  WAIT_TIMEOUT   Seconds to wait per service port (default: 300).
  DEMO_HEAP      Per-JVM max heap in demo mode (default: 256m).
  NO_COLOR       Disable coloured output.

NOTES:
  - MS2/MS4 need MySQL (user root, empty password); it is started via Docker
    if missing. The check is skipped automatically when neither is selected.
  - Eureka requires the `eureka1` host alias; the script adds it when possible.
  - After a subset start, gateway routes may return 503 for 1–2 minutes while
    Eureka's client registry refreshes, then return 200.
  - Logs: scripts/logs/<service>.log   PIDs: scripts/run/<service>.pid
  - Stop all running services with: scripts/stop-all.sh
EOF
}

fail() {
    printf 'Error: %s\n' "$*" >&2
    usage >&2
    exit 1
}

set_mode() {
    local requested="$1" flag="$2"
    if [[ -n "$MODE_FLAG" && "$MODE" != "$requested" ]]; then
        fail "conflicting mode flags: $MODE_FLAG and $flag"
    fi
    MODE_FLAG="${MODE_FLAG:-$flag}"
    MODE="$requested"
}

set_replicas() {
    local requested="$1" flag="$2"
    if [[ -n "$REPLICAS_FLAG" && "$REPLICAS" != "$requested" ]]; then
        fail "conflicting replica flags: $REPLICAS_FLAG and $flag"
    fi
    REPLICAS_FLAG="${REPLICAS_FLAG:-$flag}"
    REPLICAS="$requested"
}

normalize_service() {
    local value="$1"
    value="${value#"${value%%[![:space:]]*}"}"
    value="${value%"${value##*[![:space:]]}"}"
    printf '%s' "${value,,}"
}

canonical_service() {
    case "$(normalize_service "$1")" in
        eureka)                                printf 'eureka' ;;
        gateway|api-gateway)                   printf 'gateway' ;;
        ms1|challenges)                        printf 'ms1' ;;
        ms2|participants)                      printf 'ms2' ;;
        ms3|submissions|submission|soumission) printf 'ms3' ;;
        ms4|evaluation)                        printf 'ms4' ;;
        ms5|verification)                      printf 'ms5' ;;
        ms6|reputation)                        printf 'ms6' ;;
        *) return 1 ;;
    esac
}

while (( $# )); do
    arg="$1"; shift
    case "$arg" in
        --full)  set_mode full --full ;;
        --dev)   set_mode full --dev ;;   # documented alias for --full
        --demo)  set_mode demo --demo ;;
        --replicas)    set_replicas 1 --replicas ;;
        --no-replicas) set_replicas 0 --no-replicas ;;
        --services)
            SERVICES_EXPLICIT=1
            (( $# )) || fail '--services requires a comma-separated list of service names'
            SERVICES_RAW+="${SERVICES_RAW:+,}$1"
            shift
            ;;
        --services=*)
            SERVICES_EXPLICIT=1
            SERVICES_RAW+="${SERVICES_RAW:+,}${arg#--services=}"
            ;;
        --skip-db) SKIP_DB=1 ;;
        -h|--help) usage; exit 0 ;;
        *) fail "unknown option: $arg" ;;
    esac
done

if [[ -z "$REPLICAS_FLAG" ]]; then
    if [[ "$MODE" == demo ]]; then REPLICAS=0; else REPLICAS=1; fi
fi

if (( SERVICES_EXPLICIT )); then
    [[ -n "$SERVICES_RAW" ]] || fail "--services requires at least one service name (valid: $VALID_SERVICES)"
    IFS=',' read -r -a services_requested <<< "$SERVICES_RAW"
    for entry in "${services_requested[@]}"; do
        key=$(canonical_service "$entry") || fail "unknown service '$entry' in --services (valid: $VALID_SERVICES)"
        SELECTED_SERVICES[$key]=1
    done
else
    for key in eureka gateway ms1 ms2 ms3 ms4 ms5 ms6; do
        SELECTED_SERVICES[$key]=1
    done
fi

if [[ "$MODE" == demo ]]; then
    export MAVEN_OPTS="${MAVEN_OPTS:--Xms64m -Xmx256m}"
fi

mkdir -p "$LOG_DIR" "$RUN_DIR"

# Colours are only emitted on a real terminal (NO_COLOR wins).
if [[ -t 1 && -z ${NO_COLOR:-} ]]; then
    C_BOLD=$'\033[1m'; C_DIM=$'\033[2m'; C_GREEN=$'\033[32m'
    C_YELLOW=$'\033[33m'; C_CYAN=$'\033[36m'; C_RESET=$'\033[0m'
else
    C_BOLD=''; C_DIM=''; C_GREEN=''; C_YELLOW=''; C_CYAN=''; C_RESET=''
fi

section() { printf '\n%s==> %s%s\n' "$C_BOLD" "$*" "$C_RESET"; }
info()    { printf '  %s.%s %s\n' "$C_DIM" "$C_RESET" "$*"; }
ok()      { printf '  %s✓%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
warn()    { printf '  %s!%s %s\n' "$C_YELLOW" "$C_RESET" "$*" >&2; }
row()     { printf '  %-21s %-6s %s\n' "$1" "$2" "$3"; }
detail()  { printf '  %s%-13s%s %s\n' "$C_DIM" "$1" "$C_RESET" "$2"; }

# Replicas are ON in full mode and OFF in demo mode unless overridden.
start_replica() {
    if (( ! REPLICAS )); then return 0; fi
    start_service "$@"
}
wait_replica() {
    if (( ! REPLICAS )); then return 0; fi
    wait_service "$@"
}
start_ms2_replica() {
    if (( ! REPLICAS )); then return 0; fi
    start_ms2_instance "$@"
}
fallback_row() {
    if (( REPLICAS )); then
        row "$1" "$2" "$3"
    else
        local reason='replicas disabled'
        if [[ "$MODE" == demo ]]; then reason='demo mode'; fi
        row "$1" "$2" "not started ($reason)"
    fi
}

# Instance names are used for pid/log files; map them back to a service key.
service_key_of() {
    case "$1" in
        eureka-*) printf 'eureka' ;;
        api-gateway) printf 'gateway' ;;
        ms1-*) printf 'ms1' ;;
        ms2-*) printf 'ms2' ;;
        ms3-*|soumission*) printf 'ms3' ;;
        ms4-*) printf 'ms4' ;;
        ms5-*) printf 'ms5' ;;
        ms6-*) printf 'ms6' ;;
        *) printf '' ;;
    esac
}

should_start() {
    local key="$1"
    [[ -n "$key" && -n "${SELECTED_SERVICES[$key]:-}" ]]
}

selected_services_list() {
    local key out=''
    for key in eureka gateway ms1 ms2 ms3 ms4 ms5 ms6; do
        if should_start "$key"; then out+="${out:+,}$key"; fi
    done
    printf '%s' "$out"
}

port_open() {
    (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

wait_for_port() {
    local label="$1" port="$2" limit="${3:-$WAIT_TIMEOUT}" pid="${4:-}"
    local log_name="${5:-$label}" start=$SECONDS
    while ! port_open "$port"; do
        if [[ -n "$pid" ]] && ! kill -0 "$pid" 2>/dev/null; then
            warn "$label exited before opening port $port (see $LOG_DIR/$log_name.log)"
            return 1
        fi
        if (( SECONDS - start >= limit )); then
            warn "$label did not open port $port within ${limit}s (see $LOG_DIR/$log_name.log)"
            return 1
        fi
        sleep 0.5
    done
    ok "$label is listening on http://localhost:$port"
}

wait_service() {
    local name="$1" label="$2" port="$3" pid=''
    should_start "$(service_key_of "$name")" || return 0
    [[ -f "$RUN_DIR/$name.pid" ]] && pid=$(cat "$RUN_DIR/$name.pid")
    wait_for_port "$label" "$port" "$WAIT_TIMEOUT" "$pid" "$name"
}

# Jenkins often owns 8080 on the dev machine. Keep the project convention when
# the port is free, otherwise pick a free port automatically so the gateway
# still starts with the rest of the stack. An explicit GATEWAY_PORT is honoured.
resolve_gateway_port() {
    if (( GATEWAY_PORT_EXPLICIT )) || ! port_open "$GATEWAY_PORT"; then
        return 0
    fi

    local candidate
    for candidate in 8088 8888 18080; do
        if ! port_open "$candidate"; then
            warn "port $GATEWAY_PORT is already in use; using $candidate for the API Gateway"
            GATEWAY_PORT=$candidate
            export GATEWAY_PORT
            return 0
        fi
    done
    warn "ports $GATEWAY_PORT, 8088, 8888 and 18080 are all in use; set GATEWAY_PORT explicitly"
}

ensure_host_aliases() {
    local alias missing=()
    for alias in eureka1; do
        if ! getent hosts "$alias" >/dev/null 2>&1; then
            missing+=("$alias")
        fi
    done

    if (( ${#missing[@]} == 0 )); then
        info "host alias eureka1 is already configured"
        return 0
    fi

    info "adding ${missing[*]} to /etc/hosts"
    if [[ $(id -u) -eq 0 ]]; then
        printf '127.0.0.1 %s\n' "${missing[*]}" >> /etc/hosts
    elif command -v sudo >/dev/null 2>&1; then
        printf '127.0.0.1 %s\n' "${missing[*]}" | sudo tee -a /etc/hosts >/dev/null
    else
        warn "cannot edit /etc/hosts automatically; add this line as root:"
        warn "  127.0.0.1 eureka1"
        return 1
    fi

    for alias in "${missing[@]}"; do
        if ! getent hosts "$alias" >/dev/null 2>&1; then
            warn "host alias $alias is still not resolvable"
            return 1
        fi
    done
    info "host aliases configured"
}

ensure_mysql() {
    if port_open 3306; then
        info "MySQL is already listening on port 3306"
        return 0
    fi

    if ! command -v docker >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
        warn "MySQL is not running on port 3306 and Docker is unavailable."
        warn "MS2 and MS4 need MySQL (user root, empty password)."
        return 1
    fi

    if docker ps -a --format '{{.Names}}' 2>/dev/null | grep -qx 'arene-mysql'; then
        info "starting existing arene-mysql container"
        docker start arene-mysql >/dev/null
    else
        info "starting MySQL 8 container 'arene-mysql'"
        docker run -d --name arene-mysql \
            -e MYSQL_ALLOW_EMPTY_PASSWORD=yes \
            -e MYSQL_DATABASE=forge_evaluation \
            -p 3306:3306 mysql:8 >/dev/null
    fi
    wait_for_port "MySQL" 3306 120
}

# Hibernate cannot auto-detect the dialect on recent MariaDB releases.
detect_db_dialect_arg() {
    local client version=''
    for client in mariadb mysql; do
        if command -v "$client" >/dev/null 2>&1; then
            version=$("$client" -uroot -N -B -e 'SELECT VERSION()' 2>/dev/null || true)
            [[ -n "$version" ]] && break
        fi
    done
    if [[ "$version" == *MariaDB* ]]; then
        printf '%s' '--spring.jpa.database-platform=org.hibernate.dialect.MariaDBDialect'
    fi
}

start_service() {
    local name="$1" dir="$2" port="$3" run_args="$4"
    local pid_file="$RUN_DIR/$name.pid"
    local old_pid jar
    local -a mvn_cmd jvm_args=() app_args=() demo_args=()

    should_start "$(service_key_of "$name")" || return 0
    LAST_START_SKIPPED=0
    if [[ -f "$pid_file" ]]; then
        old_pid=$(cat "$pid_file")
        if [[ "$old_pid" =~ ^[0-9]+$ ]] && kill -0 "$old_pid" 2>/dev/null; then
            info "$name is already running (PID $old_pid)"
            return 0
        fi
    fi

    if port_open "$port"; then
        warn "port $port is already in use; skipping $name"
        LAST_START_SKIPPED=1
        return 0
    fi

    # Demo mode runs the built jar directly: no extra Maven JVM per service.
    if [[ "$MODE" == demo ]]; then
        jar=$(find "$dir/target" -maxdepth 1 -name '*.jar' ! -name '*original*' -print -quit 2>/dev/null || true)
        if [[ -z "$jar" ]]; then
            warn "no jar found for $name in $dir/target (run without --demo once to build it)"
            return 1
        fi
        read -r -a jvm_args <<< "$DEMO_JVM_ARGS"
        [[ -n "$run_args" ]] && read -r -a app_args <<< "$run_args"
        read -r -a demo_args <<< "$DEMO_SPRING_ARGS"
        app_args+=("${demo_args[@]}")
        setsid java "${jvm_args[@]}" -jar "$jar" "${app_args[@]}" \
            > "$LOG_DIR/$name.log" 2>&1 < /dev/null &
        printf '%s\n' "$!" > "$pid_file"
        info "started $name (PID $!, jar: $(basename "$jar"))"
        return 0
    fi

    if [[ -x "$dir/mvnw" ]]; then
        mvn_cmd=("$dir/mvnw")
    elif [[ -f "$dir/mvnw" ]]; then
        mvn_cmd=(sh "$dir/mvnw")
    else
        mvn_cmd=(mvn)
    fi

    ( cd "$dir" && "${mvn_cmd[@]}" spring-boot:run "-Dspring-boot.run.arguments=$run_args" ) \
        > "$LOG_DIR/$name.log" 2>&1 &
    printf '%s\n' "$!" > "$pid_file"
    info "started $name (PID $!, log: $LOG_DIR/$name.log)"
}

# Both MS2 instances run from one jar: starting two `mvn spring-boot:run`
# processes in the same directory makes them fight over target/classes.
ensure_ms2_jar() {
    local jar
    jar=$(find "$MS2_DIR/target" -maxdepth 1 -name 'ms2-participants-*.jar' \
        ! -name '*original*' -print -quit 2>/dev/null || true)
    if [[ -n "$jar" ]]; then
        printf '%s' "$jar"
        return 0
    fi
    info "building MS2 jar (shared by both instances)"
    if ! ( cd "$MS2_DIR" && MAVEN_OPTS='-Xmx512m' mvn -q -DskipTests package ) > "$LOG_DIR/ms2-build.log" 2>&1; then
        warn "MS2 build failed (see $LOG_DIR/ms2-build.log)"
        return 1
    fi
    jar=$(find "$MS2_DIR/target" -maxdepth 1 -name 'ms2-participants-*.jar' \
        ! -name '*original*' -print -quit 2>/dev/null || true)
    [[ -n "$jar" ]] || { warn "MS2 jar not found after build"; return 1; }
    printf '%s' "$jar"
}

# Demo mode needs a jar for every selected module; builds are one-shot (no lingering JVM).
ensure_demo_jars() {
    local -a modules=(eureka-server api-gateway ms1-challenges ms2-participants \
                      soumission ms4-evaluation ms5-verification ms6-reputation)
    local -a keys=(eureka gateway ms1 ms2 ms3 ms4 ms5 ms6)
    local module jar i
    for i in "${!keys[@]}"; do
        should_start "${keys[$i]}" || continue
        module="${modules[$i]}"
        jar=$(find "$REPO_ROOT/Backend/$module/target" -maxdepth 1 -name '*.jar' \
            ! -name '*original*' -print -quit 2>/dev/null || true)
        [[ -n "$jar" ]] && continue
        info "building $module jar for demo mode"
        if ! ( cd "$REPO_ROOT/Backend/$module" && MAVEN_OPTS='-Xmx512m' mvn -q -DskipTests package ) \
                > "$LOG_DIR/$module-build.log" 2>&1; then
            warn "$module build failed (see $LOG_DIR/$module-build.log)"
            return 1
        fi
    done
}

start_ms2_instance() {
    local name="$1" port="$2" jar="$3"
    local pid_file="$RUN_DIR/$name.pid" old_pid

    should_start "$(service_key_of "$name")" || return 0
    if [[ -f "$pid_file" ]]; then
        old_pid=$(cat "$pid_file")
        if [[ "$old_pid" =~ ^[0-9]+$ ]] && kill -0 "$old_pid" 2>/dev/null; then
            info "$name is already running (PID $old_pid)"
            return 0
        fi
    fi
    if port_open "$port"; then
        warn "port $port is already in use; skipping $name"
        return 0
    fi

    local -a jvm_args=() app_args=("--server.port=$port") demo_args=()
    if [[ "$MODE" == demo ]]; then
        read -r -a jvm_args <<< "$DEMO_JVM_ARGS"
        read -r -a demo_args <<< "$DEMO_SPRING_ARGS"
        app_args+=("${demo_args[@]}")
    fi
    [[ -n "$DB_DIALECT_ARG" ]] && app_args+=("$DB_DIALECT_ARG")

    setsid java "${jvm_args[@]}" -jar "$jar" "${app_args[@]}" \
        > "$LOG_DIR/$name.log" 2>&1 < /dev/null &
    printf '%s\n' "$!" > "$pid_file"
    info "started $name (PID $!, log: $LOG_DIR/$name.log)"
}

if ! command -v java >/dev/null 2>&1; then
    warn "Java is not installed or not on PATH."
    exit 1
fi

section "Environment"
info "project root: $REPO_ROOT"
if [[ "$MODE" == demo ]]; then
    info "demo mode: heap $DEMO_HEAP per JVM, replicas $( (( REPLICAS )) && printf on || printf off )"
elif (( ! REPLICAS )); then
    info "full mode: replicas disabled (--no-replicas)"
fi
if (( SERVICES_EXPLICIT )); then
    info "selected services: $(selected_services_list)"
fi
if should_start eureka; then
    ensure_host_aliases || {
        warn "Eureka requires the eureka1 host alias."
        exit 1
    }
else
    info "host alias check skipped (Eureka not selected)"
fi

DB_DIALECT_ARG=''
DB_NEEDED=0
if should_start ms2 || should_start ms4; then DB_NEEDED=1; fi
if (( SKIP_DB || ! DB_NEEDED )); then
    if (( ! DB_NEEDED && ! SKIP_DB )); then
        info "MySQL check skipped (MS2/MS4 not selected)"
    fi
else
    if ! ensure_mysql; then
        warn "continuing without MySQL; MS2 and MS4 will fail to start until a database is available"
    else
        DB_DIALECT_ARG=$(detect_db_dialect_arg)
    fi
fi

if [[ "$MODE" == demo ]]; then
    ensure_demo_jars || {
        warn "demo mode needs built jars; fix the build or run without --demo"
        exit 1
    }
fi

if should_start eureka; then
    section "Discovery"
    # Start both peers before waiting: each Spring Boot app needs ~20s to boot,
    # so waiting after each one used to serialise the whole startup.
    # Demo mode uses a single standalone registry (no peer replication).
    eureka_args=''
    if [[ "$MODE" != demo ]]; then eureka_args='--spring.profiles.active=peer1'; fi
    start_service eureka-1 "$REPO_ROOT/Backend/eureka-server" 8761 "$eureka_args"
    start_replica eureka-2 "$REPO_ROOT/Backend/eureka-server" 8762 "--spring.profiles.active=peer2"
fi

GATEWAY_SKIPPED=0
if should_start gateway; then
    section "API Gateway"
    resolve_gateway_port
    start_service api-gateway "$REPO_ROOT/Backend/api-gateway" "$GATEWAY_PORT" ""
    GATEWAY_SKIPPED=$LAST_START_SKIPPED
    if (( GATEWAY_SKIPPED )); then
        warn "API Gateway was NOT started: port $GATEWAY_PORT is already in use."
        warn "Set GATEWAY_PORT to a free port and rerun, e.g.: GATEWAY_PORT=8088 $0"
    fi
fi

if should_start ms1 || should_start ms2 || should_start ms3 \
   || should_start ms4 || should_start ms5 || should_start ms6; then
    section "Microservices"
    # Start every independent process first; the waits below then overlap.
    if should_start ms1; then
        start_service ms1-challenges "$REPO_ROOT/Backend/ms1-challenges" 8081 ""
    fi
    if should_start ms4; then
        start_service ms4-evaluation-1 "$REPO_ROOT/Backend/ms4-evaluation" 8084 "--server.port=8084 $DB_DIALECT_ARG"
        start_replica ms4-evaluation-2 "$REPO_ROOT/Backend/ms4-evaluation" 8087 "--server.port=8087 $DB_DIALECT_ARG"
    fi
    if should_start ms3; then
        start_service ms3-soumission "$REPO_ROOT/Backend/soumission" 8083 ""
    fi
    if should_start ms5; then
        start_service ms5-verification "$REPO_ROOT/Backend/ms5-verification" 8085 ""
    fi
    if should_start ms6; then
        start_service ms6-reputation-1 "$REPO_ROOT/Backend/ms6-reputation" 8086 "--server.port=8086"
        start_replica ms6-reputation-2 "$REPO_ROOT/Backend/ms6-reputation" 8096 "--server.port=8096"
    fi

    # MS2 is built here while the other services boot. Its two instances must
    # start sequentially: DataInitializer seeds only when the table is empty,
    # so launching both at once causes a duplicate-key failure on one of them.
    if should_start ms2; then
        rm -f "$RUN_DIR/ms2-participants.pid"
        if MS2_JAR=$(ensure_ms2_jar); then
            start_ms2_instance ms2-participants-1 8082 "$MS2_JAR"
            wait_service ms2-participants-1 "MS2 Participants 1" 8082 || true
            start_ms2_replica ms2-participants-2 8092 "$MS2_JAR"
            wait_replica ms2-participants-2 "MS2 Participants 2" 8092 || true
        fi
    fi

    # All primaries were launched above, so their boot times overlap.
    if should_start ms1; then
        wait_service ms1-challenges "MS1 Challenges" 8081 || true
    fi
    if should_start ms3; then
        wait_service ms3-soumission "MS3 Soumission" 8083 || true
    fi
    if should_start ms5; then
        wait_service ms5-verification "MS5 Verification" 8085 || true
    fi
    if should_start ms4; then
        wait_service ms4-evaluation-1 "MS4 Evaluation 1" 8084 || true
        wait_replica ms4-evaluation-2 "MS4 Evaluation 2" 8087 || true
    fi
    if should_start ms6; then
        wait_service ms6-reputation-1 "MS6 Reputation 1" 8086 || true
        wait_replica ms6-reputation-2 "MS6 Reputation 2" 8096 || true
    fi

    # Start the fallback twins together so their own boots overlap too.
    if should_start ms1; then
        start_replica ms1-challenges-2 "$REPO_ROOT/Backend/ms1-challenges" 8091 "--server.port=8091"
    fi
    if should_start ms3; then
        start_replica ms3-soumission-2 "$REPO_ROOT/Backend/soumission" 8093 "--server.port=8093"
    fi
    if should_start ms5; then
        start_replica ms5-verification-2 "$REPO_ROOT/Backend/ms5-verification" 8095 "--server.port=8095"
    fi
    if should_start ms1; then
        wait_replica ms1-challenges-2 "MS1 Challenges fallback" 8091 || true
    fi
    if should_start ms3; then
        wait_replica ms3-soumission-2 "MS3 Soumission fallback" 8093 || true
    fi
    if should_start ms5; then
        wait_replica ms5-verification-2 "MS5 Verification fallback" 8095 || true
    fi
fi

if should_start eureka; then
    wait_service eureka-1 "Eureka" 8761 || true
    wait_replica eureka-2 "Eureka peer2" 8762 || true
fi
if should_start gateway && (( ! GATEWAY_SKIPPED )); then
    wait_service api-gateway "API Gateway" "$GATEWAY_PORT" || true
fi

section "Endpoints"
row "SERVICE" "PORT" "URL"
row "-------" "----" "---"
if should_start eureka; then
    row "Eureka" "8761" "http://localhost:8761  (registry: /eureka/apps)"
    fallback_row "Eureka peer2" "8762" "http://localhost:8762  (peer2 / eureka-server)"
fi
if should_start gateway; then
    if (( GATEWAY_SKIPPED )); then
        row "API Gateway" "$GATEWAY_PORT" "SKIPPED - port in use (try GATEWAY_PORT=8088)"
    else
        row "API Gateway" "$GATEWAY_PORT" "http://localhost:$GATEWAY_PORT/actuator/health  docs: /swagger-ui.html"
    fi
fi
if should_start ms1; then
    row "MS1 Challenges" "8081" "http://localhost:8081/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS1 fallback" "8091" "http://localhost:8091/actuator/health"
fi
if should_start ms2; then
    row "MS2 Participants" "8082" "http://localhost:8082/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS2 fallback" "8092" "http://localhost:8092/actuator/health"
fi
if should_start ms3; then
    row "MS3 Soumission" "8083" "http://localhost:8083/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS3 fallback" "8093" "http://localhost:8093/actuator/health"
fi
if should_start ms4; then
    row "MS4 Evaluation" "8084" "http://localhost:8084/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS4 fallback" "8087" "http://localhost:8087/actuator/health"
fi
if should_start ms5; then
    row "MS5 Verification" "8085" "http://localhost:8085/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS5 fallback" "8095" "http://localhost:8095/actuator/health"
fi
if should_start ms6; then
    row "MS6 Reputation" "8086" "http://localhost:8086/actuator/health  docs: /swagger-ui.html"
    fallback_row "MS6 fallback" "8096" "http://localhost:8096/actuator/health  docs: /swagger-ui.html"
fi

printf '\n'
if should_start ms5; then
    detail "MS5 OpenAPI" "http://localhost:8085/v3/api-docs"
    detail "MS5 Eureka" "http://localhost:8761/eureka/apps/MS5-VERIFICATION"
    detail "MS5 requests" "$REPO_ROOT/Backend/ms5-verification/verifications.http"
fi
detail "Logs" "$LOG_DIR"
detail "Stop" "scripts/stop-all.sh"
