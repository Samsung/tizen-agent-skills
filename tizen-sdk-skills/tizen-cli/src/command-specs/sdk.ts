// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * SDK / environment setup commands — install, init, update, .NET workload
 * setup. Pre-flight environment checks live in check.ts.
 */

import { CommandSpec, sdkCommands } from "./types";

// Shared CommonJS core (common/lib) — inlined into the bundle by esbuild.
const daliDesktop = require("../../../common/lib/core/dali-desktop");

const DOWNLOAD_JOBS_OPTION = {
  flags: "--download-jobs <count>",
  description: "Number of concurrent download jobs (1-8)",
  default: "4",
};

export const SDK_SPECS: CommandSpec[] = [
  {
    name: "sdk-init",
    description:
      "Configure the Tizen SDK installation path (writes to ~/.tizen.sdk.path.config; validates existence and read/write permissions)",
    requiresSdk: false,
    options: [
      {
        flags: "--sdk-path <path>",
        description: "Tizen SDK installation path (default: ~/tizen-sdk)",
      },
    ],
    handler: (o) =>
      sdkCommands.initSdk(
        o.sdkPath || sdkCommands.DEFAULT_SDK_PATH,
        "tizen-sdk sdk-init",
      ),
  },
  {
    name: "sdk-install",
    description:
      "Install the Tizen SDK (fast pre-check; when not installed, returns suggested_fix with the installer command to run in background)",
    requiresSdk: false,
    options: [
      {
        flags: "--tizen-version <version>",
        description:
          "Tizen platform version to install (X.Y, e.g. 10.0, 11.0). Omit to install the newest version the repository offers. Fails when the version is malformed or not available.",
      },
      {
        flags: "--label <label>",
        description: "Installation label",
        default: "tizen",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
      {
        flags: "--repo-url <url>",
        description:
          "Install from a custom package repository URL instead of the timezone-selected CDN mirror (equivalent to sdk-install-custom-repo; the URL must serve pkg_list_{OS}-{64,32})",
      },
      {
        flags: "--path <dir>",
        description:
          "SDK install directory (a leading ~ is expanded). Default: the path in ~/.tizen.sdk.path.config, else ~/tizen-sdk",
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.installSdk(
        o.tizenVersion,
        o.label,
        !!o.force,
        o.repoUrl || "",
        "tizen-sdk sdk-install",
        o.downloadJobs,
        o.path || "",
      ),
  },
  {
    name: "sdk-install-custom-repo",
    description:
      "Install the Tizen SDK from a custom package repository URL (validates that the URL serves pkg_list_{OS}-{64,32} first; fast pre-check that returns suggested_fix with the installer command)",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--repo-url <url>",
        description:
          "Package repository base URL to install from. Must serve pkg_list_{OS}-64 or pkg_list_{OS}-32 (OS = windows | ubuntu | macos) at its root.",
        required: true,
        missingHint:
          "Repository base URL, e.g. http://mirror.example.com/packages/tizen_sdk_11.0",
      },
      {
        flags: "--platform-version <version>",
        description:
          "Tizen platform version to install (e.g. 10.0, 11.0). Auto-selects the highest version the repository offers if omitted.",
      },
      {
        flags: "--force",
        description:
          "Force reinstall even if already installed (required to re-point an existing install at a different repository)",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.installSdkFromRepo(
        o.repoUrl,
        o.platformVersion || "",
        !!o.force,
        o.downloadJobs,
      ),
  },
  {
    name: "validate-repo-url",
    description:
      "Check whether a URL is a usable Tizen package repository (must serve pkg_list_{OS}-{64,32} for this OS). Read-only — downloads and installs nothing.",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--repo-url <url>",
        description: "Package repository base URL to validate",
        required: true,
        missingHint:
          "Repository base URL to validate, e.g. https://download.tizen.org/sdk/tizenstudio/official",
      },
    ],
    handler: (o) => sdkCommands.validateRepoUrl(o.repoUrl),
  },
  {
    name: "tv-sdk-install",
    description:
      "Install the Tizen TV SDK extension (TV-SAMSUNG-Public) on top of an existing Tizen SDK",
    requiresSdk: false,
    options: [
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.installTvSdk(
        !!o.force,
        "tizen-sdk tv-sdk-install",
        o.downloadJobs,
      ),
  },
  {
    name: "tv-sdk-install-from-zip",
    description:
      "Install the Tizen TV SDK extension (TV-SAMSUNG-Public) from a local ZIP file (offline, no download). All packages must already be bundled in the ZIP.",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--zip-path <path>",
        description:
          "Path to the TV SDK ZIP file containing all bundled packages (inner ZIPs in binary/ or at root).",
        required: true,
        missingHint:
          "Path to the TV SDK ZIP file, e.g. /home/user/downloads/tv-samsung-sdk.zip",
      },
      {
        flags: "--tv-version <X.Y>",
        description:
          "TV platform version the ZIP is for (e.g. 9.0). The installer also reads it from the inner ZIP names and stops when they differ; it is required when they name none.",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
    ],
    handler: (o) =>
      sdkCommands.installTvSdkFromZip(
        o.zipPath,
        !!o.force,
        "tizen-sdk tv-sdk-install-from-zip",
        o.tvVersion || "",
      ),
  },
  {
    name: "update-package",
    description:
      "Check for and install available updates for installed Tizen SDK packages (downloads pkg_list, compares versions with installed manifests, updates outdated packages)",
    requiresSdk: false,
    options: [
      {
        flags: "--force",
        description:
          "Force update all installed packages regardless of version",
        default: false,
      },
      {
        flags: "--dry-run",
        description: "List outdated packages without updating",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.updatePackage(
        !!o.force,
        !!o.dryRun,
        "tizen-sdk update-package",
        o.downloadJobs,
      ),
  },
  {
    name: "sdk-repo-info",
    description:
      "Show Tizen SDK package repository information (CDN mirrors, internal mirrors, current repository URL)",
    requiresSdk: false,
    options: [],
    handler: () => sdkCommands.getRepoInfo("tizen-sdk sdk-repo-info"),
  },
  {
    name: "download-emulator-package",
    description:
      "Download and install the Tizen emulator package (TIZEN-{platform_version}-Emulator) from the Tizen package repository (reads repository.info for the CDN mirror URL)",
    requiresSdk: false,
    options: [
      {
        flags: "--platform-version <version>",
        description:
          "Tizen platform version (e.g., 10.0, 11.0). Auto-detects latest if not specified.",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.downloadEmulatorPackage(
        o.platformVersion || "",
        !!o.force,
        "tizen-sdk download-emulator-package",
        o.downloadJobs,
      ),
  },

  {
    name: "platform-install",
    description:
      "Download and install the Tizen platform package (TIZEN-{version}) from the Tizen package repository (reads repository.info for the CDN mirror URL)",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--platform-version <version>",
        description:
          "Tizen platform version, X.Y (e.g., 10.0, 11.0). Required — the TIZEN-{version} package to install. Any other shape fails with invalid_argument.",
        required: true,
        missingHint: "Tizen platform version, e.g. 10.0, 11.0",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.installPlatform(
        o.platformVersion,
        !!o.force,
        "tizen-sdk platform-install",
        o.downloadJobs,
      ),
  },
  {
    name: "platform-list",
    description:
      "List the Tizen platform versions in the installed SDK (platforms/tizen-X.Y): installed, incomplete (an unfinished platform-install) or not_installed (no platform payload: only the shared common data the base SDK ships for older versions, or synced template samples), with their profiles and emulator images",
    requiresSdk: false,
    options: [],
    handler: () => sdkCommands.listPlatforms("tizen-sdk platform-list"),
  },
  {
    name: "download-mobile-platform",
    description:
      "Download and install the Tizen Mobile platform package (MOBILE-{version}) from the Tizen package repository. Optionally downloads IOT-Headed extension by first downloading extension_info.xml to get the IoT repository URL, then downloading IOT-Headed-{version} package.",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--platform-version <version>",
        description:
          "Tizen Mobile platform version (e.g., 10.0, 11.0). Auto-detects latest MOBILE-X.Y if not specified.",
      },
      {
        flags: "--include-iot-headed",
        description:
          "Also download and install the IOT-Headed extension. First downloads extension_info.xml to get the IoT Headed repository URL, then downloads IOT-Headed-{version}.",
        default: false,
      },
      {
        flags: "--iot-headed-version <version>",
        description:
          "Specific IOT-Headed version to install (e.g., 10.0, 11.0). Auto-detects latest if not specified. Requires --include-iot-headed.",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
      DOWNLOAD_JOBS_OPTION,
    ],
    handler: (o) =>
      sdkCommands.downloadMobilePlatform(
        o.platformVersion || "",
        !!o.includeIotHeaded,
        o.iotHeadedVersion || "",
        !!o.force,
        "tizen-sdk download-mobile-platform",
        o.downloadJobs,
      ),
  },
  {
    name: "install-rootstrap",
    description:
      "Install a custom rootstrap package from a ZIP file into the Tizen SDK. The ZIP must contain either data/ or tizen-studio/ structure with tools/smart-build-interface/plugins/*.xml metadata files.",
    requiresSdk: false,
    collectAllMissing: true,
    options: [
      {
        flags: "--zip-path <path>",
        description:
          "Path to the rootstrap ZIP file to install. Must be a valid ZIP containing data/ or tizen-studio/ structure with XML metadata.",
        required: true,
        missingHint:
          "Path to rootstrap ZIP file, e.g. C:\\rootstraps\\custom-arm.zip",
      },
      {
        flags: "--force",
        description: "Force reinstall even if already installed",
        default: false,
      },
    ],
    handler: (o) =>
      sdkCommands.installRootstrap(
        o.zipPath,
        !!o.force,
        "tizen-sdk install-rootstrap",
      ),
  },
  {
    name: "dotnet-setup",
    description:
      "Verify the .NET SDK (auto-installing it user-scope if missing) and install the Tizen .NET workload (idempotent; can take several minutes)",
    requiresSdk: false,
    options: [
      {
        flags: "--force",
        description: "Reinstall the workload even if it exists",
        default: false,
      },
      {
        flags: "--workload-version <version>",
        description: "Specific Tizen workload version to install",
      },
      {
        // commander negation flag: passing --no-install-sdk sets o.installSdk=false
        flags: "--no-install-sdk",
        description:
          "Do not auto-install a missing .NET SDK (by default one is installed user-scope, no sudo/admin needed)",
      },
      {
        flags: "--sdk-channel <channel>",
        description: ".NET SDK channel for the auto-install (default: 8.0)",
      },
      {
        flags: "--dotnet-root <dir>",
        description:
          "Use the .NET SDK at this install root (the directory holding dotnet and sdk/) instead of discovering one",
      },
      {
        flags: "--persist-env",
        description:
          "Also persist a Tizen-extension-bundled dotnet into the user environment (official install roots are always persisted; bundled ones only with this flag)",
        default: false,
      },
    ],
    handler: (o) =>
      sdkCommands.setupDotnet(
        !!o.force,
        o.workloadVersion,
        "tizen-sdk dotnet-setup",
        {
          noInstallSdk: o.installSdk === false,
          sdkChannel: o.sdkChannel,
          dotnetRoot: o.dotnetRoot,
          persistEnv: !!o.persistEnv,
        },
      ),
  },
  {
    name: "dali-desktop",
    description:
      "DALi3 desktop development without an emulator: check the host, set up (build dalihub dali-core, dali-adaptor and dali-ui into <workspace>/dali-env; 30-90 min the first time, incremental after), create a DALi C++ app (optionally with a DALi-free model and its unit test), build it, run its unit tests, run its UI tests (click and check views by automation ID in the real window), run it in a desktop window, debug it with lldb (stop at a breakpoint or crash and return the stack and variables), write the VS Code debugging files (CodeLLDB), or package it as a Tizen RPM with GBS (Linux, or macOS through tizen-gbs-env). Everything is built with debug info. Verified on macOS (Apple Silicon), Ubuntu and Windows.",
    requiresSdk: false,
    options: [
      {
        flags: "--action <action>",
        description:
          "Action: check (host and workspace state), setup (build DALi), create (new app), build (build an app), test (build and run the app's CTest tests), uitest (build with the UI test hook and run uitests/*.txt in the app window), run (build and open the app window), debug (run under lldb; report the stop, stack and variables), vscode (write .vscode launch/tasks files for CodeLLDB debugging), package (write packaging/<app>.spec and build a Tizen RPM with GBS, without the UI test hook) or api (look up a DALi3 class, member, namespace or enum value in the installed headers, with its include line, declaration, brief and sample uses)",
        choices: [
          "check",
          "setup",
          "create",
          "build",
          "test",
          "uitest",
          "run",
          "vscode",
          "debug",
          "package",
          "api",
        ],
        default: "check",
      },
      {
        flags: "--workspace <dir>",
        description: "DALi workspace (default: ~/dali-workspace)",
      },
      {
        flags: "--name <name>",
        description:
          "App name for create: a letter, then letters, digits, '-' or '_'",
      },
      {
        flags: "--parent-path <dir>",
        description:
          "Folder to create the app in (create; default: ~/dali-apps)",
      },
      {
        flags: "--template <template>",
        description:
          "App template for create: basic (one-file sample, default) or counter (adds src/counter_model.h without DALi and its unit test in tests/)",
        choices: ["basic", "counter"],
      },
      {
        flags: "--project <dir>",
        description:
          "App folder with CMakeLists.txt (build, test, uitest, run, vscode, debug, package)",
      },
      {
        flags: "--script <file>",
        description:
          "One UI test script to run (uitest; default: every uitests/*.txt)",
      },
      {
        flags: "--query <name>",
        description:
          "C++ name for api: a class (View), a member (SetRequestedWidth), both (View::SetRequestedWidth) or a constant (Color::WHITE)",
      },
      {
        flags: "--arch <arch>",
        description:
          "RPM architecture for package: x86_64 (emulator, default), aarch64, armv7l or i586",
        choices: ["x86_64", "aarch64", "armv7l", "i586"],
      },
      {
        flags: "--width <px>",
        description: "Window width (run, uitest; default: 1280)",
      },
      {
        flags: "--height <px>",
        description: "Window height (run, uitest; default: 720)",
      },
      {
        flags: "--break <spec>",
        description:
          "Breakpoints for debug: <file>:<line> or a function name, comma-separated",
      },
      {
        flags: "--print <expr>",
        description:
          "Expressions to print at the stop (debug), separated by ';'",
      },
      {
        flags: "--timeout <s>",
        description:
          "Seconds to wait: for start-up (run; default 20), for a stop (debug; default 60) or for each UI test script (uitest; default 60)",
      },
      {
        flags: "--skip-deps",
        description:
          "Skip host dependencies (Homebrew/vcpkg, apt check, install.ps1) and rebuild DALi only (setup)",
        default: false,
      },
      {
        flags: "--latest",
        description:
          "Clone the branch tips of the DALi repositories instead of the pinned commits verified to build together (setup; new clones only)",
        default: false,
      },
    ],
    handler: (o) => {
      const opts = {
        workspace: o.workspace,
        name: o.name,
        parentPath: o.parentPath,
        template: o.template,
        project: o.project,
        width: o.width,
        height: o.height,
        skipDeps: !!o.skipDeps,
        latest: !!o.latest,
        breakAt: o.break,
        print: o.print,
        script: o.script,
        arch: o.arch,
        query: o.query,
        ...(o.timeout !== undefined ? { timeout: o.timeout } : {}),
      };
      return daliDesktop[o.action](opts);
    },
  },
];
