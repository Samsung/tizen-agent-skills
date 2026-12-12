#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Samsung Electronics Co., Ltd.

# tizen-platform-install.sh
# Tizen platform package installer for Linux/macOS
#
# - Reads the CDN mirror URL from {SDK_PATH}/.package/repository.info
#   (falls back to the official repo if the file is missing)
# - Downloads pkg_list from the Tizen package repository
# - Auto-detects the latest TIZEN-X.Y platform (or uses --platform-version)
# - Resolves TIZEN-{version} and its Install-dependency packages
# - Downloads each from (repo + Path) and merges data/ into the SDK root
# - Records the version in .platform-installed on success (.platform-installing-X.Y while in progress)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/common.sh"
require_bash4 "$@"

# Package repository (base URL for pkg_list and binary zip)
# Falls back to the official repo if repository.info is missing.
PKG_REPO="https://download.tizen.org/sdk/tizenstudio/official"

# Detect OS
OS="$(uname -s)"
case "$OS" in
    Linux*) PKG_OS="ubuntu-64" ;;
    Darwin*) PKG_OS="macos-64" ;;
    MINGW*|MSYS*|CYGWIN*)
        PKG_OS="windows-64"
        log_warn "Running in Windows Git Bash/MSYS2 — consider using the PowerShell script (.ps1) instead."
        ;;
    *) log_error "Unsupported OS: $OS"; exit 1 ;;
esac

# Defaults (get_sdk_path: TIZEN_SDK_PATH -> ~/.tizen.sdk.path.config -> ~/tizen-sdk)
SDK_PATH="$(get_sdk_path)"
PLATFORM_VERSION=""
FORCE=false
DOWNLOAD_JOBS=4
DRY_RUN=false

# Parse arguments
while [[ $# -gt 0 ]]; do
    case "$1" in
        --sdk-path=*)          SDK_PATH="${1#*=}"; shift ;;
        --sdk-path)            SDK_PATH="$2"; shift 2 ;;
        --platform-version=*)  PLATFORM_VERSION="${1#*=}"; shift ;;
        --platform-version)    PLATFORM_VERSION="$2"; shift 2 ;;
        --force)               FORCE=true; shift ;;
        --download-jobs)       DOWNLOAD_JOBS="${2:-}"; validate_download_jobs "$DOWNLOAD_JOBS" || exit 2; shift 2 ;;
        --download-jobs=*)     DOWNLOAD_JOBS="${1#*=}"; validate_download_jobs "$DOWNLOAD_JOBS" || exit 2; shift ;;
        --dry-run)             DRY_RUN=true; shift ;;
        --help|-h)
            cat <<EOF
Tizen platform package installer

Usage: $0 [OPTIONS]

Options:
  --sdk-path <path>          Tizen SDK installation path
                              (default: TIZEN_SDK_PATH / ~/.tizen.sdk.path.config / ~/tizen-sdk)
  --platform-version <ver>   Tizen platform version (e.g., "10.0", "11.0"). **Required.**
  --force                     Force reinstall even if platform package is already installed
  --dry-run                   Resolve and list packages only (no download/install)
  --help                      Show this help

What it does:
  1) Verifies Tizen SDK is installed (sdk.info exists)
  2) Reads repository.info for the CDN mirror URL
  3) Downloads/parses \${PKG_REPO}/pkg_list_\${PKG_OS}
  4) Auto-detects latest TIZEN-X.Y platform (or uses --platform-version)
  5) Resolves TIZEN-{version} and its Install-dependency packages
  6) Downloads each from (repo + Path) and merges data/ into the SDK root
  7) Records TIZEN-X.Y in .platform-installed on success (.platform-installing-X.Y marks a run in progress)
EOF
            exit 0 ;;
        *) log_error "Unknown option: $1"; exit 1 ;;
    esac
done

# Validate required --platform-version
if [[ -z "$PLATFORM_VERSION" ]]; then
    log_error "--platform-version is required. Specify the Tizen platform version to install (e.g., 10.0, 11.0)."
    log_error "Usage: $0 --platform-version <version> [--sdk-path <path>] [--force] [--dry-run]"
    exit 1
fi

# Wall-clock timer for the whole run, printed at every real exit point below.
SCRIPT_START=$SECONDS

