#!/usr/bin/env bash
# Arène — new developer setup (Linux / WSL)
# Installs missing dependencies, creates .env, installs frontend deps.
#
# Start here (run these 3 lines first):
#   git clone https://github.com/reemslama/mini-projet-web.git
#   cd mini-projet-web
#   bash setup.sh
#
# WSL note: clone inside the WSL filesystem (e.g. ~/code), not /mnt/c.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$SCRIPT_DIR"
cd "$REPO_ROOT"

if [[ -t 1 && -z ${NO_COLOR:-} ]]; then
  C_DIM=$'\033[2m'; C_GREEN=$'\033[32m'; C_YELLOW=$'\033[33m'; C_RED=$'\033[31m'; C_BOLD=$'\033[1m'; C_RESET=$'\033[0m'
else
  C_DIM=''; C_GREEN=''; C_YELLOW=''; C_RED=''; C_BOLD=''; C_RESET=''
fi

section() { printf '\n%s==> %s%s\n' "$C_BOLD" "$*" "$C_RESET"; }
info()    { printf '  %s.%s %s\n' "$C_DIM" "$C_RESET" "$*"; }
ok()      { printf '  %s[ok]%s %s\n' "$C_GREEN" "$C_RESET" "$*"; }
warn()    { printf '  %s[!]%s %s\n' "$C_YELLOW" "$C_RESET" "$*"; }
miss()    { printf '  %s[missing]%s %s\n' "$C_RED" "$C_RESET" "$*"; }
run()     { printf '  %s$%s %s\n' "$C_DIM" "$C_RESET" "$*"; "$@"; }

MODE="install"   # install | check
usage() {
  cat <<'EOF'
Usage: bash setup.sh [--check]

  --check   Only check prerequisites (no installs, no changes).

Default behavior: install missing dependencies, then set up the project.
Installs (when missing): git, curl, docker, docker compose, bun, java 21, maven, kubectl, minikube.
Also: creates .env from .env.example and runs `bun install` in Frontend/.
EOF
}

for arg in "$@"; do
  case "$arg" in
    --check) MODE="check" ;;
    -h|--help) usage; exit 0 ;;
    *) printf 'Unknown option: %s\n' "$arg" >&2; usage >&2; exit 1 ;;
  esac
done

have() { command -v "$1" >/dev/null 2>&1; }

IS_WSL=0
grep -qiE '(microsoft|wsl)' /proc/version 2>/dev/null && IS_WSL=1

PKG=""
if have apt-get; then PKG="apt"
elif have dnf; then PKG="dnf"
elif have pacman; then PKG="pacman"
elif have zypper; then PKG="zypper"
fi

SUDO=""
if [[ $(id -u) -ne 0 ]]; then
  if have sudo; then SUDO="sudo";
  else warn "Not root and sudo not found; system installs may fail."; fi
fi

pkg_update() {
  case "$PKG" in
    apt)    run $SUDO apt-get update -y ;;
    dnf)    run $SUDO dnf makecache -y || true ;;
    pacman) run $SUDO pacman -Sy --noconfirm ;;
    zypper) run $SUDO zypper refresh ;;
    *)      warn "No supported package manager found (apt/dnf/pacman/zypper). Install system packages manually." ;;
  esac
}

pkg_install() {
  # usage: pkg_install apt-pkg dnf-pkg pacman-pkg zypper-pkg
  local apt_pkg="$1" dnf_pkg="$2" pacman_pkg="$3" zypper_pkg="$4"
  case "$PKG" in
    apt)    run $SUDO apt-get install -y "$apt_pkg" ;;
    dnf)    run $SUDO dnf install -y "$dnf_pkg" ;;
    pacman) run $SUDO pacman -S --noconfirm "$pacman_pkg" ;;
    zypper) run $SUDO zypper install -y "$zypper_pkg" ;;
    *)      warn "Cannot auto-install '$apt_pkg' (no supported package manager)."; return 1 ;;
  esac
}

ensure_path_exports() {
  export BUN_INSTALL="${BUN_INSTALL:-$HOME/.bun}"
  export PATH="$BUN_INSTALL/bin:$HOME/.local/bin:/usr/local/bin:$PATH"
}

section "Environment"
if (( IS_WSL )); then
  ok "Windows WSL detected ($(uname -sr))"
  info "Tip: keep this repo inside WSL (e.g. ~/code), not under /mnt/c."
