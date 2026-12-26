// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * DALi3 desktop development: build the DALi libraries (dali-core,
 * dali-adaptor, dali-ui from github.com/dalihub, master) on the host, then
 * create, build and run DALi C++ apps in a desktop window — no emulator.
 *
 *   check   — host tools and workspace state
 *   setup   — host dependencies + clone + CMake Debug build into <workspace>/dali-env
 *   create  — new app folder (CMakeLists.txt + src/main.cpp + .vscode files;
 *             --template counter adds a DALi-free model and its unit test)
 *   build   — CMake Debug build of an app against dali-env
 *   test    — build, then run the app's CTest tests and report the counts
 *   run     — build, then start the app detached and confirm it came up
 *   vscode  — write the missing .vscode launch/tasks files (CodeLLDB)
 *   debug   — build, run under lldb --batch to a breakpoint, crash or timeout,
 *             and report the stop, stack and variables
 *
 * Verified on macOS (Apple Silicon), Ubuntu (dali-ci-env packages) and Windows
 * (windows-dependencies scripts).
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { Envelope, ERROR_CODES } = require("../envelope/envelope");
const { formatError } = require("../envelope/response-formatter");

const COMMAND = "tizen-sdk dali-desktop";
const DALI_REPOS = ["dali-core", "dali-adaptor", "dali-ui"];
const GITHUB = "https://github.com/dalihub";

// Commits verified to build together; setup --latest takes each branch tip
// instead. dali-ui has no master: its default branch is devel. How to bump
// them before a release: CONTRIBUTING.md section 9.
const DALI_PINS = {
  "dali-core": {
    branch: "master",
    commit: "ae9c8e311d60e70688214a74b43000ff940ad415",
  },
  "dali-adaptor": {
    branch: "master",
    commit: "3143d2573ce24478691cf8314d28d3a3ba3d31ff",
  },
  "dali-ui": {
    branch: "devel",
    commit: "59ba6568a2948808b26c91994a3b9cbbfa5fbac0",
  },
};
// A new workspace would rebuild every vcpkg dependency too: name the DALi
// folders to move away instead, so the pinned commits clone in place.
function latestHint(paths) {
  const dirs = DALI_REPOS.map((r) => path.join(paths.workspace, r)).join(", ");
  return `The branch tips of the DALi repositories may not build together. Move ${dirs} out of the workspace, then re-run setup --skip-deps without --latest to clone the pinned commits.`;
}

const BREW_PACKAGES = [
  "autoconf",
  "automake",
  "autoconf-archive",
  "libtool",
  "gettext",
  "pkg-config",
  "cmake",
  "ninja",
  "efl",
  "jpeg-turbo",
];

const VCPKG_PACKAGES = [
  "angle",
  "bzip2",
  "cairo",
  "curl",
  "expat",
  "fontconfig",
  "freetype",
  "fribidi",
  "gettext",
  "giflib",
  "glib",
  "harfbuzz",
  "libexif",
  "libffi",
  "libiconv",
  "libjpeg-turbo",
  "libpng",
  "libwebp",
  "pcre",
  "pixman",
  "zlib",
];

// dalihub/dali-ci-env packages.txt, reduced to what the three libraries build with.
const APT_PACKAGES = [
  "build-essential",
  "cmake",
  "ninja-build",
  "pkg-config",
  "git",
  "automake",
  "libtool",
  "gettext",
  "libexif-dev",
  "libgles2-mesa-dev",
  "libdrm-dev",
  "libgif-dev",
  "libturbojpeg0-dev",
  "libfribidi-dev",
  "libharfbuzz-dev",
  "libhyphen-dev",
  "libcurl4-openssl-dev",
  "libssl-dev",
  "libcairo2-dev",
  "libwebp-dev",
  "libuv1-dev",
  "libefl-all-dev",
  "libfontconfig1-dev",
  "libfreetype-dev",
  "libpng-dev",
  "libx11-dev",
  "libx11-xcb-dev",
  "libxcb1-dev",
  "libxdamage-dev",
  "libxfixes-dev",
  "libxi-dev",
  "libxrender-dev",
  "lldb",
];

const CURL_CONFLICT = "libcurl4-gnutls-dev";

const APP_NAME_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const READY_MARKER = "Adaptor::Start: Started";
const GRACE_MS = 2000;
// 720p: fits a laptop screen; --width/--height override it.
const WINDOW_WIDTH = 1280;
const WINDOW_HEIGHT = 720;
// Libraries and apps are built with debug info so an app can be stepped into.
const BUILD_TYPE = "Debug";
const LAUNCH_NAME = "DALi: Debug";
const CODELLDB_VERSION = "1.12.3";
// SHA-256 of the CodeLLDB release VSIXes above; checked before installing.
const CODELLDB_SHA256 = {
  "codelldb-darwin-arm64.vsix":
    "2f114a990e1b368dd1dbd33c80c0e719767af2d228391ec0df0571c957f9ac91",
  "codelldb-darwin-x64.vsix":
    "e25cc716b94c62c07fec268ff2785d2b797245b160502baef8b9c970a0c4d8e8",
};
const BUILD_TASK = "DALi: Build";

// ---------------------------------------------------------------- host ----

function detectHost(platform = process.platform) {
  let arch = process.arch;
  // A Rosetta-translated node reports x64 on Apple Silicon; the build must
  // still be arm64, because Homebrew and the toolchain there are arm64.
  if (platform === "darwin") {
    const r = spawnSync("sysctl", ["-n", "hw.optional.arm64"], {
      encoding: "utf8",
    });
    if (r.status === 0 && r.stdout.trim() === "1") arch = "arm64";
  }
  return { platform, arch };
}

/** Command prefix that forces native arm64 for universal tools under Rosetta. */
function nativePrefix(host) {
  return host.platform === "darwin" && host.arch === "arm64"
    ? ["arch", "-arm64"]
    : [];
}

function vcpkgTriplet(host) {
  return host.arch === "arm64" ? "arm64-osx" : "x64-osx";
}

function which(cmd) {
  const r = spawnSync(process.platform === "win32" ? "where" : "which", [cmd], {
    encoding: "utf8",
  });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}

function brewPath() {
  for (const p of ["/opt/homebrew/bin/brew", "/usr/local/bin/brew"]) {
    if (fs.existsSync(p)) return p;
  }
  return which("brew");
}

// ----------------------------------------------------------- workspace ----

function resolveWorkspace(workspace) {
  return path.resolve(workspace || path.join(os.homedir(), "dali-workspace"));
}

function workspacePaths(ws) {
  return {
    workspace: ws,
    vcpkg: path.join(ws, "vcpkg"),
    daliEnv: path.join(ws, "dali-env"),
    build: path.join(ws, "build"),
    logs: path.join(ws, "logs"),
    setenv: path.join(ws, "setenv"),
    windowsDeps: path.join(ws, "windows-dependencies"),
    windowsSdk: path.join(ws, "WindowsDependenciesSDK"),
  };
}

/**
 * File that marks a finished dali-env: Windows builds install a CMake package
 * config instead of the pkg-config file the macOS and Linux builds install.
 */
function daliEnvMarker(daliEnv, platform = process.platform) {
  return platform === "win32"
    ? path.join(
        daliEnv,
        "share",
        "dali3-ui-foundation",
        "dali3-ui-foundation-config.cmake",
      )
    : path.join(daliEnv, "lib", "pkgconfig", "dali3-ui-foundation.pc");
}

function daliEnvReady(daliEnv) {
  return fs.existsSync(daliEnvMarker(daliEnv));
}

/** The folders holding the DLLs a Windows DALi app loads. */
function windowsDllDirs(paths) {
  return [
    path.join(paths.daliEnv, "bin"),
    ...["release", "debug"].map((cfg) =>
      path.join(
        paths.windowsSdk,
        "vcpkg",
        "installed",
        "x64-windows",
        cfg,
        "bin",
      ),
    ),
  ];
}

/** Environment a DALi app needs at build and run time. */
function daliEnvVars(paths, host, extra = {}) {
  const env = { ...process.env };
  const lib = path.join(paths.daliEnv, "lib");
  const pc = [path.join(lib, "pkgconfig")];
  const sep = path.delimiter;
  if (host.platform === "darwin") {
    const vlib = path.join(paths.vcpkg, "installed", vcpkgTriplet(host), "lib");
    pc.push(path.join(vlib, "pkgconfig"));
    env.DYLD_LIBRARY_PATH = [lib, vlib, env.DYLD_LIBRARY_PATH]
      .filter(Boolean)
      .join(sep);
    env.FONTCONFIG_FILE = path.join(
      paths.vcpkg,
      "installed",
      vcpkgTriplet(host),
      "etc",
      "fonts",
      "fonts.conf",
    );
  } else if (host.platform === "linux") {
    env.LD_LIBRARY_PATH = [lib, env.LD_LIBRARY_PATH].filter(Boolean).join(sep);
  } else if (host.platform === "win32") {
    const bins = windowsDllDirs(paths);
    // Windows keeps the variable as "Path"; a second "PATH" key would make
    // the child see only one of them.
    const key = Object.keys(env).find((k) => k.toUpperCase() === "PATH");
    const current = key ? env[key] : undefined;
    for (const k of Object.keys(env)) {
      if (k.toUpperCase() === "PATH") delete env[k];
    }
    env[key || "Path"] = [...bins, current].filter(Boolean).join(sep);
  }
  env.PKG_CONFIG_PATH = [...pc, env.PKG_CONFIG_PATH].filter(Boolean).join(sep);
  env.CMAKE_PREFIX_PATH = paths.daliEnv;
  env.DALI_DATA_READ_ONLY_DIR = path.join(paths.daliEnv, "share", "dali") + "/";
  return { ...env, ...extra };
}

/** The DALi variables of daliEnvVars, without the rest of process.env. */
function daliOnlyEnv(paths, host) {
  const vars = daliEnvVars(paths, host);
  const keys = [
    "PKG_CONFIG_PATH",
    "CMAKE_PREFIX_PATH",
    "DALI_DATA_READ_ONLY_DIR",
    ...({
      darwin: ["DYLD_LIBRARY_PATH", "FONTCONFIG_FILE"],
      linux: ["LD_LIBRARY_PATH"],
    }[host.platform] || []),
  ];
  return Object.fromEntries(keys.map((k) => [k, vars[k]]));
}

function setenvText(paths, host) {
  const lines = [`export DESKTOP_PREFIX="${paths.daliEnv}"`];
  for (const [k, v] of Object.entries(daliOnlyEnv(paths, host))) {
    lines.push(`export ${k}="${v}"`);
  }
  return lines.join("\n") + "\n";
}

// ------------------------------------------------------------- process ----

/**
 * Run one step, appending its output to <logs>/<step>.log.
 * Returns { ok, status, log }; the exit status is always checked by callers.
 */
function runStep(step, cmd, args, { cwd, env, logs, prefix = [] }) {
  fs.mkdirSync(logs, { recursive: true });
  const log = path.join(logs, `${step}.log`);
  const full = [...prefix, cmd, ...args];
  fs.appendFileSync(log, `$ ${full.join(" ")}\n`);
  const fd = fs.openSync(log, "a");
  try {
    const r = spawnSync(full[0], full.slice(1), {
      cwd,
      env: env || process.env,
      stdio: ["ignore", fd, fd],
    });
    const status = r.error ? -1 : r.status;
    if (r.error) fs.appendFileSync(log, `${r.error.message}\n`);
    return { ok: status === 0, status, log };
  } finally {
    fs.closeSync(fd);
  }
}