log_info "Tizen platform package installer started"
log_info "SDK path: $SDK_PATH"
log_info "Platform version: $PLATFORM_VERSION"
log_info "Detected OS: $OS (pkg_list: pkg_list_$PKG_OS)"

# Verify Tizen SDK is installed
SDK_INFO_PATH="${SDK_PATH}/sdk.info"
if [[ ! -f "$SDK_INFO_PATH" ]]; then
    log_error "Tizen SDK is NOT installed at $SDK_PATH (sdk.info not found)"
    log_error "Platform package installation requires Tizen SDK to be installed first."
    log_error "Run the tizen-sdk-install skill to install Tizen SDK, then retry."
    exit 1
fi
log_ok "Tizen SDK found: $SDK_PATH (sdk.info exists)"

# Verify .package directory exists
PKG_INFO_DIR="${SDK_PATH}/.package"
if [[ ! -d "$PKG_INFO_DIR" ]]; then
    log_error "No .package directory found at $SDK_PATH"
    log_error "The SDK may not have been installed properly."
    exit 1
fi
log_ok "Package directory found: $PKG_INFO_DIR"

# .platform-installed is a history of completed installs (one block per
# version); .platform-installing-X.Y marks a run that has not finished yet.
PLATFORM_PKG_MARKER="${SDK_PATH}/.platform-installed"

# Skip when THIS version is already installed (platform_installed,
# lib/common.sh). Other installed versions do not matter: several TIZEN-X.Y
# live side by side. Without --platform-version the version is resolved from
# pkg_list below and checked again there.
if [[ -n "$PLATFORM_VERSION" && "$FORCE" == "false" ]] && platform_installed "$SDK_PATH" "$PLATFORM_VERSION"; then
    # Asked for explicitly, so it belongs in the record even when an earlier
    # install (e.g. the base SDK's) did not write one.
    record_platform_install "$SDK_PATH" "TIZEN-$PLATFORM_VERSION" "$PLATFORM_VERSION" \
        "$(platform_install_profiles "$SDK_PATH" "$PLATFORM_VERSION")" platform-install || true
    log_ok "Platform package TIZEN-$PLATFORM_VERSION is already installed: $SDK_PATH/platforms/tizen-$PLATFORM_VERSION"
    log_info "To reinstall, run again with --force"
    exit 0
fi

