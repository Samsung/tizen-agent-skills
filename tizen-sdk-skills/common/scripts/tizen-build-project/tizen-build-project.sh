#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Samsung Electronics Co., Ltd.


# Tizen project build script for Linux/macOS/WSL2
# Builds a Tizen project (Native, DotNET, or WebApp) and packages it

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../lib/common.sh"

PROJECT_PATH=""
BUILD_TYPE="Debug"
SIGN_PROFILE=""
# Empty = not given: Platform builds default to x86_64, Native builds keep the
# arch: in tizen_native_project.yaml.
ARCH=""
CLEAN="false"

HELP_TEXT=""

# ============================================================================
# Parsing Arguments
# ============================================================================

while [[ $# -gt 0 ]]; do
    case "$1" in
        -w|--proj-dir|--project)
            PROJECT_PATH="$2"
            shift 2
            ;;
        -b|--build-type)
            BUILD_TYPE="$2"
            shift 2
            ;;
        -s|--sign-profile)
            SIGN_PROFILE="$2"
            shift 2
            ;;
        -A|--arch)
            ARCH="$2"
            shift 2
            ;;
        --arch=*)
            ARCH="${1#*=}"
            shift
            ;;
        -c|--clean)
            CLEAN="true"
            shift
            ;;
        -h|--help)
            HELP_TEXT=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done


if [[ "$HELP_TEXT" == "true" ]]; then
    cat << 'EOF'
Usage: tizen-build-project.sh [options]

Options:
  -w, --proj-dir <path>     Project directory (required)
  -b, --build-type <type>   Build type: Debug (default), Release, Test
  -s, --sign-profile <name> Signing profile name (optional)
  -A, --arch <arch>         Target architecture: x86_64 (emulator), i586,
                            armv7l (32-bit ARM), aarch64 (64-bit ARM).
                            Platform: the GBS target (default x86_64).
                            Native: written to tizen_native_project.yaml
                            (armv7l -> arm, i586 -> x86) before tz build;
                            without it the yaml's arch is used.
                            Ignored for DotNET/WebApp/RPK.
  -c, --clean               Remove previous build output before building
                            (forces a full, non-incremental rebuild)
  -h, --help                Show this help message

Examples:
  # Build in Debug mode (default)
  ./tizen-build-project.sh -w /path/to/project

  # Build in Release mode
  ./tizen-build-project.sh -w /path/to/project -b Release

  # Build with custom signing profile
  ./tizen-build-project.sh -w /path/to/project -s my-profile

  # Force a full clean rebuild
  ./tizen-build-project.sh -w /path/to/project --clean

  # Platform (GBS) project for a 32-bit ARM device
  ./tizen-build-project.sh -w /path/to/platform-project -A armv7l

  # Native project for a 64-bit ARM device
  ./tizen-build-project.sh -w /path/to/native-project -A aarch64
EOF
    exit 0
fi

if [[ -z "$PROJECT_PATH" ]]; then
    echo "Error: Project directory is required (-w/--proj-dir)" >&2
    exit 1
fi

# Validate build type
if [[ ! "$BUILD_TYPE" =~ ^(Debug|Release|Test)$ ]]; then
    echo "Error: Invalid build type '$BUILD_TYPE'. Must be Debug, Release, or Test" >&2
    exit 1
fi

# Validate the architecture (same list as buildProject() in lib/core/project.js)
if [[ -n "$ARCH" && ! "$ARCH" =~ ^(armv7l|aarch64|i586|x86_64)$ ]]; then
    echo "Error: Invalid architecture '$ARCH'. Must be armv7l, aarch64, i586, or x86_64 (32-bit ARM -> armv7l, 64-bit ARM -> aarch64)" >&2
    exit 1
fi

# ============================================================================
# Utility Functions
# ============================================================================

