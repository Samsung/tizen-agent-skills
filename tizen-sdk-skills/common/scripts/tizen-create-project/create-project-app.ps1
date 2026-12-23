#Requires -Version 5.0
# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Samsung Electronics Co., Ltd.


# Tizen Project Creation Agent
# Creates native, dotnet, webapp, rpk (resource package), tv (Samsung TV), or platform (GBS sample)
# projects using installed templates.
# Interactive by default. For non-interactive use (e.g. an agent), pass
# -Type/-Template/-Name (and optionally -Path), or -ListTemplates to print the
# available templates instead of prompting.
# A .code-workspace file is always generated; pass -Open to also open it in
# VS Code (default: create only, the current window/workspace is untouched).

param(
    [string]$Type,
    [string]$Template,
    [string]$Name,
    [string]$Path,
    [switch]$ListTemplates,
    [switch]$Open,
    [string]$TzProfile,            # pin the profile (e.g. tizen-9.0); overrides TIZEN_TZ_PROFILE
    [switch]$StrictProfile         # TzProfile was requested by the user: TV detection may not fall back to another version
)

# Configuration
# SDK location comes from the shared resolver (lib\common.ps1 Get-SdkPath):
# ~\.tizen.sdk.path.config (written by tizen-sdk-init) -> TIZEN_SDK_PATH ->
# %USERPROFILE%\tizen-sdk -> C:\tizen-sdk, each candidate validated. The previous
# hand-rolled lookup never read the config file, so an SDK anywhere but
# %USERPROFILE%\tizen-sdk made list-templates fail with "tz tool not found"
# (issue #41).
. (Join-Path $PSScriptRoot "..\lib\common.ps1")
$TIZEN_STUDIO_PATH = Get-SdkPath

# tz tool path - tz.exe on Windows, tz on Linux/Ubuntu
$_tzCoreDir = Join-Path (Join-Path $TIZEN_STUDIO_PATH 'tools') 'tizen-core'
if ($IsWindows -or $env:OS -eq 'Windows_NT') {
    $TZ_TOOL = Join-Path $_tzCoreDir 'tz.exe'
} else {
    $TZ_TOOL = Join-Path $_tzCoreDir 'tz'
}
$LOCAL_TEMPLATES_PATH = Join-Path $PSScriptRoot 'templates'


# Project types
$PROJECT_TYPES = @{
    native = @{ name = 'Native (C)' }
    dotnet = @{ name = 'DotNET (C#)' }
    webapp = @{ name = 'WebApp' }
    rpk = @{ name = 'Resource Package (RPK)' }
}

$TZ_TYPE = @{
    native = 'native'
    dotnet = 'dotnet'
    webapp = 'web'
    rpk = 'rpk'
}

# Profile used to list and create projects. Templates and `tz new -p` are both
# scoped to it, so what we list is exactly what `tz new` can create. It is
# DETECTED from the installed SDK (issue #72: a hardcoded tizen-10.0 made an
# SDK that ships tizen-11.0 list zero templates, exit 0 - "webapp: []"):
#   -TzProfile (the Node runner's --platform-version) / TIZEN_TZ_PROFILE env override
#   -> highest tizen-X.Y section in `tz list templates`
#   -> highest platforms\tizen-* directory
#   -> tizen-10.0
# Resolved in the main block once $TZ_TOOL is known (Detect-TzProfile).
$TZ_PROFILE = if ($TzProfile) { $TzProfile } elseif ($env:TIZEN_TZ_PROFILE) { $env:TIZEN_TZ_PROFILE } else { '' }

# One `tz list templates` run, shared by every reader below. A run takes several
# seconds, and list mode used to start five of them here (profile, discovery,
# TV profile, TV table, PROFILES= line; up to seven in the .sh, which listed
# once per type), so list-templates took about 50 s on
# Windows and overran the 30 s test-case timeout.
# 1:1 with load_tz_list / tz_list_templates in the .sh.
$script:TzListCache = $null

function Get-TzTemplateList {
    # @{ All = stdout + stderr lines; Out = stdout lines only; ExitCode = tz exit code }
    if ($null -eq $script:TzListCache) {
        $all = @(& $TZ_TOOL list templates 2>&1)
        $code = $LASTEXITCODE
        $script:TzListCache = @{
            All      = $all
            Out      = @($all | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] })
            ExitCode = $code
        }
    }
    return $script:TzListCache
}

