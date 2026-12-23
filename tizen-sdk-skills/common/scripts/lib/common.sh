#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Samsung Electronics Co., Ltd.

# common.sh — shared helpers for tizen-sdk-skills bash scripts.
#
# Source this near the top of each script:
#   SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
#   source "$SCRIPT_DIR/../lib/common.sh"
#
# All logging goes to stderr so that stdout stays clean for machine-readable
# values (tool paths, device serials, etc.) captured via $(...).

# ----------------------------------------------------------------------------
# Colors
# ----------------------------------------------------------------------------
# Enable ANSI colors ONLY when a real terminal is attached (stdout or stderr is a TTY) and
# NO_COLOR is unset. When the output is captured/piped — Cline, the Node CLI
# runners (execSync pipes), or a redirect — emit plain text so raw escape codes
# like "[0;34m" don't leak into the log and make it look garbled.
if { [ -t 1 ] || [ -t 2 ]; } && [ -z "${NO_COLOR:-}" ]; then
  RED='\033[0;31m'
  GREEN='\033[0;32m'
  YELLOW='\033[1;33m'
  BLUE='\033[0;34m'
  NC='\033[0m'
else
  RED=''
  GREEN=''
  YELLOW=''
  BLUE=''
  NC=''
fi

# ----------------------------------------------------------------------------
# Logging (stderr)
# ----------------------------------------------------------------------------
log_info()    { echo -e "${BLUE}[INFO]${NC}  $*" >&2; }
log_ok()      { echo -e "${GREEN}[OK]${NC}    $*" >&2; }
log_warn()    { echo -e "${YELLOW}[WARN]${NC}  $*" >&2; }
log_error()   { echo -e "${RED}[ERROR]${NC} $*" >&2; }
log_step()    { echo -e "${GREEN}[*]${NC} $*" >&2; }
log_section() { echo "" >&2; echo -e "${BLUE}=== $* ===${NC}" >&2; }

# Backwards-compatible aliases used by some call sites.
log_success() { log_ok "$@"; }
log_warning() { log_warn "$@"; }

# Formats a whole-second duration as "1h 2m 3s" / "2m 3s" / "3s", picking the
# coarsest units that apply so a phase timing line stays short at any duration.
# Usage: start=$(date +%s); ...; format_duration $(( $(date +%s) - start ))
format_duration() {
  local total="${1:-0}" h m s
  h=$(( total / 3600 ))
  m=$(( (total % 3600) / 60 ))
  s=$(( total % 60 ))
  if [ "$h" -gt 0 ]; then
    printf '%dh %dm %ds\n' "$h" "$m" "$s"
  elif [ "$m" -gt 0 ]; then
    printf '%dm %ds\n' "$m" "$s"
  else
    printf '%ds\n' "$s"
  fi
}

# Scripts that use associative arrays (declare -A) need bash 4+, but macOS
# ships bash 3.2 at /bin/bash (issue #127). Call right after sourcing this
# file, before any declare -A: require_bash4 "$@"
# On bash 3.2 it re-runs the script with the first bash 4+ on PATH (MacPorts,
# Nix, …) or at a Homebrew path, leaving PATH alone; otherwise it exits before
# anything is installed. Candidates are collected first so exec never inherits
# a loop's redirected stdin.
require_bash4() {
  [ "${BASH_VERSINFO[0]}" -ge 4 ] && return 0
  local b candidates=()
  while IFS= read -r b; do candidates+=("$b"); done < <(type -ap bash)
  for b in ${candidates[@]+"${candidates[@]}"} /opt/homebrew/bin/bash /usr/local/bin/bash; do
    if [ -x "$b" ] && "$b" -c '[ "${BASH_VERSINFO[0]}" -ge 4 ]' 2>/dev/null; then
      exec "$b" "$0" "$@"
    fi
  done
  log_error "This script needs bash 4 or newer; ${BASH} is ${BASH_VERSION}."
  log_error "On macOS, run 'brew install bash' and retry. PATH does not need to change."
  exit 1
}

# ----------------------------------------------------------------------------
# OS detection -> linux | mac | windows | unknown
# (includes WSL subtype detection for WSL2: set DETECTED_WSL=1 if running in WSL)
# ----------------------------------------------------------------------------
detect_os() {
  case "$(uname -s 2>/dev/null || echo unknown)" in
    Linux*)               echo "linux" ;;
    Darwin*)              echo "mac" ;;
    MINGW*|MSYS*|CYGWIN*) echo "windows" ;;
    *)                    echo "unknown" ;;
  esac
}

# Detect if running in WSL (Windows Subsystem for Linux)
# Sets DETECTED_WSL=1 if in WSL, unset otherwise.
# WSL detection methods:
#   1. /proc/version contains "microsoft" (WSL1) or "Microsoft" (WSL2)
#   2. /proc/sys/kernel/osrelease contains "WSL"
#   3. WSLENV environment variable is set (Windows env vars passed to WSL)
detect_wsl() {
  DETECTED_WSL=0
  if [ -f /proc/version ] && grep -q -i 'microsoft\|WSL' /proc/version 2>/dev/null; then
    DETECTED_WSL=1
    return 0
  fi
  if [ -f /proc/sys/kernel/osrelease ] && grep -q -i 'WSL' /proc/sys/kernel/osrelease 2>/dev/null; then
    DETECTED_WSL=1
    return 0
  fi
  if [ -n "${WSLENV:-}" ]; then
    DETECTED_WSL=1
    return 0
  fi
  return 1
}

# ----------------------------------------------------------------------------
# SDK path resolution
#   ~/.tizen.sdk.path.config -> TIZEN_SDK_PATH -> $HOME/tizen-sdk -> /opt/tizen-sdk
# The config file is the path saved by sdk-init (the only source the Node lib's
# readSdkPath() uses), so it comes FIRST and scripts and the JS layer agree on
# the SDK location. TIZEN_SDK_PATH is a secondary hint: issue #70 had a .zshrc
# `export TIZEN_SDK_PATH=~/tizen-studio` shadow the configured tizen-sdk.
# Returns the first candidate that actually CONTAINS the tizen-sdk tools, so a
# stale/wrong TIZEN_SDK_PATH (e.g. pointing at Tizen Studio) is skipped in
# favor of a real tizen-sdk install. Falls back to $HOME/tizen-sdk if none validate.
# ----------------------------------------------------------------------------
_is_tizen_studio() {
  # Tizen Studio (the IDE distribution) ships tools/ide and no tools/tizen-core.
  [[ -d "$1/tools/ide" && ! -d "$1/tools/tizen-core" ]]
}