function tailFile(file, lines = 30) {
  try {
    // DALi logs colour their level tags; strip the ANSI codes for the envelope.
    // eslint-disable-next-line no-control-regex
    const text = fs.readFileSync(file, "utf8").replace(/\x1b\[[0-9;]*m/g, "");
    return text.split(/\r?\n/).filter(Boolean).slice(-lines);
  } catch {
    return [];
  }
}

function stepFailure(env, step, res, hint) {
  return formatError(
    COMMAND,
    "execution_error",
    `Step '${step}' failed (exit ${res.status}). Full log: ${res.log}`,
    hint || null,
    env.startTime,
    tailFile(res.log),
  );
}

// --------------------------------------------------------------- check ----

function toolStatus(host) {
  const tools = {
    git: which("git"),
    cmake: which("cmake"),
    ninja: which("ninja"),
  };
  if (host.platform === "darwin") {
    tools.brew = brewPath();
    tools["pkg-config"] = which("pkg-config");
  } else if (host.platform === "linux") {
    tools["pkg-config"] = which("pkg-config");
    tools["dpkg-query"] = which("dpkg-query");
  } else if (host.platform === "win32") {
    tools["visual-studio-cpp"] = vsCppPath();
    tools.powershell = which("pwsh") || which("powershell");
  }
  return tools;
}

// winget packages setup installs on Windows when the tool is missing.
const WINGET_PACKAGES = {
  git: { id: "Git.Git" },
  cmake: { id: "Kitware.CMake" },
  ninja: { id: "Ninja-build.Ninja" },
  "visual-studio-cpp": {
    id: "Microsoft.VisualStudio.2022.BuildTools",
    override:
      "--quiet --wait --norestart --nocache --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended",
  },
};

// winget exit codes for a package that is already installed (no applicable
// upgrade / already installed): the tool is there, maybe only off PATH.
const WINGET_ALREADY_INSTALLED = [0x8a15002b, 0x8a150061];
// Installed, but Windows must restart to finish (the installer's 3010, or
// winget's reboot-required-to-finish code).
const WINGET_REBOOT_REQUIRED = [3010, 0x8a150109];

/**
 * What a winget exit status means: "installed", "already" (was installed
 * before), "reboot" (installed, restart pending) or "failed".
 */
function wingetResult(status) {
  if (status === 0) return "installed";
  const code = status >>> 0;
  if (WINGET_ALREADY_INSTALLED.includes(code)) return "already";
  if (WINGET_REBOOT_REQUIRED.includes(code)) return "reboot";
  return "failed";
}

function wingetInstallArgs(tool) {
  const pkg = WINGET_PACKAGES[tool];
  return [
    "install",
    "--id",
    pkg.id,
    "--exact",
    "--source",
    "winget",
    "--accept-package-agreements",
    "--accept-source-agreements",
    "--disable-interactivity",
    ...(pkg.override ? ["--override", pkg.override] : ["--silent"]),
  ];
}

/** Install path of a Visual Studio with the x64 C++ tools, or null. */
function vsCppPath() {
  const vswhere = findVswhere();
  if (!vswhere) return null;
  const r = spawnSync(
    vswhere,
    [
      "-latest",
      "-version",
      // The app build uses the "Visual Studio 17 2022" generator.
      "[17.0,18.0)",
      "-products",
      "*",
      "-requires",
      "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
      "-property",
      "installationPath",
    ],
    { encoding: "utf8" },
  );
  return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : null;
}

function windowsMissingTools() {
  return Object.keys(WINGET_PACKAGES).filter((tool) =>
    tool === "visual-studio-cpp" ? !vsCppPath() : !which(tool),
  );
}

/**
 * PATH with the registry entries added after the current ones, keeping
 * entries only this session has (VS Code, nvm) and dropping duplicates.
 */
function mergePath(current, registry) {
  const seen = new Set();
  return [current, registry]
    .join(";")
    .split(";")
    .filter((p) => {
      const key = p
        .trim()
        .replace(/[\\/]+$/, "")
        .toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(";");
}

// winget updates the registry PATH, not this process: read it back so the
// tools it just installed are found.
function refreshWindowsPath(ps) {
  if (!ps) return;
  const r = spawnSync(
    ps,
    [
      "-NoProfile",
      "-Command",
      "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')",
    ],
    { encoding: "utf8" },
  );
  if (r.status === 0 && r.stdout.trim()) {
    process.env.Path = mergePath(process.env.Path || "", r.stdout.trim());
  }
}

function installWindowsTools(env, paths, ps) {
  const missing = windowsMissingTools();
  if (!missing.length) return null;
  const winget = which("winget");
  if (!winget) {
    return formatError(
      COMMAND,
      "install_required",
      `winget (App Installer) is needed to install ${missing.join(", ")}. Install App Installer from the Microsoft Store, or install the tools yourself, then re-run setup.`,
      null,
      env.startTime,
    );
  }
  const opts = { cwd: paths.workspace, logs: paths.logs };
  const results = {};
  for (const tool of missing) {
    const res = runStep(
      `winget-${tool}`,
      winget,
      wingetInstallArgs(tool),
      opts,
    );
    results[tool] = wingetResult(res.status);
    if (results[tool] === "failed") {
      return stepFailure(
        env,
        `winget install ${WINGET_PACKAGES[tool].id}`,
        res,
        "If a Windows administrator prompt appeared, approve it, then re-run setup.",
      );
    }
  }
  refreshWindowsPath(ps);
  const still = windowsMissingTools();
  if (still.length) {
    let hint = "Open a new terminal and re-run setup.";
    if (Object.values(results).includes("reboot")) {
      hint = "Restart Windows to finish the install, then re-run setup.";
    } else if (still.includes("visual-studio-cpp")) {
      // winget skips (or only upgrades) an installed Build Tools, so the
      // C++ workload is never added: setup cannot fix this by itself.
      hint =
        'Visual Studio 2022 is installed without the C++ tools: open Visual Studio Installer, choose Modify, add "Desktop development with C++" (Build Tools: "C++ build tools"), then re-run setup.';
    }
    return formatError(
      COMMAND,
      "execution_error",
      `Installed but still not found: ${still.join(", ")}. ${hint}`,
      null,
      env.startTime,
    );
  }
  return null;
}

function findVswhere() {
  const base = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)";
  const p = path.join(
    base,
    "Microsoft Visual Studio",
    "Installer",
    "vswhere.exe",
  );
  return fs.existsSync(p) ? p : null;
}

async function check({ workspace } = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  if (host.platform === "win32") {
    refreshWindowsPath(which("pwsh") || which("powershell"));
  }
  const tools = toolStatus(host);
  const ready = daliEnvReady(paths.daliEnv);
  const repos = Object.fromEntries(
    DALI_REPOS.map((r) => [r, fs.existsSync(path.join(paths.workspace, r))]),
  );
  const revs = revisions(paths);
  const sources = revisionText(revs);
  const drift = pinDrift(revs);
  return env.success(
    {
      message: sources ? `Sources: ${sources}` : "DALi sources not cloned yet.",
      host,
      workspace: paths.workspace,
      dali_env: paths.daliEnv,
      dali_env_ready: ready,
      repos,
      revisions: revs,
      pin_drift: drift,
      tools,
      missing_tools: Object.keys(tools).filter((k) => !tools[k]),
      next_step: ready ? "create or run an app" : "setup",
    },
    { warnings: drift.length ? [pinDriftWarning(paths, drift)] : [] },
  );
}

// --------------------------------------------------------------- setup ----

function cloneRepos(paths, names, latest) {
  const opts = { cwd: paths.workspace, logs: paths.logs };
  for (const name of names) {
    const dir = path.join(paths.workspace, name);
    if (fs.existsSync(dir)) continue;
    const url = `${GITHUB}/${name}.git`;
    const pin = latest ? null : DALI_PINS[name];
    const step = `clone-${name}`;
    // A pinned clone fetches only the pinned commit: with the branch tip in
    // the shallow clone too, a later git pull could not fast-forward.
    const cmds = pin
      ? [
          ["init", "-q", dir],
          ["-C", dir, "remote", "add", "-t", pin.branch, "origin", url],
          ["-C", dir, "fetch", "--depth", "1", "origin", pin.commit],
          ["-C", dir, "checkout", "-q", "-B", pin.branch, pin.commit],
          [
            "-C",
            dir,
            "update-ref",
            `refs/remotes/origin/${pin.branch}`,
            pin.commit,
          ],
          ["-C", dir, "branch", "-q", `--set-upstream-to=origin/${pin.branch}`],
        ]
      : [["clone", "--depth", "1", url, dir]];
    for (const args of cmds) {
      const res = runStep(step, "git", args, opts);
      if (!res.ok) {
        // A half-made clone would be skipped as present on the next setup.
        fs.rmSync(dir, { recursive: true, force: true });
        return { name: step, res };
      }
    }
  }
  return null;
}

function cloneVcpkg(paths) {
  if (fs.existsSync(paths.vcpkg)) return null;
  const res = runStep(
    "clone-vcpkg",
    "git",
    [
      "clone",
      "--depth",
      "1",
      "https://github.com/microsoft/vcpkg.git",
      paths.vcpkg,
    ],
    { cwd: paths.workspace, logs: paths.logs },
  );
  return res.ok ? null : { name: "clone-vcpkg", res };
}

function gitLine(dir, args) {
  const r = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** Branch and commit of each cloned DALi repository (null when not cloned). */
function revisions(paths) {
  const out = {};
  for (const name of DALI_REPOS) {
    const dir = path.join(paths.workspace, name);
    const log = fs.existsSync(dir)
      ? gitLine(dir, ["log", "-1", "--format=%H%n%cI%n%s"])
      : null;
    if (!log) {
      out[name] = null;
      continue;
    }
    const [commit, date, subject] = log.split("\n");
    out[name] = {
      url: gitLine(dir, ["remote", "get-url", "origin"]),
      // null on a detached HEAD, e.g. a checked-out tag
      branch: gitLine(dir, ["symbolic-ref", "--quiet", "--short", "HEAD"]),
      tag: gitLine(dir, ["describe", "--tags", "--exact-match"]),
      commit,
      date,
      subject,
    };
  }
  return out;
}

/**
 * The cloned repositories whose commit is not the one in DALI_PINS. setup
 * never moves an existing clone, so after a plugin update with new pins an
 * old workspace stays where it was.
 */
function pinDrift(revs) {
  return DALI_REPOS.filter(
    (name) => revs[name] && revs[name].commit !== DALI_PINS[name].commit,
  ).map((name) => ({
    repo: name,
    commit: revs[name].commit,
    pinned: DALI_PINS[name].commit,
  }));
}

function pinDriftWarning(paths, drift) {
  const at = drift
    .map(
      (d) =>
        `${d.repo} is at ${d.commit.slice(0, 7)} (pinned ${d.pinned.slice(0, 7)})`,
    )
    .join(", ");
  const dirs = drift.map((d) => path.join(paths.workspace, d.repo)).join(", ");
  return `${at}. If you did not move them on purpose (setup --latest or git pull), move ${dirs} out of the workspace and re-run setup --skip-deps to build the pinned commits.`;
}

/** "dali-core master@ae9c8e3, dali-ui v3.0.4@357b40e" for the envelope message. */
function revisionText(revs) {
  return Object.entries(revs)
    .filter(([, r]) => r)
    .map(
      ([name, r]) =>
        `${name} ${r.branch || r.tag || "detached"}@${r.commit.slice(0, 7)}`,
    )
    .join(", ");
}

function cmakeBuild(paths, name, configureArgs, opts) {
  const src = path.join(paths.workspace, name, "build", "tizen");
  const bld = path.join(paths.build, name);
  const conf = runStep(
    name,
    "cmake",
    [
      "-S",
      src,
      "-B",
      bld,
      "-G",
      "Ninja",
      `-DCMAKE_INSTALL_PREFIX=${paths.daliEnv}`,
      `-DCMAKE_PREFIX_PATH=${paths.daliEnv}`,
      "-DINSTALL_CMAKE_MODULES=ON",
      `-DCMAKE_BUILD_TYPE=${BUILD_TYPE}`,
      ...configureArgs,
    ],
    opts,
  );
  if (!conf.ok) return { name: `${name} (configure)`, res: conf };
  const build = runStep(
    name,
    "cmake",
    [
      "--build",
      bld,
      "--target",
      "install",
      ...(opts.jobs ? ["-j", String(opts.jobs)] : []),
    ],
    opts,
  );
  return build.ok ? null : { name: `${name} (build)`, res: build };
}

function macosConfigureArgs(paths, host, name) {
  const triplet = vcpkgTriplet(host);
  const args = [
    `-DCMAKE_TOOLCHAIN_FILE=${path.join(paths.vcpkg, "scripts", "buildsystems", "vcpkg.cmake")}`,
    `-DVCPKG_TARGET_TRIPLET=${triplet}`,
    `-DCMAKE_OSX_ARCHITECTURES=${host.arch === "arm64" ? "arm64" : "x86_64"}`,
  ];
  if (name === "dali-adaptor") {
    args.push("-DENABLE_PROFILE=MACOS", "-DPROFILE_LCASE=macos");
  }
  if (name === "dali-ui") {
    // dali-ui's macOS link needs libintl/libiconv from vcpkg and CoreFoundation.
    const flags = `-L${path.join(paths.vcpkg, "installed", triplet, "lib")} -lintl -liconv -framework CoreFoundation`;
    args.push(
      `-DCMAKE_SHARED_LINKER_FLAGS=${flags}`,
      `-DCMAKE_EXE_LINKER_FLAGS=${flags}`,
    );
  }
  return args;
}

function setupMacos(env, paths, host, { skipDeps, jobs, latest }) {
  const prefix = nativePrefix(host);
  const opts = { cwd: paths.workspace, logs: paths.logs, prefix, jobs };
  if (!skipDeps) {
    const brew = brewPath();
    if (!brew) {
      return formatError(
        COMMAND,
        "install_required",
        "Homebrew is required on macOS. Install it from https://brew.sh, then re-run setup.",
        '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
        env.startTime,
      );
    }
    const listCmd = [...prefix, brew, "list", "--versions"];
    const missing = BREW_PACKAGES.filter(
      (p) => spawnSync(listCmd[0], [...listCmd.slice(1), p]).status !== 0,
    );
    if (missing.length) {
      const res = runStep("brew", brew, ["install", ...missing], opts);
      if (!res.ok) return stepFailure(env, "brew install", res);
    }
  }
  let fail = cloneVcpkg(paths);
  if (fail) return stepFailure(env, fail.name, fail.res);
  if (!skipDeps) {
    const vcpkgBin = path.join(paths.vcpkg, "vcpkg");
    if (!fs.existsSync(vcpkgBin)) {
      const res = runStep(
        "vcpkg",
        path.join(paths.vcpkg, "bootstrap-vcpkg.sh"),
        ["-disableMetrics"],
        opts,
      );
      if (!res.ok) return stepFailure(env, "vcpkg bootstrap", res);
    }
    const res = runStep(
      "vcpkg",
      vcpkgBin,
      [
        "install",
        "--triplet",
        vcpkgTriplet(host),
        "--disable-metrics",
        ...VCPKG_PACKAGES,
      ],
      opts,
    );
    if (!res.ok) return stepFailure(env, "vcpkg install", res);
  }
  fail = cloneRepos(paths, DALI_REPOS, latest);
  if (fail) return stepFailure(env, fail.name, fail.res);
  for (const name of DALI_REPOS) {
    fail = cmakeBuild(paths, name, macosConfigureArgs(paths, host, name), opts);
    if (fail)
      return stepFailure(
        env,
        fail.name,
        fail.res,
        latest ? latestHint(paths) : null,
      );
  }
  fs.writeFileSync(paths.setenv, setenvText(paths, host));
  return null;
}

function aptInstalled(pkg) {
  return (
    spawnSync("dpkg-query", ["-W", "-f=${Status}", pkg], {
      encoding: "utf8",
    }).stdout?.includes("install ok installed") === true
  );
}

function missingAptPackages() {
  return APT_PACKAGES.filter((p) => !aptInstalled(p));
}

/** [] as root, ["sudo", "-n"] with passwordless sudo, otherwise null. */
function aptPrefix() {
  if (process.getuid?.() === 0) return [];
  return spawnSync("sudo", ["-n", "true"]).status === 0 ? ["sudo", "-n"] : null;
}

/**
 * Whether git/cmake must already be on PATH before setup. Windows setup
 * installs both itself; Linux too, through apt, unless --skip-deps.
 */
function setupToolsMissing(platform, skipDeps, has) {
  if (platform === "darwin") return !has("git");
  if (platform === "linux") return skipDeps && (!has("git") || !has("cmake"));
  return false;
}

function setupLinux(env, paths, host, { skipDeps, jobs, latest }) {
  const opts = { cwd: paths.workspace, logs: paths.logs, jobs };
  if (!skipDeps) {
    const missing = missingAptPackages();
    // libefl-all-dev needs libcurl4-openssl-dev, which conflicts with this.
    if (missing.length && aptInstalled(CURL_CONFLICT)) {
      return env.needsAction({
        ...ERROR_CODES.INSTALL_REQUIRED,
        message: `${CURL_CONFLICT} conflicts with libcurl4-openssl-dev, which libefl-all-dev needs. Remove it, then re-run setup.`,
        details: [CURL_CONFLICT],
        suggested_fix: {
          command: `sudo apt-get remove -y ${CURL_CONFLICT}`,
          auto_fixable: false,
        },
      });
    }
    const sudo = aptPrefix();
    if (missing.length && sudo) {
      // Wait for a dpkg lock held by unattended-upgrades.
      const apt = [
        ...sudo,
        "env",
        "DEBIAN_FRONTEND=noninteractive",
        "apt-get",
        "-o",
        "DPkg::Lock::Timeout=300",
      ];
      // A broken third-party source fails update, but the cached lists may
      // still hold every package: try the install anyway.
      const update = runStep("apt", apt[0], [...apt.slice(1), "update"], opts);
      // --no-remove: fail rather than drop a conflicting installed package;
      // confdef/confold: keep edited config files without prompting.
      const res = runStep(
        "apt",
        apt[0],
        [
          ...apt.slice(1),
          "-o",
          "Dpkg::Options::=--force-confdef",
          "-o",
          "Dpkg::Options::=--force-confold",
          "install",
          "-y",
          "--no-remove",
          ...missing,
        ],
        opts,
      );
      if (!res.ok) {
        const updateNote = update.ok
          ? ""
          : ` apt-get update failed too (exit ${update.status}): check the apt sources it names in the log.`;
        return stepFailure(
          env,
          "apt-get install",
          res,
          `Usual causes: another apt holds the dpkg lock, or apt would have to remove an installed package (--no-remove).${updateNote} Fix what the log shows, then re-run setup.`,
        );
      }
    } else if (missing.length) {
      // sudo would prompt for a password, which this runner cannot answer.
      return env.needsAction({
        ...ERROR_CODES.INSTALL_REQUIRED,
        message: `${missing.length} Ubuntu package(s) are missing. Install them, then re-run setup.`,
        details: missing,
        suggested_fix: {
          command: `sudo apt-get install -y --no-remove ${missing.join(" ")}`,
          auto_fixable: false,
        },
      });
    }
  }
  let fail = cloneRepos(paths, DALI_REPOS, latest);
  if (fail) return stepFailure(env, fail.name, fail.res);
  for (const name of DALI_REPOS) {
    const extra =
      name === "dali-adaptor" ? ["-DENABLE_GRAPHICS_BACKEND=GLES"] : [];
    fail = cmakeBuild(paths, name, extra, opts);
    if (fail)
      return stepFailure(
        env,
        fail.name,
        fail.res,
        latest ? latestHint(paths) : null,
      );
  }
  fs.writeFileSync(paths.setenv, setenvText(paths, host));
  return null;
}

function setupWindows(env, paths, host, { skipDeps, jobs, latest }) {
  const ps = which("pwsh") || which("powershell");
  if (!ps) {
    return formatError(
      COMMAND,
      "install_required",
      "PowerShell is required. Install it, then re-run setup.",
      null,
      env.startTime,
    );
  }
  refreshWindowsPath(ps);
  if (skipDeps) {
    const missing = windowsMissingTools();
    if (missing.length) {
      return formatError(
        COMMAND,
        "install_required",
        `Missing: ${missing.join(", ")}. Re-run setup without --skip-deps to install them with winget.`,
        null,
        env.startTime,
      );
    }
  } else {
    const fail = installWindowsTools(env, paths, ps);
    if (fail) return fail;
  }
  const opts = { cwd: paths.workspace, logs: paths.logs };
  let fail = cloneRepos(paths, ["windows-dependencies", ...DALI_REPOS], latest);
  if (fail) return stepFailure(env, fail.name, fail.res);
  const psArgs = (file, extra = []) => [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    file,
    ...extra,
  ];
  if (!skipDeps) {
    const res = runStep(
      "windows-dependencies",
      ps,
      psArgs(path.join(paths.windowsDeps, "install.ps1")),
      { ...opts, cwd: paths.windowsDeps },
    );
    if (!res.ok) return stepFailure(env, "windows-dependencies install", res);
  }
  for (const name of DALI_REPOS) {
    const dir = path.join(paths.workspace, name);
    const res = runStep(
      name,
      ps,
      psArgs(
        path.join(dir, "build", "windows", "build.ps1"),
        jobs ? ["-Jobs", String(jobs)] : [],
      ),
      { ...opts, cwd: dir },
    );
    if (!res.ok)
      return stepFailure(env, name, res, latest ? latestHint(paths) : null);
  }
  return null;
}

async function setup({
  workspace,
  skipDeps = false,
  latest = false,
  jobs,
} = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  if (jobs !== undefined && !/^[1-9][0-9]{0,2}$/.test(String(jobs))) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      "--jobs must be a positive integer.",
      null,
      env.startTime,
    );
  }
  if (setupToolsMissing(host.platform, skipDeps, which)) {
    return formatError(
      COMMAND,
      "install_required",
      "git and cmake must be on PATH before setup.",
      null,
      env.startTime,
    );
  }
  fs.mkdirSync(paths.workspace, { recursive: true });
  const handlers = {
    darwin: setupMacos,
    linux: setupLinux,
    win32: setupWindows,
  };
  const handler = handlers[host.platform];
  if (!handler) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `Unsupported host OS: ${host.platform}`,
      null,
      env.startTime,
    );
  }
  const failure = handler(env, paths, host, { skipDeps, jobs, latest });
  if (failure) return failure;
  if (!daliEnvReady(paths.daliEnv)) {
    return formatError(
      COMMAND,
      "execution_error",
      `The build finished but ${daliEnvMarker(paths.daliEnv)} is missing. Check the logs in ${paths.logs}.`,
      null,
      env.startTime,
    );
  }
  const warnings = [];
  const revs = revisions(paths);
  const drift = latest ? [] : pinDrift(revs);
  if (drift.length) warnings.push(pinDriftWarning(paths, drift));
  return env.success(
    {
      message: `DALi is ready in ${paths.daliEnv}. Built from ${revisionText(revs)}.`,
      host,
      workspace: paths.workspace,
      dali_env: paths.daliEnv,
      setenv:
        host.platform === "win32"
          ? path.join(paths.daliEnv, "setenv.ps1")
          : paths.setenv,
      revisions: revs,
      pin_drift: drift,
      logs: paths.logs,
      status: "ready",
    },
    { warnings },
  );
}

