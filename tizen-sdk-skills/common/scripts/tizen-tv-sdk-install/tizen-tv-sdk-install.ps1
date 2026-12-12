#!/usr/bin/env powershell
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Samsung Electronics Co., Ltd.

# tizen-tv-sdk-install.ps1
# Tizen TV SDK extension installer for Windows
#
# - Downloads pkg_list from https://download.tizen.org/sdk/extensions/tv_extensions/
# - Installs TV-SAMSUNG-Public package and its dependencies
# - Merges data\ into the existing Tizen SDK root
# - Records the TV version in .platform-installed and creates the
#   .tv-sdk-installed marker on success

param(
    [string]$SdkPath = "",
    [switch]$Force,
    [ValidateRange(1,8)][int]$DownloadJobs = 4,
    [switch]$Check,
    [switch]$DryRun,
    [switch]$Wait,                 # sleep 60 seconds then check status (for Cline polling)
    [switch]$Status,               # print STATUS=running | STATUS=done EXIT=<code> and exit
    [switch]$Detach,               # re-launch in the background and return at once
    [switch]$Help
)

# Shared helpers: logging (Write-Info/Success/Warn/Err) + Get-SdkPath.
. (Join-Path $PSScriptRoot "..\lib\common.ps1")

# TV SDK extension repository
$PkgRepo = "https://download.tizen.org/sdk/extensions/tv_extensions"
$TargetPackage = "TV-SAMSUNG-Public"

# OS 자동 감지 (Windows / macOS / Linux)
if ([System.Runtime.InteropServices.RuntimeInformation]::IsOSPlatform(
    [System.Runtime.InteropServices.OSPlatform]::Windows)) {
    $PkgOs = "windows-64"
} elseif ([System.Runtime.InteropServices.RuntimeInformation]::IsOSPlatform(
    [System.Runtime.InteropServices.OSPlatform]::OSX)) {
    $PkgOs = "macos-64"
} elseif ([System.Runtime.InteropServices.RuntimeInformation]::IsOSPlatform(
    [System.Runtime.InteropServices.OSPlatform]::Linux)) {
    $PkgOs = "ubuntu-64"
} else {
    Write-Err "Unsupported OS. This script supports Windows, macOS, and Linux only."
    exit 1
}



# Show help
if ($Help) {
    Write-Host @"
Tizen TV SDK extension installer

Usage: .\tizen-tv-sdk-install.ps1 [OPTIONS]

Options:
  -SdkPath <path>    Tizen SDK installation path
                     (default: TIZEN_SDK_PATH / ~\.tizen.sdk.path.config / $env:USERPROFILE\tizen-sdk)
  -Force             Reinstall even if TV SDK is already installed
  -Check             Check TV SDK installation only
  -DryRun            Resolve and list packages only (no download/install)
  -Detach            Launch the install in the background (log: %TEMP%\tizen-tv-sdk-install.log)
  -Status            Print STATUS=running | STATUS=done EXIT=<code> and exit
  -Help              Show this help

What it does:
  1) Verifies Tizen SDK is installed (sdk.info exists)
  2) Downloads/parses $PkgRepo/pkg_list_$PkgOs
  3) Resolves TV-SAMSUNG-Public and its Install-dependency packages
  4) Downloads each from (repo + Path) and merges data\ into the SDK root
  5) Records the TV version (from its X.Y-MANDATORY dependency) in
     .platform-installed and creates the .tv-sdk-installed marker on success

Examples:
  .\tizen-tv-sdk-install.ps1
  .\tizen-tv-sdk-install.ps1 -SdkPath "C:\tizen-studio"
  .\tizen-tv-sdk-install.ps1 -Check
  .\tizen-tv-sdk-install.ps1 -DryRun
"@
    exit 0
}

# Wall-clock timer for the whole run, printed at every real exit point below.
$scriptTimer = [System.Diagnostics.Stopwatch]::StartNew()

# Set default SDK path if not provided
# (resolution: TIZEN_SDK_PATH -> ~\.tizen.sdk.path.config -> %USERPROFILE%\tizen-sdk, see Get-SdkPath)
if (-not $SdkPath) {
    $SdkPath = Get-SdkPath
}

# -Status: report whether a background install is still running.
# -Wait: the same, after a 60-second sleep. The skills tell Cline to poll with
# `Start-Sleep 25; -Status` instead, because -Wait exceeds its 30 s tool timeout.
if ($Wait -or $Status) {
    if ($Wait) { Start-Sleep -Seconds 60 }
    $tvMarker = Join-Path $SdkPath ".tv-sdk-installed"
    if (Test-Path $tvMarker) {
        Write-Host "STATUS=done EXIT=0"
    } else {
        # Check if the installer process is still running.
        # Use Win32_Process for CommandLine (Get-Process lacks it on Windows
        # PowerShell 5.1) and exclude this poller process and its parent.
        $parentPid = (Get-CimInstance Win32_Process -Filter "ProcessId = $PID" -ErrorAction SilentlyContinue).ParentProcessId
        $proc = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
            Where-Object {
                $_.ProcessId -ne $PID -and $_.ProcessId -ne $parentPid -and
                $_.CommandLine -like "*tizen-tv-sdk-install*"
            }
        if ($proc) {
            Write-Host "STATUS=running"
        } else {
            Write-Host "STATUS=done EXIT=1"
        }
    }
    exit 0
}