_is_tizen_sdk() {
  # A real tizen-sdk has the tizen-core tools (tz) under tools/; a bare sdb is
  # accepted too (older layouts) unless the directory is a Tizen Studio install,
  # which also ships tools/sdb.
  [[ -d "$1/tools/tizen-core" ]] && return 0
  [[ -e "$1/tools/sdb" || -e "$1/tools/sdb.exe" ]] || return 1
  ! _is_tizen_studio "$1"
}

_read_configured_sdk_path() {
  # Trim only leading/trailing whitespace — the path may contain interior spaces.
  [[ -f "$HOME/.tizen.sdk.path.config" ]] || return 0
  head -n1 "$HOME/.tizen.sdk.path.config" 2>/dev/null | sed 's/^[[:space:]]*//;s/[[:space:]]*$//'
}

get_sdk_path() {
  local c configured
  configured="$(_read_configured_sdk_path)"
  for c in "$configured" "${TIZEN_SDK_PATH:-}" "$HOME/tizen-sdk" "/opt/tizen-sdk"; do
    [[ -n "$c" ]] || continue
    if _is_tizen_sdk "$c"; then
      echo "$c"
      return 0
    fi
  done
  # Nothing validated (SDK probably not installed) — default to the standard path.
  echo "$HOME/tizen-sdk"
}

# Where a NEW SDK install goes when the caller gave no --path: the configured
# path (sdk-init / a previous install), else TIZEN_SDK_PATH unless it points at
# a Tizen Studio install, else $HOME/tizen-sdk. The JS pre-check passes --path
# explicitly; this default only guards a hand-run installer (issue #70).
default_sdk_install_path() {
  local configured
  configured="$(_read_configured_sdk_path)"
  if [[ -n "$configured" ]]; then
    echo "$configured"
    return 0
  fi
  if [[ -n "${TIZEN_SDK_PATH:-}" ]]; then
    if _is_tizen_studio "$TIZEN_SDK_PATH"; then
      echo "[WARN]  Ignoring TIZEN_SDK_PATH=$TIZEN_SDK_PATH: that is a Tizen Studio install, not a tizen-sdk directory. Installing to $HOME/tizen-sdk (pass --path to override)." >&2
    else
      echo "$TIZEN_SDK_PATH"
      return 0
    fi
  fi
  echo "$HOME/tizen-sdk"
}

# ----------------------------------------------------------------------------
# Tizen package repository (pkg_list) helpers
#
# A usable Tizen package repository serves a package list file named
# pkg_list_{OS}-{ARCH} at its root, where OS is windows | ubuntu | macos and
# ARCH is 64 or 32 (e.g. pkg_list_windows-64, pkg_list_ubuntu-32). A URL that
# does not serve such a file for the CURRENT OS cannot drive an install, so a
# custom repository URL is rejected up front instead of failing 100 downloads
# later. Both tizen-sdk-install and tizen-sdk-install-custom-repo use these.
# ----------------------------------------------------------------------------

# Echo the pkg_list OS token for this machine: windows | ubuntu | macos
# (empty string on an unsupported OS).
pkg_os_base() {
  case "$(uname -s 2>/dev/null || echo unknown)" in
    Linux*)               echo "ubuntu" ;;
    Darwin*)              echo "macos" ;;
    MINGW*|MSYS*|CYGWIN*) echo "windows" ;;
    *)                    echo "" ;;
  esac
}