// -------------------------------------------------------------- create ----

const TEMPLATES = ["basic", "counter"];

/**
 * The counter template's unit test: a target that does not link DALi, so the
 * app logic is checked without a window. The app stays the first
 * add_executable(), which appTargetName reads.
 */
function cmakeTestBlock(name) {
  return `
# Unit tests of the app logic (src/counter_model.h). The test does not link
# DALi and opens no window. Run them with the dali-desktop test action.
enable_testing()
add_executable(${name}-model-test tests/counter_model_test.cpp)
target_include_directories(${name}-model-test PRIVATE src)
if(MSVC)
  target_compile_options(${name}-model-test PRIVATE /utf-8)
endif()
add_test(NAME counter_model COMMAND ${name}-model-test)
`;
}

/**
 * The UI test hook switch. Off by default, so build, run, debug and any
 * package build leave src/dali-uitest.h out; the uitest action turns it on in
 * its own build folder.
 */
function cmakeUitestBlock(name) {
  return `
# UI test hook (src/dali-uitest.h). Off by default: only the dali-desktop
# uitest action builds with -DDALI_UITEST=ON, so no other binary carries it.
option(DALI_UITEST "Build the UI test hook" OFF)
if(DALI_UITEST)
  target_compile_definitions(${name} PRIVATE DALI_UITEST)
endif()
`;
}

function cmakeListsTemplate(name, template = "basic") {
  return (
    cmakeAppBlock(name) +
    (template === "counter"
      ? cmakeUitestBlock(name) + cmakeTestBlock(name)
      : "")
  );
}

function cmakeAppBlock(name) {
  return `cmake_minimum_required(VERSION 3.16)
project(${name} CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

add_executable(${name} src/main.cpp)

if(WIN32)
  # Windows DALi builds install no pkg-config files, and their CMake package
  # configs do not load third-party targets: link dali-env directly. The
  # runner puts dali-env on CMAKE_PREFIX_PATH.
  find_path(DALI_INCLUDE_DIR dali-ui-foundation/dali-ui-foundation.h PATH_SUFFIXES include/dali3)
  if(NOT DALI_INCLUDE_DIR)
    message(FATAL_ERROR "DALi headers not found: run dali-desktop setup first.")
  endif()
  target_include_directories(${name} PRIVATE \${DALI_INCLUDE_DIR} \${DALI_INCLUDE_DIR}/dali)
  # DALi is built with /vmg: without it the app passes member function
  # pointers of another size to DALi signals and crashes when one is called.
  target_compile_options(${name} PRIVATE /vmg /utf-8)
  target_compile_definitions(${name} PRIVATE WIN32_LEAN_AND_MEAN NOMINMAX)
  foreach(lib dali3-ui-foundation dali3-adaptor dali3-core)
    find_library(DALI_LIB_\${lib} \${lib})
    if(NOT DALI_LIB_\${lib})
      message(FATAL_ERROR "\${lib} not found: run dali-desktop setup first.")
    endif()
    target_link_libraries(${name} PRIVATE \${DALI_LIB_\${lib}})
  endforeach()
else()
  find_package(PkgConfig REQUIRED)
  pkg_check_modules(DALI REQUIRED IMPORTED_TARGET dali3-ui-foundation dali3-adaptor)
  target_link_libraries(${name} PRIVATE PkgConfig::DALI)
  set_target_properties(${name} PROPERTIES BUILD_RPATH "\${DALI_LIBRARY_DIRS}")
endif()
`;
}

const MAIN_CPP = `#include <dali-ui-foundation/dali-ui-foundation.h>
#include <dali/devel-api/adaptor-framework/application.h>

using namespace Dali;
using namespace Dali::Ui;

// A yellow layout with a blue and a red square. Clicking the red square turns
// the blue one green.
class AppController : public ConnectionTracker
{
public:
  explicit AppController(Application& application)
  : mApplication(application)
  {
    mApplication.InitSignal().Connect(this, &AppController::Create);
  }

  void Create(Application application)
  {
    Window window = application.GetWindow();
    window.SetBackgroundColor(Color::WHITE);

    Layout parent = Layout::New();
    parent.SetBackgroundColor(UiColor(0xFFFF00));
    parent.SetRequestedWidth(200_spx);
    parent.SetRequestedHeight(200_spx);

    mTarget = View::New();
    mTarget.SetBackgroundColor(UiColor(0x0000FF));
    mTarget.SetRequestedWidth(100_spx);
    mTarget.SetRequestedHeight(100_spx);

    InteractiveView button = InteractiveView::New();
    button.SetBackgroundColor(UiColor(0xFF0000));
    button.SetRequestedWidth(100_spx);
    button.SetRequestedHeight(100_spx);
    button.ConnectClickedSignal(this, [this](View, InputEvent) -> bool
    {
      mTarget.SetBackgroundColor(UiColor(0x00FF00));
      return true;
    });

    parent.Add(mTarget);
    parent.Add(button);
    window.Add(parent);
  }

private:
  Application& mApplication;
  View         mTarget;
};

int DALI_EXPORT_API main(int argc, char** argv)
{
  Application application = Application::New(&argc, &argv);
  // dali-ui asserts at window creation when no UiConfig has been applied.
  UiConfig config = UiConfig::New();
  config.Apply();
  AppController controller(application);
  application.MainLoop();
  return 0;
}
`;

// The counter template: app logic in a header without DALi, a unit test of
// it, and a window that only shows the logic's state.
const COUNTER_MODEL_H = `#pragma once

#include <algorithm>
#include <string>

// The app logic, kept free of DALi so tests/counter_model_test.cpp can check
// it without opening a window. main.cpp only shows its state.
class CounterModel
{
public:
  CounterModel(int minimum = 0, int maximum = 10)
  : mMinimum(minimum),
    mMaximum(std::max(minimum, maximum)),
    mValue(minimum)
  {
  }

  int Value() const
  {
    return mValue;
  }

  bool CanIncrement() const
  {
    return mValue < mMaximum;
  }

  bool CanDecrement() const
  {
    return mValue > mMinimum;
  }

  void Increment()
  {
    mValue = std::min(mValue + 1, mMaximum);
  }

  void Decrement()
  {
    mValue = std::max(mValue - 1, mMinimum);
  }

  void Reset()
  {
    mValue = mMinimum;
  }

  std::string Text() const
  {
    return "Count: " + std::to_string(mValue);
  }

private:
  int mMinimum;
  int mMaximum;
  int mValue;
};
`;

const COUNTER_MAIN_CPP = `#include <dali-ui-foundation/dali-ui-foundation.h>
#include <dali/devel-api/adaptor-framework/application.h>

#include <string>

#include "counter_model.h"
#include "dali-uitest.h"

using namespace Dali;
using namespace Dali::Ui;

// A counter from 0 to 10: "-" and "+" change it, "Reset" sets it back to 0.
// The logic is in counter_model.h; this file only shows it. Every control has
// an automation ID and an accessible name and role, so UI tests and screen
// readers can find it.
class AppController : public ConnectionTracker
{
public:
  explicit AppController(Application& application)
  : mApplication(application)
  {
    mApplication.InitSignal().Connect(this, &AppController::Create);
  }

  void Create(Application application)
  {
    Window window = application.GetWindow();
    window.SetBackgroundColor(Color::WHITE);

    FlexLayout column = FlexLayout::New();
    column.SetDirection(FlexDirection::COLUMN);
    column.SetAlignItems(FlexAlign::CENTER);
    column.SetPadding(40_spx);

    mValueLabel = Label::New();
    mValueLabel.SetFontSize(48.0f);
    mValueLabel.SetTextColor(UiColor(0x202020));
    mValueLabel.SetAutomationId("counter-value");
    mValueLabel.SetAccessibilityRole(Accessibility::Role::LABEL);
    column.Add(mValueLabel);

    FlexLayout row = FlexLayout::New();
    row.SetDirection(FlexDirection::ROW);
    mDecrement = MakeButton("-", "counter-decrement", "Decrease");
    mIncrement = MakeButton("+", "counter-increment", "Increase");
    row.Add(mDecrement);
    row.Add(mIncrement);
    column.Add(row);

    mReset = MakeButton("Reset", "counter-reset", "Reset");
    column.Add(mReset);

    mDecrement.ConnectClickedSignal(this, [this](View, InputEvent) {
      mModel.Decrement();
      Refresh();
    });
    mIncrement.ConnectClickedSignal(this, [this](View, InputEvent) {
      mModel.Increment();
      Refresh();
    });
    mReset.ConnectClickedSignal(this, [this](View, InputEvent) {
      mModel.Reset();
      Refresh();
    });

    window.Add(column);
    Refresh();
  }

private:
  InteractiveView MakeButton(const std::string& title, const char* automationId, const char* accessibleName)
  {
    InteractiveView button = InteractiveView::New();
    button.SetRequestedWidth(160_spx);
    button.SetRequestedHeight(72_spx);
    button.SetMargin(12_spx);
    button.SetCornerRadius(12_spx);
    button.SetAutomationId(automationId);
    button.SetAccessibilityName(accessibleName);
    button.SetAccessibilityRole(Accessibility::Role::BUTTON);
    SetEnabled(button, true);

    Label text = Label::New(title.c_str());
    text.SetRequestedWidth(MATCH_PARENT);
    text.SetRequestedHeight(MATCH_PARENT);
    text.SetHorizontalTextAlignment(Text::Alignment::CENTER);
    text.SetVerticalTextAlignment(Text::Alignment::CENTER);
    text.SetFontSize(32.0f);
    text.SetTextColor(UiColor(0x202020));
    // The button carries the accessible name; the text inside is decoration.
    text.SetAccessibilityHidden(true);
    // A label can take the touch itself; let it fall through to the button.
    text.SetProperty(Actor::Property::SENSITIVE, false);
    button.Add(text);
    return button;
  }

  // Shows the model's state: the value and which buttons can be used.
  void Refresh()
  {
    const std::string text = mModel.Text();
    mValueLabel.SetText(text.c_str());
    mValueLabel.SetAccessibilityName(text.c_str());
    SetEnabled(mDecrement, mModel.CanDecrement());
    SetEnabled(mIncrement, mModel.CanIncrement());
  }

  static void SetEnabled(InteractiveView button, bool enabled)
  {
    button.SetClickable(enabled);
    button.SetPseudoDisabled(!enabled);
    button.SetBackgroundColor(UiColor(enabled ? 0xCDE7FF : 0xE5E5E5));
  }

  Application&    mApplication;
  CounterModel    mModel;
  Label           mValueLabel;
  InteractiveView mDecrement;
  InteractiveView mIncrement;
  InteractiveView mReset;
};

int DALI_EXPORT_API main(int argc, char** argv)
{
  Application application = Application::New(&argc, &argv);
  // dali-ui asserts at window creation when no UiConfig has been applied.
  UiConfig config = UiConfig::New();
  config.Apply();
  AppController controller(application);
  // Runs uitests/*.txt under the dali-desktop uitest action; compiles to
  // nothing unless the app is built with -DDALI_UITEST=ON.
  DALI_UITEST_ENABLE(application);
  application.MainLoop();
  return 0;
}
`;

const COUNTER_TEST_CPP = `// Unit test of the app logic. It does not link DALi and opens no window.
// Add a CHECK for each rule of the model; the dali-desktop test action runs
// it through ctest.

#include <cstdio>

#include "counter_model.h"

static int failures = 0;

// Unlike assert(), CHECK also runs in a Release build and reports every
// failing line, not only the first.
#define CHECK(condition)                                               \\
  do                                                                   \\
  {                                                                    \\
    if(!(condition))                                                   \\
    {                                                                  \\
      std::printf("%s:%d: CHECK failed: %s\\n", __FILE__, __LINE__, #condition); \\
      ++failures;                                                      \\
    }                                                                  \\
  } while(0)

static void StartsAtMinimum()
{
  CounterModel model(0, 3);
  CHECK(model.Value() == 0);
  CHECK(model.Text() == "Count: 0");
  CHECK(!model.CanDecrement());
  CHECK(model.CanIncrement());
}

static void StaysWithinBounds()
{
  CounterModel model(0, 2);
  model.Decrement();
  CHECK(model.Value() == 0);
  model.Increment();
  model.Increment();
  model.Increment();
  CHECK(model.Value() == 2);
  CHECK(!model.CanIncrement());
}

static void ResetReturnsToMinimum()
{
  CounterModel model(1, 5);
  model.Increment();
  model.Increment();
  model.Reset();
  CHECK(model.Value() == 1);
}

int main()
{
  StartsAtMinimum();
  StaysWithinBounds();
  ResetReturnsToMinimum();
  if(failures)
  {
    std::printf("%d check(s) failed\\n", failures);
    return 1;
  }
  std::printf("All checks passed\\n");
  return 0;
}
`;

/**
 * The UI test hook an app includes. It drives the real window: views are
 * found by automation ID, touch goes in through EventFeeder and text is read
 * back, one step every TICK_MS. A worker thread paces the steps through
 * EventThreadCallback because Dali::Timer never fires on macOS: the adaptor's
 * TimerMac::Start() skips a timer that CFRunLoopTimerIsValid() already reports
 * as valid, which a new timer is.
 */
