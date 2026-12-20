// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * GBS on macOS: an x86_64 Ubuntu container in a Colima VM.
 *
 * GBS and the tools it needs (build, librpm-tizen, perl-bssolv, createrepo-c)
 * are published for x86_64 Ubuntu only. On a Mac, setup installs Colima and the
 * Docker CLI with Homebrew, starts a VM (Apple Virtualization, with Rosetta on
 * Apple Silicon) and builds an Ubuntu 24.04 image with gbs. execGbs() then runs
 * `gbs` in that container with the host's paths:
 *
 *   - the project's git tree is mounted at its own path, so gbs output paths
 *     are host paths;
 *   - the build root is a Docker volume mounted at the host build root path
 *     (chroots need a Linux file system), and its local/repos is copied back to
 *     the host after each run, so `tizen-build-project` finds the RPMs where
 *     gbs said they are;
 *   - ~/.gbs.conf is mounted read-only and HOME is the host home, so `~` in it
 *     means the same on both sides.
 *
 * Colima shares only the home folder with the VM: projects must be under it.
 */

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { Envelope } = require("../envelope/envelope");
const { formatError } = require("../envelope/response-formatter");

const COMMAND = "tizen-sdk gbs-env";
const PROFILE = "tizen-gbs";
// Bump the tag when DOCKERFILE changes: setup rebuilds a missing tag.
const IMAGE = "tizen-gbs-env:1";
const STATE_DIR = path.join(os.homedir(), ".tizen-gbs-env");
// Written by setup once IMAGE is built: lets ready() know the image without
// starting a stopped VM.
const IMAGE_MARKER = path.join(STATE_DIR, "image-ready");
const ROSETTA = "/Library/Apple/usr/libexec/oah/libRosettaRuntime";
const LOG_PREFIX = "[tizen-gbs-env]";

const DOCKERFILE = `FROM --platform=linux/amd64 ubuntu:24.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update \\
 && apt-get install -y --no-install-recommends ca-certificates git sudo binutils cpio rpm2cpio \\
 && echo "deb [trusted=yes] https://download.tizen.org/tools/latest-release/Ubuntu_24.04/ /" > /etc/apt/sources.list.d/tizen-tools.list \\
 && apt-get update \\
 && apt-get install -y --no-install-recommends gbs \\
 && rm -rf /var/lib/apt/lists/*
`;

// ------------------------------------------------------------- helpers ----

function which(cmd) {
  const r = spawnSync("which", [cmd], { encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : null;
}

/** A Homebrew tool by name: PATH first, then the two Homebrew prefixes. */
function tool(name) {
  for (const p of [`/opt/homebrew/bin/${name}`, `/usr/local/bin/${name}`]) {
    if (fs.existsSync(p)) return p;
  }
  return which(name);
}

function dockerSocket() {
  return path.join(os.homedir(), ".colima", PROFILE, "docker.sock");
}

/** docker against the tizen-gbs VM, whatever the current Docker context is. */
function docker(args, opts = {}) {
  const bin = tool("docker");
  if (!bin) return { status: -1, stdout: "", stderr: "docker not found" };
  return spawnSync(bin, ["-H", `unix://${dockerSocket()}`, ...args], {
    encoding: "utf8",
    ...opts,
  });
}

/** The tizen-gbs entry of `colima list --json` (one JSON object per line). */
function parseColimaList(text) {
  for (const line of String(text || "").split(/\r?\n/)) {
    try {
      const vm = JSON.parse(line);
      if (vm.name === PROFILE) return vm;
    } catch {
      // not JSON
    }
  }
  return null;
}

function vmState() {
  const colima = tool("colima");
  if (!colima) return null;
  const r = spawnSync(colima, ["list", "--json"], { encoding: "utf8" });
  return r.status === 0 ? parseColimaList(r.stdout) : null;
}

function imageReady() {
  return docker(["image", "inspect", IMAGE]).status === 0;
}

/** `colima start` arguments: Rosetta runs the x86_64 container on Apple Silicon. */
function colimaStartArgs({ arch, cpu, memory, disk }) {
  return [
    "start",
    PROFILE,
    "--vm-type",
    "vz",
    ...(arch === "arm64" ? ["--vz-rosetta", "--arch", "aarch64"] : []),
    "--cpu",
    String(cpu),
    "--memory",
    String(memory),
    "--disk",
    String(disk),
    "--runtime",
    "docker",
  ];
}

function defaultCpu() {
  return Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2)));
}

/** Apple Silicon even when Node runs under Rosetta. */
function hostArch() {
  if (process.arch === "arm64") return "arm64";
  const r = spawnSync("sysctl", ["-n", "sysctl.proc_translated"], {
    encoding: "utf8",
  });
  return r.stdout && r.stdout.trim() === "1" ? "arm64" : "x64";
}