# Trim whitespace and trailing slashes so "$url/pkg_list_x" never doubles a
# slash (some servers 404 on "//pkg_list_...").
normalize_repo_url() {
  local url="$1"
  url="${url#"${url%%[![:space:]]*}"}"   # ltrim
  url="${url%"${url##*[![:space:]]}"}"   # rtrim
  while [[ "$url" == */ ]]; do url="${url%/}"; done
  echo "$url"
}

# Return 0 when the URL serves content: HEAD first, then a 1-byte ranged GET
# for servers that reject HEAD (405/501) — a repo can be perfectly usable and
# still refuse HEAD, so a HEAD-only probe would produce false rejections.
url_exists() {
  local url="$1"
  curl -fsSLI --max-time 30 -o /dev/null "$url" 2>/dev/null && return 0
  curl -fsSL --max-time 30 -r 0-0 -o /dev/null "$url" 2>/dev/null && return 0
  return 1
}

# Validate a custom package repository URL.
#
# Echoes the matched pkg_list OS-ARCH token (e.g. "ubuntu-64") on stdout and
# returns 0. Logs the reason and returns 1 when the URL is malformed or serves
# no pkg_list_{OS}-{64,32} for the current OS.
#
# Usage: PKG_OS="$(validate_pkg_repo_url "$REPO_URL")" || exit 1
validate_pkg_repo_url() {
  local url base arch candidate
  url="$(normalize_repo_url "${1:-}")"

  if [[ -z "$url" ]]; then
    log_error "Repository URL is empty"
    return 1
  fi
  if [[ "$url" != http://* && "$url" != https://* ]]; then
    log_error "Repository URL must start with http:// or https:// — got: $url"
    return 1
  fi

  base="$(pkg_os_base)"
  if [[ -z "$base" ]]; then
    log_error "Unsupported OS — cannot determine the pkg_list name to look for"
    return 1
  fi

  log_step "=== Validating package repository URL ==="
  log_info "Repository: $url"

  for arch in 64 32; do
    candidate="$url/pkg_list_${base}-${arch}"
    log_info "Probing $candidate"
    if url_exists "$candidate"; then
      log_ok "Valid repository — found pkg_list_${base}-${arch}"
      echo "${base}-${arch}"
      return 0
    fi
  done

  log_error "Not a valid Tizen package repository: $url"
  log_error "Neither pkg_list_${base}-64 nor pkg_list_${base}-32 is reachable there."
  log_error "A repository root must serve pkg_list_{OS}-{64,32} (OS = windows | ubuntu | macos)."
  log_error "Expected e.g. $url/pkg_list_${base}-64"
  return 1
}

# ----------------------------------------------------------------------------
# Locate a Tizen SDK tool.
#   sdb lives at <sdk>/tools/sdb
#   everything else (tz, ...) lives at <sdk>/tools/tizen-core/<name>
# Echoes the absolute path on stdout; logs and returns 1 if not found.
# ----------------------------------------------------------------------------
find_tizen_tool() {
  local tool_name="$1"
  local sdk_path tool_path
  sdk_path="$(get_sdk_path)"

  if [[ "$tool_name" == "sdb" ]]; then
    tool_path="$sdk_path/tools/sdb"
  else
    tool_path="$sdk_path/tools/tizen-core/$tool_name"
  fi

  if [[ ! -x "$tool_path" ]]; then
    log_error "Cannot find $tool_name at $tool_path"
    return 1
  fi

  echo "$tool_path"
}

# ----------------------------------------------------------------------------
# Locate an installed .NET SDK `dotnet` executable, even when it is NOT on PATH.
# Searches PATH, well-known install locations, and Tizen SDK-bundled dotnets.
# Prints the path to a usable SDK (preferring one that has the Tizen workload)
# on stdout, or nothing if none is found. Does NOT modify the environment.
# ----------------------------------------------------------------------------
# Every usable SDK host on the machine is enumerated and ranked by WHERE it came
# from (lower tier wins):
#   path        - the `dotnet` already on PATH
#   dotnet_root - $DOTNET_ROOT
#   official    - Microsoft install roots (~/.dotnet, /usr/share/dotnet, brew libexec, ...)
#   bundled     - dotnets shipped inside a Tizen extension / SDK tree (.../sdktools/dotnet)
# Within a tier, one that already carries the Tizen workload is preferred. The
# workload is only a tie-breaker: it is what tizen-dotnet-setup installs, so it
# must not flip the choice of SDK across tiers.
#
# Well-known bundled locations are probed directly; the recursive scan of $HOME
# is a fallback that runs only when nothing else turned up.
# None of these functions modify the environment.
DOTNET_TIER_ORDER="path dotnet_root official bundled"

official_dotnet_roots() {
  echo "$HOME/.dotnet"
  echo "/usr/local/share/dotnet"
  echo "/usr/share/dotnet"
  echo "/usr/lib/dotnet"
  echo "/usr/lib64/dotnet"
  echo "/opt/dotnet"
  echo "/opt/homebrew/opt/dotnet/libexec"
  echo "/usr/local/opt/dotnet/libexec"
}

known_bundled_dotnet_roots() {
  echo "$HOME/.tizen-extension-platform/server/sdktools/dotnet"
}

# Classify a dotnet install root: official | bundled | other.
dotnet_root_kind() {
  local r="${1%/}" o
  [[ -n "$r" ]] || { echo other; return; }
  while IFS= read -r o; do
    [[ "$r" == "${o%/}" ]] && { echo official; return; }
  done < <(official_dotnet_roots)
  case "$r" in
    */sdktools/dotnet|*/.tizen-extension-platform/*|*/tizen-sdk/*) echo bundled; return ;;
  esac
  echo other
}

# SDK feature band, computed exactly the way Samsung's installer does
# (major.minor.<first digit of patch>00): 10.0.302 -> 10.0.300.
sdk_band() {
  local v="$1"
  [[ -n "$v" ]] || return 0
  local major minor patch
  IFS='.' read -r major minor patch _ <<<"$v"
  [[ -n "$major" && -n "$minor" && -n "$patch" ]] || return 0
  echo "${major}.${minor}.${patch:0:1}00"
}

# Is the Tizen workload recorded as installed for this SDK band? This is the
# install record `dotnet workload list` itself reads, minus the ~3 s that
# command spends per invocation — cheap enough to ask of every candidate.
tizen_workload_recorded() {
  local root="$1" band
  band="$(sdk_band "$2")"
  [[ -n "$band" && -e "$root/metadata/workloads/$band/InstalledWorkloads/tizen" ]]
}

# Follow symlinks to the real file (readlink -f is missing on older macOS).
resolve_real_path() {
  local p="$1"
  if readlink -f "$p" >/dev/null 2>&1; then
    readlink -f "$p"
  else
    echo "$p"
  fi
}

# Probe one dotnet binary. Prints `tier|tizen_workload|version|path` (path LAST:
# it may contain spaces) or nothing. Relies on bash's dynamic scoping to share
# the caller's `seen` root list, so the same install is never reported twice.
_dotnet_emit_candidate() {
  local tier="$1" exe="$2" real root ver wl
  [[ -x "$exe" ]] || return 1
  real="$(resolve_real_path "$exe")"
  root="$(cd "$(dirname "$real")" 2>/dev/null && pwd)" || return 1
  case "$seen" in *" $root "*) return 1 ;; esac
  seen="$seen$root "
  # Must be a real SDK (lists at least one SDK), not a runtime-only host. The
  # last line is the highest SDK — what `dotnet --version` resolves to absent a
  # global.json, without letting a global.json in the CWD skew the answer.
  ver="$("$real" --list-sdks 2>/dev/null | grep -v '^[[:space:]]*$' | tail -n 1 | cut -d' ' -f1)"
  [[ -n "$ver" ]] || return 1
  wl=false
  tizen_workload_recorded "$root" "$ver" && wl=true
  echo "$tier|$wl|$ver|$real"
}

list_dotnet_candidates() {
  local probes=() p r exe seen=" " found=false

  command -v dotnet >/dev/null 2>&1 && probes+=("path|$(command -v dotnet)")
  [[ -n "${DOTNET_ROOT:-}" ]] && probes+=("dotnet_root|$DOTNET_ROOT/dotnet")
  while IFS= read -r r; do probes+=("official|$r/dotnet"); done < <(official_dotnet_roots)
  while IFS= read -r r; do probes+=("bundled|$r/dotnet"); done < <(known_bundled_dotnet_roots)

  for p in "${probes[@]}"; do
    _dotnet_emit_candidate "${p%%|*}" "${p#*|}" && found=true
  done

  # Fallback only: walking $HOME can take tens of seconds.
  if [[ "$found" == false ]]; then
    while IFS= read -r exe; do
      [[ -n "$exe" ]] && _dotnet_emit_candidate bundled "$exe" && found=true
    done < <(
      { find "$HOME" -maxdepth 6 -type f -name dotnet -path '*/sdktools/dotnet/dotnet' 2>/dev/null
        [[ -d "$HOME/tizen-sdk" ]] && find "$HOME/tizen-sdk" -maxdepth 6 -type f -name dotnet 2>/dev/null
      } | sort -u
    )
  fi
  return 0
}

# Reads candidate lines on stdin, prints the chosen one: lowest tier first, and
# within a tier one that already has the Tizen workload.
select_dotnet_candidate() {
  local lines tier l first wl
  lines="$(cat)"
  [[ -n "$lines" ]] || return 0
  for tier in $DOTNET_TIER_ORDER; do
    first=""
    while IFS= read -r l; do
      [[ "${l%%|*}" == "$tier" ]] || continue
      [[ -z "$first" ]] && first="$l"
      wl="${l#*|}"; wl="${wl%%|*}"
      [[ "$wl" == true ]] && { echo "$l"; return 0; }
    done <<<"$lines"
    [[ -n "$first" ]] && { echo "$first"; return 0; }
  done
}

# Path of the best usable dotnet on this machine, or nothing.
discover_dotnet() {
  local best
  best="$(list_dotnet_candidates | select_dotnet_candidate)"
  [[ -n "$best" ]] && echo "${best##*|}"
}

# ----------------------------------------------------------------------------
# Device discovery via `sdb devices`.
#   get_connected_devices <sdb>  -> all serials in 'device' state, one per line
#   get_device_serial <sdb>      -> first connected serial (empty if none)
# ----------------------------------------------------------------------------
get_connected_devices() {
  local sdb_path="$1"
  "$sdb_path" devices 2>/dev/null \
    | grep -v '^List' \
    | grep -E '[[:space:]]device([[:space:]]|$)' \
    | awk '{print $1}'
}

get_device_serial() {
  local sdb_path="$1"
  get_connected_devices "$sdb_path" | head -n1
}

# ----------------------------------------------------------------------------
# Run a one-line `sdb shell` command and echo the first non-empty CR-stripped
# line (empty if none).
# Reads the caller's SDB (sdb path) and SERIAL (target device; when empty the
# command goes to sdb's default target) — the convention the debug scripts
# already follow, so they can share this instead of each carrying a copy.
# ----------------------------------------------------------------------------
sdb_line() {
  "$SDB" ${SERIAL:+-s "$SERIAL"} shell "$1" 2>/dev/null | tr -d '\r' | awk 'NF {print; exit}'
}

# ----------------------------------------------------------------------------
# Resolve the LAUNCHABLE app id for a package/app id, as the device lists it.
#   resolve_app_id <sdb> <serial> <needle>
# `app_launcher -l` prints entries as 'Name'  'AppID'. Prefer an exact match,
# then a dotted token containing the needle (a real app id is dotted —
# web: <pkgid>.<name>, native/.NET: org.example.<name> — while the bare
# display-name token is not), then any containing token.
# Echoes the id on stdout; returns 1 (nothing echoed) when the app is not
# listed, i.e. not installed. `launch_app`/`app_launcher -s` with an unknown
# id silently do nothing, so callers must treat an empty result as an error
# instead of launching blind (issue #97).
# ----------------------------------------------------------------------------
resolve_app_id() {
  local sdb_path="$1" serial="$2" needle="$3" list candidates dotted
  list=$("$sdb_path" ${serial:+-s "$serial"} shell "app_launcher -l" 2>/dev/null | tr -d '\r' || true)
  candidates=$(printf '%s\n' "$list" | grep -o "'[^']*${needle}[^']*'" | tr -d "'" || true)
  [[ -z "$candidates" ]] && return 1
  # An exact hit counts only when it is dotted: the display NAME can equal the
  # needle too ('MyWebApp' next to 'xA4DHr9cFv.MyWebApp') and is not launchable.
  if [[ "$needle" == *.* ]] && printf '%s\n' "$candidates" | grep -qxF -- "$needle"; then
    echo "$needle"; return 0
  fi
  dotted=$(printf '%s\n' "$candidates" | grep '\.' | head -n1 || true)
  if [[ -n "$dotted" ]]; then
    echo "$dotted"; return 0
  fi
  printf '%s\n' "$candidates" | head -n1
}

# ----------------------------------------------------------------------------
# Locate em-cli (Emulator Manager CLI).
#   get_sdk_path() honours TIZEN_SDK_PATH and ~/.tizen.sdk.path.config (the
#   path tizen-sdk-init saves), so a non-default SDK location works without
#   every script hardcoding its own guesses. The literal paths stay as a last
#   resort for an SDK that is installed but has no config written yet.
# Echoes the absolute path on stdout; returns 1 (silently) if not found — the
# caller decides whether that is fatal (emulator-manager) or a soft skip
# (device-manager's stop fallback).
# ----------------------------------------------------------------------------
find_emcli() {
  local sdk_path c
  sdk_path="$(get_sdk_path)"
  local candidates=(
    "$sdk_path/tools/emulator/bin/em-cli"
    "$HOME/tizen-sdk/tools/emulator/bin/em-cli"
    "/opt/tizen-sdk/tools/emulator/bin/em-cli"
  )
  for c in "${candidates[@]}"; do
    if [ -f "$c" ]; then
      echo "$c"
      return 0
    fi
  done
  return 1
}

# ----------------------------------------------------------------------------
# Resolve a path to absolute form (file or directory).
# ----------------------------------------------------------------------------
to_absolute_path() {
  local path="$1"
  if [[ "$path" == /* ]]; then
    echo "$path"
  elif [[ -d "$path" ]]; then
    echo "$(cd "$path" && pwd)"
  else
    echo "$(cd "$(dirname "$path")" && pwd)/$(basename "$path")"
  fi
}

validate_download_jobs() {
  case "${1:-}" in
    1|2|3|4|5|6|7|8) return 0 ;;
    *) log_error "--download-jobs must be an integer from 1 to 8"; return 1 ;;
  esac
}

# Atomically increments (and prints) the shared "N downloads completed so far"
# counter used for progress reporting below. `mkdir` is atomic on every POSIX
# filesystem (unlike flock, which isn't available on macOS by default), so it
# doubles as a portable spin-lock: only one concurrent caller can ever create
# "$1/.counter.lock", so the read-increment-write in between is race-free —
# no two workers can ever observe/print the same count.
_download_queue_bump_counter() {
  local dir="$1" n
  while ! mkdir "$dir/.counter.lock" 2>/dev/null; do
    sleep 0.02
  done
  n=$(( $(cat "$dir/.counter" 2>/dev/null || echo 0) + 1 ))
  echo "$n" > "$dir/.counter"
  rmdir "$dir/.counter.lock"
  echo "$n"
}

# Download queue helper. The queue is TSV: id<TAB>url<TAB>destination.
# Sharding avoids non-portable flock/wait -n requirements on macOS Bash 3.
#
# Every caller runs under `set -euo pipefail`, so nothing in here may fail as a
# bare statement (a plain `rmdir` of a missing dir would abort the whole
# script), and no possibly-empty array may be expanded without the
# ${arr[@]+"${arr[@]}"} guard (bash < 4.4 treats that as unbound under -u).
download_queue_parallel() {
  local queue="$1" jobs="$2" result_dir="$3" i shard total worker_pid
  validate_download_jobs "$jobs" || return 2
  if [ ! -f "$queue" ]; then
    log_error "download queue not found: $queue"
    return 2
  fi
  mkdir -p "$result_dir"
  rm -f "$result_dir"/result.* "$result_dir"/queue.* "$result_dir/.counter"
  rmdir "$result_dir/.counter.lock" 2>/dev/null || true
  : > "$result_dir/results"
  total=$(wc -l < "$queue" | tr -d '[:space:]')
  # Empty queue (everything already installed / only meta packages): nothing to
  # spawn, and download_queue_status must still find an (empty) results file.
  if [ "${total:-0}" -eq 0 ]; then
    return 0
  fi
  echo 0 > "$result_dir/.counter"
  awk -F '\t' -v n="$jobs" -v d="$result_dir" '{ print > (d "/queue." ((NR-1)%n)) }' "$queue"

  # Job control (`set -m`) makes each backgrounded worker below the leader of
  # its OWN process group (pgid == its pid), and curl inherits that pgid when
  # the worker execs it. Without this, a background `cmd &` in a script has
  # SIGINT/SIGQUIT ignored (POSIX async-list rule) and shares the script's
  # pgid, so killing/Ctrl-C'ing the main process leaves the worker (and its
  # in-flight curl) running as an orphan. `kill -- -PGID` below then reaches
  # the whole worker+curl subtree in one shot. Each worker's pgid is fixed at
  # creation time, so it's safe to flip monitor mode back off right after
  # spawning them all (see below) without losing this grouping.
  local monitor_was_on=0
  case $- in *m*) monitor_was_on=1 ;; esac
  set -m

  local worker_pids=()
  _download_queue_kill_workers() {
    local pid
    for pid in ${worker_pids[@]+"${worker_pids[@]}"}; do
      kill -TERM -- "-$pid" 2>/dev/null || true
    done
  }
  # Remember the caller's INT/TERM/HUP handlers so they can be reinstated
  # afterwards instead of being silently dropped by `trap -` below.
  local saved_trap_int saved_trap_term saved_trap_hup
  saved_trap_int=$(trap -p INT)
  saved_trap_term=$(trap -p TERM)
  saved_trap_hup=$(trap -p HUP)
  trap '_download_queue_kill_workers; trap - INT; kill -INT $$' INT
  trap '_download_queue_kill_workers; trap - TERM; kill -TERM $$' TERM
  trap '_download_queue_kill_workers; trap - HUP; kill -HUP $$' HUP

  for ((i=0; i<jobs; i++)); do
    shard="$result_dir/queue.$i"
    [ -f "$shard" ] || continue
    (
      while IFS=$'\t' read -r id url dest; do
        [ -n "$id" ] || continue
        printf '[%s] Downloading %s...\n' "$(date '+%H:%M:%S')" "$id" >&2
        if curl -fsSL --max-time 1800 -o "$dest.tmp" "$url" && mv -f "$dest.tmp" "$dest"; then
          printf '%s\tOK\n' "$id" >> "$result_dir/result.$i"
          status_mark='✓'
        else
          rm -f "$dest.tmp" "$dest"
          printf '%s\tFAIL\n' "$id" >> "$result_dir/result.$i"
          status_mark='✗'
        fi
        completed=$(_download_queue_bump_counter "$result_dir")
        printf '[%s] %s %s [%d/%d]\n' \
          "$(date '+%H:%M:%S')" \
          "$status_mark" \
          "$id" "$completed" "$total" >&2
      done < "$shard"
    ) &
    worker_pid=$!
    worker_pids+=("$worker_pid")
  done

  # Turn monitor mode back off before waiting: process groups assigned above
  # persist regardless (they're a kernel-level attribute fixed at fork time),
  # but leaving monitor mode on here is what makes an interactive shell print
  # "[N] Terminated <full job source>" for every worker once it's reaped by
  # `wait` (or killed by our trap above). (Tried `disown` first — don't: it
  # silently breaks `wait "$pid"`, which then returns immediately instead of
  # blocking, so the script would exit while workers are still orphaned —
  # exactly the bug this is fixing.)
  set +m

  if [ "${#worker_pids[@]}" -gt 0 ]; then
    wait "${worker_pids[@]}" 2>/dev/null || true
  fi

  trap - INT TERM HUP
  if [ -n "$saved_trap_int" ]; then eval "$saved_trap_int"; fi
  if [ -n "$saved_trap_term" ]; then eval "$saved_trap_term"; fi
  if [ -n "$saved_trap_hup" ]; then eval "$saved_trap_hup"; fi
  if [ "$monitor_was_on" = 1 ]; then set -m; fi

  for ((i=0; i<jobs; i++)); do
    if [ -f "$result_dir/result.$i" ]; then
      cat "$result_dir/result.$i" >> "$result_dir/results"
    fi
  done
  rm -f "$result_dir/.counter"
  rmdir "$result_dir/.counter.lock" 2>/dev/null || true
  return 0
}

download_queue_status() {
  awk -F '\t' -v id="$1" '$1==id {s=$2} END {print s}' "$2/results" 2>/dev/null
}

# ----------------------------------------------------------------------------
# Is an installer run of the script named $1 (e.g. "tizen-tv-sdk-install.sh")
# in progress? Used by the --status / --wait pollers.
# Processes running with --status or --wait are skipped: that covers the
# poller itself, the subshells it forks, and a `bash -c "… --status"` wrapper.
# Excluding only $$ / $PPID was not enough: procps pgrep (Linux), unlike BSD
# pgrep (macOS), does not exclude its ancestors, so it matched the poller's own
# command-substitution subshell and every poll reported STATUS=running.
# The name reaches awk through the environment, not its arguments, so awk does
# not match itself.
# ----------------------------------------------------------------------------
installer_running() {
  ps -eo pid=,args= 2>/dev/null |
    NAME="$1" awk -v self="$$" \
      '$1 != self && index($0, ENVIRON["NAME"]) && $0 !~ /--(status|wait)([^a-z-]|$)/ { found = 1 } END { exit !found }'
}

# ----------------------------------------------------------------------------
# Is platform TIZEN-$2 installed in the SDK at $1? Mirror of
# isTizenPlatformInstalled (lib/core/sdk.js) — the installers' "already
# installed" check: platforms/tizen-X.Y must hold a platform profile — a
# sub-directory besides "common" (which the base SDK ships for older API
# versions too) and besides the TV extension's tv / tv-samsung* (which it lays
# down for older versions too) — with content besides "samples" (which
# earlier plugin versions copied a template into), and no tizen-platform-install
# run of that version may still be marked in progress (.platform-installing-X.Y).
#
# The version directory is matched case-insensitively ("Tizen-12.0" counts),
# as platformDirPath does, so a case-sensitive file system gives the same
# answer as the JS layer. The lowercasing uses tr, not ${var,,}: macOS ships
# bash 3.2.
# ----------------------------------------------------------------------------
platform_installed() {
  local sdk="$1" version="$2" p d e name
  [[ -n "$sdk" && -n "$version" ]] || return 1
  [[ -e "$sdk/.platform-installing-$version" ]] && return 1
  for p in "$sdk/platforms"/*/; do
    [[ -d "$p" ]] || continue
    name="$(basename "$p" | tr '[:upper:]' '[:lower:]')"
    [[ "$name" == "tizen-$version" ]] || continue
    for d in "$p"*/; do
      [[ -d "$d" ]] || continue
      case "$(basename "$d")" in common|tv|tv-samsung*) continue ;; esac
      for e in "$d"* "$d".[!.]*; do
        [[ -e "$e" ]] || continue
        [[ "$(basename "$e")" == "samples" ]] && continue
        return 0
      done
    done
  done
  return 1
}

# ----------------------------------------------------------------------------
# $SDK/.platform-installed records the platforms the user installed: one block
# per successful install, appended by every installer. Mirror of
# readPlatformRecords (lib/core/sdk.js) and Add-PlatformRecord (lib/common.ps1):
#
#   Platform package installed at 2026-11-03T10:00:00+0900
#   Target: TIZEN-11.0                   (TV-SAMSUNG-Public, TV-SAMSUNG ZIP)
#   Platform version: 11.0
#   Profile: tizen                       (tv-samsung; comma-separated list)
#   Installed by: sdk-install            (platform-install, tv-sdk-install,
#                                         tv-sdk-install-from-zip)
#   Source: <repository URL or ZIP path> (optional)
#
# A block written before the Profile line existed gets it from its Target:
# TV-… is tv-samsung, anything else is tizen.
# ----------------------------------------------------------------------------

# Prints "X.Y<TAB>installed-by<TAB>profiles" for every block with a valid X.Y
# version, in file order — the one parser the readers below share, so they
# all see the blocks readPlatformRecords (lib/core/sdk.js) sees. Lines before
# the first "Platform package installed at" belong to no block and are
# ignored, as there. Empty profiles fall back to the Target's (tv-samsung for
# TV-…, else tizen).
platform_record_blocks() {
  local f="$1/.platform-installed"
  [[ -f "$f" ]] || return 0
  LC_ALL=C awk '
    function flush() {
      if (inblock && ver ~ /^[0-9]+\.[0-9]+$/) {
        if (prof == "") prof = (target ~ /^[Tt][Vv]-/) ? "tv-samsung" : "tizen"
        print ver "\t" by "\t" prof
      }
      ver = ""; prof = ""; target = ""; by = ""
    }
    # Strip a UTF-8 BOM (PowerShell 5.1 Add-Content). LC_ALL=C on the awk
    # call makes every awk read bytes: in a UTF-8 locale BSD awk (macOS)
    # never matches the BOM bytes, and gawk reads the 3-byte BOM as one
    # character, so substr() would not see three bytes.
    NR == 1 { if (substr($0, 1, 3) == "\357\273\277") $0 = substr($0, 4) }
    { sub(/\r$/, ""); sub(/^[ \t]+/, ""); sub(/[ \t]+$/, "") }
    /^Platform package installed at/ { flush(); inblock = 1; next }
    !inblock { next }
    /^Target:/           { target = $0; sub(/^Target:[ \t]*/, "", target); next }
    /^Platform version:/ { ver = $0;    sub(/^Platform version:[ \t]*/, "", ver); next }
    /^Profile:/          { prof = $0;   sub(/^Profile:[ \t]*/, "", prof); next }
    /^Installed by:/     { by = $0;     sub(/^Installed by:[ \t]*/, "", by); next }
    END { flush() }
  ' "$f"
}

# Prints "X.Y profile" for every recorded profile.
platform_records() {
  platform_record_blocks "$1" | awk -F'\t' '{
    n = split($3, a, /[ \t]*,[ \t]*/)
    for (i = 1; i <= n; i++) if (a[i] != "") print $1 " " a[i]
  }'
}

# Is profile $3 of version $2 recorded in the SDK at $1?
platform_recorded() {
  platform_records "$1" | grep -qxF "$2 $3"
}

# Is any TV profile (tv, tv-samsung*) of version $2 recorded in the SDK at $1?
tv_version_recorded() {
  platform_records "$1" | awk -v v="$2" '$1 == v && ($2 == "tv" || $2 ~ /^tv-samsung/) { f = 1 } END { exit !f }'
}

# The non-TV profiles of platforms/tizen-$2 that hold a payload, comma-joined
# ("tizen" when none does) — what a TIZEN-X.Y install records as its Profile.
# The TV extension's tv / tv-samsung* folders are left out: they come from
# the TV installers, which record them themselves.
platform_install_profiles() {
  local sdk="$1" version="$2" p d e name out=""
  for p in "$sdk/platforms"/*/; do
    [[ -d "$p" ]] || continue
    name="$(basename "$p" | tr '[:upper:]' '[:lower:]')"
    [[ "$name" == "tizen-$version" ]] || continue
    for d in "$p"*/; do
      [[ -d "$d" ]] || continue
      name="$(basename "$d")"
      case "$name" in common|tv|tv-samsung*) continue ;; esac
      for e in "$d"* "$d".[!.]*; do
        [[ -e "$e" ]] || continue
        [[ "$(basename "$e")" == "samples" ]] && continue
        out="${out:+$out, }$name"
        break
      done
    done
  done
  echo "${out:-tizen}"
}