const UITEST_HEADER = `#pragma once

// UI test hook. Built only with -DDALI_UITEST (the dali-desktop uitest
// action); otherwise DALI_UITEST_ENABLE expands to nothing and no test code
// reaches the binary.
//
// The script (path in DALI_UITEST_SCRIPT) has one step per line; # starts a
// comment:
//   click  <automation-id>          touch the centre of the view; fails when the
//                                   view is hidden or disabled, or when the touch
//                                   does not click it (another view covers it)
//   expect <automation-id> <text>   the view's text equals <text>
//   wait   <ms>                     let an animation or a load finish
//   capture <filename>              save the window as <filename> (.png added
//                                   when missing) in the folder of
//                                   DALI_UITEST_SHOTS; the step waits for the
//                                   file and fails when it is not written
// Each step prints a "UITEST ok|FAIL step N: ..." line and the run ends with
// "UITEST RESULT PASS|FAIL"; then the app quits. A capture step also prints
// "UITEST CAPTURE step N: <path>". With DALI_UITEST_SHOTS set, a failed step
// saves the window as <DALI_UITEST_SHOTS>-step<N>.png and prints
// "UITEST SHOT step N: <path>".

#ifdef DALI_UITEST

#include <dali-ui-foundation/dali-ui-foundation.h>
#include <dali/devel-api/adaptor-framework/application.h>
#include <dali/devel-api/adaptor-framework/event-feeder.h>
#include <dali/devel-api/adaptor-framework/event-thread-callback.h>
#include <dali/devel-api/events/touch-point.h>
#include <dali/public-api/adaptor-framework/capture.h>

#include <atomic>
#include <cctype>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <memory>
#include <set>
#include <sstream>
#include <string>
#include <thread>
#include <utility>
#include <vector>

namespace DaliUiTest
{
// One step every TICK_MS. A worker thread wakes the event thread through
// EventThreadCallback; Dali::Timer is not used because it never fires on macOS.
constexpr int TICK_MS = 200;
// How long a capture step waits for its PNG.
constexpr int CAPTURE_WAIT_MS = 5000;

class Runner : public Dali::ConnectionTracker
{
public:
  explicit Runner(Dali::Application& application)
  : mApplication(application)
  {
    const char* script = std::getenv("DALI_UITEST_SCRIPT");
    if(!script)
    {
      return;
    }
    std::ifstream in(script);
    if(!in)
    {
      std::printf("UITEST ERROR cannot read %s\\n", script);
      std::fflush(stdout);
      return;
    }
    for(std::string line; std::getline(in, line);)
    {
      if(!line.empty() && line.back() == '\\r')
      {
        line.pop_back();
      }
      const size_t first = line.find_first_not_of(" \\t");
      if(first != std::string::npos && line[first] != '#')
      {
        mSteps.push_back(line.substr(first));
      }
    }
    if(const char* shots = std::getenv("DALI_UITEST_SHOTS"))
    {
      mShotPrefix = shots;
    }
    mApplication.InitSignal().Connect(this, &Runner::OnInit);
    mApplication.TerminateSignal().Connect(this, &Runner::OnTerminate);
  }

  ~Runner()
  {
    Stop();
  }

private:
  void OnInit(Dali::Application)
  {
    // Let the first frames lay out the views before touching them.
    mSkip    = 500 / TICK_MS;
    mTrigger = std::make_unique<Dali::EventThreadCallback>(Dali::MakeCallback(this, &Runner::OnTick));
    mTicker  = std::thread([this] {
      while(!mDone)
      {
        std::this_thread::sleep_for(std::chrono::milliseconds(TICK_MS));
        if(!mDone)
        {
          mTrigger->Trigger();
        }
      }
    });
  }

  // Stop() runs on TerminateSignal and again on destruction, so the worker
  // thread is joined even if the main loop ends without that signal.
  void OnTerminate(Dali::Application)
  {
    Stop();
  }

  void Stop()
  {
    mDone = true;
    if(mTicker.joinable())
    {
      mTicker.join();
    }
    mTrigger.reset();
  }

  void OnTick()
  {
    if(mDone)
    {
      return;
    }
    if(mCapturing)
    {
      if(++mCaptureWait > CAPTURE_WAIT_MS / TICK_MS)
      {
        mCapturing = false;
        Report(mCaptureStep, false, "capture " + mCaptureName + ": no PNG within " + std::to_string(CAPTURE_WAIT_MS / 1000) + "s");
      }
      return;
    }
    if(mPendingUp)
    {
      Feed(Dali::PointState::UP, mTouchAt);
      mPendingUp    = false;
      mPendingCheck = true;
      return;
    }
    if(mPendingCheck)
    {
      // The click signal of an InteractiveView comes with the UP event.
      mPendingCheck  = false;
      const bool hit = !mVerifyClick || mClicked;
      Report(mClickStep, hit, "click " + mClickId + (hit ? "" : ": the touch did not click it (another view covers it?)"));
      return;
    }
    if(mSkip > 0)
    {
      --mSkip;
      return;
    }
    if(mNext >= mSteps.size())
    {
      // Let pending screenshots finish, for up to 3 s.
      if(mShotsPending > 0 && mFinishWait++ < 3000 / TICK_MS)
      {
        return;
      }
      std::printf("UITEST RESULT %s (%zu steps, %d failed)\\n", mFailures ? "FAIL" : "PASS", mSteps.size(), mFailures);
      std::fflush(stdout);
      mDone = true;
      mApplication.Quit();
      return;
    }
    const size_t       index = mNext++;
    std::istringstream step(mSteps[index]);
    std::string        verb, id;
    step >> verb >> id;
    if(verb == "click")
    {
      Click(index, id);
    }
    else if(verb == "expect")
    {
      std::string text;
      std::getline(step >> std::ws, text);
      Expect(index, id, text);
    }
    else if(verb == "wait")
    {
      mSkip = std::atoi(id.c_str()) / TICK_MS;
      Report(index, true, "wait " + id);
    }
    else if(verb == "capture")
    {
      // Fail on a second word instead of ignoring it.
      std::string extra;
      std::getline(step >> std::ws, extra);
      if(extra.empty())
      {
        Capture(index, id);
      }
      else
      {
        Report(index, false, "capture " + id + " " + extra + ": give one file name, without spaces");
      }
    }
    else
    {
      Report(index, false, "unknown step: " + mSteps[index]);
    }
  }

  void Click(size_t index, const std::string& id)
  {
    Dali::Ui::View view = Find(id);
    if(!view)
    {
      Report(index, false, "click " + id + ": no view with this automation ID");
      return;
    }
    if(!view.IsEffectivelyVisible())
    {
      Report(index, false, "click " + id + ": the view is hidden");
      return;
    }
    Dali::Ui::InteractiveView interactive = Dali::Ui::InteractiveView::DownCast(view);
    if(interactive && (!interactive.IsClickable() || interactive.IsPseudoDisabled()))
    {
      Report(index, false, "click " + id + ": the view is disabled");
      return;
    }
    // An InteractiveView reports the click, so the step checks that the touch
    // reached it; other views only receive the touch.
    mVerifyClick = static_cast<bool>(interactive);
    mClicked     = false;
    if(interactive && mWatched.insert(interactive.GetId()).second)
    {
      interactive.ConnectClickedSignal(this, [this](Dali::Ui::View, Dali::Ui::InputEvent) { mClicked = true; });
    }
    // Centre of the view on screen; the screen position is that of the pivot.
    const Dali::Vector2 position = view.GetScreenPosition();
    const Dali::Vector3 size     = view.GetCurrentSize();
    const Dali::Vector3 pivot    = view.GetPivot();
    mTouchAt                     = Dali::Vector2(position.x + size.x * (0.5f - pivot.x), position.y + size.y * (0.5f - pivot.y));
    Feed(Dali::PointState::DOWN, mTouchAt);
    mPendingUp = true;
    mClickStep = index;
    mClickId   = id;
  }

  void Expect(size_t index, const std::string& id, const std::string& expected)
  {
    Dali::Ui::Label label = Dali::Ui::Label::DownCast(Find(id));
    if(!label)
    {
      Report(index, false, "expect " + id + ": no label with this automation ID");
      return;
    }
    const std::string actual = label.GetText().CStr();
    Report(index, actual == expected, "expect " + id + " \\"" + expected + "\\", got \\"" + actual + "\\"");
  }

  Dali::Ui::View Find(const std::string& id)
  {
    return Search(mApplication.GetWindow().GetRootLayer(), id);
  }

  static Dali::Ui::View Search(Dali::Actor actor, const std::string& id)
  {
    Dali::Ui::View view = Dali::Ui::View::DownCast(actor);
    if(view && std::string(view.GetAutomationId().CStr()) == id)
    {
      return view;
    }
    for(uint32_t i = 0; i < actor.GetChildCount(); ++i)
    {
      Dali::Ui::View found = Search(actor.GetChildAt(i), id);
      if(found)
      {
        return found;
      }
    }
    return Dali::Ui::View();
  }

  void Feed(Dali::PointState::Type state, Dali::Vector2 at)
  {
    Dali::TouchPoint point(0, state, at.x, at.y);
    Dali::EventFeeder::FeedTouchPoint(point, ++mTime * TICK_MS);
  }

  void Report(size_t index, bool ok, const std::string& what)
  {
    if(!ok)
    {
      ++mFailures;
    }
    std::printf("UITEST %s step %zu: %s\\n", ok ? "ok" : "FAIL", index + 1, what.c_str());
    std::fflush(stdout);
    if(!ok)
    {
      Shot(index);
    }
  }

  // The window size to capture: the root layer's, or the size the window was
  // opened with when the layer reports none.
  Dali::Vector2 WindowSize()
  {
    const Dali::Vector3 size = mApplication.GetWindow().GetRootLayer().GetCurrentSize();
    if(size.x > 0.0f && size.y > 0.0f)
    {
      return Dali::Vector2(size.x, size.y);
    }
    const char* width  = std::getenv("DALI_WINDOW_WIDTH");
    const char* height = std::getenv("DALI_WINDOW_HEIGHT");
    const int   w      = width ? std::atoi(width) : 0;
    const int   h      = height ? std::atoi(height) : 0;
    return w > 0 && h > 0 ? Dali::Vector2(w, h) : Dali::Vector2(1280.0f, 720.0f);
  }

  // A file name only: letters, digits, '.', '_' and '-', not starting with '.'.
  static bool IsFileName(const std::string& name)
  {
    if(name.empty() || name[0] == '.')
    {
      return false;
    }
    for(char c : name)
    {
      if(!std::isalnum(static_cast<unsigned char>(c)) && c != '.' && c != '_' && c != '-')
      {
        return false;
      }
    }
    return true;
  }

  // capture <filename>: saves the window beside the failure screenshots and
  // holds the next step until the PNG is written.
  void Capture(size_t index, const std::string& name)
  {
    if(!IsFileName(name))
    {
      Report(index, false, "capture " + name + ": give a file name (letters, digits, '.', '_', '-')");
      return;
    }
    if(mShotPrefix.empty())
    {
      Report(index, false, "capture " + name + ": DALI_UITEST_SHOTS is not set");
      return;
    }
    const size_t      slash = mShotPrefix.find_last_of("/\\\\");
    const std::string dir   = slash == std::string::npos ? "" : mShotPrefix.substr(0, slash + 1);
    const bool        png   = name.size() > 4 && name.compare(name.size() - 4, 4, ".png") == 0;
    mCaptureName            = png ? name : name + ".png";
    mCapturePath            = dir + mCaptureName;
    // A file left by an earlier run must not pass for this one.
    std::remove(mCapturePath.c_str());
    mCaptureStep = index;
    mCaptureWait = 0;
    mCapturing   = true;
    mCapture     = Dali::Capture::New();
    mCapture.FinishedSignal().Connect(this, &Runner::OnCapture);
    mCapture.Start(mApplication.GetWindow().GetRootLayer(), WindowSize(), mCapturePath.c_str());
  }

  void OnCapture(Dali::Capture capture, Dali::Capture::FinishState state)
  {
    if(!mCapturing || capture != mCapture)
    {
      return;
    }
    mCapturing = false;
    std::ifstream   file(mCapturePath, std::ios::binary | std::ios::ate);
    const long long bytes = file ? static_cast<long long>(file.tellg()) : 0;
    const bool      saved = state == Dali::Capture::FinishState::SUCCEEDED;
    if(saved && bytes > 0)
    {
      std::printf("UITEST CAPTURE step %zu: %s\\n", mCaptureStep + 1, mCapturePath.c_str());
      std::fflush(stdout);
      Report(mCaptureStep, true, "capture " + mCaptureName);
      return;
    }
    Report(mCaptureStep, false, "capture " + mCaptureName + (saved ? ": the PNG is empty" : ": DALi could not capture the window"));
  }

  // Saves the window as it looks when a step fails.
  void Shot(size_t index)
  {
    if(mShotPrefix.empty())
    {
      return;
    }
    const std::string path    = mShotPrefix + "-step" + std::to_string(index + 1) + ".png";
    Dali::Capture     capture = Dali::Capture::New();
    capture.FinishedSignal().Connect(this, &Runner::OnShot);
    mShots.emplace_back(capture, std::make_pair(index + 1, path));
    ++mShotsPending;
    capture.Start(mApplication.GetWindow().GetRootLayer(), WindowSize(), path.c_str());
  }

  void OnShot(Dali::Capture capture, Dali::Capture::FinishState state)
  {
    for(auto& shot : mShots)
    {
      if(shot.first == capture)
      {
        if(state == Dali::Capture::FinishState::SUCCEEDED)
        {
          std::printf("UITEST SHOT step %zu: %s\\n", shot.second.first, shot.second.second.c_str());
        }
        else
        {
          std::printf("UITEST SHOT-FAILED step %zu\\n", shot.second.first);
        }
        std::fflush(stdout);
      }
    }
    --mShotsPending;
  }

  Dali::Application&                         mApplication;
  std::vector<std::string>                   mSteps;
  std::unique_ptr<Dali::EventThreadCallback> mTrigger;
  std::thread                                mTicker;
  std::atomic<bool>                          mDone{false};
  size_t                                     mNext      = 0;
  int                                        mSkip      = 0;
  int                                        mFailures  = 0;
  bool                                       mPendingUp = false;
  Dali::Vector2                              mTouchAt;
  int                                        mTime = 0;
  // click verification
  bool               mPendingCheck = false;
  bool               mVerifyClick  = false;
  bool               mClicked      = false;
  size_t             mClickStep    = 0;
  std::string        mClickId;
  std::set<uint32_t> mWatched;
  // screenshots of failed steps
  std::string                                                            mShotPrefix;
  std::vector<std::pair<Dali::Capture, std::pair<size_t, std::string>>> mShots;
  int                                                                    mShotsPending = 0;
  int                                                                    mFinishWait   = 0;
  // capture steps
  Dali::Capture mCapture;
  bool          mCapturing   = false;
  size_t        mCaptureStep = 0;
  int           mCaptureWait = 0;
  std::string   mCaptureName;
  std::string   mCapturePath;
};
} // namespace DaliUiTest

#define DALI_UITEST_ENABLE(application) DaliUiTest::Runner daliUiTestRunner(application)

#else

#define DALI_UITEST_ENABLE(application) ((void)0)

#endif
`;

const COUNTER_UITEST = `# UI test of the counter: the buttons change the value shown.
# Run it with the dali-desktop uitest action.
expect counter-value Count: 0
click  counter-increment
click  counter-increment
expect counter-value Count: 2
click  counter-decrement
expect counter-value Count: 1
click  counter-reset
expect counter-value Count: 0
`;

/** Files of a template, relative to the app folder. */
function templateFiles(name, template) {
  const files = { "CMakeLists.txt": cmakeListsTemplate(name, template) };
  if (template === "counter") {
    files["src/main.cpp"] = COUNTER_MAIN_CPP;
    files["src/counter_model.h"] = COUNTER_MODEL_H;
    files["src/dali-uitest.h"] = UITEST_HEADER;
    files["tests/counter_model_test.cpp"] = COUNTER_TEST_CPP;
    files["uitests/counter.txt"] = COUNTER_UITEST;
  } else {
    files["src/main.cpp"] = MAIN_CPP;
  }
  return files;
}

async function create({
  name,
  parentPath,
  workspace,
  template = "basic",
} = {}) {
  const env = new Envelope(COMMAND);
  if (!name || !APP_NAME_RE.test(name)) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      "--name is required: a letter, then letters, digits, '-' or '_' (64 characters at most).",
      null,
      env.startTime,
    );
  }
  if (!TEMPLATES.includes(template)) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `--template must be one of: ${TEMPLATES.join(", ")}.`,
      null,
      env.startTime,
    );
  }
  const parent = path.resolve(
    parentPath || path.join(os.homedir(), "dali-apps"),
  );
  const dir = path.join(parent, name);
  if (fs.existsSync(dir)) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `${dir} already exists.`,
      null,
      env.startTime,
    );
  }
  const files = [];
  for (const [rel, text] of Object.entries(templateFiles(name, template))) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
    files.push(rel);
  }
  const warnings = [];
  const paths = workspacePaths(resolveWorkspace(workspace));
  const vs = writeVscodeFiles(dir, name, paths, detectHost());
  files.push(...vs.written);
  warnings.push(...vs.warnings);
  return env.success(
    { project_path: dir, template, files, status: "created" },
    { warnings },
  );
}

// --------------------------------------------------------------- build ----