# GBS platform project: packaging/*.spec (what `gbs build` builds from) plus a
# CMakeLists.txt at the root or up to three levels down — DALi projects keep it in
# build/tizen/CMakeLists.txt. Mirrors isPlatformProject() in lib/core/project.js.
has_gbs_layout() {
    local path="$1"
    [[ -d "$path/packaging" && -n "$(ls "$path/packaging/"*.spec 2>/dev/null)" ]] || return 1
    [[ -f "$path/CMakeLists.txt" ]] && return 0
    [[ -n "$(find "$path" -maxdepth 3 \( -name .git -o -name node_modules \) -prune -o -type f -name CMakeLists.txt -print -quit 2>/dev/null)" ]]
}

has_project_config() {
    local path="$1"
    # Standard Tizen SDK project types — every marker detect_project_type() can classify
    # (project_def.prop is the Tizen Studio native marker; index.html alone is too loose).
    [[ -f "$path/tizen_native_project.yaml" || -f "$path/tizen_dotnet_project.yaml" || -f "$path/tizen_resource_project.yaml" || -f "$path/project_def.prop" || -f "$path/config.xml" || -n "$(ls "$path"/*.csproj 2>/dev/null)" ]] && return 0
    # GBS platform project (no .project/.tproject). tizen-manifest.xml + CMakeLists.txt
    # alone is NOT a marker — ordinary Native apps also carry tizen-manifest.xml, and
    # only packaging/*.spec makes a project GBS-buildable.
    has_gbs_layout "$path" && return 0
    return 1
}