# The TV profiles (tv-samsung*) of platforms/tizen-$2 that hold a payload,
# comma-joined, or "" — what a TV install records as its Profile.
tv_install_profiles() {
  local sdk="$1" version="$2" p d e name out=""
  for p in "$sdk/platforms"/*/; do
    [[ -d "$p" ]] || continue
    name="$(basename "$p" | tr '[:upper:]' '[:lower:]')"
    [[ "$name" == "tizen-$version" ]] || continue
    for d in "$p"tv-samsung*/; do
      [[ -d "$d" ]] || continue
      for e in "$d"* "$d".[!.]*; do
        [[ -e "$e" ]] || continue
        out="${out:+$out, }$(basename "$d")"
        break
      done
    done
  done
  echo "$out"
}

# Append one block to $SDK/.platform-installed unless every profile in $4
# (comma-separated) is already recorded for version $3.
#   $1 sdk  $2 target  $3 version  $4 profiles  $5 installed-by  [$6 source]
record_platform_install() {
  local sdk="$1" target="$2" version="$3" profiles="$4" by="$5" source="${6:-}"
  local p missing=false
  local -a list
  [[ -n "$version" && -n "$profiles" ]] || return 1
  IFS=',' read -ra list <<< "$profiles"
  for p in "${list[@]}"; do
    p="${p#"${p%%[![:space:]]*}"}"; p="${p%"${p##*[![:space:]]}"}"
    [[ -n "$p" ]] || continue
    platform_recorded "$sdk" "$version" "$p" || missing=true
  done
  [[ "$missing" == "true" ]] || return 0
  # A file whose last block lacks a newline would swallow the new first line.
  if [[ -s "$sdk/.platform-installed" && -n "$(tail -c 1 "$sdk/.platform-installed")" ]]; then
    echo >> "$sdk/.platform-installed"
  fi
  {
    # date -Iseconds is GNU only; this form works with BSD date (macOS) too.
    echo "Platform package installed at $(date +%Y-%m-%dT%H:%M:%S%z)"
    echo "Target: $target"
    echo "Platform version: $version"
    echo "Profile: $profiles"
    echo "Installed by: $by"
    [[ -z "$source" ]] || echo "Source: $source"
  } >> "$sdk/.platform-installed"
}

# An SDK whose TV extension was installed before the TV installers wrote
# records has only .tv-sdk-installed. Turn it into a record before a new TV
# install replaces that marker, so the earlier TV version keeps being reported
# (the same inference as recordedPlatformProfiles in lib/core/sdk.js): its
# "TV milestone version" (a ZIP install, which also wrote "Source:"), else the
# newest version with a tv-samsung payload (the online install). Does nothing
# when a TV profile is already recorded or the marker is missing.
migrate_tv_sdk_marker() {
  local sdk="$1" marker="$1/.tv-sdk-installed" version="" source="" profiles p name
  [[ -f "$marker" ]] || return 0
  if platform_records "$sdk" | awk '$2 == "tv" || $2 ~ /^tv-samsung/ { f = 1 } END { exit !f }'; then
    return 0
  fi
  version="$(sed -n 's/^TV milestone version:[[:space:]]*\([0-9][0-9]*\.[0-9][0-9]*\).*/\1/p' "$marker" | head -1)"
  source="$(sed -n 's/^Source:[[:space:]]*//p' "$marker" | tr -d '\r' | head -1)"
  if [[ -z "$version" || -z "$(tv_install_profiles "$sdk" "$version")" ]]; then
    version=""
    for p in "$sdk/platforms"/*/; do
      [[ -d "$p" ]] || continue
      name="$(basename "$p" | tr '[:upper:]' '[:lower:]')"
      [[ "$name" =~ ^tizen-([0-9]+\.[0-9]+)$ ]] || continue
      [[ -n "$(tv_install_profiles "$sdk" "${BASH_REMATCH[1]}")" ]] || continue
      if [[ -z "$version" ]] || version_gt "${BASH_REMATCH[1]}" "$version"; then
        version="${BASH_REMATCH[1]}"
      fi
    done
  fi
  [[ -n "$version" ]] || return 0
  profiles="$(tv_install_profiles "$sdk" "$version")"
  if [[ -n "$source" ]]; then
    record_platform_install "$sdk" "TV-SAMSUNG ZIP" "$version" "$profiles" tv-sdk-install-from-zip "$source"
  else
    record_platform_install "$sdk" "TV-SAMSUNG-Public" "$version" "$profiles" tv-sdk-install
  fi
}

# An SDK installed before sdk-install wrote records has its base platform
# unrecorded; readers count it while no "Installed by: sdk-install" block
# exists (recordedPlatformProfiles in lib/core/sdk.js). Record it before a new
# sdk-install run writes its own block, or that platform would drop out of
# the report: the newest version that platform_installed holds (non-TV
# payload, no unfinished install) and that no non-TV block records yet. Does
# nothing on a fresh SDK or once an sdk-install block exists. Call it before
# the run changes platforms/, so the version just installed is not mistaken
# for the old base, and only for an SDK whose previous install completed
# (sdk.info existed): a failed run's half-filled platform is not installed.
migrate_base_platform_record() {
  local sdk="$1" p name v base=""
  if platform_record_blocks "$sdk" | awk -F'\t' '$2 == "sdk-install" { f = 1 } END { exit !f }'; then
    return 0
  fi
  for p in "$sdk/platforms"/*/; do
    [[ -d "$p" ]] || continue
    name="$(basename "$p" | tr '[:upper:]' '[:lower:]')"
    [[ "$name" =~ ^tizen-([0-9]+\.[0-9]+)$ ]] || continue
    v="${BASH_REMATCH[1]}"
    platform_installed "$sdk" "$v" || continue
    if platform_records "$sdk" | awk -v v="$v" '$1 == v && $2 != "tv" && $2 !~ /^tv-samsung/ { f = 1 } END { exit !f }'; then
      continue
    fi
    if [[ -z "$base" ]] || version_gt "$v" "$base"; then base="$v"; fi
  done
  [[ -n "$base" ]] || return 0
  record_platform_install "$sdk" "TIZEN-$base" "$base" "$(platform_install_profiles "$sdk" "$base")" sdk-install
}

# Is X.Y $1 newer than X.Y $2?
version_gt() {
  local a1="${1%%.*}" a2="${1#*.}" b1="${2%%.*}" b2="${2#*.}"
  (( a1 > b1 || (a1 == b1 && a2 > b2) ))
}

# ----------------------------------------------------------------------------
# Package install scripts (install.sh inside an SDK package zip), which the
# Tizen Studio package manager runs after extracting. The SDK installer and
# the updater keep them as <sdk>/.package/<pkg>.install.sh and then call
# run_package_scripts. The PowerShell counterpart is in lib/common.ps1.
#
# What to do with each:
#   run   - changes only the SDK folder or the user's shell profile
#   admin - needs sudo (emulator networking, KVM service, bundled .deb files,
#           kernel extensions, HAXM); the user is told how to run it
#   skip  - desktop/menu shortcuts, IDE branding, default emulator VM, and any
#           package not reviewed yet
# ----------------------------------------------------------------------------
package_script_kind() {
  case "$1" in
    efl-tools|*-efl-tools|tizen-core|*-tidlc|sdb|tuntaposx) echo run ;;
    *-emulator-qemu-x86|emulator-supplements|heaptrack-prerequisites|webkit-prerequisites|intelhaxm) echo admin ;;
    *) echo skip ;;
  esac
}