# -Detach: re-launch in the background and return at once, for harnesses
# (e.g. Cline) without a completion notification; poll with -Status.
# Forward every option that changes what gets installed, and -Force only
# when it was given.
if ($Detach) {
    $logFile = Join-Path $env:TEMP "tizen-tv-sdk-install.log"
    # Paths go through ConvertTo-QuotedArgument (lib\common.ps1): Start-Process
    # quotes nothing, and a trailing backslash would escape a plain closing quote.
    $procArgs = @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass',
        '-File', (ConvertTo-QuotedArgument $PSCommandPath),
        '-SdkPath', (ConvertTo-QuotedArgument $SdkPath),
        '-DownloadJobs', $DownloadJobs
    )
    if ($Force) { $procArgs += '-Force' }
    $proc = Start-Process -FilePath "powershell" -ArgumentList $procArgs -WindowStyle Hidden -PassThru -RedirectStandardOutput $logFile -RedirectStandardError "$logFile.err"
    Write-Host "PID=$($proc.Id)"
    Write-Host "LOG=$logFile"
    exit 0
}

Write-Info "Tizen TV SDK extension installer started"
Write-Info "SDK path: $SdkPath"
Write-Info "Target package: $TargetPackage"
Write-Info "Detected OS: $PkgOs (pkg_list: pkg_list_$PkgOs)"


# Verify Tizen SDK is installed
$sdkInfoPath = Join-Path $SdkPath "sdk.info"
if (-not (Test-Path $sdkInfoPath)) {
    Write-Err "Tizen SDK is NOT installed at $SdkPath (sdk.info not found)"
    Write-Err "TV SDK requires Tizen SDK to be installed first."
    Write-Err "Run the tizen-sdk-install skill to install Tizen SDK, then retry."
    exit 1
}
Write-Success "Tizen SDK found: $SdkPath (sdk.info exists)"

# An older install left only .tv-sdk-installed: record its TV version first
# (Convert-TvSdkMarkerToRecord, lib\common.ps1), so it is still reported
# after this run replaces the marker.
$tvSdkMarkerPath = Join-Path $SdkPath ".tv-sdk-installed"
if (-not $DryRun) { Convert-TvSdkMarkerToRecord -SdkPath $SdkPath }

# The TV versions tizen-tv-sdk-install recorded (the online repository
# carries one TV version, so any of them means it is in).
$onlineTv = @(Get-PlatformRecords -SdkPath $SdkPath |
    Where-Object { $_.InstalledBy -eq 'tv-sdk-install' -and (Test-TvProfileName $_.Profile) } |
    ForEach-Object { $_.Version } | Sort-Object -Unique)

# Check mode
if ($Check) {
    if ($onlineTv.Count -gt 0) {
        Write-Success "TV SDK is already installed: $SdkPath (TV $($onlineTv -join ', ') recorded in .platform-installed)"
        exit 0
    } else {
        Write-Info "TV SDK is NOT installed (no tv-sdk-install record in .platform-installed)"
        exit 1
    }
}

# Skip if already installed
if ($onlineTv.Count -gt 0 -and -not $Force -and -not $DryRun) {
    Write-Success "TV SDK is already installed: $SdkPath (TV $($onlineTv -join ', '))"
    Write-Info "Recorded in .platform-installed. To reinstall, run again with -Force"
    exit 0
}

# -Status reports "done" once the marker exists, so drop the previous run's
# marker before this one starts (its version is recorded above).
if (-not $DryRun) { Remove-Item $tvSdkMarkerPath -Force -ErrorAction SilentlyContinue }

# -----------------------------------------------------------------------------
# Package installation (pkg_list driven)
# -----------------------------------------------------------------------------

