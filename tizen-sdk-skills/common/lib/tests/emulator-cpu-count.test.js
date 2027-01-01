// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Tests for `modify -u <cpus>` in tizen-emulator-manager.sh.
 *
 * em-cli has no CPU count flag, so the script edits the VM's vm_config.xml and
 * vm_launch.conf itself. These tests RUN the script against a throwaway SDK
 * tree with a stub em-cli that records its calls, and check that a refused CPU
 * count leaves the VM untouched, em-cli included, and that an em-cli without
 * virgl's -z gets an update hint rather than a "VM may be running" one.
 */

const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn, spawnSync } = require("child_process");

console.log("=== Emulator CPU Count Test ===\n");

let failures = 0;

function check(name, condition, details = "") {
  if (!condition) {
    failures++;
    console.log(`FAIL ${name}`);
    if (details) console.log(`     ${details}`);
  } else {
    console.log(`PASS ${name}`);
  }
}

function finish() {
  console.log(
    `\n${failures === 0 ? "All tests passed" : `${failures} test(s) failed`}`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

if (process.platform === "win32") {
  console.log("SKIP script tests on win32 (they run the bash script)");
  finish();
}

const SCRIPT_PATH = path.join(
  __dirname,
  "..",
  "..",
  "scripts",
  "tizen-emulator-manager",
  "tizen-emulator-manager.sh",
);

const STUB_EM_CLI = `#!/usr/bin/env bash
printf 'em-cli %s\\n' "$*" >> "$STUB_LOG"
case "\${1:-}" in
  list-vm) echo "cpuvm         stopped" ;;
  detail)
    echo "cpuvm"
    echo "  Platform          : tizen-10.0-x86_64"
    ;;
  modify)
    case " $* " in
      *" -z "*) echo "Error: '-z' is not a valid option for 'modify'" ;;
    esac
    ;;
esac
exit 0
`;

const CONFIG_WITH_CPU = `<EmulatorConfiguration>
\t<device>
\t\t<CPU>
\t\t\t<value unit="cpu">4</value>
\t\t</CPU>
\t\t<RAM>
\t\t\t<size unit="MiB">1024</size>
\t\t</RAM>
\t</device>
</EmulatorConfiguration>
`;

const LAUNCH_CONF = "[[VARIABLES]]\nvm_name=cpuvm\nprocess_num=4\nram=1024\n";

function makeTree(config = CONFIG_WITH_CPU) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-cpu-count-test-"));
  const sdk = path.join(root, "sdk");
  const home = path.join(root, "home");
  const emBin = path.join(sdk, "tools", "emulator", "bin");
  fs.mkdirSync(emBin, { recursive: true });
  fs.writeFileSync(path.join(emBin, "em-cli"), STUB_EM_CLI, { mode: 0o755 });
  fs.writeFileSync(path.join(sdk, "tools", "sdb"), "#!/bin/sh\nexit 0\n", {
    mode: 0o755,
  });
  const vmDir = path.join(home, "tizen-sdk-data", "emulator", "vms", "cpuvm");
  fs.mkdirSync(vmDir, { recursive: true });
  fs.writeFileSync(path.join(vmDir, "vm_config.xml"), config);
  fs.writeFileSync(path.join(vmDir, "vm_launch.conf"), LAUNCH_CONF);
  return { root, sdk, home, vmDir, log: path.join(root, "log") };
}

function run(tree, args) {
  fs.writeFileSync(tree.log, "");
  const result = spawnSync(
    "bash",
    [SCRIPT_PATH, "-a", "modify", "-n", "cpuvm", ...args],
    {
      encoding: "utf8",
      timeout: 60000,
      env: {
        ...process.env,
        HOME: tree.home,
        TMPDIR: tree.root,
        TIZEN_SDK_PATH: tree.sdk,
        STUB_LOG: tree.log,
      },
    },
  );
  return {
    code: typeof result.status === "number" ? result.status : 1,
    output: `${result.stdout || ""}${result.stderr || ""}`,
    emcli: fs.readFileSync(tree.log, "utf8"),
    config: fs.readFileSync(path.join(tree.vmDir, "vm_config.xml"), "utf8"),
    launch: fs.readFileSync(path.join(tree.vmDir, "vm_launch.conf"), "utf8"),
  };
}

const cleanup = (tree) =>
  fs.rmSync(tree.root, { recursive: true, force: true });

console.log("--- CPU count only ---");
{
  const tree = makeTree();
  const r = run(tree, ["-u", "2"]);
  check("exits 0", r.code === 0, r.output);
  check(
    "vm_config.xml holds the new count",
    r.config.includes('<value unit="cpu">2</value>'),
    r.config,
  );
  check(
    "vm_launch.conf holds the new count",
    /^process_num=2$/m.test(r.launch),
    r.launch,
  );
  check(
    "other lines are kept",
    r.config.includes('<size unit="MiB">1024</size>') &&
      /^ram=1024$/m.test(r.launch),
  );
  check("VM_CPU_COUNT=2 is printed", /^VM_CPU_COUNT=2$/m.test(r.output));
  check(
    "em-cli modify is not run without another property",
    !r.emcli.includes("em-cli modify"),
    r.emcli,
  );
  cleanup(tree);
}

console.log("\n--- CPU count with another property ---");
{
  const tree = makeTree();
  const r = run(tree, ["-u", "3", "-r", "768"]);
  check("exits 0", r.code === 0, r.output);
  check(
    "em-cli modify gets the other property",
    r.emcli.includes("em-cli modify -n cpuvm -r 768"),
    r.emcli,
  );
  check(
    "both files hold the new count",
    r.config.includes('<value unit="cpu">3</value>') &&
      /^process_num=3$/m.test(r.launch),
  );
  cleanup(tree);
}

console.log("\n--- no CPU entry: refused before em-cli ---");
{
  const tree = makeTree(
    CONFIG_WITH_CPU.replace(/\t\t<CPU>[\s\S]*?<\/CPU>\n/, ""),
  );
  const r = run(tree, ["-u", "2", "-r", "768"]);
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the error names the missing entry",
    /No single <CPU>/.test(r.output),
    r.output,
  );
  check(
    "em-cli modify is not run",
    !r.emcli.includes("em-cli modify"),
    r.emcli,
  );
  check("vm_launch.conf is unchanged", r.launch === LAUNCH_CONF, r.launch);
  cleanup(tree);
}