function Get-TzProfileSections {
    # Profile section headers of `tz list templates`, e.g. "tizen-10.0".
    $list = Get-TzTemplateList
    if ($list.ExitCode -ne 0) { return @() }
    $output = $list.Out
    $sections = @()
    foreach ($line in @($output)) {
        if ("$line" -match '^(\S.*):\s*$') { $sections += $matches[1].Trim() }
    }
    return $sections
}

function Detect-TzProfile {
    if ($TZ_PROFILE) { return $TZ_PROFILE }
    $found = $null
    if (Test-Path $TZ_TOOL) {
        $found = @(Get-TzProfileSections | Where-Object { $_ -match '^tizen-\d+(\.\d+)*$' }) |
            Sort-Object { [version]($_ -replace '^tizen-', '') } | Select-Object -Last 1
    }
    if (-not $found) { $found = Get-PlatformDirProfile }
    if ($found) { return $found }
    return 'tizen-10.0'
}

# Highest platforms\tizen-X.Y directory ($null when there is none).
function Get-PlatformDirProfile {
    $platformsDir = Join-Path $TIZEN_STUDIO_PATH 'platforms'
    if (-not (Test-Path $platformsDir)) { return $null }
    return @(Get-ChildItem $platformsDir -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^tizen-\d+(\.\d+)*$' } | Select-Object -ExpandProperty Name) |
        Sort-Object { [version]($_ -replace '^tizen-', '') } | Select-Object -Last 1
}

# Machine lines for the Node runner (list mode only): which profile was used and
# which profile sections tz knows about, so an empty type list can be explained.
function Write-ProfileInfo {
    Write-Host "PROFILE=$TZ_PROFILE"
    Write-Host ("PROFILES=" + ((Get-TzProfileSections) -join ','))
}

# Why this shell cannot write under the SDK ('' when it can). `tz` works inside
# the SDK tree, so an empty type list from such a shell is a permission problem,
# not a missing platform package (issue #72: Codex's sandbox). 1:1 with
# sdk_write_failure in the .sh.
function Get-SdkWriteFailure {
    $probe = Join-Path $TIZEN_STUDIO_PATH ".write-test.$([guid]::NewGuid().ToString('N'))"
    try {
        New-Item -ItemType File -Path $probe -ErrorAction Stop | Out-Null
        Remove-Item $probe -Force -ErrorAction SilentlyContinue
        return ''
    } catch {
        return "$($_.Exception.Message)".Trim()
    }
}

# Diagnosis when a requested type has no templates under $TZ_PROFILE. On stdout:
# list mode exits 0, and the Node runner keeps only stdout of a script that
# succeeded, so on stderr it would never reach the envelope.
function Report-EmptyType {
    param([string]$TypeKey)
    $sections = (Get-TzProfileSections) -join ','
    if (-not $sections) { $sections = '(none)' }
    Write-Host "[WARN] No $TypeKey templates under profile $TZ_PROFILE in $TIZEN_STUDIO_PATH."
    Write-Host "[WARN] Profiles in 'tz list templates': $sections"
    $writeFailure = Get-SdkWriteFailure
    if ($writeFailure) {
        # "not writable from this shell" is matched by lib/core/sandbox.js
        # (SANDBOX_SYMPTOM_PATTERN) - keep the phrase if you reword this.
        Write-Host "[WARN] The SDK directory is not writable from this shell ($writeFailure), so what 'tz' listed from here may be incomplete."
        Write-Host "[WARN] Under Codex CLI re-run this SAME command with escalated permissions (outside the sandbox) before installing anything."
    } else {
        Write-Host "[WARN] Set TIZEN_TZ_PROFILE=<profile> to force a profile, or install the platform package for $TZ_PROFILE."
    }
}

# Earlier plugin versions copied this native template into the SDK, where `tz`
# still lists it. It is no longer supported: neither listed nor created.
$LEFTOVER_TEMPLATE = 'BasicUI'

# tz project-type token (as shown in `tz list templates`, e.g. [dotnet_app]) -> our key.
$TOKEN_TO_KEY = @{
    native_app = 'native'
    dotnet_app = 'dotnet'
    web_app    = 'webapp'
    resource_app = 'rpk'
}

function Ask-Question {
    param([string]$Question)
    Write-Host -NoNewline $Question
    return (Read-Host).Trim()
}

function Detect-TvProfile {
    # Newest tv-samsung-* profile whose TV SDK extension is actually installed.
    # `tz list templates` lists tv-samsung-* sections from templates.yaml
    # metadata even when the TV extension package is absent (phantom
    # templates), so every candidate is verified against the SDK tree, newest
    # first. The extension lives under platforms/tizen-<ver>/tv-samsung (Tizen
    # Studio layout) or platforms/tv-samsung-<ver> - NOT necessarily under the
    # tizen-X.Y profile used for non-TV projects: an SDK whose newest platform
    # is tizen-11.0 with the TV extension on tizen-10.0 used to be reported as
    # "TV SDK not installed". Returns $null when none is installed. With
    # -StrictProfile (the user asked for a platform version) only the TV
    # profile of that version qualifies. Mirrors detect_tv_profile in
    # create-project-app.sh.
    $list = Get-TzTemplateList
    if ($list.ExitCode -ne 0) { return $null }
    $output = $list.Out

    $profiles = @()
    foreach ($line in $output) {
        if ($line -match '^(tv-samsung-[\d.]+):\s*$') { $profiles += $matches[1] }
    }
    if ($profiles.Count -eq 0) { return $null }

    $candidates = @($profiles |
        Sort-Object { [version]($_ -replace '^tv-samsung-', '') } -Descending)
    $wanted = "tv-samsung-" + ($TZ_PROFILE -replace '^tizen-', '')
    if ($StrictProfile) { $candidates = @($candidates | Where-Object { $_ -eq $wanted }) }
    if ($candidates.Count -eq 0) {
        if ($StrictProfile) { [Console]::Error.WriteLine("[ERROR] The TV SDK extension is not installed for $TZ_PROFILE (no $wanted profile).") }
        return $null
    }

    foreach ($p in $candidates) {
        $ver = $p -replace '^tv-samsung-', ''
        if ((Test-Path (Join-Path $TIZEN_STUDIO_PATH "platforms/tizen-$ver/tv-samsung") -PathType Container) -or
            (Test-Path (Join-Path $TIZEN_STUDIO_PATH "platforms/$p") -PathType Container)) {
            return $p
        }
    }
    # Legacy check: the TV extension sits under the active tizen profile.
    if (Test-Path (Join-Path $TIZEN_STUDIO_PATH "platforms/$TZ_PROFILE/tv-samsung") -PathType Container) {
        return $candidates[0]
    }
    if ($StrictProfile) { [Console]::Error.WriteLine("[ERROR] The TV SDK extension is not installed for $TZ_PROFILE (no $wanted profile).") }
    return $null
}

function Get-TvTemplateTable {
    # One pass over `tz list templates` for the installed TV profile:
    #   @{ profile = 'tv-samsung-10.0'; web = @(...); dotnet = @(...) }
    # or $null when no TV SDK is installed. Names are taken whole (up to the
    # " [token]" suffix), so "jQuery Mobile_NavigationView" keeps its space.
    # 1:1 with filter_tv_templates / collect_tv_info in the .sh.
    $tvProfile = Detect-TvProfile
    if (-not $tvProfile) { return $null }

    $list = Get-TzTemplateList
    if ($list.ExitCode -ne 0) { return $null }
    $output = $list.All

    $web = @(); $dotnet = @()
    $inProfile = $false
    foreach ($line in $output) {
        if ($line -match '^\S.*:\s*$') {
            $p = ($line -replace ':\s*$', '').Trim()
            $inProfile = ($p -eq $tvProfile)
            continue
        }
        if ($inProfile -and $line -match '^\s+(.+?)\s+\[(web_app|dotnet_app)\]\s*$') {
            $name = $matches[1]
            if ($matches[2] -eq 'web_app') {
                if ($web -notcontains $name) { $web += $name }
            } else {
                if ($dotnet -notcontains $name) { $dotnet += $name }
            }
        }
    }
    return @{
        profile = $tvProfile
        web     = @($web | Sort-Object)
        dotnet  = @($dotnet | Sort-Object)
    }
}

function Get-TvTemplates {
    # Template names (web_app + dotnet_app) under the newest installed
    # tv-samsung-* profile. Returns an empty array when no TV SDK is installed.
    $table = Get-TvTemplateTable
    if (-not $table) { return @() }
    return @(($table.web + $table.dotnet) | Sort-Object -Unique)
}

# Machine lines for the Node runner (list mode only): the installed TV SDK
# profile and its web / dotnet template names (comma-separated), so the runner
# can offer the Samsung TV *web* templates next to the plain webapp ones and the
# agent never has to guess whether the TV SDK is installed. Prints nothing when
# it is not. 1:1 with print_tv_info in the .sh.
function Write-TvInfo {
    param($Templates)
    if (-not $Templates['tv_profile']) { return }
    Write-Host "TV_PROFILE=$($Templates['tv_profile'])"
    Write-Host ("TV_WEB=" + (@($Templates['tv_web']) -join ','))
    Write-Host ("TV_DOTNET=" + (@($Templates['tv_dotnet']) -join ','))
}

function Get-TvTemplateTzType {
    # TV templates can be either web_app or dotnet_app - resolve the tz -T
    # token for one template by checking it against the tv profile listing.
    param([string]$Template)

    $tvProfile = Detect-TvProfile
    if (-not $tvProfile) { return 'web' }

    $output = (Get-TzTemplateList).All
    $inProfile = $false
    foreach ($line in $output) {
        if ($line -match '^\S.*:\s*$') {
            $p = ($line -replace ':\s*$', '').Trim()
            $inProfile = ($p -eq $tvProfile)
            continue
        }
        if ($inProfile -and $line -match "^\s+$([regex]::Escape($Template))\s+\[dotnet_app\]") {
            return 'dotnet'
        }
    }
    return 'web'
}

function Discover-PlatformSamples {
    # Scan the plugin's templates/platform/ directory for GBS-buildable sample apps.
    # These are NOT tz new templates - they are complete source trees built with GBS.
    $samples = @()
    $platformPath = Join-Path $LOCAL_TEMPLATES_PATH 'platform'
    if (Test-Path $platformPath) {
        $dirs = Get-ChildItem $platformPath -Directory -ErrorAction SilentlyContinue
        foreach ($d in $dirs) {
            $samples += $d.Name
        }
    }
    return ($samples | Sort-Object)
}

function Discover-Templates {
    # Ask tz for the real, creatable templates and keep only those under the
    # detected $TZ_PROFILE. Listing anything else would let a user pick a template
    # `tz new -p $TZ_PROFILE` cannot actually create.
    $templates = @{ native = @(); dotnet = @(); webapp = @(); rpk = @(); platform_samples = @() }

    # Capture both stdout and stderr so we can detect 'tz list templates' failures.
    # The previous version used 2>$null which silently swallowed errors, causing
    # an empty template list that downstream code interpreted as "SDK not installed".
    $list = Get-TzTemplateList
    $output = $list.All
    $tzExitCode = $list.ExitCode
    if ($tzExitCode -ne 0) {
        $errDetail = ($output | Out-String).Trim()
        Write-Host "Error: 'tz list templates' failed (exit $tzExitCode)."
        Write-Host "  tz output: $errDetail"
        Write-Host "  Possible causes:"
        Write-Host "    - Tizen SDK is not installed or tz tool is missing"
        Write-Host "    - SDK installation is incomplete or corrupted"
        Write-Host "    - TIZEN_STUDIO_PATH is incorrect: $TIZEN_STUDIO_PATH"
        Write-Host "  Run: tizen-cli tizen-sdk sdk-install"
        exit 1
    }

    $inProfile = $false
    foreach ($line in $output) {
        if ($line -match '^\S.*:\s*$') {
            $p = ($line -replace ':\s*$', '').Trim()
            $inProfile = ($p -eq $TZ_PROFILE)
            continue
        }
        if ($inProfile -and $line -match '^\s+(\S+)\s+\[([a-z_]+)\]') {
            $name = $matches[1]
            $tok = $matches[2]
            if ($tok -eq 'native_app' -and $name -eq $LEFTOVER_TEMPLATE) { continue }
            if ($TOKEN_TO_KEY.ContainsKey($tok)) {
                $key = $TOKEN_TO_KEY[$tok]
                if ($templates[$key] -notcontains $name) { $templates[$key] += $name }
            }
        }
    }

    foreach ($k in @('native', 'dotnet', 'webapp', 'rpk')) {
        $templates[$k] = @($templates[$k] | Sort-Object)
    }

    # Samsung TV templates (present only when the TV SDK extension is installed),
    # plus the web / dotnet split and the TV profile for the list-mode machine lines.
    $tvTable = Get-TvTemplateTable
    if ($tvTable) {
        $templates['tv_profile'] = $tvTable.profile
        $templates['tv_web'] = @($tvTable.web)
        $templates['tv_dotnet'] = @($tvTable.dotnet)
        $templates['tv'] = @(($tvTable.web + $tvTable.dotnet) | Sort-Object -Unique)
    } else {
        $templates['tv_profile'] = $null
        $templates['tv_web'] = @()
        $templates['tv_dotnet'] = @()
        $templates['tv'] = @()
    }

    # Collect GBS-buildable platform sample apps (not tz new templates)
    $templates['platform'] = @(Discover-PlatformSamples)

    return $templates
}


function Select-ProjectType {
    param([hashtable]$Templates)

    Write-Host ""
    Write-Host "Tizen Project Creation Agent"
    Write-Host ""
    Write-Host "Select a project type:"
    Write-Host ""

    $availableTypes = @()
    foreach ($key in $PROJECT_TYPES.Keys) {
        if ($Templates[$key] -and $Templates[$key].Count -gt 0) {
            $availableTypes += $key
        }
    }

    for ($i = 0; $i -lt $availableTypes.Count; $i++) {
        $key = $availableTypes[$i]
        $typeName = $PROJECT_TYPES[$key].name
        $count = $Templates[$key].Count
        Write-Host "  $($i + 1). $typeName ($count)"
    }

    Write-Host ""

    while ($true) {
        $selection = Ask-Question "Enter your choice (1-$($availableTypes.Count)): "
        $num = 0
        if (-not [int]::TryParse($selection, [ref]$num)) {
            Write-Host "Invalid selection. Please try again."
            continue
        }
        if ($num -ge 1 -and $num -le $availableTypes.Count) {
            return $availableTypes[$num - 1]
        }
        Write-Host "Invalid selection. Please try again."
    }
}

function Select-Template {
    param([string]$ProjectType, [hashtable]$Templates)

    $typeTemplates = $Templates[$ProjectType]
    if ($typeTemplates.Count -eq 0) {
        Write-Host "No templates found"
        return $null
    }

    Write-Host ""
    Write-Host "Available templates:"
    Write-Host ""

    for ($i = 0; $i -lt $typeTemplates.Count; $i++) {
        Write-Host "  $($i + 1). $($typeTemplates[$i])"
    }

    Write-Host ""

    while ($true) {
        $selection = Ask-Question "Select a template (1-$($typeTemplates.Count)): "
        $num = 0
        if (-not [int]::TryParse($selection, [ref]$num)) {
            Write-Host "Invalid selection. Please try again."
            continue
        }
        if ($num -ge 1 -and $num -le $typeTemplates.Count) {
            return $typeTemplates[$num - 1]
        }
        Write-Host "Invalid selection. Please try again."
    }
}

function Get-DefaultAppsDirectory {
    # Priority 1: WORKSPACE_FOLDER env var (set by some VSCode / Cline setups).
    if ($env:WORKSPACE_FOLDER -and (Test-Path -Path $env:WORKSPACE_FOLDER -PathType Container)) {
        return $env:WORKSPACE_FOLDER
    }
    # Priority 2: the current working directory if it's an open folder (not the user
    # home). When an agent runs the script from the workspace, this is that folder.
    $cwd = (Get-Location).Path
    if ($cwd -and $cwd -ne $env:USERPROFILE -and (Test-Path -Path $cwd -PathType Container)) {
        return $cwd
    }
    # Priority 3: ~/tizen-apps fallback.
    $appsDir = Join-Path $env:USERPROFILE 'tizen-apps'
    if (-not (Test-Path $appsDir)) {
        New-Item -ItemType Directory -Path $appsDir -Force | Out-Null
    }
    return $appsDir
}

function Get-ProjectName {
    Write-Host ""
    Write-Host "Project Details"
    Write-Host ""
    $name = Ask-Question "Project name: "
    if (-not $name) {
        Write-Host "Project name cannot be empty"
        return $null
    }
    return $name
}

function New-PlatformProject {
    # Platform samples are NOT tz new templates - they are complete GBS-buildable
    # source trees copied from the plugin's templates/platform/ directory.
    # Mirrors create_platform_project in create-project-app.sh.
    param([string]$Template, [string]$ProjectName, [string]$ProjectPath)

    $srcPath = Join-Path (Join-Path $LOCAL_TEMPLATES_PATH 'platform') $Template
    if (-not (Test-Path $srcPath -PathType Container)) {
        Write-Host "Error: platform sample '$Template' not found at $srcPath"
        Write-Host "Available: $((Discover-PlatformSamples) -join ', ')"
        exit 1
    }

    $actualProjectPath = Join-Path $ProjectPath $ProjectName

    Write-Host ""
    Write-Host "Creating platform sample project: $ProjectName"
    Write-Host "  Template: $Template"
    Write-Host "  Path: $actualProjectPath"
    Write-Host ""

    if (-not (Test-Path $ProjectPath)) {
        New-Item -ItemType Directory -Path $ProjectPath -Force | Out-Null
    }

    Copy-Item -Path $srcPath -Destination $actualProjectPath -Recurse

    if (-not (Test-Path $actualProjectPath)) {
        Write-Host ""
        Write-Host "Failed to create project at $actualProjectPath"
        return $false
    }

    # Substitute the template app name with the user-provided project name -
    # the dali-demo template has "dali-demo" hardcoded in CMakeLists.txt and
    # the .spec file (binary, RPM package, and CMake target names).
    $templateName = 'dali-demo'
    if ($ProjectName -ne $templateName) {
        Write-Host "Customizing project name: $templateName -> $ProjectName"

        $cmakeFile = Join-Path $actualProjectPath 'CMakeLists.txt'
        if (Test-Path $cmakeFile) {
            (Get-Content $cmakeFile -Raw) -replace [regex]::Escape($templateName), $ProjectName |
                Set-Content $cmakeFile -Encoding UTF8 -NoNewline
            Write-Host "  Updated: CMakeLists.txt"
        }

        $oldSpec = Join-Path (Join-Path $actualProjectPath 'packaging') "$templateName.spec"
        $newSpec = Join-Path (Join-Path $actualProjectPath 'packaging') "$ProjectName.spec"
        if (Test-Path $oldSpec) {
            (Get-Content $oldSpec -Raw) -replace [regex]::Escape($templateName), $ProjectName |
                Set-Content $oldSpec -Encoding UTF8 -NoNewline
            Move-Item $oldSpec $newSpec
            Write-Host "  Updated: packaging/$ProjectName.spec (renamed from $templateName.spec)"
        }
    }

    Write-Host ""
    Write-Host "Project created successfully!"
    Write-Host "  Location: $actualProjectPath"
    Write-Host "  App name: $ProjectName"
    Write-Host ""
    Write-Host "Next steps:"
    Write-Host "  - This is a platform sample - build with GBS (not tz build):"
    Write-Host "    cd `"$actualProjectPath`"; gbs build -A armv7l"
    Write-Host "  - Install: use the tizen-install-app skill after GBS build produces an RPM"
    return $true
}

function New-TizenProject {
    param([string]$ProjectType, [string]$Template, [string]$ProjectName, [string]$ProjectPath)

    $tzType = $TZ_TYPE[$ProjectType]
    $tzProfile = $TZ_PROFILE
    $typeDisplayName = if ($PROJECT_TYPES.ContainsKey($ProjectType)) { $PROJECT_TYPES[$ProjectType].name } else { $ProjectType }

    # TV projects build against the newest tv-samsung-* profile; the template
    # itself decides whether it is a web or a dotnet app.
    if ($ProjectType -eq 'tv') {
        $tzProfile = Detect-TvProfile
        if (-not $tzProfile) {
            Write-Host "Error: No TV SDK (tv-samsung-*) profile found. Install TV SDK extension first."
            exit 1
        }
        $tzType = Get-TvTemplateTzType -Template $Template
        $typeDisplayName = 'Samsung TV'
    }

    Write-Host ""
    Write-Host "Creating $typeDisplayName project: $ProjectName"
    Write-Host "  Template: $Template"
    Write-Host "  Profile: $tzProfile"
    Write-Host "  Path: $ProjectPath"
    Write-Host ""

    # When -Path is passed, it's the PARENT folder where the app folder will be created.
    # tz new creates: <Path>/<ProjectName>/
    # So if user opened /path/to/MyApp/, we need:
    #   -Path /path/to  -Name MyApp  (NOT -Path /path/to/MyApp)
    $wsDir = $ProjectPath
    if (-not (Test-Path $wsDir)) {
        New-Item -ItemType Directory -Path $wsDir -Force | Out-Null
    }

    $env:TIZEN_STUDIO_DIR = $TIZEN_STUDIO_PATH
    $env:TIZEN_STUDIO = $TIZEN_STUDIO_PATH

    Write-Host "Creating project..."
    Write-Host ""

    # tz new creates the complete standalone RPK layout, including
    # tizen_resource_project.yaml and res/. The Tizen IDE `resource-project`
    # command creates an incompatible layout for this SDK installation.
    # tz new -w expects the PARENT workspace, creates <workspace>/<name>/ inside.
    & $TZ_TOOL new -n $ProjectName -t $Template -T $tzType -p $tzProfile -w $wsDir

    # Compute actual project location: <ParentPath>/<ProjectName>/
    $actualProjectPath = Join-Path $ProjectPath $ProjectName

    if (Test-Path $actualProjectPath) {
        Write-Host ""
        Write-Host "Project created successfully!"
        Write-Host "  Location: $actualProjectPath"
        Write-Host ""

        # Create and open VS Code workspace file
        # This registers the project in the Explorer and sets primary working directory automatically
        $workspaceName = $ProjectName
        $workspaceFile = Join-Path $actualProjectPath "$workspaceName.code-workspace"

        $workspaceContent = @{
            folders = @(
                @{ path = "." }
            )
            settings = @{}
        }

        $workspaceContent | ConvertTo-Json -Depth 10 | Set-Content $workspaceFile -Encoding UTF8

        # Open the workspace only on explicit request (-Open). Default is
        # create-only: launching `code` here switches the user's VS Code
        # window to a new workspace, which most callers don't want.
        if ($Open) {
            Write-Host "Opening project in VS Code..."
            Write-Host ""

            # Open the workspace file (registers in current window, updates primary working directory automatically)
            # On Windows, prefer 'code.cmd' to avoid conflicts with Node.js 'code' module.
            # On Linux/Ubuntu, 'code' is the standard command.
            $codeOpened = $false
            $codeCmd = $null
            if ($IsWindows -or $env:OS -eq 'Windows_NT') {
                # Windows: try code.cmd first (the real VS Code launcher), then fall back to code
                if (Get-Command code.cmd -ErrorAction SilentlyContinue) {
                    $codeCmd = 'code.cmd'
                } elseif (Get-Command code -ErrorAction SilentlyContinue) {
                    $codeCmd = 'code'
                }
            } else {
                # Linux/Ubuntu: use 'code' directly
                if (Get-Command code -ErrorAction SilentlyContinue) {
                    $codeCmd = 'code'
                }
            }

            if ($codeCmd) {
                try {
                    & $codeCmd "$workspaceFile" 2>$null
                    $codeOpened = $true
                    Write-Host "Project registered in VS Code Explorer"
                    Write-Host "  Workspace: $workspaceFile"
                    Write-Host "  Primary working directory: $actualProjectPath"
                } catch {
                    Write-Host "Could not open workspace file with $codeCmd command"
                }
            } else {
                Write-Host "VS Code 'code' command not found in PATH"
            }

            if (-not $codeOpened) {
                Write-Host ""
                Write-Host "Manual steps to register project in VS Code:"
                Write-Host "  1. In VS Code: File -> Open Workspace from File"
                Write-Host "  2. Select: $workspaceFile"
                Write-Host "  3. Click 'Open'"
                Write-Host "  4. Project will appear in Explorer, primary working directory updates automatically"
            }
        } else {
            Write-Host "Workspace file created (not opened): $workspaceFile"
            Write-Host "  To open it: code `"$workspaceFile`"  (or pass -Open at creation time)"
        }

        Write-Host ""
        Write-Host "Next steps:"
        Write-Host "  - Build:   use the tizen-build-project skill (runs tz build + tz pack with -w)"
        Write-Host "             manual: tz build -b Debug -w `"$actualProjectPath`"  then  tz pack -w `"$actualProjectPath`""
        Write-Host "  - Install: use the tizen-install-app skill (handles device + absolute path)"
        Write-Host "             manual: tz install -e <device-serial> -p <absolute-package-path>"
        return $true
    } else {
        Write-Host ""
        Write-Host "Failed to create project at $actualProjectPath"
        return $false
    }
}