[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (-not (Test-Path $SdkPath)) {
    New-Item -ItemType Directory -Path $SdkPath -Force | Out-Null
}

$workdir = Join-Path ([System.IO.Path]::GetTempPath()) ("tizen-tv-pkg-" + [System.IO.Path]::GetRandomFileName())
New-Item -ItemType Directory -Path $workdir -Force | Out-Null
$pkglist = Join-Path $workdir "pkg_list"
$pkglistUrl = "$PkgRepo/pkg_list_$PkgOs"

Write-Info "Downloading package list: $pkglistUrl"
try {
    $progressPreference = 'SilentlyContinue'
    Invoke-WebRequest -Uri $pkglistUrl -OutFile $pkglist -UseBasicParsing -TimeoutSec 180
} catch {
    Write-Err "Failed to download pkg_list: $_"
    Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
    exit 1
}

# Parse pkg_list
$db = @{}
$cur = $null
foreach ($line in [System.IO.File]::ReadAllLines($pkglist)) {
    if ($line -match '^Package : (.+)$') {
        $cur = $Matches[1].Trim()
        if (-not $db.ContainsKey($cur)) {
            $db[$cur] = @{ Path = $null; Version = $null; Deps = @() }
        }
    } elseif ($cur) {
        if ($line -match '^Version : (.+)$' -and -not $db[$cur].Version) {
            $db[$cur].Version = $Matches[1].Trim()
        } elseif ($line -match '^Path : (.+)$' -and -not $db[$cur].Path) {
            $db[$cur].Path = $Matches[1].Trim()
        } elseif ($line -match '^Install-dependency : (.+)$' -and $db[$cur].Deps.Count -eq 0) {
            $deps = @()
            foreach ($entry in ($Matches[1] -split ',')) {
                $e = $entry.Trim()
                if (-not $e) { continue }
                $cond = $null
                $m = [regex]::Match($e, '\[([^\]]*)\]')
                if ($m.Success) {
                    $cond = $m.Groups[1].Value
                    $e = $e.Substring(0, $m.Index).Trim()
                }
                if (-not $e) { continue }
                if ($cond) {
                    $oses = $cond -split '[ ,]+'
                    if ($oses -notcontains $PkgOs) { continue }
                }
                $deps += $e
            }
            $db[$cur].Deps = @($deps)
        }
    }
}

# Verify target package exists
if (-not $db.ContainsKey($TargetPackage)) {
    Write-Err "Target package not found in pkg_list: $TargetPackage"
    Write-Err "Available packages containing 'TV':"
    foreach ($key in $db.Keys) {
        if ($key -like "*TV*") { Write-Err "  - $key" }
    }
    Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
    exit 1
}

Write-Success "Target package found: $TargetPackage (version $($db[$TargetPackage].Version))"

# Recursively resolve dependencies
Write-Info "Resolving dependencies (transitive Install-dependency)..."
$resolved = New-Object System.Collections.Generic.List[string]
$seen = @{}
$queue = New-Object System.Collections.Generic.Queue[string]
$queue.Enqueue($TargetPackage) | Out-Null
while ($queue.Count -gt 0) {
    $curPkg = $queue.Dequeue()
    if ($seen.ContainsKey($curPkg)) { continue }
    $seen[$curPkg] = $true
    $resolved.Add($curPkg)
    if ($db.ContainsKey($curPkg)) {
        foreach ($d in $db[$curPkg].Deps) {
            if (-not $seen.ContainsKey($d)) { $queue.Enqueue($d) | Out-Null }
        }
    }
}

$total = $resolved.Count
Write-Success "Total resolved packages: $total"

# The TV version is the X.Y of the X.Y-MANDATORY platform meta it depends on
# (TV-SAMSUNG-Public-Mandatory -> 10.0-MANDATORY).
$tvVersion = ''
foreach ($pkg in $resolved) {
    if ($pkg -match '^([0-9]+\.[0-9]+)-MANDATORY$') {
        if (-not $tvVersion -or [version]$Matches[1] -gt [version]$tvVersion) { $tvVersion = $Matches[1] }
    }
}
if ($tvVersion) {
    Write-Success "TV platform version: $tvVersion"
    # The same TV version may already be in (e.g. from a ZIP).
    if (-not $Force -and -not $DryRun -and (Test-TvVersionRecorded -SdkPath $SdkPath -Version $tvVersion)) {
        Write-Success "TV SDK $tvVersion is already installed: $SdkPath (recorded in .platform-installed)"
        Write-Info "To reinstall, run again with -Force"
        Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
        exit 0
    }
} else {
    Write-Warn "No X.Y-MANDATORY dependency found; the TV version is taken from platforms\ after the install"
}

# Dry-run: list only
if ($DryRun) {
    Write-Warn "[DRY-RUN] The following packages would be installed (no download/install):"
    $n = 0
    foreach ($pkg in $resolved) {
        $n++
        $p = if ($db.ContainsKey($pkg)) { $db[$pkg].Path } else { $null }
        if (-not $p) { $p = "<no-binary>" }
        "    {0,3}. {1,-48} {2}" -f $n, $pkg, $p | Write-Host
    }
    Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
    Write-Info "Total time: $(Format-Duration $scriptTimer.Elapsed)"
    exit 0
}

# Download and merge each package
$pkgInfoDir = Join-Path $SdkPath ".package"
if (-not (Test-Path $pkgInfoDir)) { New-Item -ItemType Directory -Path $pkgInfoDir -Force | Out-Null }

$idx = 0; $ok = 0; $skip = 0; $fail = 0

# Pre-filter (fast, synchronous): resolve resume/meta skips up front so only
# packages that actually need download+extract+merge go into the parallel
# work queue below.
$workItems = @()
foreach ($pkg in $resolved) {
    $idx++

    # Skip if already installed (manifest exists), unless -Force
    if (-not $Force -and (Test-Path (Join-Path $pkgInfoDir "$pkg.manifest"))) {
        Write-Info "[$idx/$total] $pkg already installed, skip"
        $skip++
        continue
    }

    $relPath = if ($db.ContainsKey($pkg)) { $db[$pkg].Path } else { $null }
    if (-not $relPath) {
        Write-Warn "[$idx/$total] ${pkg}: no binary path (meta/skip)"
        $skip++
        continue
    }

    $workItems += [pscustomobject]@{
        Pkg   = $pkg
        Idx   = $idx
        Url   = "$PkgRepo$relPath"
        Zip   = Join-Path $workdir ([System.IO.Path]::GetFileName($relPath))
        Stage = Join-Path $workdir ("stage_" + $idx)
    }
}

# Download phase: only the packages the pre-filter left in the work queue,
# so a resumed run does not re-fetch what it is about to skip.
$downloadTimer = [System.Diagnostics.Stopwatch]::StartNew()
Invoke-ParallelDownloads -Items (ConvertTo-DownloadItems $workItems) -Jobs $DownloadJobs | Out-Null
$downloadTimer.Stop()
Write-Info "Download phase took $(Format-Duration $downloadTimer.Elapsed)"

# Extract + merge + manifest phase: shared worker/driver in lib/common.ps1.
$extractTimer = [System.Diagnostics.Stopwatch]::StartNew()
$installed = Invoke-ParallelPackageInstall -Items $workItems `
    -PkgInfoDir $pkgInfoDir -DestPath $SdkPath -PkgOs $PkgOs -Total $total
$ok += $installed.Ok; $skip += $installed.Skip; $fail += $installed.Fail

$extractTimer.Stop()
Write-Info "Extraction phase took $(Format-Duration $extractTimer.Elapsed)"
Write-Success "TV SDK package result: OK $ok / skipped $skip / failed $fail (total $total)"

if ($fail -gt 0) {
    Write-Err "Some packages failed to install. Not creating .tv-sdk-installed marker."
    Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
    Write-Info "Total time: $(Format-Duration $scriptTimer.Elapsed)"
    exit 1
}

# Record the TV version in .platform-installed (Add-PlatformRecord,
# lib\common.ps1) - what sdk-install result.packages and platform-install
# --list read. Without an X.Y-MANDATORY dependency, the newest version that
# now holds a tv-samsung payload is the one this package is for.
if (-not $tvVersion) {
    foreach ($d in (Get-ChildItem -Path (Join-Path $SdkPath "platforms") -Directory -ErrorAction SilentlyContinue)) {
        if ($d.Name -notmatch '^tizen-([0-9]+\.[0-9]+)$') { continue }
        $v = $Matches[1]
        if (-not (Get-TvInstallProfiles -SdkPath $SdkPath -Version $v)) { continue }
        if (-not $tvVersion -or [version]$v -gt [version]$tvVersion) { $tvVersion = $v }
    }
}
if ($tvVersion) {
    $tvProfiles = Get-TvInstallProfiles -SdkPath $SdkPath -Version $tvVersion
    if (-not $tvProfiles) { $tvProfiles = 'tv-samsung' }
    Add-PlatformRecord -SdkPath $SdkPath -Target $TargetPackage -Version $tvVersion -Profiles $tvProfiles `
        -InstalledBy "tv-sdk-install" -Source $PkgRepo
    Write-Success "TV $tvVersion ($tvProfiles) recorded in $(Join-Path $SdkPath '.platform-installed')"
} else {
    Write-Warn "Could not tell which TV version was installed; nothing recorded in .platform-installed"
}

# Create .tv-sdk-installed marker (no BOM; Set-Content -Encoding UTF8 in
# Windows PowerShell 5.1 writes one)
$markerText = "TV SDK installed at $(Get-Date -Format 'o')`n"
if ($tvVersion) { $markerText += "TV version: $tvVersion`n" }
[System.IO.File]::WriteAllText($tvSdkMarkerPath, $markerText, [System.Text.UTF8Encoding]::new($false))
Write-Success ".tv-sdk-installed created: $tvSdkMarkerPath"

Remove-Item -Recurse -Force $workdir -ErrorAction SilentlyContinue
Write-Success "Tizen TV SDK extension installation completed!"
Write-Info "Total time: $(Format-Duration $scriptTimer.Elapsed)"
exit 0