verify_project_path() {
    local path="$1"

    if [[ ! -d "$path" ]]; then
        log_error "Project directory not found: $path"
        return 1
    fi

    if ! has_project_config "$path"; then
        # .NET Tizen templates commonly scaffold Solution/ProjectName/ — the manifest lives
        # one level below the solution folder a user is likely to point at. Auto-descend
        # into it if exactly one immediate subdirectory has a config file.
        local candidates=()
        local d
        for d in "$path"/*/; do
            [[ -d "$d" ]] || continue
            has_project_config "$d" && candidates+=("${d%/}")
        done

        if [[ ${#candidates[@]} -eq 1 ]]; then
            log_info "No project config directly in '$path' — using nested project folder: ${candidates[0]}"
            path="${candidates[0]}"
        elif [[ ${#candidates[@]} -gt 1 ]]; then
            log_error "Project configuration not found in '$path', and multiple nested project folders were found (${candidates[*]}). Pass the exact project folder."
            return 1
        else
            log_error "Project configuration not found. Not a valid Tizen project."
            return 1
        fi
    fi

    to_absolute_path "$path"
}

detect_project_type() {
    local path="$1"

    if [[ -f "$path/tizen_resource_project.yaml" ]]; then
        echo "RPK"
    elif [[ -f "$path/tizen_dotnet_project.yaml" ]] || [[ -n "$(ls "$path"/*.csproj 2>/dev/null)" ]]; then
        echo "DotNET"
    elif [[ -f "$path/tizen_native_project.yaml" ]] || [[ -f "$path/project_def.prop" ]]; then
        echo "Native"
    elif [[ -f "$path/config.xml" ]] || [[ -f "$path/index.html" ]]; then
        echo "WebApp"
    elif has_gbs_layout "$path"; then
        # GBS platform project: packaging/*.spec + CMakeLists.txt (no .project/.tproject).
        # This is the ONLY route to a GBS build; it mirrors isPlatformProject() in
        # lib/core/project.js. Native/DotNET/WebApp/RPK never use GBS.
        echo "Platform"
    else
        echo "Unknown"
    fi
}


# Remove previous build output so the next build is a full rebuild.
# Incremental state for tz builds lives in the per-build-type output dirs
# (Debug/, Release/, Test/); .NET builds also keep intermediates in bin/ and obj/.
# Only fixed, well-known directory names inside the verified project dir are
# removed — never anything derived from user input.
clean_build_outputs() {
    local project_path="$1"
    local project_type="$2"

    log_section "Cleaning previous build output (--clean)"

    local dirs=("Debug" "Release" "Test" ".buildResult")
    if [[ "$project_type" == "DotNET" ]]; then
        dirs+=("bin" "obj")
    fi

    local removed=0
    local failed=()
    local d
    for d in "${dirs[@]}"; do
        if [[ -d "$project_path/$d" || -L "$project_path/$d" ]]; then
            # rm -rf unlinks a symlink without traversing it; tolerate rm
            # errors here (|| true) and verify the result explicitly below.
            rm -rf "$project_path/$d" 2>/dev/null || true
            if [[ -e "$project_path/$d" ]]; then
                failed+=("$project_path/$d")
            else
                log_info "Removed: $project_path/$d"
                removed=$((removed + 1))
            fi
        fi
    done

    # A locked/undeletable file leaves the directory partially populated;
    # continuing would produce an incremental build the caller believes was
    # clean — the exact silent wrong answer --clean exists to prevent.
    if [[ ${#failed[@]} -gt 0 ]]; then
        log_error "Clean failed — could not fully remove: ${failed[*]}"
        log_error "A file inside is likely locked by a running process. Close it and re-run."
        log_error "Aborting the build: continuing after a partial clean would silently produce an incremental (non-clean) build."
        exit 5
    fi

    if [[ $removed -eq 0 ]]; then
        log_info "No previous build output found — nothing to clean"
    else
        log_ok "Cleaned $removed build output director$([[ $removed -eq 1 ]] && echo "y" || echo "ies")"
    fi
}

# Resolve the GBS executable using a 3-level fallback:
#   1. tizen-cli plugin providing GBS
#   2. system-installed gbs on PATH
#   3. neither — print install guidance and return 1
#
# Echoes the gbs command string on success; returns 1 on failure (with guidance
# already printed to stderr).
resolve_gbs() {
    # 1) Check tizen-cli plugin for GBS
    local tizen_cli_gbs=""
    if command -v tizen-cli >/dev/null 2>&1; then
        # Check if a gbs-related plugin is installed
        local plugin_list
        plugin_list=$(tizen-cli plugin list 2>/dev/null || true)
        if echo "$plugin_list" | grep -qi "gbs"; then
            tizen_cli_gbs="tizen-cli gbs"
            log_info "Using GBS from tizen-cli plugin"
            echo "$tizen_cli_gbs"
            return 0
        fi
    fi

    # 2) Check system-installed gbs
    if command -v gbs >/dev/null 2>&1; then
        local sys_gbs
        sys_gbs=$(command -v gbs)
        log_info "Using system-installed GBS: $sys_gbs"
        echo "gbs"
        return 0
    fi

    # 3) Neither found — print install guidance
    log_error "GBS is not available. GBS is required to build platform (GBS-buildable) projects."
    echo "" >&2
    echo "To install GBS on Ubuntu (add the Tizen tools repository first):" >&2
    echo "    echo \"deb [trusted=yes] https://download.tizen.org/tools/latest-release/Ubuntu_\$(lsb_release -rs)/ /\" | sudo tee /etc/apt/sources.list.d/tizen-tools.list" >&2
    echo "    sudo apt-get update && sudo apt-get install gbs" >&2
    return 1
}

# Tizen 9.0 dali2 headers use std::string_view / std::any, so a DALi project that
# does not select C++17 fails deep inside /usr/include/dali* — after a multi-minute
# GBS run, and with a diagnostic that names a system header rather than the missing
# CMakeLists line. Catch it before the build starts.
#
# rpm optflags cannot substitute for the CMake setting: the spec's %build calls plain
# `cmake` without exporting CXXFLAGS, so `gbs build --define "optflags -std=c++17"`
# never reaches the compiler.
#
# Returns 0 when the project is fine (or is not a DALi project), 1 when C++17 is missing.
check_dali_cxx_standard() {
    local project_path="$1"
    local cmakelists="$project_path/CMakeLists.txt"

    [[ -f "$cmakelists" ]] || return 0

    # Every file that could carry the standard: the top-level CMakeLists, any
    # included .cmake module, and the rpm spec (which may pass -DCMAKE_CXX_STANDARD).
    local build_files=("$cmakelists")
    local f
    while IFS= read -r f; do
        [[ -n "$f" ]] && build_files+=("$f")
    done < <(find "$project_path" -maxdepth 3 \( -name '*.cmake' -o -name '*.spec' \) -type f 2>/dev/null)

    # Only DALi projects are affected.
    grep -qiE 'dali2?-(core|adaptor|toolkit)' "${build_files[@]}" 2>/dev/null || return 0

    # Any of these selects C++17 or newer, whichever way the author spelled it.
    local cxx17_markers='CMAKE_CXX_STANDARD[^0-9]*(17|20|23|26)|cxx_std_(17|20|23|26)|-std=(gnu|c)\+\+(17|1z|20|2a|23|2b|26)'
    grep -qiE "$cxx17_markers" "${build_files[@]}" 2>/dev/null && return 0

    log_error "DALi project does not select C++17 — the GBS build would fail inside the dali2 headers."
    echo "" >&2
    echo "  Tizen 9.0 dali2 headers use std::string_view / std::any, so C++17 is mandatory." >&2
    echo "  No C++17 (or newer) setting was found in:" >&2
    for f in "${build_files[@]}"; do
        echo "    - $f" >&2
    done
    echo "" >&2
    echo "  Fix — add to CMakeLists.txt, before add_executable():" >&2
    echo "" >&2
    echo "    set(CMAKE_CXX_STANDARD 17)" >&2
    echo "    set(CMAKE_CXX_STANDARD_REQUIRED ON)" >&2
    echo "" >&2
    echo "  Do NOT try to inject the standard through rpm optflags:" >&2
    echo "" >&2
    echo "    gbs build --define \"optflags -std=c++17\"   # has no effect" >&2
    echo "" >&2
    echo "  The spec's %build runs plain 'cmake', which does not pick up rpm optflags," >&2
    echo "  and CMake composes its own -std flag from CMAKE_CXX_STANDARD regardless." >&2
    return 1
}

# Ensure the project directory is a git repository.
# GBS requires a git repo to build. If not a git repo, init + add + commit.
ensure_git_repo() {
    local project_path="$1"

    if [[ -d "$project_path/.git" ]]; then
        return 0
    fi

    log_info "Initializing git repository for GBS build..."
    local prev_dir
    prev_dir=$(pwd)
    cd "$project_path"

    git init >/dev/null 2>&1
    git add -A >/dev/null 2>&1
    git -c user.name="tizen-build" -c user.email="tizen@build.local" commit -m "initial" >/dev/null 2>&1

    cd "$prev_dir"
    log_ok "Git repository initialized"
}

# Build a platform (GBS-buildable) project.
# Uses GBS instead of tz build. The .tpk is produced in a GBS output directory.
build_platform_project() {
    local project_path="$1"
    local arch="$2"

    log_section "Building platform project with GBS"
    echo "Project: $project_path" >&2
    echo "Architecture: $arch" >&2

    # Preflight before anything expensive: a DALi project without C++17 is a
    # guaranteed failure several minutes into the GBS run.
    check_dali_cxx_standard "$project_path" || exit 4

    # Resolve GBS executable (3-level fallback); exit 6 tells the runner GBS is missing
    local gbs_cmd
    gbs_cmd=$(resolve_gbs) || exit 6

    # GBS requires a git repository
    ensure_git_repo "$project_path"

    # Run GBS build — must be executed from the project directory
    local gbs_extra_args=()
    if [[ "$CLEAN" == "true" ]]; then
        # gbs --clean rebuilds the build root from scratch (full rebuild)
        gbs_extra_args+=("--clean")
    fi

    echo "" >&2
    echo "Running: $gbs_cmd build -A $arch --include-all ${gbs_extra_args[*]:-} (in $project_path)" >&2
    echo "" >&2

    local prev_dir
    prev_dir=$(pwd)
    cd "$project_path"

    # Keep a copy of gbs stdout: depanneur prints the local repo that holds the
    # RPMs there, and find_gbs_package_file reads it back. pipefail (set above)
    # keeps the gbs exit status, not tee's.
    if $gbs_cmd build -A "$arch" --include-all ${gbs_extra_args[@]+"${gbs_extra_args[@]}"} | tee "${GBS_BUILD_LOG:-/dev/null}"; then
        cd "$prev_dir"
        log_ok "GBS build completed successfully"
        return 0
    else
        cd "$prev_dir"
        log_error "GBS build failed"
        return 1
    fi

}


# gbs.conf files in gbs's own priority order (gitbuildsys/conf.py): the .gbs.conf
# at the top of a `repo`-managed tree, the build directory's .gbs.conf,
# ~/.gbs.conf, then /etc/gbs.conf. One path per line.
gbs_conf_files() {
    local project_path="$1"
    local cur="$project_path"
    local seen=""
    while :; do
        if [[ -e "$cur/.repo" && -f "$cur/.gbs.conf" ]]; then
            echo "$cur/.gbs.conf"
            seen="$cur/.gbs.conf"
            break
        fi
        [[ "$cur" == "/" || -z "$cur" ]] && break
        cur=$(dirname "$cur")
    done
    local f
    for f in "$project_path/.gbs.conf" "$HOME/.gbs.conf" /etc/gbs.conf; do
        [[ -f "$f" && "$f" != "$seen" ]] && echo "$f"
    done
    return 0
}

# Print the first non-empty value of <key> in [<section>] across the given files.
gbs_conf_get() {
    local section="$1" key="$2"
    shift 2
    local f value
    for f in "$@"; do
        value=$(awk -v s="$section" -v k="$key" '
            { sub(/\r$/, "") }
            /^[ \t]*[#;]/ { next }
            /^[ \t]*\[.*\][ \t]*$/ { cur = $0; gsub(/^[ \t]*\[[ \t]*|[ \t]*\][ \t]*$/, "", cur); next }
            cur == s && /^[^ \t]/ {
                i = match($0, /[=:]/)
                if (i == 0) next
                name = substr($0, 1, i - 1); gsub(/[ \t]+$/, "", name)
                if (tolower(name) != k) next
                val = substr($0, i + 1); gsub(/^[ \t]+|[ \t]+$/, "", val)
                print val; exit
            }' "$f" 2>/dev/null) || true
        if [[ -n "$value" ]]; then
            echo "$value"
            return 0
        fi
    done
    return 0
}

# The build root `gbs build` uses, resolved like gitbuildsys/cmd_build.py
# init_buildroot(): TIZEN_BUILD_ROOT, then the current profile's buildroot, then
# [general] buildroot, then ~/GBS-ROOT/. ${profile} and ${tmpdir} are expanded
# the way gbs expands them. Mirrors resolveGbsBuildRoot() in lib/core/project.js.
gbs_build_root() {
    local project_path="$1"
    local files=() f
    while IFS= read -r f; do
        [[ -n "$f" ]] && files+=("$f")
    done < <(gbs_conf_files "$project_path")

    local profile="" root="" tmpdir=""
    if [[ ${#files[@]} -gt 0 ]]; then
        profile=$(gbs_conf_get general profile "${files[@]}")
        tmpdir=$(gbs_conf_get general tmpdir "${files[@]}")
    fi
    root="${TIZEN_BUILD_ROOT:-}"
    if [[ -z "$root" && -n "$profile" && ${#files[@]} -gt 0 ]]; then
        root=$(gbs_conf_get "$profile" buildroot "${files[@]}")
    fi
    if [[ -z "$root" && ${#files[@]} -gt 0 ]]; then
        root=$(gbs_conf_get general buildroot "${files[@]}")
    fi
    [[ -n "$root" ]] || root="~/GBS-ROOT/"

    local safe_profile="${profile//[^a-zA-Z0-9:._-]/_}"
    tmpdir="${tmpdir:-/var/tmp}"
    root="${root//\$\{profile\}/$safe_profile}"
    root="${root//%(profile)s/$safe_profile}"
    root="${root//\$\{tmpdir\}/$tmpdir}"
    root="${root//%(tmpdir)s/$tmpdir}"
    # shellcheck disable=SC2088  # a literal "~" from gbs.conf, expanded here
    if [[ "$root" == "~" || "$root" == "~/"* ]]; then
        root="$HOME${root:1}"
    fi
    [[ "$root" == /* ]] || root="$project_path/$root"
    echo "${root%/}"
}

# The local repo depanneur reports after a successful build:
#   info: generated RPM packages can be found from local repo:
#        /path/to/buildroot/local/repos/<profile>/<arch>/RPMS
# The path is on the next line (or the same line in older gbs); ANSI colour codes
# are stripped first.
gbs_local_repo_from_log() {
    local log_file="$1"
    [[ -s "$log_file" ]] || return 0
    sed 's/\x1b\[[0-9;]*m//g' "$log_file" | awk '
        /generated RPM packages can be found from local repo:/ {
            line = $0; sub(/.*local repo:[ \t]*/, "", line); gsub(/[ \t\r]+$/, "", line)
            if (line == "" && (getline nxt) > 0) { line = nxt; gsub(/^[ \t]+|[ \t\r]+$/, "", line) }
            if (line != "") { print line; exit }
        }' || true
}