function appTargetName(projectDir) {
  const text = fs.readFileSync(path.join(projectDir, "CMakeLists.txt"), "utf8");
  const m = text.match(/add_executable\s*\(\s*([A-Za-z0-9_.-]+)/i);
  return m ? m[1] : null;
}

function binaryPath(projectDir, target, host, buildDir = "build") {
  // The Visual Studio generator puts each configuration in its own folder.
  return host.platform === "win32"
    ? path.join(projectDir, buildDir, BUILD_TYPE, `${target}.exe`)
    : path.join(projectDir, buildDir, target);
}

// Ninja on Windows needs a Visual Studio developer prompt to find MSVC; the
// Visual Studio generator finds it from any terminal.
function appConfigureArgs(host) {
  if (host.platform === "win32") {
    return ["-G", "Visual Studio 17 2022", "-A", "x64"];
  }
  return [
    "-G",
    "Ninja",
    `-DCMAKE_BUILD_TYPE=${BUILD_TYPE}`,
    ...(host.platform === "darwin"
      ? [
          `-DCMAKE_OSX_ARCHITECTURES=${host.arch === "arm64" ? "arm64" : "x86_64"}`,
        ]
      : []),
  ];
}

function appBuildArgs(bld, host) {
  return [
    "--build",
    bld,
    ...(host.platform === "win32" ? ["--config", BUILD_TYPE] : []),
  ];
}

/**
 * Why a configured Windows app would crash at run time, or undefined. DALi is
 * built with /vmg; an app without it passes member function pointers of
 * another size to DALi signals. The generated <target>.vcxproj holds the
 * flags CMake resolved from every source (subdirectories, includes, presets,
 * CXXFLAGS, the cache); MSBuild has no property for /vmg, so it stays in
 * AdditionalOptions. Without a vcxproj nothing is checked.
 */
function windowsAppProblem(bld, target) {
  const file = fs
    .readdirSync(bld, { recursive: true })
    .find((f) => path.basename(f) === `${target}.vcxproj`);
  if (!file) return undefined;
  const text = fs.readFileSync(path.join(bld, file), "utf8");
  // Only the configuration the runner builds counts; MSVC options are
  // case-sensitive.
  const group = text.match(
    new RegExp(
      `<ItemDefinitionGroup Condition="'\\$\\(Configuration\\)\\|\\$\\(Platform\\)'=='${BUILD_TYPE}\\|x64'">([\\s\\S]*?)</ItemDefinitionGroup>`,
    ),
  );
  if (!group) return undefined;
  const compile = group[1].match(/<ClCompile>([\s\S]*?)<\/ClCompile>/);
  return compile && new RegExp(VMG_OPTION, "m").test(compile[1])
    ? undefined
    : noVmgMessage(target);
}

/** /vmg or -vmg as one MSVC option among others (case-sensitive like MSVC). */
const VMG_OPTION = String.raw`(^|[\s;>])[/-]vmg(?=[\s;<]|$)`;

function noVmgMessage(target) {
  return `${target} is not compiled with /vmg, which DALi is built with: member function callbacks would crash. Add target_compile_options(${target} PRIVATE /vmg /utf-8) after add_executable() in CMakeLists.txt.`;
}

/** A PowerShell single-quoted string literal. */
function psQuote(text) {
  return `'${text.replace(/'/g, "''")}'`;
}

/**
 * The Windows VS Code build task, a PowerShell command line:
 * - Path gets the registry Path appended first, as refreshWindowsPath does
 *   for the runner: winget installs CMake per user and only updates the
 *   registry, so a VS Code started before setup would not find cmake.
 * - Windows PowerShell 5 has no "&&": each native step checks $LASTEXITCODE.
 * - Between configure and build it stands in for windowsAppProblem, which
 *   the task cannot call: it fails when no generated <target>.vcxproj passes
 *   /vmg, so F5 does not start an app that crashes in its first member
 *   function callback. Unlike windowsAppProblem, which reads only the
 *   Debug|x64 group, it searches the whole file, so /vmg set for another
 *   configuration only also passes.
 */
function windowsBuildTask(target, configure, build) {
  const registryPath = ["Machine", "User"]
    .map((scope) => `[Environment]::GetEnvironmentVariable('Path','${scope}')`)
    .join(" + ';' + ");
  const vmgFound = `Get-ChildItem build -Recurse -Filter ${psQuote(`${target}.vcxproj`)} | Select-String -CaseSensitive -Quiet -Pattern ${psQuote(VMG_OPTION)}`;
  return [
    `$env:Path = $env:Path + ';' + ${registryPath}`,
    `${configure}; if ($LASTEXITCODE) { exit $LASTEXITCODE }`,
    `if (-not (${vmgFound})) { [Console]::Error.WriteLine(${psQuote(noVmgMessage(target))}); exit 1 }`,
    `${build}; exit $LASTEXITCODE`,
  ].join("; ");
}

/**
 * Whether an existing CMake cache was made with another generator or
 * platform (-A) than configureArgs, which makes CMake refuse to configure.
 */
function staleCache(bld, configureArgs) {
  let text;
  try {
    text = fs.readFileSync(path.join(bld, "CMakeCache.txt"), "utf8");
  } catch {
    return false;
  }
  const cached = (name) =>
    (text.match(new RegExp(`^${name}:INTERNAL=(.*)$`, "m")) || [])[1]?.trim() ||
    "";
  const arg = (flag) => {
    const i = configureArgs.indexOf(flag);
    return i < 0 ? "" : configureArgs[i + 1];
  };
  return (
    cached("CMAKE_GENERATOR") !== arg("-G") ||
    cached("CMAKE_GENERATOR_PLATFORM") !== arg("-A")
  );
}

/**
 * Configures and builds the app in <projectDir>/<buildDir>. uitest builds in
 * its own folder with -DDALI_UITEST=ON, so the build/ binary of build, run
 * and debug never carries the UI test hook.
 */
function buildApp(
  env,
  projectDir,
  paths,
  host,
  { buildDir = "build", cmakeArgs = [] } = {},
) {
  if (!fs.existsSync(path.join(projectDir, "CMakeLists.txt"))) {
    return {
      failure: formatError(
        COMMAND,
        "invalid_parameters",
        `${projectDir} has no CMakeLists.txt.`,
        null,
        env.startTime,
      ),
    };
  }
  if (!daliEnvReady(paths.daliEnv)) {
    return {
      failure: formatError(
        COMMAND,
        "install_required",
        `DALi is not built in ${paths.daliEnv}. Run setup first.`,
        "dali-desktop-cli.js setup",
        env.startTime,
      ),
    };
  }
  // Tools setup just installed are on the registry PATH, not yet on this
  // terminal's.
  if (host.platform === "win32") {
    refreshWindowsPath(which("pwsh") || which("powershell"));
  }
  const target = appTargetName(projectDir);
  if (!target) {
    return {
      failure: formatError(
        COMMAND,
        "invalid_parameters",
        "CMakeLists.txt has no add_executable().",
        null,
        env.startTime,
      ),
    };
  }
  const bld = path.join(projectDir, buildDir);
  // A build folder configured with another generator (Ninja from an older
  // plugin) or platform makes CMake refuse to configure: drop only its cache.
  const args = [...appConfigureArgs(host), ...cmakeArgs];
  if (staleCache(bld, args)) {
    fs.rmSync(path.join(bld, "CMakeCache.txt"), { force: true });
    fs.rmSync(path.join(bld, "CMakeFiles"), { recursive: true, force: true });
  }
  const opts = {
    cwd: projectDir,
    env: daliEnvVars(paths, host),
    logs: bld,
    prefix: nativePrefix(host),
  };
  const conf = runStep(
    "build",
    "cmake",
    ["-S", projectDir, "-B", bld, ...args],
    opts,
  );
  const problem =
    conf.ok && host.platform === "win32"
      ? windowsAppProblem(bld, target)
      : undefined;
  if (problem) {
    return {
      failure: formatError(
        COMMAND,
        "invalid_parameters",
        problem,
        null,
        env.startTime,
      ),
    };
  }
  const res = conf.ok
    ? runStep("build", "cmake", appBuildArgs(bld, host), opts)
    : conf;
  if (!res.ok) {
    return {
      failure: formatError(
        COMMAND,
        "build_failed",
        `App build failed (exit ${res.status}). Full log: ${res.log}`,
        null,
        env.startTime,
        tailFile(res.log),
      ),
    };
  }
  return {
    binary: binaryPath(projectDir, target, host, buildDir),
    log: res.log,
  };
}

async function build({ project, workspace } = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  const out = buildApp(env, projectDir, paths, host);
  if (out.failure) return out.failure;
  return env.success({
    project_path: projectDir,
    binary: out.binary,
    log: out.log,
    status: "built",
  });
}

// ---------------------------------------------------------------- test ----

/**
 * Counts from ctest's last summary line and the names under "The following
 * tests FAILED:", or null when the output has no summary (ctest did not run
 * tests). Test output (--output-on-failure) comes before the summary, so only
 * the last summary line and the block after it are read.
 * CMake 4 leaves out "0 tests failed" when every test passed:
 * "100% tests passed out of 1".
 */
function parseCtestOutput(text) {
  const all = [
    ...text.matchAll(
      /^\d+% tests passed(?:, (\d+) tests? failed)? out of (\d+)\r?$/gm,
    ),
  ];
  const m = all[all.length - 1];
  if (!m) return null;
  const failed = Number(m[1] || 0);
  const total = Number(m[2]);
  const after = text.slice(m.index + m[0].length);
  const marker = after.indexOf("The following tests FAILED:");
  const block = marker < 0 ? "" : after.slice(marker);
  const failedTests = [
    ...block.matchAll(/^\s*\d+ - (.+) \(([^)]+)\)\r?$/gm),
  ].map((x) => ({ name: x[1], reason: x[2] }));
  return { total, passed: total - failed, failed, failed_tests: failedTests };
}

/** Every "file:line: CHECK failed: …" line the tests printed. */
function failedChecks(text) {
  return text.split(/\r?\n/).filter((l) => l.includes(": CHECK failed: "));
}

/**
 * Deletes the CTestTestfile.cmake files a previous configure left in the
 * build tree: CMake does not remove them when enable_testing() or add_test()
 * is taken out, so ctest would run tests the project no longer defines.
 */
function removeCtestFiles(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) removeCtestFiles(p);
    else if (e.name === "CTestTestfile.cmake") fs.rmSync(p, { force: true });
  }
}

async function test({ project, workspace } = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  const bld = path.join(projectDir, "build");
  removeCtestFiles(bld);
  const built = buildApp(env, projectDir, paths, host);
  if (built.failure) return built.failure;
  // One run per log, so the summary read below is this run's.
  fs.rmSync(path.join(bld, "test.log"), { force: true });
  const res = runStep(
    "test",
    "ctest",
    [
      "--output-on-failure",
      ...(host.platform === "win32" ? ["-C", BUILD_TYPE] : []),
    ],
    {
      cwd: bld,
      env: daliEnvVars(paths, host),
      logs: bld,
      prefix: nativePrefix(host),
    },
  );
  let text = "";
  try {
    text = fs.readFileSync(res.log, "utf8");
  } catch {
    // no log: the summary stays null
  }
  const summary = parseCtestOutput(text);
  if (summary && summary.failed) {
    const names = summary.failed_tests.map((t) => t.name).join(", ");
    const checks = failedChecks(text);
    return formatError(
      COMMAND,
      "test_failed",
      `${summary.failed} of ${summary.total} test(s) failed${names ? `: ${names}` : ""}. Full log: ${res.log}`,
      null,
      env.startTime,
      checks.length ? checks : tailFile(res.log, 40),
    );
  }
  // Without enable_testing() ctest finds no CTestTestfile.cmake; with it but
  // no add_test() it finds no tests. Both exit 0 before CMake 3.17, which has
  // no --no-tests=error.
  if (
    !summary &&
    /No tests were found|No test configuration file found/.test(text)
  ) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `${projectDir} defines no tests: add enable_testing() and add_test() to CMakeLists.txt (create --template counter writes an example).`,
      null,
      env.startTime,
    );
  }
  if (!res.ok || !summary) {
    return formatError(
      COMMAND,
      "execution_error",
      `ctest failed (exit ${res.status}) without a test summary. Full log: ${res.log}`,
      null,
      env.startTime,
      tailFile(res.log),
    );
  }
  return env.success({
    project_path: projectDir,
    total: summary.total,
    passed: summary.passed,
    failed: 0,
    log: res.log,
    status: "passed",
  });
}

// -------------------------------------------------------------- uitest ----

const UITEST_BUILD_DIR = "build-uitest";

/**
 * The step lines, result and errors one uitests/*.txt run printed (see
 * UITEST_HEADER). result is null when the app ended before the last step:
 * a crash or a timeout.
 */
function parseUitestLog(text) {
  const steps = [
    ...text.matchAll(/UITEST (ok|FAIL)[ \t]+step (\d+): (.*?)\r?$/gm),
  ].map((m) => ({ ok: m[1] === "ok", step: Number(m[2]), text: m[3] }));
  const result = (text.match(/UITEST RESULT (PASS|FAIL)\b/) || [])[1] || null;
  const errors = [...text.matchAll(/UITEST ERROR (.*?)\r?$/gm)].map(
    (m) => m[1],
  );
  const shots = Object.fromEntries(
    [...text.matchAll(/UITEST SHOT step (\d+): (.*?)\r?$/gm)].map((m) => [
      Number(m[1]),
      m[2],
    ]),
  );
  const captures = Object.fromEntries(
    [...text.matchAll(/UITEST CAPTURE step (\d+): (.*?)\r?$/gm)].map((m) => [
      Number(m[1]),
      m[2],
    ]),
  );
  return { steps, result, errors, shots, captures };
}

/**
 * Why the scripts cannot run their capture steps, or null: the app's
 * dali-uitest.h was written before the step existed. uitest writes the header
 * only when it is missing, so an older app keeps the hook it was created with.
 */
function uitestCaptureProblem(headerText, scriptTexts, headerPath) {
  const uses = scriptTexts.some((t) => /^[ \t]*capture\b/m.test(t));
  if (!uses || headerText.includes('verb == "capture"')) return null;
  return `${headerPath} predates the capture step, so the app would report "unknown step: capture". Delete it and run uitest again to get the current hook, or add the capture step to it yourself.`;
}

/**
 * What an app lacks to run UI tests, as the lines to add, or null when it has
 * the hook: the CMake switch and the DALI_UITEST_ENABLE call. The header
 * itself the uitest action writes when it is missing.
 */
function uitestHookProblem(projectDir, target) {
  const missing = [];
  let cmake = "";
  try {
    cmake = fs.readFileSync(path.join(projectDir, "CMakeLists.txt"), "utf8");
  } catch {
    // buildApp reports the missing CMakeLists.txt
  }
  if (!/\bDALI_UITEST\b/.test(cmake)) {
    missing.push(
      `CMakeLists.txt, after add_executable(${target} ...):${cmakeUitestBlock(target)}`,
    );
  }
  const src = path.join(projectDir, "src");
  const calls = (dir) => {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return false;
    }
    return entries.some((e) =>
      e.isDirectory()
        ? calls(path.join(dir, e.name))
        : /\.(cpp|cc|cxx|h|hpp)$/.test(e.name) &&
          fs
            .readFileSync(path.join(dir, e.name), "utf8")
            .includes("DALI_UITEST_ENABLE("),
    );
  };
  if (!calls(src)) {
    missing.push(
      '#include "dali-uitest.h" in the file with main(), and in main() after the app controller is created: DALI_UITEST_ENABLE(application);',
    );
  }
  return missing.length
    ? `${projectDir} has no UI test hook. Add:\n- ${missing.join("\n- ")}\nThe views a test touches or reads need an automation ID (View::SetAutomationId); create --template counter shows a complete example.`
    : null;
}

/** The uitests/*.txt scripts, or the one --script names. */
function uitestScripts(projectDir, script) {
  if (script) return [path.resolve(projectDir, script)];
  const dir = path.join(projectDir, "uitests");
  let names = [];
  try {
    names = fs.readdirSync(dir).filter((n) => n.endsWith(".txt"));
  } catch {
    // no uitests folder: no scripts
  }
  return names.sort().map((n) => path.join(dir, n));
}

/**
 * Why a script run failed apart from its steps, or null: the app did not
 * start, the hook reported an error, no result came before the timeout or
 * the app ended without one, or it exited non-zero (a crash while quitting
 * counts too, even after "UITEST RESULT PASS").
 */
function uitestFailureReason(parsed, out, timeout) {
  const exit = out.code ?? out.signal;
  if (out.error) return `could not start the app: ${out.error}`;
  if (parsed.errors.length) return parsed.errors.join("; ");
  if (out.timedOut && !parsed.result)
    return `no result within ${timeout}s; it stopped after step ${parsed.steps.length}${out.stuck ? ", and the app did not end when killed (a crashed app the system crash reporter still holds stays like this)" : ""}`;
  if (!parsed.result)
    return `the app ended after step ${parsed.steps.length} without a result (exit ${exit})`;
  if (out.code !== 0) return `the app exited with ${exit} after its result`;
  return null;
}

/**
 * The last lines of a script's log without DALi's INFO lines, which fill it
 * (every frame and touch): what the app and the hook printed last.
 */
function uitestLogTail(log, n = 15) {
  return tailFile(log, 400)
    .filter((l) => !/\bINFO:/.test(l))
    .slice(-n);
}

/** Why --width/--height are refused (run, uitest), or null. */
function windowSizeProblem(width, height) {
  for (const [flag, v] of [
    ["--width", width],
    ["--height", height],
  ]) {
    if (v !== undefined && !/^[1-9][0-9]{1,4}$/.test(String(v))) {
      return `${flag} must be a positive integer.`;
    }
  }
  return null;
}

const STOP_GRACE_MS = 5000;

/**
 * Runs the app on one script until it quits or timeoutMs passes. After the
 * timeout it kills the app and waits STOP_GRACE_MS at most: a crashed app the
 * macOS crash reporter still holds ignores even SIGKILL and sends no exit.
 */
function runUitestScript(binary, cwd, env, log, timeoutMs) {
  return new Promise((resolve) => {
    const fd = fs.openSync(log, "w");
    const child = spawn(binary, [], {
      cwd,
      env,
      stdio: ["ignore", fd, fd],
    });
    fs.closeSync(fd);
    let timedOut = false;
    let done = false;
    let grace;
    const finish = (out) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(grace);
      resolve({ ...out, timedOut });
    };
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
      grace = setTimeout(() => {
        child.kill("SIGKILL");
        child.unref();
        finish({ code: null, signal: null, stuck: true });
      }, STOP_GRACE_MS);
    }, timeoutMs);
    child.on("error", (e) => finish({ code: null, error: e.message }));
    child.on("exit", (code, signal) => finish({ code, signal }));
  });
}