else
  ok "Linux detected ($(uname -sr))"
fi
info "Repo: $REPO_ROOT"
info "Package manager: ${PKG:-none detected}"
ensure_path_exports

MISSING=()

check_cmd() {
  local name="$1" cmd="$2" required_for="$3"
  if have "$cmd"; then
    local ver=""
    case "$cmd" in
      git)     ver="$(git --version 2>/dev/null | head -n1)" ;;
      docker)  ver="$(docker --version 2>/dev/null | head -n1)" ;;
      bun)     ver="$(bun --version 2>/dev/null | head -n1)" ;;
      java)    ver="$(java -version 2>&1 | head -n1)" ;;
      mvn)     ver="$(mvn -v 2>/dev/null | head -n1)" ;;
      curl)    ver="$(curl --version 2>/dev/null | head -n1)" ;;
      kubectl) ver="$(kubectl version --client --short 2>/dev/null || kubectl version --client 2>/dev/null | head -n1)" ;;
      minikube) ver="$(minikube version --short 2>/dev/null || minikube version 2>/dev/null | head -n1)" ;;
      *)       ver="found" ;;
    esac
    ok "$name: $ver"
  else
    miss "$name (needed for: $required_for)"
    MISSING+=("$name")
  fi
}

section "Prerequisite check"
check_cmd "git" git "cloning / version control"
check_cmd "curl" curl "download installers"
check_cmd "docker" docker "full stack / containers"
if have docker; then
  if docker compose version >/dev/null 2>&1; then
    ok "docker compose: $(docker compose version 2>/dev/null | head -n1)"
  else
    miss "docker compose (needed for: full stack)"
    MISSING+=("docker-compose")
  fi
  if docker info >/dev/null 2>&1; then
    ok "docker daemon: reachable"
  else
    warn "docker installed but daemon not reachable (will try to start/enable it)."
  fi
fi
check_cmd "bun" bun "frontend dev/build"
check_cmd "java" java "local backend dev (Java 21)"
check_cmd "maven" mvn "local backend dev"
check_cmd "kubectl" kubectl "minikube/k8s deployment"
check_cmd "minikube" minikube "local Kubernetes deployment"