# Find package produced by GBS build.
# GBS platform builds produce .rpm files (not .tpk); some platform projects may
# also produce .tpk — search for both. Search order: the project directory, the
# local repo gbs printed, the build root from TIZEN_BUILD_ROOT / gbs.conf
# (buildroot = ...), then ~/GBS-ROOT. Uses a timestamp file created before the
# build to reliably detect newly generated artifacts (avoids issues with source
# files being newer than build output when templates are copied just before build).
find_gbs_package_file() {
    local project_path="$1"
    local timestamp_file="$2"
    local log_file="${3:-}"
    local package=""

    local dirs=("$project_path")
    local repo_dir
    repo_dir=$(gbs_local_repo_from_log "$log_file")
    [[ -n "$repo_dir" ]] && dirs+=("$repo_dir")

    local root
    for root in "$(gbs_build_root "$project_path")" "${HOME}/GBS-ROOT"; do
        # local/repos holds the RPMs; searching it skips the multi-GB chroots
        # under local/BUILD-ROOTS.
        if [[ -d "$root/local/repos" ]]; then
            dirs+=("$root/local/repos")
        else
            dirs+=("$root")
        fi
    done

    local d
    for d in "${dirs[@]}"; do
        [[ -d "$d" ]] || continue
        package=$(find "$d" \( -name "*.rpm" -o -name "*.tpk" \) ! -name "*.src.rpm" -newer "$timestamp_file" 2>/dev/null | head -n1) || true
        if [[ -n "$package" ]]; then
            echo "$package"
            return 0
        fi
    done

    log_error "No new .rpm/.tpk found in: ${dirs[*]}"
    return 0
}

