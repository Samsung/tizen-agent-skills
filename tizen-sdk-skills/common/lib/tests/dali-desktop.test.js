// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * dali-desktop tests: host/arch handling, environment and CMake arguments,
 * app scaffolding, and the runner's argument and failure envelopes. No DALi
 * build or app launch happens here.
 *
 * Run: node lib/tests/dali-desktop.test.js
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const dali = require("../core/dali-desktop");

const CLI = path.join(__dirname, "..", "cli", "dali-desktop-cli.js");

let passed = 0;
let failed = 0;
const pending = [];

function test(name, fn) {
  pending.push(async () => {
    try {
      await fn();
      passed++;
      console.log(`  ok   ${name}`);
    } catch (e) {
      failed++;
      console.log(`  FAIL ${name}`);
      console.log(`       ${e.message}`);
    }
  });
}

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "dali-desktop-test-"));
}

function cli(args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  const text = r.stdout || r.stderr;
  return { status: r.status, json: JSON.parse(text.slice(text.indexOf("{"))) };
}

const ARM_MAC = { platform: "darwin", arch: "arm64" };
const INTEL_MAC = { platform: "darwin", arch: "x64" };

test("Apple Silicon builds run under arch -arm64, other hosts unprefixed", () => {
  assert.deepStrictEqual(dali.nativePrefix(ARM_MAC), ["arch", "-arm64"]);
  assert.deepStrictEqual(dali.nativePrefix(INTEL_MAC), []);
  assert.deepStrictEqual(
    dali.nativePrefix({ platform: "linux", arch: "arm64" }),
    [],
  );
});

test("vcpkg triplet follows the host CPU", () => {
  assert.strictEqual(dali.vcpkgTriplet(ARM_MAC), "arm64-osx");
  assert.strictEqual(dali.vcpkgTriplet(INTEL_MAC), "x64-osx");
});

test("macOS configure args: adaptor gets the MACOS profile, dali-ui the extra link flags", () => {
  const paths = dali.workspacePaths("/ws");
  const adaptor = dali.macosConfigureArgs(paths, ARM_MAC, "dali-adaptor");
  assert.ok(adaptor.includes("-DENABLE_PROFILE=MACOS"));
  assert.ok(adaptor.includes("-DVCPKG_TARGET_TRIPLET=arm64-osx"));
  assert.ok(adaptor.includes("-DCMAKE_OSX_ARCHITECTURES=arm64"));
  const ui = dali.macosConfigureArgs(paths, ARM_MAC, "dali-ui");
  assert.ok(
    ui.some(
      (a) =>
        a.startsWith("-DCMAKE_SHARED_LINKER_FLAGS=") && a.includes("-lintl"),
    ),
  );
  const core = dali.macosConfigureArgs(paths, ARM_MAC, "dali-core");
  assert.ok(!core.some((a) => a.startsWith("-DENABLE_PROFILE")));
});

test("app environment points pkg-config and the loader at dali-env", () => {
  const paths = dali.workspacePaths("/ws");
  const mac = dali.daliEnvVars(paths, ARM_MAC);
  assert.ok(
    mac.PKG_CONFIG_PATH.startsWith(
      path.join("/ws", "dali-env", "lib", "pkgconfig"),
    ),
  );
  assert.ok(
    mac.DYLD_LIBRARY_PATH.includes(
      path.join("/ws", "vcpkg", "installed", "arm64-osx", "lib"),
    ),
  );
  const linux = dali.daliEnvVars(paths, { platform: "linux", arch: "x64" });
  assert.ok(
    linux.LD_LIBRARY_PATH.startsWith(path.join("/ws", "dali-env", "lib")),
  );
  const extra = dali.daliEnvVars(paths, ARM_MAC, { DALI_WINDOW_WIDTH: "720" });
  assert.strictEqual(extra.DALI_WINDOW_WIDTH, "720");
});

test("setenv exports the build and runtime variables", () => {
  const text = dali.setenvText(dali.workspacePaths("/ws"), ARM_MAC);
  for (const key of [
    "DESKTOP_PREFIX",
    "PKG_CONFIG_PATH",
    "DYLD_LIBRARY_PATH",
    "FONTCONFIG_FILE",
  ]) {
    assert.ok(new RegExp(`^export ${key}=`, "m").test(text), key);
  }
});

test("app names: letters first, no path characters", () => {
  for (const ok of ["HelloDali", "my-app", "App_1"])
    assert.ok(dali.APP_NAME_RE.test(ok), ok);
  for (const bad of ["", "1app", "../x", "a b", "a/b"])
    assert.ok(!dali.APP_NAME_RE.test(bad), bad);
});