# -----------------------------------------------------------------------------
# Read repository.info to use the same CDN mirror that was selected during install
# -----------------------------------------------------------------------------
REPO_INFO_FILE="${PKG_INFO_DIR}/repository.info"
if [[ -f "$REPO_INFO_FILE" ]]; then
    while IFS='=' read -r key value; do
        [[ "$key" =~ ^[[:space:]]*# ]] && continue
        [[ -z "$key" ]] && continue
        key="$(echo "$key" | xargs)"
        value="$(echo "$value" | xargs)"
        if [[ "$key" == "Repository" && -n "$value" ]]; then
            PKG_REPO="$value"
            log_ok "Using repository from repository.info: $PKG_REPO"
            break
        fi
    done < "$REPO_INFO_FILE"
else
    log_warn "repository.info not found — falling back to official repo: $PKG_REPO"
fi

# -----------------------------------------------------------------------------
# Download pkg_list
# -----------------------------------------------------------------------------
WORKDIR="$(mktemp -d -t tizen-platform-pkg-XXXXXX)"
PKGLIST="${WORKDIR}/pkg_list"
PKGLIST_URL="${PKG_REPO}/pkg_list_${PKG_OS}"

log_info "Downloading package list: $PKGLIST_URL"
if ! curl -fsSL --connect-timeout 180 -o "$PKGLIST" "$PKGLIST_URL"; then
    log_error "Failed to download pkg_list from $PKGLIST_URL"
    rm -rf "$WORKDIR"
    exit 1
fi
log_ok "Package list downloaded successfully"

# -----------------------------------------------------------------------------
# Parse pkg_list into associative arrays
# -----------------------------------------------------------------------------
declare -A PKG_PATH PKG_VERSION PKG_DEPS

CUR=""
while IFS= read -r line; do
    if [[ "$line" =~ ^Package\ :\ (.+)$ ]]; then
        CUR="${BASH_REMATCH[1]//$'\r'/}"
        if [[ -z "${PKG_PATH[$CUR]+x}" ]]; then
            PKG_PATH[$CUR]=""
            PKG_VERSION[$CUR]=""
            PKG_DEPS[$CUR]=""
        fi
    elif [[ -n "$CUR" ]]; then
        if [[ "$line" =~ ^Version\ :\ (.+)$ ]] && [[ -z "${PKG_VERSION[$CUR]}" ]]; then
            PKG_VERSION[$CUR]="${BASH_REMATCH[1]//$'\r'/}"
            PKG_VERSION[$CUR]="${PKG_VERSION[$CUR]#"${PKG_VERSION[$CUR]%%[![:space:]]*}"}"
        elif [[ "$line" =~ ^Path\ :\ (.+)$ ]] && [[ -z "${PKG_PATH[$CUR]}" ]]; then
            PKG_PATH[$CUR]="${BASH_REMATCH[1]//$'\r'/}"
            PKG_PATH[$CUR]="${PKG_PATH[$CUR]#"${PKG_PATH[$CUR]%%[![:space:]]*}"}"
        elif [[ "$line" =~ ^Install-dependency\ :\ (.+)$ ]] && [[ -z "${PKG_DEPS[$CUR]}" ]]; then
            DEPS_STR="${BASH_REMATCH[1]//$'\r'/}"
            DEPS=""
            IFS=',' read -ra DEP_ENTRIES <<< "$DEPS_STR"
            for entry in "${DEP_ENTRIES[@]}"; do
                e="$(echo "$entry" | sed 's/\[.*\]//' | xargs)"
                if [[ -n "$e" ]]; then
                    if [[ -z "$DEPS" ]]; then
                        DEPS="$e"
                    else
                        DEPS="$DEPS $e"
                    fi
                fi
            done
            PKG_DEPS[$CUR]="$DEPS"
        fi
    fi
done < "$PKGLIST"

log_ok "Parsed ${#PKG_PATH[@]} packages from pkg_list"

# -----------------------------------------------------------------------------
# Determine platform version and target platform package
# -----------------------------------------------------------------------------
if [[ -n "$PLATFORM_VERSION" ]]; then
    TARGET_PACKAGE="TIZEN-${PLATFORM_VERSION}"
    log_info "Using specified platform version: $PLATFORM_VERSION"
else
    # Auto-detect the latest TIZEN-X.Y platform. pkg_list is RFC822-style
    # blocks ("Package : X" / "Version : Y" one per line), not a TSV table —
    # `cut -f1 "$PKGLIST"` on that format returns each whole "Package : X"
    # line unchanged (no tab to cut on), which never matches
    # `^TIZEN-[0-9]+\.[0-9]+$` and always reported "no platforms found",
    # even when they were present. PKG_PATH's keys are the actual package
    # names already parsed out above, so filter those instead.
    platforms="$(printf '%s\n' "${!PKG_PATH[@]}" | grep -E '^TIZEN-[0-9]+\.[0-9]+$' | sed -E 's/^TIZEN-//' \
                 | sort -t. -k1,1n -k2,2n || true)"
    if [[ -z "$platforms" ]]; then
        log_error "No TIZEN platforms (TIZEN-X.Y) found in pkg_list"
        rm -rf "$WORKDIR"
        exit 1
    fi

    log_info "Available Tizen platforms:"
    while IFS= read -r v; do
        log_info "    - TIZEN-$v"
    done <<< "$platforms"

    latest="$(echo "$platforms" | tail -1)"
    PLATFORM_VERSION="$latest"
    TARGET_PACKAGE="TIZEN-${latest}"
    log_ok "Auto-detected latest platform: TIZEN-$latest → target: $TARGET_PACKAGE"
fi

# Verify target package exists
if [[ -z "${PKG_PATH[$TARGET_PACKAGE]+x}" ]]; then
    log_error "Target package not found in pkg_list: $TARGET_PACKAGE"
    log_error "Available TIZEN packages:"
    for key in "${!PKG_PATH[@]}"; do
        if [[ "$key" =~ ^TIZEN-[0-9]+\.[0-9]+$ ]]; then
            log_error "  - $key"
        fi
    done
    rm -rf "$WORKDIR"
    exit 1
fi

log_ok "Target package found: $TARGET_PACKAGE (version ${PKG_VERSION[$TARGET_PACKAGE]})"

# The auto-detected version may already be installed too.
if [[ "$FORCE" == "false" ]] && platform_installed "$SDK_PATH" "$PLATFORM_VERSION"; then
    record_platform_install "$SDK_PATH" "TIZEN-$PLATFORM_VERSION" "$PLATFORM_VERSION" \
        "$(platform_install_profiles "$SDK_PATH" "$PLATFORM_VERSION")" platform-install "$PKG_REPO" || true
    log_ok "Platform package TIZEN-$PLATFORM_VERSION is already installed: $SDK_PATH/platforms/tizen-$PLATFORM_VERSION"
    log_info "To reinstall, run again with --force"
    rm -rf "$WORKDIR"
    exit 0
fi

# -----------------------------------------------------------------------------
# Recursively resolve dependencies
# -----------------------------------------------------------------------------
declare -A SEEN
RESOLVED=()

# Metas whose closure is the SDK-WIDE baseline (VS tools add-ons, tizen-core,
# the C# CLI, certificate tools, ...). They are legitimate when the platform
# itself depends on them, but pulling them in through the shared-tool seed
# would turn "install the platform" into a 30-package SDK refresh — keeping
# those current is tizen-update-package's job, not this script's.
declare -A SHARED_SEED_EXCLUDE=( [BASELINE-COMMON]=1 )

# resolve_from <seed> [exclude]   ("exclude" honours SHARED_SEED_EXCLUDE)
resolve_from() {
    local seed="$1" mode="${2:-}"
    QUEUE=("$seed")
    while [[ ${#QUEUE[@]} -gt 0 ]]; do
        CUR_PKG="${QUEUE[0]}"
        QUEUE=("${QUEUE[@]:1}")
        if [[ -n "${SEEN[$CUR_PKG]+x}" ]]; then continue; fi
        if [[ "$mode" == "exclude" && -n "${SHARED_SEED_EXCLUDE[$CUR_PKG]+x}" ]]; then continue; fi
        SEEN[$CUR_PKG]=1
        RESOLVED+=("$CUR_PKG")
        if [[ -n "${PKG_DEPS[$CUR_PKG]+x}" ]]; then
            for dep in ${PKG_DEPS[$CUR_PKG]}; do
                if [[ -z "${SEEN[$dep]+x}" ]]; then
                    QUEUE+=("$dep")
                fi
            done
        fi
    done
}

resolve_from "$TARGET_PACKAGE"

# TIZEN-X.Y's closure includes TIZEN-X.Y-Emulator, so a platform install also
# delivers that platform's em-plugin-tizen.jar — but the shared emulator tools
# (emulator-manager, emulator-control-panel, sdb, ...) live under the SEPARATE
# "Emulator" meta package and are never in this closure. A new platform's
# plugin can therefore require a newer shared manager than the one installed
# with an older platform (observed as NoSuchFieldError: isVirgl on tizen-11.0).
#
# Widen the closure with the Emulator tools, but as SYNC-ONLY: packages reached
# only through this seed refresh an EXISTING install to the repo version and are
# never installed fresh — sync keeps things consistent, it does not grow the SDK.
# The SDK-wide baseline metas are excluded (see SHARED_SEED_EXCLUDE), so this
# adds the emulator tools themselves, not a whole-SDK refresh.
declare -A SHARED_SYNC_ONLY
if [[ -n "${PKG_PATH[Emulator]+x}" ]]; then
    BEFORE=${#RESOLVED[@]}
    resolve_from "Emulator" exclude
    for pkg in "${RESOLVED[@]:$BEFORE}"; do
        SHARED_SYNC_ONLY[$pkg]=1
    done
    log_info "Shared 'Emulator' tools added to the resolve set (sync-only, ${#SHARED_SYNC_ONLY[@]} pkgs): ${!SHARED_SYNC_ONLY[*]}"
else
    log_warn "'Emulator' meta package not found in pkg_list — shared tools will not be checked for staleness."
fi

TOTAL=${#RESOLVED[@]}
log_ok "Total resolved packages: $TOTAL"

# Dry-run: list only
if [[ "$DRY_RUN" == "true" ]]; then
    log_warn "[DRY-RUN] The following packages would be installed (no download/install):"
    n=0
    for pkg in "${RESOLVED[@]}"; do
        n=$((n+1))
        p="${PKG_PATH[$pkg]:-<no-binary>}"
        tag=""
        [[ -n "${SHARED_SYNC_ONLY[$pkg]+x}" ]] && tag=" [shared sync-only]"
        printf "  %3d. %-48s %s%s\n" "$n" "$pkg" "$p" "$tag"
    done
    rm -rf "$WORKDIR"
    log_info "Total time: $(format_duration $((SECONDS - SCRIPT_START)))"
    exit 0
fi

# Mark the run in progress before anything lands under platforms/: until it
# succeeds, a half-filled platforms/tizen-X.Y must not count as installed.
# A failed or interrupted run leaves the marker; re-running resumes it.
PLATFORM_INSTALLING_MARKER="${SDK_PATH}/.platform-installing-${PLATFORM_VERSION}"
echo "Platform install started at $(date -Iseconds)" > "$PLATFORM_INSTALLING_MARKER"

# -----------------------------------------------------------------------------
# Download and merge each package
# -----------------------------------------------------------------------------
DOWNLOAD_QUEUE="$WORKDIR/download.queue"
DOWNLOAD_RESULTS="$WORKDIR/downloads"
: > "$DOWNLOAD_QUEUE"

IDX=0; OK=0; SKIP=0; FAIL=0
# Pass 1: decide skips (shared-sync-only / same version / meta) BEFORE anything
# is downloaded, so a re-run only fetches what it will actually install.
WORK_ITEMS=()   # "<idx>\t<pkg>" per package that needs download + install
for pkg in "${RESOLVED[@]}"; do
    IDX=$((IDX+1))

    MANIFEST_FILE="${PKG_INFO_DIR}/${pkg}.manifest"

    # Shared-tool sync never installs something new — it only refreshes what
    # this SDK already has. A package reached solely through the "Emulator"
    # seed and not present locally is simply not part of this installation.
    if [[ -n "${SHARED_SYNC_ONLY[$pkg]+x}" && ! -f "$MANIFEST_FILE" ]]; then
        log_info "[$IDX/$TOTAL] $pkg: shared tool not previously installed — skip (sync refreshes existing installs only)"
        SKIP=$((SKIP+1))
        continue
    fi

    # Skip if already installed (manifest exists with same version) and not force
    if [[ -f "$MANIFEST_FILE" && "$FORCE" == "false" ]]; then
        # Read version from existing manifest
        INSTALLED_VERSION=""
        while IFS= read -r mline; do
            # Separator/spacing tolerant and trimmed at BOTH ends, matching the
            # PowerShell side's regex + .Trim(). Manifests are copied verbatim
            # out of the repo's package zips, so their exact spacing is not ours
            # to guarantee: with a leading-only trim, a "Version : 1.2.3  " line
            # yielded "1.2.3  ", which can never equal the repo value — that
            # package would have re-downloaded on every single run.
            if [[ "$mline" =~ ^Version[[:space:]]*:[[:space:]]*(.+)$ ]]; then
                INSTALLED_VERSION="${BASH_REMATCH[1]//$'\r'/}"
                INSTALLED_VERSION="${INSTALLED_VERSION#"${INSTALLED_VERSION%%[![:space:]]*}"}"
                INSTALLED_VERSION="${INSTALLED_VERSION%"${INSTALLED_VERSION##*[![:space:]]}"}"
                break
            fi
        done < "$MANIFEST_FILE"

        # Compare with version from pkg_list
        REPO_VERSION="${PKG_VERSION[$pkg]:-}"
        if [[ -n "$INSTALLED_VERSION" && -n "$REPO_VERSION" && "$INSTALLED_VERSION" == "$REPO_VERSION" ]]; then
            log_info "[$IDX/$TOTAL] $pkg already installed (version $INSTALLED_VERSION), skip"
            SKIP=$((SKIP+1))
            continue
        else
            log_info "[$IDX/$TOTAL] $pkg: installed=$INSTALLED_VERSION repo=$REPO_VERSION, updating"
        fi
    fi

    REL_PATH="${PKG_PATH[$pkg]:-}"
    if [[ -z "$REL_PATH" ]]; then
        log_warn "[$IDX/$TOTAL] $pkg: no binary path (meta/skip)"
        SKIP=$((SKIP+1))
        continue
    fi

    printf '%s\t%s\t%s\n' "$pkg" "${PKG_REPO}${REL_PATH}" "$WORKDIR/$(basename "$REL_PATH")" >> "$DOWNLOAD_QUEUE"
    WORK_ITEMS+=("$IDX"$'\t'"$pkg")
done

log_info "Downloading packages with $DOWNLOAD_JOBS parallel workers..."
DOWNLOAD_START=$SECONDS
download_queue_parallel "$DOWNLOAD_QUEUE" "$DOWNLOAD_JOBS" "$DOWNLOAD_RESULTS"
log_info "Download phase took $(format_duration $((SECONDS - DOWNLOAD_START)))"
EXTRACT_START=$SECONDS

# Pass 2: extract + merge the packages queued above.
for work_item in ${WORK_ITEMS[@]+"${WORK_ITEMS[@]}"}; do
    IDX="${work_item%%$'\t'*}"
    pkg="${work_item#*$'\t'}"
    REL_PATH="${PKG_PATH[$pkg]}"
    URL="${PKG_REPO}${REL_PATH}"
    ZIP="${WORKDIR}/$(basename "$REL_PATH")"
    log_info "[$IDX/$TOTAL] Processing downloaded $pkg ..."
    if [[ "$(download_queue_status "$pkg" "$DOWNLOAD_RESULTS")" != "OK" ]]; then
        log_error "[$IDX/$TOTAL] Download failed: $URL"
        FAIL=$((FAIL+1))
        continue
    fi

    STAGE="${WORKDIR}/stage_${IDX}"
    rm -rf "$STAGE"
    mkdir -p "$STAGE"

    if ! unzip -qo "$ZIP" -d "$STAGE" 2>/dev/null; then
        log_error "[$IDX/$TOTAL] Extraction failed: $pkg"
        FAIL=$((FAIL+1))
        rm -f "$ZIP"
        rm -rf "$STAGE"
        continue
    fi

    # Merge data/ contents into the SDK root
    DATA_DIR="${STAGE}/data"
    if [[ -d "$DATA_DIR" ]]; then
        if [[ -n "$(ls -A "$DATA_DIR" 2>/dev/null)" ]]; then
            if ! cp -rf "$DATA_DIR"/* "$SDK_PATH"/ 2>/dev/null; then
                log_error "[$IDX/$TOTAL] Merge failed: $pkg"
                FAIL=$((FAIL+1))
                rm -f "$ZIP"
                rm -rf "$STAGE"
                continue
            fi
        else
            log_info "[$IDX/$TOTAL] $pkg: data/ is empty, skip merge"
        fi
    fi

    # Keep manifest record
    MANIFEST="${STAGE}/pkginfo.manifest"
    if [[ -f "$MANIFEST" ]]; then
        cp -f "$MANIFEST" "${PKG_INFO_DIR}/${pkg}.manifest"
    fi

    rm -f "$ZIP"
    rm -rf "$STAGE"
    OK=$((OK+1))
    log_ok "[$IDX/$TOTAL] $pkg installed"
done

log_info "Extraction phase took $(format_duration $((SECONDS - EXTRACT_START)))"
log_ok "Platform package result: OK $OK / skipped $SKIP / failed $FAIL (total $TOTAL)"

if [[ $FAIL -gt 0 ]]; then
    log_error "Some packages failed to install. Keeping $PLATFORM_INSTALLING_MARKER; re-run to resume."
    rm -rf "$WORKDIR"
    log_info "Total time: $(format_duration $((SECONDS - SCRIPT_START)))"
    exit 1
fi

# Completed: drop the in-progress marker and record the version and its
# profiles (record_platform_install, lib/common.sh: once per version and
# profile; the other entries stay).
rm -f "$PLATFORM_INSTALLING_MARKER"
record_platform_install "$SDK_PATH" "$TARGET_PACKAGE" "$PLATFORM_VERSION" \
    "$(platform_install_profiles "$SDK_PATH" "$PLATFORM_VERSION")" \
    platform-install "$PKG_REPO"
log_ok "TIZEN-$PLATFORM_VERSION recorded in $PLATFORM_PKG_MARKER"

rm -rf "$WORKDIR"
log_ok "Tizen platform package installation completed!"
log_info "Total time: $(format_duration $((SECONDS - SCRIPT_START)))"
exit 0