build_project() {

    local tz_path="$1"
    local project_path="$2"
    local build_type="$3"

    log_section "Building project"
    echo "Project: $project_path" >&2
    echo "Build type: $build_type" >&2

    local tz_build_args=("build" "-b" "$build_type" "-w" "$project_path")

    if [[ -n "$SIGN_PROFILE" ]]; then
        tz_build_args+=("-s" "$SIGN_PROFILE")
    fi

    if "$tz_path" "${tz_build_args[@]}"; then
        log_ok "Build completed successfully"
        return 0
    else
        log_error "Build failed"
        return 1
    fi
}

# --arch on a Native project. tz build has no arch flag: it builds the arch: of
# tizen_native_project.yaml, so write it there first with `tz set -A`, in tz's
# names (armv7l -> arm, i586 -> x86). tz set exits 0 for a value it does not
# know and leaves the file unchanged, so read the value back. The previous value
# is kept in PREV_NATIVE_ARCH so a failed build can put it back.
# 1:1 with Set-NativeArch in the .ps1.
PREV_NATIVE_ARCH=""
native_yaml_arch() {
    sed -n 's/^arch:[[:space:]]*"\{0,1\}\([A-Za-z0-9_]*\).*/\1/p' "$1/tizen_native_project.yaml" | head -n1
}