test("create writes CMakeLists.txt and src/main.cpp", async () => {
  const parent = tmpDir();
  const env = await dali.create({ name: "HelloDali", parentPath: parent });
  assert.strictEqual(env.status, "success");
  const dir = path.join(parent, "HelloDali");
  const cmake = fs.readFileSync(path.join(dir, "CMakeLists.txt"), "utf8");
  assert.ok(/add_executable\(HelloDali src\/main\.cpp\)/.test(cmake));
  assert.ok(cmake.includes("dali3-ui-foundation dali3-adaptor"));
  if (process.platform !== "win32") {
    assert.ok(fs.existsSync(path.join(dir, ".vscode", "launch.json")));
  }
  const main = fs.readFileSync(path.join(dir, "src", "main.cpp"), "utf8");
  // dali-ui asserts at window creation without an applied UiConfig.
  assert.ok(main.includes("config.Apply();"));
});

test("VS Code files: CodeLLDB launch with the DALi env and a Debug build task", () => {
  const paths = dali.workspacePaths("/ws");
  const files = dali.vscodeFileContents("HelloDali", paths, ARM_MAC);
  const launch = files["launch.json"].configurations[0];
  assert.strictEqual(launch.type, "lldb");
  assert.strictEqual(launch.program, "${workspaceFolder}/build/HelloDali");
  assert.strictEqual(launch.preLaunchTask, "DALi: Build");
  assert.ok(launch.env.DYLD_LIBRARY_PATH.startsWith("/ws/dali-env/lib"));
  assert.ok(!("PATH" in launch.env), "only DALi variables, not process.env");
  const task = files["tasks.json"].tasks[0];
  assert.strictEqual(task.label, "DALi: Build");
  assert.ok(task.command.startsWith("arch -arm64 cmake -S . -B build"));
  assert.ok(task.command.includes("-DCMAKE_BUILD_TYPE=Debug"));
  const linux = dali.vscodeFileContents("a", paths, {
    platform: "linux",
    arch: "x64",
  });
  assert.ok(
    linux["tasks.json"].tasks[0].command.startsWith("cmake -S . -B build"),
  );
  assert.ok("LD_LIBRARY_PATH" in linux["launch.json"].configurations[0].env);
});

test("CLI: vscode writes the missing .vscode files and never overwrites", async () => {
  const parent = tmpDir();
  await dali.create({ name: "VsApp", parentPath: parent });
  const dir = path.join(parent, "VsApp");
  fs.writeFileSync(path.join(dir, ".vscode", "launch.json"), "{}\n");
  fs.rmSync(path.join(dir, ".vscode", "tasks.json"));
  const { status, json } = cli(["vscode", "--project", dir]);
  assert.strictEqual(status, 0);
  assert.deepStrictEqual(json.result.written, [".vscode/tasks.json"]);
  assert.deepStrictEqual(json.result.skipped, [".vscode/launch.json"]);
  assert.strictEqual(
    fs.readFileSync(path.join(dir, ".vscode", "launch.json"), "utf8"),
    "{}\n",
  );
  assert.strictEqual(json.result.codelldb.extension, "vadimcn.vscode-lldb");
});

test("debug: breakpoint and print specs are validated", () => {
  assert.deepStrictEqual(
    dali.parseBreaks("main.cpp:39, AppController::Create").breaks,
    ["main.cpp:39", "AppController::Create"],
  );
  for (const bad of ["x;rm", "main.cpp:0", "a b", "$(id)"]) {
    assert.ok(dali.parseBreaks(bad).error, bad);
  }
  assert.deepStrictEqual(dali.parsePrints("mTarget; a->b").prints, [
    "mTarget",
    "a->b",
  ]);
  assert.ok(dali.parsePrints("a\nb").error);
});

test("debug: lldb runs the same report on a breakpoint (-o) and a crash (-k)", () => {
  const args = dali.lldbArgs(
    "/app/bin",
    { A: "1" },
    ["main.cpp:39", "Foo"],
    ["x"],
  );
  const o = args.filter((_, i) => args[i - 1] === "-o");
  const k = args.filter((_, i) => args[i - 1] === "-k");
  assert.strictEqual(args[0], "--batch");
  assert.deepStrictEqual(args.slice(-2), ["--", "/app/bin"]);
  assert.ok(o.includes('settings append target.env-vars "A=1"'));
  assert.ok(o.includes("breakpoint set --file main.cpp --line 39"));
  assert.ok(o.includes("breakpoint set --name Foo"));
  const after = o.slice(o.indexOf("run") + 1);
  assert.deepStrictEqual(after, [
    "bt 30",
    "frame variable",
    "expression -- x",
    "process kill",
  ]);
  assert.deepStrictEqual(k, [...after, "quit"]);
});