async function uitest({
  project,
  workspace,
  script,
  width,
  height,
  timeout = 60,
} = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  const hasCmake = fs.existsSync(path.join(projectDir, "CMakeLists.txt"));
  const target = hasCmake && appTargetName(projectDir);
  const problem =
    windowSizeProblem(width, height) ||
    (!hasCmake && `${projectDir} has no CMakeLists.txt.`) ||
    (target && uitestHookProblem(projectDir, target));
  if (problem) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      problem,
      null,
      env.startTime,
    );
  }
  const scripts = uitestScripts(projectDir, script);
  const unreadable = scripts.find((s) => !fs.existsSync(s));
  if (!scripts.length || unreadable) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      unreadable
        ? `${unreadable} does not exist.`
        : `${projectDir} has no UI test scripts: add uitests/<name>.txt with click/expect/wait/capture steps (see src/dali-uitest.h).`,
      null,
      env.startTime,
    );
  }
  const warnings = [];
  const header = path.join(projectDir, "src", "dali-uitest.h");
  if (!fs.existsSync(header)) {
    fs.mkdirSync(path.dirname(header), { recursive: true });
    fs.writeFileSync(header, UITEST_HEADER);
    warnings.push(`Wrote ${header}, the UI test hook the app includes.`);
  }
  const captureProblem = uitestCaptureProblem(
    fs.readFileSync(header, "utf8"),
    scripts.map((f) => fs.readFileSync(f, "utf8")),
    header,
  );
  if (captureProblem) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      captureProblem,
      null,
      env.startTime,
    );
  }
  const built = buildApp(env, projectDir, paths, host, {
    buildDir: UITEST_BUILD_DIR,
    cmakeArgs: ["-DDALI_UITEST=ON"],
  });
  if (built.failure) return built.failure;

  const bld = path.join(projectDir, UITEST_BUILD_DIR);
  const results = [];
  for (const file of scripts) {
    const name = path.basename(file, path.extname(file));
    const log = path.join(bld, `uitest-${name}.log`);
    const shotPrefix = path.join(bld, `uitest-${name}`);
    for (const old of fs.readdirSync(bld)) {
      if (old.startsWith(`uitest-${name}-step`) && old.endsWith(".png"))
        fs.rmSync(path.join(bld, old), { force: true });
    }
    const out = await runUitestScript(
      built.binary,
      projectDir,
      daliEnvVars(paths, host, {
        DALI_WINDOW_WIDTH: String(width || WINDOW_WIDTH),
        DALI_WINDOW_HEIGHT: String(height || WINDOW_HEIGHT),
        DALI_UITEST_SCRIPT: file,
        DALI_UITEST_SHOTS: shotPrefix,
      }),
      log,
      Number(timeout) * 1000,
    );
    let text = "";
    try {
      text = fs.readFileSync(log, "utf8");
    } catch {
      // no log: nothing parsed
    }
    const parsed = parseUitestLog(text);
    const reason = uitestFailureReason(parsed, out, timeout);
    results.push({
      script: file,
      log,
      passed: parsed.result === "PASS" && !reason,
      steps: parsed.steps.length,
      failed_steps: parsed.steps
        .filter((s) => !s.ok)
        .map((s) => ({ ...s, screenshot: parsed.shots[s.step] || null })),
      captures: Object.entries(parsed.captures).map(([step, file]) => ({
        step: Number(step),
        path: file,
      })),
      reason,
    });
  }

  const failed = results.filter((r) => !r.passed);
  if (failed.length) {
    const details = [
      ...warnings,
      ...failed.flatMap((r) => [
        ...r.failed_steps.map(
          (s) =>
            `${path.basename(r.script)}: step ${s.step}: ${s.text}${s.screenshot ? ` (screenshot: ${s.screenshot})` : ""}`,
        ),
        ...r.captures.map(
          (c) =>
            `${path.basename(r.script)}: step ${c.step}: captured ${c.path}`,
        ),
        ...(r.reason
          ? [`${path.basename(r.script)}: ${r.reason}`, ...uitestLogTail(r.log)]
          : []),
      ]),
    ];
    return formatError(
      COMMAND,
      "test_failed",
      `${failed.length} of ${results.length} UI test script(s) failed: ${failed.map((r) => path.basename(r.script)).join(", ")}. Logs: ${failed.map((r) => r.log).join(", ")}`,
      null,
      env.startTime,
      details,
    );
  }
  return env.success(
    {
      project_path: projectDir,
      total: results.length,
      passed: results.length,
      failed: 0,
      scripts: results.map((r) => ({
        script: r.script,
        steps: r.steps,
        log: r.log,
        captures: r.captures,
      })),
      status: "passed",
    },
    { warnings },
  );
}

// -------------------------------------------------------------- vscode ----

/**
 * Values under the home directory as ${userHome}/…, which VS Code expands, so
 * an app repository can commit its .vscode files without a personal path.
 */
function portableEnv(vars, home = os.homedir()) {
  return Object.fromEntries(
    Object.entries(vars).map(([k, v]) => [
      k,
      String(v)
        .split(path.delimiter)
        .map((p) =>
          p === home || p.startsWith(home + path.sep)
            ? "${userHome}" + p.slice(home.length)
            : p,
        )
        .join(path.delimiter),
    ]),
  );
}

function vscodeFileContents(target, paths, host) {
  const win = host.platform === "win32";
  const prefix = nativePrefix(host).join(" ");
  // powershell.exe -Command drops the double quotes of the command line VS
  // Code hands it ("Visual Studio 17 2022" would reach cmake as four
  // arguments); single quotes survive.
  const quote = (a) => (!a.includes(" ") ? a : win ? psQuote(a) : `"${a}"`);
  const cmake = (args) =>
    [prefix, "cmake", ...args.map(quote)].filter(Boolean).join(" ");
  const configure = cmake([
    "-S",
    ".",
    "-B",
    "build",
    ...appConfigureArgs(host),
  ]);
  const build = cmake(appBuildArgs("build", host));
  const daliEnv = portableEnv(daliOnlyEnv(paths, host));
  // The app finds its DLLs on Path; VS Code expands ${env:Path} to the rest.
  const runEnv = win
    ? {
        ...daliEnv,
        Path: [
          portableEnv({ Path: windowsDllDirs(paths).join(";") }).Path,
          "${env:Path}",
        ].join(";"),
      }
    : daliEnv;
  return {
    "launch.json": {
      version: "0.2.0",
      configurations: [
        {
          name: LAUNCH_NAME,
          type: "lldb",
          request: "launch",
          program: win
            ? `\${workspaceFolder}/build/${BUILD_TYPE}/${target}.exe`
            : "${workspaceFolder}/build/" + target,
          cwd: "${workspaceFolder}",
          env: {
            ...runEnv,
            DALI_WINDOW_WIDTH: String(WINDOW_WIDTH),
            DALI_WINDOW_HEIGHT: String(WINDOW_HEIGHT),
          },
          preLaunchTask: BUILD_TASK,
        },
      ],
    },
    "tasks.json": {
      version: "2.0.0",
      tasks: [
        {
          label: BUILD_TASK,
          type: "shell",
          command: win
            ? windowsBuildTask(target, configure, build)
            : `${configure} && ${build}`,
          options: {
            cwd: "${workspaceFolder}",
            env: daliEnv,
            ...(win
              ? {
                  shell: {
                    executable: "powershell.exe",
                    args: ["-NoProfile", "-Command"],
                  },
                }
              : {}),
          },
          group: { kind: "build", isDefault: true },
          problemMatcher: [win ? "$msCompile" : "$gcc"],
        },
      ],
    },
  };
}

/** Writes the .vscode files that do not exist yet; never overwrites. */
function writeVscodeFiles(projectDir, target, paths, host) {
  const warnings = [];
  const written = [];
  const skipped = [];
  const files = vscodeFileContents(target, paths, host);
  const dir = path.join(projectDir, ".vscode");
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(dir, name);
    const rel = `.vscode/${name}`;
    if (fs.existsSync(file)) {
      skipped.push(rel);
      continue;
    }
    fs.writeFileSync(file, JSON.stringify(content, null, 2) + "\n");
    written.push(rel);
  }
  if (skipped.length) {
    warnings.push(
      `${skipped.join(", ")} already exist and were left unchanged; the "${LAUNCH_NAME}" launch configuration needs to be in launch.json.`,
    );
  }
  // build drops a cache made with another generator (Ninja from an older
  // plugin) or platform; the "DALi: Build" task cannot, and CMake refuses it.
  if (staleCache(path.join(projectDir, "build"), appConfigureArgs(host))) {
    warnings.push(
      `build/ was configured with another CMake generator or platform, so the "${BUILD_TASK}" task would fail. Run the build action once, or delete build/CMakeCache.txt and build/CMakeFiles, before debugging in VS Code.`,
    );
  }
  return { written, skipped, warnings };
}

/**
 * CodeLLDB to install. On Apple Silicon only its arm64 build can debug the
 * arm64 app, also when VS Code runs under Rosetta (as the marketplace then
 * picks the x64 build); that build starts its adapter natively by itself.
 */
function codelldbInfo(host) {
  const vsix =
    host.platform === "darwin"
      ? `codelldb-darwin-${host.arch === "arm64" ? "arm64" : "x64"}.vsix`
      : null;
  return {
    extension: "vadimcn.vscode-lldb",
    vsix,
    vsix_url: vsix
      ? `https://github.com/vadimcn/codelldb/releases/download/v${CODELLDB_VERSION}/${vsix}`
      : null,
    vsix_sha256: vsix ? CODELLDB_SHA256[vsix] : null,
  };
}

async function vscode({ project, workspace } = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  if (!fs.existsSync(path.join(projectDir, "CMakeLists.txt"))) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `${projectDir} has no CMakeLists.txt.`,
      null,
      env.startTime,
    );
  }
  const target = appTargetName(projectDir);
  if (!target) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      "CMakeLists.txt has no add_executable().",
      null,
      env.startTime,
    );
  }
  const out = writeVscodeFiles(projectDir, target, paths, host);
  return env.success(
    {
      project_path: projectDir,
      written: out.written,
      skipped: out.skipped,
      launch_configuration: LAUNCH_NAME,
      codelldb: codelldbInfo(host),
      status: "ready",
    },
    { warnings: out.warnings },
  );
}

// ----------------------------------------------------------------- run ----

function waitForReady(child, log, timeoutMs) {
  return new Promise((resolve) => {
    let exited = null;
    child.on("exit", (code) => {
      exited = code;
    });
    const start = Date.now();
    const tick = () => {
      let text = "";
      try {
        text = fs.readFileSync(log, "utf8");
      } catch {
        // log not created yet
      }
      if (text.includes(READY_MARKER)) {
        // Survive a grace period: a crash right after start-up still counts.
        return setTimeout(
          () => resolve({ ready: exited === null, exited }),
          GRACE_MS,
        );
      }
      if (exited !== null || Date.now() - start > timeoutMs) {
        return resolve({ ready: false, exited });
      }
      setTimeout(tick, 250);
    };
    tick();
  });
}

async function run({ project, workspace, width, height, timeout = 20 } = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  const sizeProblem = windowSizeProblem(width, height);
  if (sizeProblem) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      sizeProblem,
      null,
      env.startTime,
    );
  }
  const built = buildApp(env, projectDir, paths, host);
  if (built.failure) return built.failure;

  const log = path.join(projectDir, "build", "run.log");
  const fd = fs.openSync(log, "w");
  const child = spawn(built.binary, [], {
    cwd: projectDir,
    env: daliEnvVars(paths, host, {
      DALI_WINDOW_WIDTH: String(width || WINDOW_WIDTH),
      DALI_WINDOW_HEIGHT: String(height || WINDOW_HEIGHT),
    }),
    detached: true,
    stdio: ["ignore", fd, fd],
  });
  fs.closeSync(fd);
  const state = await waitForReady(child, log, Number(timeout) * 1000);
  child.unref();
  if (!state.ready) {
    if (state.exited === null) {
      try {
        process.kill(child.pid);
      } catch {
        // already gone
      }
    }
    return formatError(
      COMMAND,
      "execution_error",
      state.exited !== null
        ? `The app exited (code ${state.exited}) during start-up. Log: ${log}`
        : `DALi did not report start-up within ${timeout}s; the app was stopped. Log: ${log}`,
      null,
      env.startTime,
      tailFile(log),
    );
  }
  return env.success({
    project_path: projectDir,
    binary: built.binary,
    pid: child.pid,
    log,
    window: {
      width: Number(width || WINDOW_WIDTH),
      height: Number(height || WINDOW_HEIGHT),
    },
    stop_command:
      host.platform === "win32"
        ? `taskkill /PID ${child.pid}`
        : `kill ${child.pid}`,
    status: "running",
  });
}

// --------------------------------------------------------------- debug ----

const BREAK_FILE_LINE = /^[\w./+-]+:[1-9][0-9]*$/;
const BREAK_FUNCTION = /^[A-Za-z_~][\w:~]*$/;
const MAX_LINES = 80;

/** Breakpoint specs, or an error message. */
function parseBreaks(spec) {
  if (!spec) return { breaks: [] };
  const breaks = String(spec)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const bad = breaks.find(
    (b) => !BREAK_FILE_LINE.test(b) && !BREAK_FUNCTION.test(b),
  );
  return bad
    ? {
        error: `--break "${bad}" is neither <file>:<line> nor a function name.`,
      }
    : { breaks };
}

/** Expressions to print at the stop, separated by ';'. */
function parsePrints(spec) {
  if (!spec) return { prints: [] };
  const prints = String(spec)
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  // eslint-disable-next-line no-control-regex
  return prints.some((p) => /[\x00-\x1f]/.test(p))
    ? { error: "--print must not contain control characters." }
    : { prints };
}

/**
 * lldb --batch arguments. The commands after `run` are given twice: -o runs
 * them at a breakpoint stop, -k after a crash, where lldb would otherwise
 * wait at its prompt (stdin is closed, so it quits).
 */
function lldbArgs(binary, env, breaks, prints) {
  const args = ["--batch"];
  for (const [k, v] of Object.entries(env)) {
    args.push("-o", `settings append target.env-vars "${k}=${v}"`);
  }
  for (const b of breaks) {
    const m = b.match(/^(.+):(\d+)$/);
    args.push(
      "-o",
      m
        ? `breakpoint set --file ${m[1]} --line ${m[2]}`
        : `breakpoint set --name ${b}`,
    );
  }
  args.push("-o", "run");
  const after = [
    "bt 30",
    "frame variable",
    ...prints.map((p) => `expression -- ${p}`),
    "process kill",
  ];
  for (const c of after) args.push("-o", c);
  for (const c of [...after, "quit"]) args.push("-k", c);
  args.push("--", binary);
  return args;
}

/** Output of each echoed lldb command, in order; the first one wins. */
function lldbSections(text) {
  const sections = {};
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\(lldb\) (.*)$/);
    if (m) {
      current = m[1].trim();
      if (!(current in sections)) sections[current] = [];
      else current = null;
      continue;
    }
    if (current) sections[current].push(line);
  }
  return sections;
}

function trimLines(lines) {
  const kept = lines.filter((l) => l.trim());
  return kept.length > MAX_LINES
    ? [...kept.slice(0, MAX_LINES), `… ${kept.length - MAX_LINES} more lines`]
    : kept;
}

/** Turns lldb --batch output into the debug result. */
function parseLldbOutput(text, prints = []) {
  // eslint-disable-next-line no-control-regex
  const plain = text.replace(/\x1b\[[0-9;]*m/g, "");
  const sections = lldbSections(plain);
  const runOut = (sections.run || []).join("\n");
  const reason = runOut.match(/stop reason = (.+)/)?.[1]?.trim() || null;
  const exit = runOut.match(/Process \d+ exited with status = (-?\d+)/);
  const frames = [];
  for (const line of sections["bt 30"] || []) {
    const m = line.match(
      /frame #(\d+): 0x[0-9a-f]+ (.+?)(?: at ([^\s:]+:\d+)(?::\d+)?)?$/,
    );
    if (m)
      frames.push({
        index: Number(m[1]),
        function: m[2],
        location: m[3] || null,
      });
  }
  let state = "unknown";
  if (reason) state = /^breakpoint/.test(reason) ? "stopped" : "crashed";
  else if (exit) state = "exited";
  return {
    state,
    stop_reason: reason,
    exit_code: !reason && exit ? Number(exit[1]) : null,
    frames,
    variables: reason ? trimLines(sections["frame variable"] || []) : [],
    prints: reason
      ? prints.map((expr) => ({
          expression: expr,
          value: trimLines(sections[`expression -- ${expr}`] || []).join("\n"),
        }))
      : [],
    unresolved_breakpoints: /Unable to resolve breakpoint/.test(plain),
  };
}

/** Pids below `root` in the process tree, parents before children. */
function descendants(root) {
  const r = spawnSync("ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" });
  if (r.status !== 0) return [];
  const children = new Map();
  for (const line of r.stdout.split("\n")) {
    const [pid, ppid] = line.trim().split(/\s+/).map(Number);
    if (!pid) continue;
    if (!children.has(ppid)) children.set(ppid, []);
    children.get(ppid).push(pid);
  }
  const out = [];
  const queue = [root];
  while (queue.length) {
    for (const c of children.get(queue.shift()) || []) {
      out.push(c);
      queue.push(c);
    }
  }
  return out;
}

/**
 * The lldb to run: "lldb" when it is on PATH (always on macOS, where Xcode
 * provides it), else on Windows the LLVM installer's default folder, which
 * the installer leaves off PATH unless asked. null when there is none.
 */
function findLldb(host, programFiles = process.env.ProgramFiles) {
  if (host.platform === "darwin" || which("lldb")) return "lldb";
  if (host.platform === "win32" && programFiles) {
    const exe = path.join(programFiles, "LLVM", "bin", "lldb.exe");
    if (fs.existsSync(exe)) return exe;
  }
  return null;
}

function runLldb(args, { cwd, log, prefix, timeoutMs, env, lldb = "lldb" }) {
  return new Promise((resolve) => {
    const fd = fs.openSync(log, "w");
    const [cmd, ...pre] = [...prefix, lldb];
    const child = spawn(cmd, [...pre, ...args], {
      cwd,
      env,
      stdio: ["ignore", fd, fd],
    });
    fs.closeSync(fd);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === "win32") {
        spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"]);
        return;
      }
      // The app runs under debugserver in its own process group, so stop
      // lldb's whole process tree, the app first.
      for (const pid of [...descendants(child.pid).reverse(), child.pid]) {
        try {
          process.kill(pid, "SIGKILL");
        } catch {
          // already gone
        }
      }
    }, timeoutMs);
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ error: e.message, timedOut });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, timedOut });
    });
  });
}