ADMIN_SCRIPTS_DIR=".package/admin-scripts"

# Host OS ID from /etc/os-release ("ubuntu"), empty when unknown.
host_os_id() {
  if [ -r /etc/os-release ]; then
    (. /etc/os-release && echo "${ID:-}")
  fi
}

# The command the user runs for an admin package script. The scripts write
# temporary files to the current directory and call sudo themselves. They
# also read variables the Tizen Studio package manager exports: the
# *-prerequisites ones call "$TSUDO", emulator-supplements enables the KVM
# service at boot only when OS_NAME is ubuntu.
# Arguments: $1 = SDK path, $2 = package name, $3 = script path
admin_script_command() {
  local env=""
  case "$2" in
    *-prerequisites) env="TSUDO=sudo " ;;
    emulator-supplements)
      local os_id
      os_id="$(host_os_id)"
      [ -z "$os_id" ] || env="OS_NAME=$os_id "
      ;;
  esac
  local sdk script
  sdk="$(shell_quote "$1")"
  script="$(shell_quote "$3")"
  printf '(cd "$(mktemp -d)" && INSTALLED_PATH=%s %sbash %s) && rm -f %s' \
    "$sdk" "$env" "$script" "$script"
}

# Single-quote $1 for a POSIX shell. Unlike printf %q, bash 3.2 (macOS) keeps
# non-ASCII characters readable instead of writing them as octal escapes.
shell_quote() {
  local squote="'"
  printf "'%s'" "${1//$squote/$squote\\$squote$squote}"
}