set_native_arch() {
    local tz_path="$1"
    local project_path="$2"
    local arch="$3"
    local yaml="$project_path/tizen_native_project.yaml"
    local tz_arch current

    case "$arch" in
        armv7l) tz_arch="arm" ;;
        i586)   tz_arch="x86" ;;
        *)      tz_arch="$arch" ;;
    esac

    if [[ ! -f "$yaml" ]]; then
        log_error "--arch needs tizen_native_project.yaml; this project has none (Tizen Studio project_def.prop layout)"
        return 1
    fi

    log_section "Setting native build architecture: $tz_arch (--arch $arch)"
    PREV_NATIVE_ARCH="$(native_yaml_arch "$project_path")"
    if ! "$tz_path" set -A "$tz_arch" -w "$project_path"; then
        log_error "tz set -A $tz_arch failed"
        return 1
    fi
    current="$(native_yaml_arch "$project_path")"
    if [[ "$current" != "$tz_arch" ]]; then
        log_error "tz set -A $tz_arch did not change tizen_native_project.yaml (arch: ${current:-<none>}); this platform may not support $tz_arch"
        return 1
    fi
    log_ok "tizen_native_project.yaml arch: $tz_arch"
}

# A build that failed under the new arch (e.g. no rootstrap for it) must not
# leave the project set to it: put the previous arch back.
restore_native_arch() {
    local tz_path="$1"
    local project_path="$2"
    [[ -n "$PREV_NATIVE_ARCH" ]] || return 0
    if "$tz_path" set -A "$PREV_NATIVE_ARCH" -w "$project_path" >/dev/null 2>&1; then
        log_warn "Build failed: tizen_native_project.yaml arch restored to $PREV_NATIVE_ARCH"
    else
        log_warn "Build failed and tizen_native_project.yaml arch could not be restored to $PREV_NATIVE_ARCH"
    fi
}