async function debug({
  project,
  workspace,
  breakAt,
  print,
  width,
  height,
  timeout = 60,
} = {}) {
  const env = new Envelope(COMMAND);
  const host = detectHost();
  const paths = workspacePaths(resolveWorkspace(workspace));
  const projectDir = path.resolve(project || process.cwd());
  const invalid = (message) =>
    formatError(COMMAND, "invalid_parameters", message, null, env.startTime);
  const { breaks, error: breakError } = parseBreaks(breakAt);
  if (breakError) return invalid(breakError);
  const { prints, error: printError } = parsePrints(print);
  if (printError) return invalid(printError);
  for (const [flag, v] of [
    ["--width", width],
    ["--height", height],
  ]) {
    if (v !== undefined && !/^[1-9][0-9]{1,4}$/.test(String(v))) {
      return invalid(`${flag} must be a positive integer.`);
    }
  }
  if (!/^[1-9][0-9]{0,2}$/.test(String(timeout))) {
    return invalid("--timeout must be 1-999 seconds.");
  }
  const lldb = findLldb(host);
  if (!lldb) {
    return formatError(
      COMMAND,
      "install_required",
      host.platform === "win32"
        ? "lldb is not on PATH or in %ProgramFiles%\\LLVM\\bin. Install LLVM (winget install --id LLVM.LLVM --exact), then retry."
        : "lldb is not on PATH. Install it (Ubuntu: sudo apt-get install -y lldb), then retry.",
      null,
      env.startTime,
    );
  }
  const built = buildApp(env, projectDir, paths, host);
  if (built.failure) return built.failure;

  const log = path.join(projectDir, "build", "debug.log");
  // On Windows the app inherits Path (DALi and vcpkg DLLs) and the DALi
  // variables from lldb, so lldb gets only the window size.
  const win = host.platform === "win32";
  const runEnv = {
    ...(win ? {} : daliOnlyEnv(paths, host)),
    DALI_WINDOW_WIDTH: String(width || WINDOW_WIDTH),
    DALI_WINDOW_HEIGHT: String(height || WINDOW_HEIGHT),
  };
  const res = await runLldb(lldbArgs(built.binary, runEnv, breaks, prints), {
    env: win ? daliEnvVars(paths, host) : undefined,
    lldb,
    cwd: projectDir,
    log,
    prefix: nativePrefix(host),
    timeoutMs: Number(timeout) * 1000,
  });
  if (res.error) {
    return formatError(
      COMMAND,
      "execution_error",
      `lldb could not be started: ${res.error}`,
      null,
      env.startTime,
    );
  }
  const out = parseLldbOutput(fs.readFileSync(log, "utf8"), prints);
  if (res.timedOut) out.state = "timeout";
  else if (out.state === "unknown") {
    return formatError(
      COMMAND,
      "execution_error",
      `lldb exited (code ${res.code}) without starting the app. Log: ${log}`,
      null,
      env.startTime,
      tailFile(log),
    );
  }
  const warnings = [];
  if (out.unresolved_breakpoints) {
    warnings.push(
      "A breakpoint matched no code: check the file name, line or function.",
    );
  }
  if (out.state === "timeout") {
    warnings.push(
      `No breakpoint or crash within ${timeout}s; the app was stopped. Code that runs on a click or key needs that input in the app window while debug waits.`,
    );
  }
  if (out.state === "exited" && breaks.length) {
    warnings.push("The app exited without reaching a breakpoint.");
  }
  delete out.unresolved_breakpoints;
  return env.success(
    {
      project_path: projectDir,
      binary: built.binary,
      breakpoints: breaks,
      ...out,
      log,
      status: out.state,
    },
    { warnings },
  );
}

// ------------------------------------------------------------- package ----

// The UI test hook reads this variable, so a binary that names it carries
// test code.
const UITEST_MARKER = "DALI_UITEST_SCRIPT";
const HOOK_FOUND = "contains the UI test hook";
const UITEST_BUILD_FIX =
  "CMakeLists.txt must define DALI_UITEST only inside the DALI_UITEST option (if(DALI_UITEST) ... endif()); remove any other DALI_UITEST definition.";

/** packaging/<target>.spec: a Release build without the UI test hook. */
function rpmSpec(target) {
  return `# Written by dali-desktop package. Version and License are defaults:
# set your app's own. package never overwrites this file.
Name:       ${target}
Summary:    ${target} DALi app
Version:    1.0.0
Release:    1
Group:      Applications/Graphics
License:    Apache-2.0
Source0:    %{name}-%{version}.tar.gz

BuildRequires: cmake
BuildRequires: gcc-c++
BuildRequires: pkgconfig(dali3-ui-foundation)
BuildRequires: pkgconfig(dali3-adaptor)
BuildRequires: pkgconfig(dali3-adaptor-integration)

%description
${target} DALi app, packaged from a dali-desktop project.

%prep
%setup -q

%build
# DALI_UITEST=OFF: the UI test hook is not compiled into the package.
# CMAKE_SKIP_BUILD_RPATH: the desktop CMakeLists.txt sets a build RPATH, and
# the installed binary is the build-tree one.
cmake -S . -B build-rpm -DCMAKE_BUILD_TYPE=Release -DDALI_UITEST=OFF -DCMAKE_SKIP_BUILD_RPATH=ON
cmake --build build-rpm --target ${target} %{?_smp_mflags}

%install
rm -rf %{buildroot}
install -D -m 0755 build-rpm/${target} %{buildroot}%{_bindir}/${target}
if grep -q ${UITEST_MARKER} %{buildroot}%{_bindir}/${target}; then
  echo "error: ${target} ${HOOK_FOUND} (${UITEST_MARKER}): DALI_UITEST is defined outside the DALI_UITEST option in CMakeLists.txt" >&2
  exit 1
fi

%files
%defattr(-,root,root,-)
%{_bindir}/${target}
`;
}

// DALi3 packages are published in the Tizen snapshot only.
const SNAPSHOT_GBS_CONF = `[general]
profile = profile.tizen-snapshot

[profile.tizen-snapshot]
repos = repo.snapshot-base, repo.snapshot-unified
buildroot = ~/GBS-ROOT-snapshot/

[repo.snapshot-base]
url = https://download.tizen.org/snapshots/TIZEN/Tizen/Tizen-Base/latest/repos/standard/packages/

[repo.snapshot-unified]
url = https://download.tizen.org/snapshots/TIZEN/Tizen/Tizen-Unified/latest/repos/standard/packages/
`;

// GBS packs the git tree: keep the desktop build folders out of it.
const PACKAGE_GITIGNORE = "/build/\n/build-uitest/\n";

function writeIfMissing(file, text) {
  if (fs.existsSync(file)) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
  return true;
}

function hasGbsConf(projectDir, home = os.homedir()) {
  return [
    path.join(projectDir, ".gbs.conf"),
    path.join(home, ".gbs.conf"),
    "/etc/gbs.conf",
  ].some((f) => fs.existsSync(f));
}

/** GBS names RPMs NAME-VERSION-RELEASE.ARCH.rpm. Only NAME may contain hyphens. */
function mainRpm(artifacts, target, arch) {
  return (
    artifacts.find((a) => {
      const match = /^(.+)-[^-]+-[^-]+\.([^.]+)\.rpm$/.exec(
        path.basename(a.path),
      );
      return match && match[1] === target && match[2] === arch;
    }) || null
  );
}

/** Inspect the regular ELF files in a streamed newc CPIO payload. */
async function inspectRpmPayload(stream, target) {
  const chunks = stream[Symbol.asyncIterator]();
  let pending = Buffer.alloc(0);
  async function read(length) {
    const parts = [];
    const total = length;
    while (length > pending.length) {
      parts.push(pending);
      length -= pending.length;
      const next = await chunks.next();
      if (next.done) throw new Error("Truncated CPIO payload.");
      pending = next.value;
    }
    const part = pending.subarray(0, length);
    pending = pending.subarray(length);
    return parts.length ? Buffer.concat([...parts, part], total) : part;
  }

  const padding = (size) => (4 - (size % 4)) % 4;
  const elfMagic = Buffer.from([0x7f, 0x45, 0x4c, 0x46]);
  const marker = Buffer.from(UITEST_MARKER);
  const app = `usr/bin/${target}`;
  let foundApp = false;
  let hookFile = null;
  try {
    for (;;) {
      // newc uses a six-byte magic followed by thirteen eight-digit hex fields.
      const header = (await read(110)).toString("latin1");
      if (!/^07070[12][0-9a-fA-F]{104}$/.test(header)) {
        throw new Error("Unsupported CPIO payload header.");
      }
      const mode = Number.parseInt(header.slice(14, 22), 16);
      const size = Number.parseInt(header.slice(54, 62), 16);
      const nameSize = Number.parseInt(header.slice(94, 102), 16);
      // The byte count includes the terminating NUL and is bounded by Linux PATH_MAX.
      if (nameSize < 1 || nameSize > 4096) {
        throw new Error("Invalid CPIO member path length.");
      }
      const pathname = await read(nameSize);
      if (pathname.indexOf(0) !== nameSize - 1) {
        throw new Error("Invalid CPIO member path.");
      }
      const name = pathname
        .subarray(0, -1)
        .toString("utf8")
        .replace(/^(?:\.\/|\/)+/, "");
      await read(padding(110 + nameSize));
      if (name === "TRAILER!!!" && size === 0) break;

      const prefix = await read(Math.min(size, elfMagic.length));
      const isElf = (mode & 0o170000) === 0o100000 && prefix.equals(elfMagic);
      if (isElf && name === app) foundApp = true;
      let tail = prefix;
      for (let remaining = size - prefix.length; remaining > 0;) {
        const chunk = await read(Math.min(remaining, 64 * 1024));
        remaining -= chunk.length;
        if (isElf && !hookFile) {
          const data = Buffer.concat([tail, chunk]);
          if (data.includes(marker)) hookFile = `/${name}`;
          tail = data.subarray(1 - marker.length);
        }
      }
      await read(padding(size));
    }
  } finally {
    // Let the extractor finish so a late decompression failure is still reported.
    for (;;) {
      if ((await chunks.next()).done) break;
    }
  }
  if (!foundApp) {
    throw new Error(`The RPM does not contain an ELF executable at /${app}.`);
  }
  return hookFile;
}

/** Read the RPM as CPIO without extracting its contents to disk. */
async function rpmUitestHookFile(rpm, target) {
  const [cmd, ...args] =
    process.platform === "darwin"
      ? ["bsdtar", "--format=newc", "-cf", "-", `@${rpm}`]
      : ["rpm2cpio", rpm];
  const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
  let diagnostic = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => {
    diagnostic = (diagnostic + chunk).slice(-2048);
  });
  const exit = new Promise((resolve) => {
    child.once("error", (error) => resolve({ error }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  });

  const payload = await inspectRpmPayload(child.stdout, target).then(
    (hookFile) => ({ hookFile }),
    (error) => ({ error }),
  );
  const { error, code, signal } = await exit;
  if (error || code !== 0) {
    throw new Error(
      error?.message ||
        diagnostic.trim() ||
        `${cmd} exited with ${signal || code}.`,
    );
  }
  if (payload.error) throw payload.error;
  return payload.hookFile;
}

/** A clearer envelope for the two package failures the build cannot name. */
function packageFailure(res, target, startTime) {
  const err = (res.errors && res.errors[0]) || {};
  const text = [err.message, ...(err.details || [])].join("\n");
  // The hook's headers are not all in the Tizen packages, so a hook built in
  // usually stops at compiling dali-uitest.h before the %install check.
  if (
    text.includes(HOOK_FOUND) ||
    /dali-uitest\.h:\d+(:\d+)?: (fatal )?error/.test(text)
  ) {
    return formatError(
      COMMAND,
      "uitest_hook_in_package",
      `${target} was built with the UI test hook, so the package was not made. ${UITEST_BUILD_FIX}`,
      null,
      startTime,
      err.details || [],
    );
  }
  if (/nothing provides[^\n]*dali3|dali3[^\n]*not found/i.test(text)) {
    return formatError(
      COMMAND,
      "build_failed",
      "The GBS profile has no DALi3 packages. DALi3 is published in the Tizen snapshot: set [general] profile in .gbs.conf to a profile with the snapshot repositories (see docs/platform-gbs-build.en.md).",
      null,
      startTime,
      err.details || [],
    );
  }
  // The build envelope names build-project; this runner is dali-desktop.
  return { ...res, command: COMMAND };
}

async function packageApp({ project, arch = "x86_64" } = {}) {
  const env = new Envelope(COMMAND);
  if (process.platform === "win32") {
    return formatError(
      COMMAND,
      "invalid_parameters",
      "package builds an RPM with GBS, which runs on Linux and on macOS (tizen-gbs-env). Run it on one of those.",
      null,
      env.startTime,
    );
  }
  const projectDir = path.resolve(project || process.cwd());
  let target = null;
  try {
    target = appTargetName(projectDir);
  } catch {
    // reported below
  }
  if (!target) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `${projectDir} has no CMakeLists.txt with add_executable(): give --project the app folder made by create.`,
      null,
      env.startTime,
    );
  }
  const spec = path.join(projectDir, "packaging", `${target}.spec`);
  const created = {
    spec: writeIfMissing(spec, rpmSpec(target)),
    gitignore: writeIfMissing(
      path.join(projectDir, ".gitignore"),
      PACKAGE_GITIGNORE,
    ),
    gbs_conf: hasGbsConf(projectDir)
      ? false
      : writeIfMissing(path.join(projectDir, ".gbs.conf"), SNAPSHOT_GBS_CONF),
  };
  // Lazy: project.js is large and only package needs it.
  const { buildProject } = require("./project");
  const res = await buildProject(projectDir, "Release", undefined, arch);
  if (res.status !== "success") {
    return packageFailure(res, target, env.startTime);
  }
  const artifacts = res.result.artifacts || [];
  const rpm = mainRpm(artifacts, target, arch);
  if (!rpm) {
    return formatError(
      COMMAND,
      "build_failed",
      `GBS did not produce the ${target} binary RPM for ${arch}. Check Name and the build architecture in ${spec}.`,
      null,
      env.startTime,
      artifacts.map((artifact) => artifact.path),
    );
  }
  let hookFile;
  try {
    hookFile = await rpmUitestHookFile(rpm.path, target);
  } catch (error) {
    const tool = process.platform === "darwin" ? "bsdtar" : "rpm2cpio";
    return formatError(
      COMMAND,
      "build_failed",
      `Could not verify the ELF files in ${rpm.path}. This check requires ${tool}.`,
      null,
      env.startTime,
      [error.message],
    );
  }
  if (hookFile) {
    return formatError(
      COMMAND,
      "uitest_hook_in_package",
      `${hookFile} in ${rpm.path} ${HOOK_FOUND}. ${UITEST_BUILD_FIX}`,
      null,
      env.startTime,
    );
  }
  return env.success(
    {
      project_path: projectDir,
      spec,
      created: Object.keys(created).filter((k) => created[k]),
      rpm: rpm.path,
      artifacts,
      arch,
      uitest_hook: "absent",
      build_time_ms: res.result.build_time_ms,
    },
    { warnings: res.warnings || [] },
  );
}

// ----------------------------------------------------------------- api ----