function runLogged(step, cmd, args) {
  fs.mkdirSync(path.join(STATE_DIR, "logs"), { recursive: true });
  const log = path.join(STATE_DIR, "logs", `${step}.log`);
  fs.writeFileSync(log, `$ ${[cmd, ...args].join(" ")}\n`);
  const fd = fs.openSync(log, "a");
  try {
    const r = spawnSync(cmd, args, { stdio: ["ignore", fd, fd] });
    const status = r.error ? -1 : r.status;
    if (r.error) fs.appendFileSync(log, `${r.error.message}\n`);
    return { ok: status === 0, status, log };
  } finally {
    fs.closeSync(fd);
  }
}

function tail(file, n = 20) {
  try {
    return fs
      .readFileSync(file, "utf8")
      .split(/\r?\n/)
      .filter(Boolean)
      .slice(-n);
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
    tail(res.log),
  );
}

function notMac(env) {
  return formatError(
    COMMAND,
    "invalid_parameters",
    process.platform === "linux"
      ? "gbs-env is for macOS. On Linux, install gbs itself (Ubuntu: add the Tizen tools repository, then apt-get install gbs)."
      : "gbs-env is for macOS. GBS runs on x86_64 Ubuntu; on Windows use an Ubuntu machine or WSL.",
    null,
    env.startTime,
  );
}

function status() {
  const vm = vmState();
  return {
    profile: PROFILE,
    image: IMAGE,
    host_arch: hostArch(),
    rosetta: hostArch() === "arm64" ? fs.existsSync(ROSETTA) : null,
    brew: Boolean(tool("brew")),
    colima: Boolean(tool("colima")),
    docker: Boolean(tool("docker")),
    vm: vm ? vm.status : "missing",
    image_ready: vm && vm.status === "Running" ? imageReady() : false,
  };
}

/** Whether setup built the current IMAGE (a plugin update can bump the tag). */
function imageMarked(marker = IMAGE_MARKER) {
  try {
    return fs.readFileSync(marker, "utf8").trim() === IMAGE;
  } catch {
    return false;
  }
}

/**
 * True when a Platform build on this Mac can run gbs in the container. When
 * false the build script finds no gbs and the build reports gbs_not_found
 * with the setup hint.
 */
function ready() {
  if (process.platform !== "darwin") return false;
  // A stopped VM is started by execGbs.
  return Boolean(vmState() && tool("docker") && imageMarked());
}

// ------------------------------------------------------------- actions ----

async function check() {
  const env = new Envelope(COMMAND);
  if (process.platform !== "darwin") return notMac(env);
  const s = status();
  let next = "ready: Platform builds on this Mac run gbs in the container";
  if (s.vm === "missing" || !imageMarked()) next = "setup";
  else if (s.vm === "Running" && !s.image_ready) next = "setup";
  else if (s.vm !== "Running") next = "start (or just build: it starts itself)";
  return env.success({ ...s, next_step: next });
}

async function setup({ cpu, memory, disk } = {}) {
  const env = new Envelope(COMMAND);
  if (process.platform !== "darwin") return notMac(env);
  const arch = hostArch();
  if (arch === "arm64" && !fs.existsSync(ROSETTA)) {
    return env.needsAction({
      error_category: "user_input_required",
      message:
        "Rosetta is not installed. The GBS container is x86_64 and runs through Rosetta on Apple Silicon. Install it, then run setup again.",
      suggested_fix: {
        command: "softwareupdate --install-rosetta --agree-to-license",
      },
    });
  }
  const brew = tool("brew");
  if (!brew) {
    return env.needsAction({
      error_category: "user_input_required",
      message:
        "Homebrew is not installed. setup installs Colima and the Docker CLI with it. Install Homebrew from https://brew.sh, then run setup again.",
      suggested_fix: {
        command:
          '/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"',
      },
    });
  }
  const done = [];
  const missing = ["colima", "docker"].filter((t) => !tool(t));
  if (missing.length) {
    const res = runLogged("brew-install", brew, ["install", ...missing]);
    if (!res.ok) return stepFailure(env, "brew-install", res);
    done.push(`installed ${missing.join(", ")}`);
  }
  const vm = vmState();
  if (!vm || vm.status !== "Running") {
    const args = colimaStartArgs({
      arch,
      cpu: cpu || defaultCpu(),
      memory: memory || 8,
      disk: disk || 80,
    });
    const res = runLogged("colima-start", tool("colima"), args);
    if (!res.ok) return stepFailure(env, "colima-start", res);
    done.push(vm ? `started the ${PROFILE} VM` : `created the ${PROFILE} VM`);
  }
  if (!imageReady()) {
    const dir = path.join(STATE_DIR, "image");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "Dockerfile"), DOCKERFILE);
    const res = runLogged("image-build", tool("docker"), [
      "-H",
      `unix://${dockerSocket()}`,
      "build",
      "--platform",
      "linux/amd64",
      "-t",
      IMAGE,
      dir,
    ]);
    if (!res.ok) return stepFailure(env, "image-build", res);
    done.push(`built the ${IMAGE} image`);
  }
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(IMAGE_MARKER, `${IMAGE}\n`);
  return env.success({
    message: done.length
      ? `GBS environment ready: ${done.join("; ")}.`
      : "GBS environment already set up.",
    ...status(),
    logs: path.join(STATE_DIR, "logs"),
  });
}