# Main
try {
    if (-not (Test-Path $TZ_TOOL)) {
        # stdout on purpose: the Node runner captures stdout+stderr of this
        # script on failure and puts the tail into the envelope details.
        Write-Host "Error: tz tool not found at $TZ_TOOL"
        Write-Host "  Resolved SDK path: $TIZEN_STUDIO_PATH"
        Write-Host "  Checked, in order: $env:USERPROFILE\.tizen.sdk.path.config (tizen-sdk-init), TIZEN_SDK_PATH, $env:USERPROFILE\tizen-sdk, C:\tizen-sdk"
        Write-Host "  Fix: run tizen-sdk-init with the SDK path, or tizen-sdk-install if the SDK is not installed."
        exit 1
    }

    $TZ_PROFILE = Detect-TzProfile
    [Console]::Error.WriteLine("[INFO] Using profile: $TZ_PROFILE")

    $templates = Discover-Templates

    # Non-interactive: list templates (for agents - avoids guessing tz subcommands).
    # Honour -Type to list a single type, so callers get exactly the templates
    # they asked for instead of all three sections.
    if ($ListTemplates) {
        Write-ProfileInfo
        # TV SDK machine lines come with EVERY list (typed or not): a webapp
        # request must be able to offer the Samsung TV web templates too, and
        # only the runner can say for sure whether the TV SDK is installed.
        Write-TvInfo $templates
        if ($Type) {
            $typeKey = $Type.ToLower()
            if (@('native','dotnet','webapp','rpk','tv','platform') -notcontains $typeKey) {
                Write-Host "Error: invalid -Type '$Type' (use: native, dotnet, webapp, rpk, tv, platform)"
                exit 1
            }
            Write-Host "${typeKey}:"
            foreach ($t in $templates[$typeKey]) { Write-Host "  $t" }
            if (@($templates[$typeKey]).Count -eq 0 -and @('native','dotnet','webapp','rpk') -contains $typeKey) {
                Report-EmptyType $typeKey
            }
            if ($typeKey -eq 'tv' -and -not $templates['tv_profile']) {
                [Console]::Error.WriteLine("[INFO] No TV SDK (tv-samsung-*) profile found. Install TV SDK extension first.")
            }
        } else {
            foreach ($k in @('native','dotnet','webapp','rpk')) {
                Write-Host "${k}:"
                foreach ($t in $templates[$k]) { Write-Host "  $t" }
            }
            # Include TV templates only when the TV SDK extension is installed
            if ($templates['tv'].Count -gt 0) {
                Write-Host "tv:"
                foreach ($t in $templates['tv']) { Write-Host "  $t" }
            }
            # Always include platform samples (GBS-buildable sample apps)
            Write-Host "platform:"
            foreach ($t in $templates['platform']) { Write-Host "  $t" }
        }
        exit 0
    }


    # Non-interactive: create directly when -Type/-Template/-Name are all provided.
    if ($Type -and $Template -and $Name) {
        $typeKey = $Type.ToLower()
        if (@('native','dotnet','webapp','rpk','tv','platform') -notcontains $typeKey) {
            Write-Host "Error: invalid -Type '$Type' (use: native, dotnet, webapp, rpk, tv, platform)"
            exit 1
        }
        if ($templates[$typeKey] -notcontains $Template) {
            if ($typeKey -eq 'tv' -and $templates['tv'].Count -eq 0) {
                Write-Host "Error: No TV SDK (tv-samsung-*) profile found. Install TV SDK extension first."
            } else {
                Write-Host "Error: template '$Template' not found for type '$typeKey'. Available: $($templates[$typeKey] -join ', ')"
                if (@($templates[$typeKey]).Count -eq 0 -and @('native','dotnet','webapp','rpk') -contains $typeKey) {
                    Report-EmptyType $typeKey
                }
            }
            exit 1
        }
        # Non-interactive: -Path is the PARENT directory where the app folder will be created
        # If -Path is omitted, default to ~/tizen-apps and use $Name as the project name
        # The actual project path will be <ParentPath>/<ProjectName>/
        $parentPath = if ($Path) { $Path } else { Get-DefaultAppsDirectory }
        if ($typeKey -eq 'platform') {
            $ok = New-PlatformProject -Template $Template -ProjectName $Name -ProjectPath $parentPath
        } else {
            $ok = New-TizenProject -ProjectType $typeKey -Template $Template -ProjectName $Name -ProjectPath $parentPath
        }
        if (-not $ok) { exit 1 }
        exit 0
    }

    Write-Host "Discovering templates..."
    Write-Host "Found: Native=$($templates.native.Count) DotNET=$($templates.dotnet.Count) WebApp=$($templates.webapp.Count) RPK=$($templates.rpk.Count)"
    Write-Host ""

    $projectType = Select-ProjectType -Templates $templates
    $template = Select-Template -ProjectType $projectType -Templates $templates

    if (-not $template) {
        Write-Host "Operation cancelled"
        exit 0
    }

    $projectName = Get-ProjectName
    if (-not $projectName) {
        exit 1
    }

    $defaultAppsDir = Get-DefaultAppsDirectory
    $projectPath = Join-Path $defaultAppsDir $projectName

    Write-Host ""
    Write-Host "Confirm:"
    Write-Host "  Type: $($PROJECT_TYPES[$projectType].name)"
    Write-Host "  Template: $template"
    Write-Host "  Name: $projectName"
    Write-Host "  Path: $projectPath"
    Write-Host ""

    $confirm = Ask-Question "Create project? (yes/no): "
    if ($confirm -notmatch '^(yes|y)$') {
        Write-Host "Cancelled"
        exit 0
    }

    $success = New-TizenProject -ProjectType $projectType -Template $template -ProjectName $projectName -ProjectPath $projectPath

    if (-not $success) {
        exit 1
    }

} catch {
    Write-Host "Error: $_"
    exit 1
}