if [[ "$MODE" == "check" ]]; then
  section "Check result"
  if (( ${#MISSING[@]} == 0 )); then ok "All dependencies present."; else warn "Missing: ${MISSING[*]}"; fi
  exit 0
fi

if (( ${#MISSING[@]} == 0 )); then
  ok "No missing dependencies."
else
  section "Installing missing dependencies"
  info "Missing: ${MISSING[*]}"

  need_pkg_update=0
  for m in "${MISSING[@]}"; do
    case "$m" in git|curl|java|maven) need_pkg_update=1 ;; esac
  done
  if (( need_pkg_update )); then pkg_update; fi

  for m in "${MISSING[@]}"; do
    case "$m" in
      git)
        section "Install git"
        pkg_install git git git git
        ;;
      curl)
        section "Install curl"
        pkg_install curl curl curl curl
        ;;
      docker|docker-compose)
        section "Install Docker"
        if ! have docker; then
          if [[ "$PKG" == "apt" || "$PKG" == "dnf" ]]; then
            info "Installing Docker via official convenience script..."
            run curl -fsSL https://get.docker.com -o /tmp/get-docker.sh
            run $SUDO sh /tmp/get-docker.sh
            rm -f /tmp/get-docker.sh
          else
            pkg_install docker.io docker docker docker || true
          fi
        fi
        # enable/start daemon where systemd is available
        if have systemctl && [[ ! -f /.dockerenv ]]; then
          run $SUDO systemctl enable --now docker || warn "Could not enable/start docker service (may be fine on WSL without systemd)."
        fi
        # add user to docker group
        if have docker && [[ $(id -u) -ne 0 ]]; then
          if getent group docker >/dev/null 2>&1; then
            run $SUDO usermod -aG docker "$USER" || true
            warn "Added $USER to docker group. Log out/in (or run 'newgrp docker') for group to apply."
          fi
        fi
        # compose plugin check
        if have docker && ! docker compose version >/dev/null 2>&1; then
          info "Installing docker-compose plugin..."
          case "$PKG" in
            apt)    pkg_install docker-compose-plugin docker-compose-plugin docker-compose docker-compose-plugin || true ;;
            dnf)    pkg_install docker-compose-plugin docker-compose-plugin docker-compose docker-compose-plugin || true ;;
            *)      pkg_install docker-compose-plugin docker-compose docker-compose docker-compose || true ;;
          esac
        fi
        ;;
      bun)
        section "Install Bun"
        curl -fsSL https://bun.sh/install | bash
        ensure_path_exports
        ;;
      java)
        section "Install Java 21 (JDK)"
        case "$PKG" in
          apt)    pkg_install openjdk-21-jdk java-21-openjdk-devel jdk21-openjdk java-21-openjdk-devel ;;
          dnf)    pkg_install openjdk-21-jdk java-21-openjdk-devel jdk21-openjdk java-21-openjdk-devel ;;
          pacman) pkg_install openjdk-21-jdk jdk21-openjdk jdk21-openjdk jdk21-openjdk ;;
          zypper) pkg_install java-21-openjdk-devel java-21-openjdk-devel java-21-openjdk-devel java-21-openjdk-devel ;;
          *)      warn "Install JDK 21 manually: https://adoptium.net/" ;;
        esac
        ;;
      maven)
        section "Install Maven"
        pkg_install maven maven maven maven
        ;;
      kubectl)
        section "Install kubectl"
        arch="$(uname -m)"
        case "$arch" in
          x86_64|amd64) karch="amd64" ;;
          aarch64|arm64) karch="arm64" ;;
          *) warn "Unsupported arch for kubectl auto-install: $arch"; continue ;;
        esac
        kver="$(curl -fsSL https://dl.k8s.io/release/stable.txt)"
        run curl -fsSLo /tmp/kubectl "https://dl.k8s.io/release/${kver}/bin/linux/${karch}/kubectl"
        run $SUDO install -m 0755 /tmp/kubectl /usr/local/bin/kubectl
        rm -f /tmp/kubectl
        ;;
      minikube)
        section "Install minikube"
        arch="$(uname -m)"
        case "$arch" in
          x86_64|amd64) march="amd64" ;;
          aarch64|arm64) march="arm64" ;;
          *) warn "Unsupported arch for minikube auto-install: $arch"; continue ;;
        esac
        run curl -fsSLo /tmp/minikube "https://storage.googleapis.com/minikube/releases/latest/minikube-linux-${march}"
        run $SUDO install -m 0755 /tmp/minikube /usr/local/bin/minikube
        rm -f /tmp/minikube
        ;;
    esac
  done
fi

ensure_path_exports

section "Post-install verification"
MISSING_AFTER=()
for cmd in git curl docker bun java mvn kubectl minikube; do
  have "$cmd" || MISSING_AFTER+=("$cmd")
done
if have docker && ! docker compose version >/dev/null 2>&1; then MISSING_AFTER+=("docker-compose"); fi

if (( ${#MISSING_AFTER[@]} == 0 )); then
  ok "All dependencies installed."
else
  warn "Still missing (install manually or re-run): ${MISSING_AFTER[*]}"
fi

section "Project setup"
if [[ -f "$REPO_ROOT/.env" ]]; then
  ok ".env already exists (left untouched)"
else
  cp "$REPO_ROOT/.env.example" "$REPO_ROOT/.env"
  ok "Created .env from .env.example"
fi

section "Frontend dependencies"
if have bun; then
  (cd "$REPO_ROOT/Frontend" && bun install)
  ok "Frontend dependencies installed"
else
  warn "bun not on PATH in this shell. Open a new terminal, then run: cd Frontend && bun install"
fi

section "Next steps"
cat <<'EOF'
  1) Start full stack (Docker, recommended):
       docker compose up --build -d
       Frontend:  http://localhost:14200
       Gateway:   http://localhost:18080
       Keycloak:  http://localhost:8180  (admin/admin)
       Eureka:    http://localhost:18761

  2) Or use helper:
       scripts/start-all.sh --build

  3) Minikube (local k8s):
       scripts/start-minikube.sh

  4) Frontend dev (hot reload):
       cd Frontend && bun dev   # http://localhost:3000

EOF
if (( ${#MISSING_AFTER[@]} > 0 )); then
  warn "Missing: ${MISSING_AFTER[*]}. Fix those, then re-run: bash setup.sh"
else
  ok "Setup complete."
fi
info "First command to run now: docker compose up --build -d"
