#!/usr/bin/env bash
# Stop every service started by scripts/start-all.sh.
set -uo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUN_DIR="$ROOT_DIR/run"

if [[ -t 1 && -z ${NO_COLOR:-} ]]; then
    C_DIM=$'\033[2m'; C_GREEN=$'\033[32m'; C_BOLD=$'\033[1m'; C_RESET=$'\033[0m'
else
    C_DIM=''; C_GREEN=''; C_BOLD=''; C_RESET=''
fi

section() { printf '\n%s==> %s%s\n' "$C_BOLD" "$*" "$C_RESET"; }
info()    { printf '  %s.%s %s\n' "$C_DIM" "$C_RESET" "$*"; }
ok()      { printf '  %s✓%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }

if [[ ! -d "$RUN_DIR" ]]; then
    info "nothing to stop (no $RUN_DIR directory)"
    exit 0
fi

shopt -s nullglob
pid_files=("$RUN_DIR"/*.pid)
if (( ${#pid_files[@]} == 0 )); then
    info "nothing to stop (no PID files in $RUN_DIR)"
    exit 0
fi

section "Stopping services"
stopped=0
for pid_file in "${pid_files[@]}"; do
    name=$(basename "$pid_file" .pid)
    pid=$(cat "$pid_file")

    if [[ "$pid" =~ ^[0-9]+$ ]] && kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null || true
        for _ in {1..10}; do
            kill -0 "$pid" 2>/dev/null || break
            sleep 0.2
        done
        if kill -0 "$pid" 2>/dev/null; then
            kill -9 "$pid" 2>/dev/null || true
        fi
        ok "stopped $name (PID $pid)"
        (( stopped += 1 ))
    else
        info "$name was not running"
    fi
    rm -f "$pid_file"
done

printf '\n'
ok "done - $stopped/${#pid_files[@]} service(s) stopped"