const API_QUERY_RE = /^[A-Za-z_~][A-Za-z0-9_]*(::[A-Za-z_~][A-Za-z0-9_]*)*$/;
const API_MAX_MATCHES = 8;
const API_MAX_SAMPLES = 3;
const API_MAX_MEMBERS = 250;
const API_MAX_SUGGESTIONS = 10;
const API_DOC_LINES = 15;
// A class or struct definition, not a forward declaration or an enum class.
const CLASS_DEF_RE =
  /^\s*(?:template\s*<[^>]*>\s*)?(?:class|struct)\s+(?:[A-Z][A-Z0-9_]*\s+)*([A-Za-z_]\w*)\s*(?:final\s*)?(?::\s*([^{;]*))?\{?\s*$/;
const NAMESPACE_DEF_RE = /^\s*namespace\s+([A-Za-z_]\w*)\s*\{?\s*$/;
const ENUM_DEF_RE = /^\s*enum\s+(class\s+|struct\s+)?([A-Za-z_]\w*)\b[^;]*$/;
// Type aliases: `using WindowSize = Int32Pair;`, `typedef int Index;`.
const ALIAS_RE =
  /^\s*(?:using\s+([A-Za-z_]\w*)\s*=|typedef\b[^;(]*?\b([A-Za-z_]\w*)\s*;)/;
// `enum { ... }` without a name: DALi's Property indices (Actor::Property::POSITION).
const ANON_ENUM_RE = /^\s*enum\s*(?::\s*[\w:]+\s*)?\{?\s*$/;
const MEMBER_RE = /\b(~?[A-Za-z_]\w*)\s*\(/g;
// A constant: `static constexpr Vector4 WHITE(...)`, `const float X = ...`, `const char X[]`.
const CONSTANT_RE =
  /^\s*(?:static\s+|extern\s+|inline\s+)*(?:constexpr|const)\b.*?\b([A-Za-z_]\w*)\s*(?:=|\(|\{|;|\[)/;
const ENUMERATOR_RE = /^\s*([A-Za-z_]\w*)\s*(?:=|,|$)/;
// Keywords, fundamental types (Signal<void(View)>) and macros are not members.
const NOT_MEMBERS = new Set(
  (
    "if for while switch return sizeof decltype static_assert alignof noexcept " +
    "operator const void bool char wchar_t char16_t char32_t short int long " +
    "float double signed unsigned auto size_t int8_t int16_t int32_t int64_t " +
    "uint8_t uint16_t uint32_t uint64_t DALI_ASSERT_ALWAYS DALI_ASSERT_DEBUG"
  ).split(" "),
);

function listFiles(dir, exts, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) listFiles(p, exts, out);
    else if (exts.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

/** The comment block right above lines[i], cleaned, or []. */
function docAbove(lines, i) {
  let j = i - 1;
  while (j >= 0 && lines[j].trim() === "") j--;
  if (j < 0) return [];
  const doc = [];
  if (lines[j].trim().endsWith("*/")) {
    for (; j >= 0; j--) {
      doc.unshift(lines[j]);
      if (lines[j].includes("/*")) break;
    }
  } else {
    for (; j >= 0 && lines[j].trim().startsWith("//"); j--) {
      doc.unshift(lines[j]);
    }
  }
  return doc
    .map((l) =>
      l
        .trim()
        .replace(/^\/\*+!?|\*+\/$|^\*+|^\/\/[/!]?/g, "")
        .replace(/\*\/$/, "")
        .trim(),
    )
    .filter((l, k, a) => l !== "" || (k > 0 && a[k - 1] !== ""))
    .filter((l, k, a) => !(l === "" && (k === 0 || k === a.length - 1)));
}

function briefOf(doc) {
  const at = doc.findIndex((l) => l.startsWith("@brief"));
  const start = at >= 0 ? at : 0;
  const out = [];
  for (let k = start; k < doc.length; k++) {
    const l = k === at ? doc[k].replace(/^@brief\s*/, "") : doc[k];
    if (l === "" || (k !== at && l.startsWith("@"))) break;
    out.push(l);
  }
  return out
    .join(" ")
    .replace(/@SINCE_\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The declaration starting at lines[i], up to its `;` or `{` (4 lines at most). */
function declarationAt(lines, i) {
  // An enumerator ends at its comma.
  const first = lines[i]
    .replace(/\/\*.*?\*\//g, "")
    .replace(/\/\/.*$/, "")
    .trim();
  if (/^[A-Za-z_]\w*\s*(=[^(]*)?,?$/.test(first)) return first;
  const parts = [];
  for (let k = i; k < lines.length && k < i + 4; k++) {
    const l = lines[k]
      .replace(/\/\*.*?\*\//g, "")
      .replace(/\/\/.*$/, "")
      .trim();
    const end = l.search(/[;{]/);
    parts.push(end >= 0 ? l.slice(0, end + 1) : l);
    if (end >= 0) break;
  }
  return parts.join(" ").replace(/\s+/g, " ").replace(/\{$/, "").trim();
}

/**
 * Scopes (classes, structs, namespaces, enums) and members of one header:
 * each declaration with the scope whose braces enclose it. Comments are
 * skipped; braces in strings are rare in DALi headers and ignored.
 */
function scanHeader(text) {
  const lines = text.split(/\r?\n/);
  const classes = [];
  const members = [];
  const stack = [];
  let pending = null;
  let depth = 0;
  let inComment = false;
  lines.forEach((raw, i) => {
    let line = raw;
    if (inComment) {
      const end = line.indexOf("*/");
      if (end < 0) return;
      line = line.slice(end + 2);
      inComment = false;
    }
    line = line.replace(/\/\*.*?\*\//g, "").replace(/\/\/.*$/, "");
    const open = line.indexOf("/*");
    if (open >= 0) {
      line = line.slice(0, open);
      inComment = true;
    }
    if (!line.trim()) return;
    const outer = stack.length ? stack[stack.length - 1] : null;
    const parent = outer ? outer.name : null;
    const ns = line.match(NAMESPACE_DEF_RE);
    const en = !ns && line.match(ENUM_DEF_RE);
    const cls =
      !ns && !en && !/^\s*enum\b/.test(line) && line.match(CLASS_DEF_RE);
    if (ANON_ENUM_RE.test(line)) {
      // Its enumerators belong to the enclosing scope.
      pending = outer && {
        name: outer.name,
        parent: outer.parent,
        kind: "enum",
        ownerKind: outer.ownerKind || outer.kind,
        anonymous: true,
      };
    } else if (ns) {
      pending = { name: ns[1], line: i, bases: [], kind: "namespace", parent };
    } else if (en) {
      // An unscoped enum's values are also names of the enclosing scope (KeyEvent::DOWN).
      pending = {
        name: en[2],
        line: i,
        bases: [],
        kind: "enum",
        parent,
        alsoIn: en[1] ? null : parent,
      };
    } else if (cls && !line.trim().endsWith(";")) {
      const bases = (cls[2] || "")
        .split(",")
        .map((b) =>
          b
            .replace(/\b(public|protected|private|virtual)\b/g, "")
            .replace(/<.*$/, "")
            .trim()
            .split("::")
            .pop(),
        )
        .filter(Boolean);
      pending = { name: cls[1], line: i, bases, kind: "class", parent };
    } else if (
      stack.length &&
      depth === stack[stack.length - 1].depth &&
      !/^\s*#/.test(line)
    ) {
      // Only lines at the scope's own depth: calls in inline bodies are not members.
      const top = stack[stack.length - 1];
      const add = (name) =>
        !NOT_MEMBERS.has(name) &&
        members.push({
          name,
          owner: top.name,
          ownerKind: top.ownerKind || top.kind,
          ownerParent: top.parent,
          alsoIn: top.alsoIn || null,
          line: i,
        });
      if (top.kind === "enum") {
        const e = line.match(ENUMERATOR_RE);
        if (e) add(e[1]);
      } else {
        const c = line.match(ALIAS_RE) || line.match(CONSTANT_RE);
        if (c) add(c[1] || c[2]);
        else {
          for (const m of line.split("{")[0].matchAll(MEMBER_RE)) {
            // DALI_ macros (export, asserts) are not members.
            if (!m[1].startsWith("DALI_")) add(m[1]);
          }
        }
      }
    }
    for (const ch of line) {
      if (ch === "{") {
        depth++;
        if (pending) {
          stack.push({
            name: pending.name,
            kind: pending.kind,
            parent: pending.parent,
            ownerKind: pending.ownerKind || null,
            alsoIn: pending.alsoIn || null,
            depth,
          });
          if (!pending.anonymous) classes.push(pending);
          pending = null;
        }
      } else if (ch === "}") {
        if (stack.length && stack[stack.length - 1].depth === depth) {
          stack.pop();
        }
        depth--;
      }
    }
  });
  return { lines, classes, members };
}

function buildApiIndex(includeDir) {
  const files = listFiles(includeDir, [".h"]).sort();
  const index = { scopes: new Map(), members: [], files: new Map() };
  for (const file of files) {
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const scan = scanHeader(text);
    index.files.set(file, scan.lines);
    for (const c of scan.classes) {
      if (!index.scopes.has(c.name)) index.scopes.set(c.name, []);
      index.scopes.get(c.name).push({ ...c, file });
    }
    for (const m of scan.members) index.members.push({ ...m, file });
  }
  return index;
}

const KIND_RANK = { class: 0, enum: 1, namespace: 2 };

/** public-api first, then devel-api, then extension and integration APIs. */
function apiLevel(file) {
  if (/[\\/]public-api[\\/]/.test(file)) return 0;
  if (/[\\/]devel-api[\\/]/.test(file)) return 1;
  return 2;
}

/** A class and its bases, nearest first (each name once). */
function classChain(index, name) {
  const chain = [];
  const queue = [name];
  while (queue.length && chain.length < 12) {
    const c = queue.shift();
    if (chain.includes(c)) continue;
    chain.push(c);
    for (const def of index.scopes.get(c) || []) queue.push(...def.bases);
  }
  return chain;
}

function includeLine(includeDir, file) {
  return `#include <${path.relative(includeDir, file).split(path.sep).join("/")}>`;
}

function apiEntry(index, includeDir, file, line, extra) {
  const lines = index.files.get(file);
  // A trailing `///< doc` or `/**< doc */`.
  const trailing = lines[line].match(
    /(?:\/\/\/<|\/\*\*<)\s*(.*?)\s*(?:\*\/\s*)?$/,
  );
  const declaration = declarationAt(lines, line);
  const deleted = /=\s*delete\s*;/.test(declaration);
  // Above a group, past `private:` and the other deleted members:
  // `// ... deleted on View ...` over `private:` and eight `= delete` lines.
  let top = line;
  while (
    top > 0 &&
    (/^\s*(public|protected|private)\s*:/.test(lines[top - 1]) ||
      (deleted && /=\s*delete\s*;/.test(lines[top - 1])))
  ) {
    top--;
  }
  const doc = trailing ? [trailing[1].trim()] : docAbove(lines, top);
  return {
    ...extra,
    file: path.relative(includeDir, file).split(path.sep).join("/"),
    line: line + 1,
    include: includeLine(includeDir, file),
    declaration,
    deleted,
    brief: briefOf(doc),
    doc: doc.slice(0, API_DOC_LINES),
  };
}

/** Up to API_MAX_SAMPLES sample snippets that use `token`, one per file. */
function sampleUses(samplesDir, token, workspace) {
  const re = new RegExp(`\\b${token}\\b`);
  const out = [];
  for (const file of listFiles(samplesDir, [".cpp", ".h"]).sort()) {
    if (out.length >= API_MAX_SAMPLES) break;
    let lines;
    try {
      lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    } catch {
      continue;
    }
    const i = lines.findIndex((l) => re.test(l) && !/^\s*(\/\/|\*)/.test(l));
    if (i < 0) continue;
    out.push({
      file: path.relative(workspace, file).split(path.sep).join("/"),
      line: i + 1,
      snippet: lines.slice(Math.max(0, i - 2), i + 3).join("\n"),
    });
  }
  return out;
}

function searchApi(index, includeDir, query) {
  const parts = query.split("::");
  const token = parts[parts.length - 1];
  const cls = parts.length > 1 ? parts[parts.length - 2] : null;
  // Actor in Actor::Property::POSITION: its own Property struct first.
  const outer = parts.length > 2 ? parts[parts.length - 3] : null;
  const matches = [];
  let members = null;
  const chain = cls ? classChain(index, cls) : null;
  // The scope a member is reached through: its owner, or the scope that an
  // unscoped enum puts its values in.
  const via = (m) => (!chain || chain.includes(m.owner) ? m.owner : m.alsoIn);
  const hits = index.members.filter(
    (m) =>
      m.name === token &&
      (!chain || chain.includes(m.owner) || chain.includes(m.alsoIn)),
  );

  // A scope by name, also qualified (Dali::Ui::View) when no member matches.
  // Qualified by a class, only a scope nested in that class (Animation::EndAction).
  const clsIsClass =
    cls && (index.scopes.get(cls) || []).some((d) => d.kind === "class");
  const scopeDefs = (index.scopes.get(token) || []).filter(
    (d) => !clsIsClass || d.parent === cls,
  );
  if (scopeDefs.length && (!cls || hits.length === 0)) {
    const defs = scopeDefs.sort(
      (a, b) =>
        KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
        apiLevel(a.file) - apiLevel(b.file),
    );
    for (const def of defs) {
      matches.push(
        apiEntry(index, includeDir, def.file, def.line, {
          symbol: token,
          kind: def.kind,
          ...(def.bases.length ? { bases: def.bases } : {}),
        }),
      );
    }
    // Members of the first match only: not every Property struct in DALi.
    const { kind, parent } = defs[0];
    const files = new Set(
      defs
        .filter((d) => d.kind === kind && d.parent === parent)
        .map((d) => d.file),
    );
    const names = new Set(
      index.members
        .filter(
          (m) =>
            files.has(m.file) &&
            ((m.owner === token &&
              m.ownerKind === kind &&
              m.ownerParent === parent) ||
              m.alsoIn === token),
        )
        .map((m) => m.name),
    );
    members = [...names].sort();
  } else {
    hits.sort(
      (a, b) =>
        (chain ? chain.indexOf(via(a)) - chain.indexOf(via(b)) : 0) ||
        (outer ? (b.ownerParent === outer) - (a.ownerParent === outer) : 0) ||
        apiLevel(a.file) - apiLevel(b.file),
    );
    for (const m of hits) {
      matches.push(
        apiEntry(index, includeDir, m.file, m.line, {
          symbol: `${via(m)}::${m.name}`,
          kind: "member",
        }),
      );
    }
  }
  return { token, cls, matches, members };
}

/** Class and member names containing the query's last part, for a miss. */
function apiSuggestions(index, query) {
  const needle = query.split("::").pop().toLowerCase();
  const out = new Set();
  for (const name of index.scopes.keys()) {
    if (name.toLowerCase().includes(needle)) out.add(name);
  }
  for (const m of index.members) {
    if (out.size >= API_MAX_SUGGESTIONS * 3) break;
    if (m.name.toLowerCase().includes(needle)) out.add(`${m.owner}::${m.name}`);
  }
  return [...out]
    .sort((a, b) => a.length - b.length)
    .slice(0, API_MAX_SUGGESTIONS);
}

async function api({ query, workspace } = {}) {
  const env = new Envelope(COMMAND);
  const q = String(query || "").trim();
  if (!API_QUERY_RE.test(q) || q.length > 120) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      "--query needs a C++ name: a class (View), a member (SetRequestedWidth) or both (View::SetRequestedWidth).",
      null,
      env.startTime,
    );
  }
  const paths = workspacePaths(resolveWorkspace(workspace));
  const includeDir = path.join(paths.daliEnv, "include", "dali3");
  if (!daliEnvReady(paths.daliEnv) || !fs.existsSync(includeDir)) {
    return formatError(
      COMMAND,
      "install_required",
      `DALi is not built in ${paths.daliEnv}. Run setup first: api reads the headers it installs.`,
      "dali-desktop-cli.js setup",
      env.startTime,
    );
  }
  const index = buildApiIndex(includeDir);
  const found = searchApi(index, includeDir, q);
  const total = found.matches.length;
  const result = {
    query: q,
    found: total > 0,
    total_matches: total,
    matches: found.matches.slice(0, API_MAX_MATCHES),
    // Samples match by name only: none for a deleted API.
    samples:
      total > 0 && !found.matches[0].deleted
        ? sampleUses(
            path.join(paths.workspace, "dali-ui", "samples"),
            found.token,
            paths.workspace,
          )
        : [],
    headers: includeDir,
  };
  if (found.members) {
    result.members = found.members.slice(0, API_MAX_MEMBERS);
    result.members_total = found.members.length;
  }
  const warnings = [];
  if (total === 0) {
    result.suggestions = apiSuggestions(index, q);
    warnings.push(
      `${q} is not declared in the DALi3 headers of this workspace: do not use it as a DALi API.${
        result.suggestions.length
          ? " Similar names are in result.suggestions."
          : ""
      }`,
    );
  } else if (result.matches[0].deleted) {
    warnings.push(
      `${q} is deleted (= delete) in DALi3: read the doc of the match for the replacement.`,
    );
  }
  return env.success(result, { warnings });
}

module.exports = {
  check,
  setup,
  create,
  build,
  run,
  test,
  uitest,
  vscode,
  debug,
  package: packageApp,
  api,
  // exported for tests
  setupLinux,
  setupToolsMissing,
  uitestCaptureProblem,
  scanHeader,
  docAbove,
  briefOf,
  declarationAt,
  buildApiIndex,
  searchApi,
  apiSuggestions,
  classChain,
  rpmSpec,
  mainRpm,
  packageFailure,
  hasGbsConf,
  PACKAGE_GITIGNORE,
  SNAPSHOT_GBS_CONF,
  parseCtestOutput,
  parseUitestLog,
  uitestFailureReason,
  uitestLogTail,
  uitestHookProblem,
  uitestScripts,
  UITEST_HEADER,
  failedChecks,
  removeCtestFiles,
  appTargetName,
  templateFiles,
  TEMPLATES,
  lldbArgs,
  parseLldbOutput,
  parseBreaks,
  parsePrints,
  detectHost,
  nativePrefix,
  vcpkgTriplet,
  workspacePaths,
  daliEnvMarker,
  daliEnvVars,
  setenvText,
  macosConfigureArgs,
  vscodeFileContents,
  portableEnv,
  codelldbInfo,
  runLldb,
  findLldb,
  cmakeListsTemplate,
  appConfigureArgs,
  appBuildArgs,
  binaryPath,
  windowsAppProblem,
  windowsBuildTask,
  staleCache,
  DALI_PINS,
  cloneRepos,
  latestHint,
  pinDrift,
  pinDriftWarning,
  wingetInstallArgs,
  wingetResult,
  mergePath,
  installWindowsTools,
  WINGET_PACKAGES,
  APP_NAME_RE,
  BREW_PACKAGES,
  VCPKG_PACKAGES,
  APT_PACKAGES,
};