pack_project() {
    local tz_path="$1"
    local project_path="$2"

    log_section "Packaging project"

    local tz_pack_args=("pack" "-w" "$project_path")

    if [[ -n "$SIGN_PROFILE" ]]; then
        tz_pack_args+=("-s" "$SIGN_PROFILE")
    fi

    if "$tz_path" "${tz_pack_args[@]}"; then
        log_ok "Packaging completed successfully"
        return 0
    else
        log_error "Packaging failed"
        return 1
    fi
}

pack_rpk_project() {
    local project_path="$1"
    local sdk_path tizen_cli
    sdk_path=$(get_sdk_path)
    tizen_cli="$sdk_path/tools/ide/bin/tizen"
    [[ -f "$tizen_cli" ]] || tizen_cli="$sdk_path/tools/ide/bin/tizen.bat"
    if [[ ! -f "$tizen_cli" ]]; then
        log_error "Tizen CLI not found under $sdk_path/tools/ide/bin. Install the Tizen IDE tools required for RPK packaging."
        return 1
    fi

    log_section "Packaging standalone RPK project"
    if "$tizen_cli" package -t rpk -- "$project_path"; then
        log_ok "RPK package completed successfully"
        return 0
    fi
    log_error "RPK package failed"
    return 1
}

find_package_file() {
    local project_path="$1"
    local build_type="$2"
    local package=""

    # .tpk (Native/DotNET), .wgt (WebApp), and .rpk (Resource Package) are produced in the build-type
    # directory (e.g. Debug/ or Release/). WebApp's .wgt lands there too, not in root.
    # Newest first: a Native project built for several --arch values keeps one
    # .tpk per architecture there (…-x86_64.tpk, …-arm.tpk). 1:1 with Find-PackageFile.
    package=$(find "$project_path/$build_type" \( -name "*.tpk" -o -name "*.wgt" -o -name "*.rpk" \) -exec ls -t {} + 2>/dev/null | head -n1 || true)

    # Fallback: anywhere under the project (covers unusual layouts).
    if [[ -z "$package" ]]; then
        package=$(find "$project_path" \( -name "*.tpk" -o -name "*.wgt" -o -name "*.rpk" \) -exec ls -t {} + 2>/dev/null | head -n1 || true)
    fi

    if [[ -n "$package" ]]; then
        echo "$package"
    fi
}

# ============================================================================
# Main Execution
# ============================================================================

echo "Tizen Project Builder (Linux/macOS/WSL2)" >&2
echo "=========================================" >&2

# Verify project path
log_section "Verifying project directory"
PROJECT=$(verify_project_path "$PROJECT_PATH") || exit 1
log_ok "Project directory verified: $PROJECT"