const LLDB_CRASH = `(lldb) target create "./c"
(lldb) run
Process 1 launched: '/c' (arm64)
* thread #1, stop reason = EXC_BAD_ACCESS (code=1, address=0x0)
(lldb) bt 30
* thread #1, stop reason = EXC_BAD_ACCESS (code=1, address=0x0)
  * frame #0: 0x00000001000004d0 c\`main at c.cpp:3:63
    frame #1: 0x000000019b78eb98 dyld\`start + 6076
(lldb) frame variable
(A *) a = nullptr
(int) x = 7
(lldb) expression -- x
(int) $0 = 7
(lldb) process kill
(lldb) bt 30
error: invalid process
`;

test("debug: lldb output becomes state, frames, variables and prints", () => {
  const r = dali.parseLldbOutput(LLDB_CRASH, ["x"]);
  assert.strictEqual(r.state, "crashed");
  assert.strictEqual(r.stop_reason, "EXC_BAD_ACCESS (code=1, address=0x0)");
  assert.deepStrictEqual(r.frames[0], {
    index: 0,
    function: "c`main",
    location: "c.cpp:3",
  });
  assert.strictEqual(r.frames[1].location, null);
  assert.deepStrictEqual(r.variables, ["(A *) a = nullptr", "(int) x = 7"]);
  assert.deepStrictEqual(r.prints, [
    { expression: "x", value: "(int) $0 = 7" },
  ]);
  const bp = dali.parseLldbOutput(
    LLDB_CRASH.replace(
      /EXC_BAD_ACCESS \(code=1, address=0x0\)/g,
      "breakpoint 1.1",
    ),
  );
  assert.strictEqual(bp.state, "stopped");
  const exited = dali.parseLldbOutput(
    "(lldb) run\nProcess 5 exited with status = 3 (0x3)\n",
  );
  assert.strictEqual(exited.state, "exited");
  assert.strictEqual(exited.exit_code, 3);
});

test("CLI: debug rejects a bad --break before building", () => {
  const { status, json } = cli([
    "debug",
    "--project",
    tmpDir(),
    "--break",
    "x;rm",
  ]);
  assert.notStrictEqual(status, 0);
  assert.strictEqual(json.errors[0].error_category, "invalid_parameters");
});

test("create refuses an existing folder and a bad name", async () => {
  const parent = tmpDir();
  fs.mkdirSync(path.join(parent, "Taken"));
  const taken = await dali.create({ name: "Taken", parentPath: parent });
  assert.strictEqual(taken.errors[0].error_category, "invalid_parameters");
  const bad = await dali.create({ name: "../escape", parentPath: parent });
  assert.strictEqual(bad.errors[0].error_category, "invalid_parameters");
  assert.ok(!fs.existsSync(path.join(parent, "..", "escape")));
});

test("build without dali-env asks for setup", async () => {
  const parent = tmpDir();
  await dali.create({ name: "NoEnv", parentPath: parent });
  const env = await dali.build({
    project: path.join(parent, "NoEnv"),
    workspace: path.join(parent, "empty-ws"),
  });
  // install_required is reported as needs_action: nothing failed yet.
  assert.strictEqual(env.status, "needs_action");
  assert.strictEqual(env.errors[0].error_category, "install_required");
});

test("build of a folder without CMakeLists.txt is rejected", async () => {
  const env = await dali.build({ project: tmpDir(), workspace: tmpDir() });
  assert.strictEqual(env.errors[0].error_category, "invalid_parameters");
});

test("run rejects a non-numeric window size before building", async () => {
  const env = await dali.run({ project: tmpDir(), width: "wide" });
  assert.strictEqual(env.errors[0].error_category, "invalid_parameters");
});

test("CLI: unknown action and bad --timeout are usage errors", () => {
  assert.strictEqual(cli(["deploy"]).status, 1);
  assert.strictEqual(cli(["run", "--timeout", "0"]).status, 1);
});

test("CLI: check reports host and workspace", () => {
  const ws = tmpDir();
  const { status, json } = cli(["check", "--workspace", ws]);
  assert.strictEqual(status, 0);
  assert.strictEqual(json.result.workspace, ws);
  assert.strictEqual(json.result.dali_env_ready, false);
  assert.strictEqual(json.result.next_step, "setup");
});

(async () => {
  for (const t of pending) await t();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