async function start() {
  const env = new Envelope(COMMAND);
  if (process.platform !== "darwin") return notMac(env);
  const vm = vmState();
  if (!vm) {
    return formatError(
      COMMAND,
      "invalid_parameters",
      `No ${PROFILE} VM: run setup first.`,
      null,
      env.startTime,
    );
  }
  if (vm.status !== "Running") {
    const res = runLogged("colima-start", tool("colima"), ["start", PROFILE]);
    if (!res.ok) return stepFailure(env, "colima-start", res);
  }
  return env.success({ message: `${PROFILE} VM running.`, ...status() });
}

async function stop() {
  const env = new Envelope(COMMAND);
  if (process.platform !== "darwin") return notMac(env);
  const vm = vmState();
  if (vm && vm.status === "Running") {
    const res = runLogged("colima-stop", tool("colima"), ["stop", PROFILE]);
    if (!res.ok) return stepFailure(env, "colima-stop", res);
  }
  return env.success({
    message: `${PROFILE} VM stopped. Builds start it again by themselves.`,
    ...status(),
  });
}

async function remove({ confirm } = {}) {
  const env = new Envelope(COMMAND);
  if (process.platform !== "darwin") return notMac(env);
  if (!confirm) {
    return formatError(
      COMMAND,
      "user_input_required",
      `remove deletes the ${PROFILE} VM with its image and every GBS build root in it (the RPMs copied to the host stay). Ask the user, then run remove --confirm.`,
      null,
      env.startTime,
    );
  }
  if (vmState()) {
    const res = runLogged("colima-delete", tool("colima"), [
      "delete",
      "--force",
      PROFILE,
    ]);
    if (!res.ok) return stepFailure(env, "colima-delete", res);
  }
  fs.rmSync(IMAGE_MARKER, { force: true });
  return env.success({
    message: `${PROFILE} VM deleted. Colima and the Docker CLI stay installed (brew uninstall colima docker removes them).`,
    ...status(),
  });
}

// ---------------------------------------------------------------- exec ----

/** One Docker volume per host build root, so profiles keep separate chroots. */
function volumeName(buildRoot) {
  const hash = crypto
    .createHash("sha1")
    .update(buildRoot)
    .digest("hex")
    .slice(0, 12);
  return `tizen-gbs-root-${hash}`;
}

function underHome(p, home = os.homedir()) {
  const rel = path.relative(home, p);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

/** Why the git tree of a project cannot be mounted into the container, or null. */
function treeProblem(tree, home = os.homedir()) {
  if (underHome(tree, home)) return null;
  if (path.relative(home, tree) === "") {
    return `the project is in the git repository of your home folder (${home}), and gbs builds the whole git tree. Make the project its own repository: run git init in the project folder.`;
  }
  return `${tree} is outside your home folder, which is the only folder the GBS VM can see. Move the project under ${home}.`;
}

/** `docker run` arguments for `gbs <gbsArgs>` in cwd. */
function gbsRunArgs({ cwd, tree, buildRoot, home, gbsConf, buildRootEnv }) {
  return [
    "run",
    "--rm",
    "--privileged",
    "--platform",
    "linux/amd64",
    "-e",
    `HOME=${home}`,
    ...(buildRootEnv ? ["-e", `TIZEN_BUILD_ROOT=${buildRootEnv}`] : []),
    "-v",
    `${tree}:${tree}`,
    "-v",
    `${volumeName(buildRoot)}:${buildRoot}`,
    ...(gbsConf ? ["-v", `${gbsConf}:${gbsConf}:ro`] : []),
    "-w",
    cwd,
    IMAGE,
    "bash",
    "-c",
    'git config --global --add safe.directory "*" && exec gbs "$@"',
    "gbs",
  ];
}

/** Copies <build root>/local/repos from the volume to the host, timestamps kept. */
function copyBackArgs(buildRoot) {
  return [
    "run",
    "--rm",
    "--platform",
    "linux/amd64",
    "-v",
    `${volumeName(buildRoot)}:/gbs-root:ro`,
    "-v",
    `${path.join(buildRoot, "local")}:/host-local`,
    IMAGE,
    "bash",
    "-c",
    "if [ -d /gbs-root/local/repos ]; then mkdir -p /host-local/repos && cp -a /gbs-root/local/repos/. /host-local/repos/; fi",
  ];
}

function gitTree(cwd) {
  const r = spawnSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  });
  return r.status === 0 ? path.resolve(r.stdout.trim()) : cwd;
}