# Print PACKAGE_SCRIPT_NEEDS_ADMIN=<command> for every admin script still
# pending under $1 (the SDK path); the user's command removes it once it runs.
print_admin_script_commands() {
  local sdk="$1" script
  for script in "$sdk/$ADMIN_SCRIPTS_DIR"/*.install.sh; do
    [ -f "$script" ] || continue
    echo "PACKAGE_SCRIPT_NEEDS_ADMIN=$(admin_script_command "$sdk" "$(basename "$script" .install.sh)" "$script")"
  done
}

# Handle every kept package install script under $1 (the SDK path). A failed
# script is a warning, not a failed install, as in the Tizen Studio package
# manager. Admin scripts move to $ADMIN_SCRIPTS_DIR and their command is
# printed as PACKAGE_SCRIPT_NEEDS_ADMIN=<command>.
run_package_scripts() {
  local sdk="$1" script pkg rc tmp cmd
  local admin_dir="$sdk/$ADMIN_SCRIPTS_DIR"
  for script in "$sdk"/.package/*.install.sh; do
    [ -f "$script" ] || continue
    pkg="$(basename "$script" .install.sh)"
    case "$(package_script_kind "$pkg")" in
      run)
        log_info "Running $pkg install script"
        tmp="$(mktemp -d)"
        chmod +x "$script"
        rc=0
        (cd "$tmp" && INSTALLED_PATH="$sdk" "$script" </dev/null >&2) || rc=$?
        rm -rf "$tmp"
        if [ "$rc" -eq 0 ]; then
          log_success "$pkg install script done"
        else
          log_warning "$pkg install script failed (exit $rc); the package files are installed"
        fi
        rm -f "$script"
        ;;
      admin)
        mkdir -p "$admin_dir"
        mv -f "$script" "$admin_dir/$pkg.install.sh"
        cmd="$(admin_script_command "$sdk" "$pkg" "$admin_dir/$pkg.install.sh")"
        log_warning "$pkg install script needs administrator rights and was not run. Run: $cmd"
        echo "PACKAGE_SCRIPT_NEEDS_ADMIN=$cmd"
        ;;
      *)
        log_info "$pkg install script not run (only reviewed scripts run)"
        rm -f "$script"
        ;;
    esac
  done
}
