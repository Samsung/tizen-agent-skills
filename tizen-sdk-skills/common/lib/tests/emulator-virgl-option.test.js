// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Tests for an em-cli that predates virgl's -z, in tizen-emulator-manager.sh.
 *
 * These tests RUN the script against a throwaway SDK tree with a stub em-cli
 * that rejects -z, and check that create and modify end with the package
 * update hint instead of the generic "temporary issue" or "VM may be running"
 * guidance, and that the TV create skips its retry without the template.
 */

const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawnSync } = require("child_process");

console.log("=== Emulator virgl Option Test ===\n");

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

// em-cli without -z: create fails with exit 1, modify prints the error and
// exits 0 (as the real one does), delete finds nothing.
const STUB_EM_CLI = `#!/usr/bin/env bash
printf 'em-cli %s\\n' "$*" >> "$STUB_LOG"
case "\${1:-}" in
  create|modify)
    case " $* " in
      *" -z "*) echo "Error: '-z' is not a valid option for '$1'"; [ "$1" = create ] && exit 1 ;;
    esac
    ;;
  list-vm) [ -n "\${STUB_VM:-}" ] && echo "$STUB_VM         stopped" ;;
  delete) echo "Error: $3 does not match any VM" ;;
esac
exit 0
`;

function run(args, env = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-virgl-test-"));
  const sdk = path.join(root, "sdk");
  const emBin = path.join(sdk, "tools", "emulator", "bin");
  fs.mkdirSync(emBin, { recursive: true });
  fs.mkdirSync(path.join(root, "home"));
  fs.writeFileSync(path.join(emBin, "em-cli"), STUB_EM_CLI, { mode: 0o755 });
  fs.writeFileSync(path.join(sdk, "tools", "sdb"), "#!/bin/sh\nexit 0\n", {
    mode: 0o755,
  });
  const log = path.join(root, "log");
  fs.writeFileSync(log, "");
  const result = spawnSync("bash", [SCRIPT_PATH, "-n", "vvm", ...args], {
    encoding: "utf8",
    timeout: 60000,
    env: {
      ...process.env,
      HOME: path.join(root, "home"),
      TMPDIR: root,
      TIZEN_SDK_PATH: sdk,
      STUB_LOG: log,
      ...env,
    },
  });
  const r = {
    code: typeof result.status === "number" ? result.status : 1,
    output: `${result.stdout || ""}${result.stderr || ""}`,
    emcli: fs.readFileSync(log, "utf8"),
  };
  fs.rmSync(root, { recursive: true, force: true });
  return r;
}

const UPDATE_HINT = /tizen-update-package/;

console.log("--- create --virgl ---");
{
  const r = run([
    "-a",
    "create",
    "-P",
    "tizen-10.0-x86_64",
    "-T",
    "HD720 Tizen",
    "-V",
    "no",
  ]);
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the hint names the package update, not a temporary issue",
    UPDATE_HINT.test(r.output) && !/temporary issue/.test(r.output),
    r.output,
  );
  check(
    "em-cli's own error is kept",
    /'-z' is not a valid option/.test(r.output),
    r.output,
  );
}

console.log("\n--- TV create --virgl: no retry without the template ---");
{
  const r = run([
    "-a",
    "create",
    "-p",
    "tv",
    "-P",
    "tv-samsung-10.0-x86_64",
    "-T",
    "HD1080 TV",
    "-V",
    "no",
  ]);
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the hint names the package update",
    UPDATE_HINT.test(r.output),
    r.output,
  );
  check(
    "em-cli create runs once",
    (r.emcli.match(/^em-cli create /gm) || []).length === 1,
    r.emcli,
  );
}

console.log("\n--- create without --virgl still succeeds ---");
{
  const r = run([
    "-a",
    "create",
    "-P",
    "tizen-10.0-x86_64",
    "-T",
    "HD720 Tizen",
  ]);
  check("exits 0", r.code === 0, r.output);
  check("VM_CREATED is printed", /^VM_CREATED=vvm$/m.test(r.output), r.output);
}

console.log("\n--- modify --virgl ---");
{
  const r = run(["-a", "modify", "-V", "no"], { STUB_VM: "vvm" });
  check("exits non-zero", r.code !== 0, r.output);
  check(
    "the hint names the package update, not a running VM",
    UPDATE_HINT.test(r.output) && !/may be running/.test(r.output),
    r.output,
  );
}

finish();