/**
 * Runs `gbs <args>` in the container from cwd, streaming its output, and
 * returns its exit code. Used by bin/gbs, the shim tizen-build-project finds
 * on PATH on a Mac.
 */
function execGbs(args, cwd = process.cwd()) {
  const say = (m) => process.stderr.write(`${LOG_PREFIX} ${m}\n`);
  if (process.platform !== "darwin") {
    say("this gbs runs GBS in the macOS container; use the real gbs here.");
    return 1;
  }
  const dir = path.resolve(cwd);
  const tree = gitTree(dir);
  const home = os.homedir();
  const problem = treeProblem(tree, home);
  if (problem) {
    say(problem);
    return 1;
  }
  const vm = vmState();
  if (!vm) {
    // Drop a stale marker so the next build reports gbs_not_found.
    fs.rmSync(IMAGE_MARKER, { force: true });
    say(`no ${PROFILE} VM: run the gbs-env setup action first.`);
    return 6;
  }
  const colima = (action) =>
    spawnSync(tool("colima"), [action, PROFILE], { stdio: ["ignore", 2, 2] });
  return withVm(
    vm.status === "Running",
    {
      start: () => colima("start"),
      stop: () => colima("stop"),
      run: () => runGbs(args, dir, tree, home, say),
    },
    say,
  );
}

/**
 * Runs `steps.run` with the VM up and returns its exit code. A VM left running
 * keeps its memory and drains the battery, so a VM this call started is
 * stopped again, whether the run passed, failed or threw; one that was
 * already running stays up. A failed stop is reported but does not change the
 * build's exit code.
 */
function withVm(running, steps, say) {
  if (running) return steps.run();
  say(`starting the ${PROFILE} VM...`);
  const r = steps.start();
  if (r.status !== 0) {
    say(`colima start ${PROFILE} failed (exit ${r.status}).`);
    return 1;
  }
  try {
    return steps.run();
  } finally {
    say(`stopping the ${PROFILE} VM this build started...`);
    const s = steps.stop();
    if (s.status !== 0) {
      say(
        `colima stop ${PROFILE} failed (exit ${s.status}): run the gbs-env stop action.`,
      );
    }
  }
}

/** The part of execGbs that runs once the VM is up. */
function runGbs(args, dir, tree, home, say) {
  if (!imageReady()) {
    fs.rmSync(IMAGE_MARKER, { force: true });
    say(`image ${IMAGE} is missing: run the gbs-env setup action.`);
    return 6;
  }
  // Lazy: project.js loads this module for its Platform builds.
  const { resolveGbsBuildRoot } = require("./project");
  const buildRoot = resolveGbsBuildRoot(dir);
  const gbsConf = path.join(home, ".gbs.conf");
  const run = docker(
    [
      ...gbsRunArgs({
        cwd: dir,
        tree,
        buildRoot,
        home,
        gbsConf: fs.existsSync(gbsConf) ? gbsConf : null,
        buildRootEnv: process.env.TIZEN_BUILD_ROOT,
      }),
      ...args,
    ],
    { stdio: "inherit", encoding: undefined },
  );
  const code = run.error ? 1 : run.status;
  if (underHome(buildRoot)) {
    fs.mkdirSync(path.join(buildRoot, "local"), { recursive: true });
    const copy = docker(copyBackArgs(buildRoot), {
      stdio: ["ignore", 2, 2],
      encoding: undefined,
    });
    if (copy.status !== 0) {
      say(`copying ${buildRoot}/local/repos back to the host failed.`);
      return code || 1;
    }
  } else {
    say(
      `build root ${buildRoot} is outside your home folder: its RPMs stay in the ${volumeName(buildRoot)} volume.`,
    );
  }
  return code;
}

module.exports = {
  check,
  setup,
  start,
  stop,
  remove,
  execGbs,
  ready,
  // for tests
  withVm,
  COMMAND,
  DOCKERFILE,
  IMAGE,
  PROFILE,
  colimaStartArgs,
  copyBackArgs,
  gbsRunArgs,
  imageMarked,
  parseColimaList,
  treeProblem,
  underHome,
  volumeName,
};