# Detect project type
PROJECT_TYPE=$(detect_project_type "$PROJECT")
log_section "Detected project type: $PROJECT_TYPE"

if [[ "$PROJECT_TYPE" == "Unknown" ]]; then
    log_error "Could not detect project type"
    exit 1
fi

# DotNET builds shell out to `dotnet` (via tz). If it is not on PATH, stop early
# with an actionable pointer instead of tz's cryptic "executable file not found".
if [[ "$PROJECT_TYPE" == "DotNET" ]] && ! command -v dotnet >/dev/null 2>&1; then
    log_error "This is a DotNET project but 'dotnet' is not on PATH."
    found_dotnet="$(discover_dotnet)"
    if [[ -n "$found_dotnet" ]]; then
        log_warn "A .NET SDK is installed but not on PATH: $found_dotnet"
    fi
    log_error "Run the tizen-dotnet-setup skill first — it locates dotnet (or guides installing it) and the Tizen workload, then re-run this build."
    exit 3
fi

# Platform projects use GBS (not tz build + tz pack)
if [[ "$PROJECT_TYPE" == "Platform" ]]; then
    log_info "Platform project detected — using GBS build (not tz build)"

    # Create a timestamp file before build to reliably detect newly generated artifacts
    BUILD_TIMESTAMP_FILE=$(mktemp)
    GBS_BUILD_LOG=$(mktemp)

    # Build with GBS
    build_platform_project "$PROJECT" "${ARCH:-x86_64}" || { rm -f "$BUILD_TIMESTAMP_FILE" "$GBS_BUILD_LOG"; exit 1; }

    # Find and report package
    log_section "Locating generated package"
    PACKAGE_FILE=$(find_gbs_package_file "$PROJECT" "$BUILD_TIMESTAMP_FILE" "$GBS_BUILD_LOG")
    rm -f "$BUILD_TIMESTAMP_FILE" "$GBS_BUILD_LOG"

    if [[ -n "$PACKAGE_FILE" ]]; then
        log_ok "Package file generated: $PACKAGE_FILE"
        echo ""
        echo "📦 Build Summary:" >&2
        echo "  Project: $PROJECT" >&2
        echo "  Type: $PROJECT_TYPE (GBS)" >&2
        echo "  Architecture: ${ARCH:-x86_64}" >&2
        echo "  Package: $PACKAGE_FILE" >&2
        echo ""
        exit 0
    else
        log_error "Package file not found after GBS build"
        exit 1
    fi
fi

# Find tz tool (for Native/DotNET/WebApp)
log_section "Locating Tizen SDK tools"
TZ_TOOL=$(find_tizen_tool "tz") || exit 1
log_ok "Tizen SDK tools found: $TZ_TOOL"

# Clean previous build output first when a full rebuild was requested
if [[ "$CLEAN" == "true" ]]; then
    clean_build_outputs "$PROJECT" "$PROJECT_TYPE"
fi

if [[ "$PROJECT_TYPE" == "RPK" ]]; then
    pack_rpk_project "$PROJECT" || exit 1
else
    if [[ "$PROJECT_TYPE" == "Native" && -n "$ARCH" ]]; then
        set_native_arch "$TZ_TOOL" "$PROJECT" "$ARCH" || exit 1
    fi
    build_project "$TZ_TOOL" "$PROJECT" "$BUILD_TYPE" || { restore_native_arch "$TZ_TOOL" "$PROJECT"; exit 1; }
    pack_project "$TZ_TOOL" "$PROJECT" || exit 1
fi

# Find and report package
log_section "Locating generated package"
PACKAGE_FILE=$(find_package_file "$PROJECT" "$BUILD_TYPE")

if [[ -n "$PACKAGE_FILE" ]]; then
    log_ok "Package file generated: $PACKAGE_FILE"
    echo ""
    echo "📦 Build Summary:" >&2
    echo "  Project: $PROJECT" >&2
    echo "  Type: $PROJECT_TYPE" >&2
    echo "  Build Type: $BUILD_TYPE" >&2
    echo "  Package: $PACKAGE_FILE" >&2
    echo ""
    exit 0
else
    log_error "Package file not found after build"
    exit 1
fi