console.log("\n--- running VM: refused before em-cli ---");
{
  const tree = makeTree();
  // A process whose command line carries vm_name=<vm>, as QEMU's does.
  const qemu = spawn(
    "bash",
    ["-c", "sleep 30; true", "qemu", "vm_name=cpuvm"],
    {
      stdio: "ignore",
    },
  );
  spawnSync("sleep", ["1"]);
  const r = run(tree, ["-u", "2", "-r", "768"]);
  qemu.kill();
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the error says the VM is running",
    /is running/.test(r.output),
    r.output,
  );
  check(
    "em-cli modify is not run",
    !r.emcli.includes("em-cli modify"),
    r.emcli,
  );
  check("vm_config.xml is unchanged", r.config === CONFIG_WITH_CPU, r.config);
  cleanup(tree);
}

console.log("\n--- a VM whose name only starts the same is not mistaken ---");
{
  const tree = makeTree();
  const other = spawn(
    "bash",
    ["-c", "sleep 30; true", "qemu", "vm_name=cpuvm2"],
    { stdio: "ignore" },
  );
  spawnSync("sleep", ["1"]);
  const r = run(tree, ["-u", "2"]);
  other.kill();
  check("exits 0", r.code === 0, r.output);
  cleanup(tree);
}

// One process per argument list: whether a VM with it counts as running.
const vmPath = (file) => ["", "d", "emulator", "vms", "cpuvm", file].join("/");
const RUNNING_CASES = [
  ["the launcher's --conf", ["--conf", vmPath("vm_launch.conf")], true],
  ["QEMU's disk", ["-drive", `file=${vmPath("emulimg-cpuvm.x86_64")}`], true],
  ["a tail -f on the VM's log", ["-f", vmPath("logs/emulator.log")], false],
];
for (const [label, args, running] of RUNNING_CASES) {
  console.log(`\n--- ${label} ---`);
  const tree = makeTree();
  const proc = spawn("bash", ["-c", "sleep 30; true", "proc", ...args], {
    stdio: "ignore",
  });
  spawnSync("sleep", ["1"]);
  const r = run(tree, ["-u", "2"]);
  proc.kill();
  check(
    running ? "is read as a running VM" : "is not read as a running VM",
    running ? /is running/.test(r.output) : r.code === 0,
    r.output,
  );
  cleanup(tree);
}

console.log("\n--- an em-cli without -z (virgl) ---");
{
  const tree = makeTree();
  const r = run(tree, ["-V", "no"]);
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the hint names the package update",
    /tizen-update-package/.test(r.output) && !/may be running/.test(r.output),
    r.output,
  );
  cleanup(tree);
}

console.log("\n--- invalid count ---");
{
  const tree = makeTree();
  const r = run(tree, ["-u", "0"]);
  check("exits non-zero", r.code !== 0, r.output);
  check("vm_config.xml is unchanged", r.config === CONFIG_WITH_CPU);
  cleanup(tree);
}

finish();
