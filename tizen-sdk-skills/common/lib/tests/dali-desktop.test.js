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

/**
 * Whether a killed process is gone within a few seconds. A killed child stays
 * visible to kill(pid, 0) as a zombie until something reaps it, which can lag
 * in CI containers; on Linux a zombie counts as stopped.
 */
async function stopped(pid, ms = 5000) {
  for (const end = Date.now() + ms; Date.now() < end;) {
    try {
      process.kill(pid, 0);
    } catch {
      return true;
    }
    try {
      const stat = fs.readFileSync(`/proc/${pid}/stat`, "utf8");
      if (stat.slice(stat.lastIndexOf(")") + 2).startsWith("Z")) return true;
    } catch {
      // no /proc (macOS) or the process just went away
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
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
  assert.ok(fs.existsSync(path.join(dir, ".vscode", "launch.json")));
  const main = fs.readFileSync(path.join(dir, "src", "main.cpp"), "utf8");
  // dali-ui asserts at window creation without an applied UiConfig.
  assert.ok(main.includes("config.Apply();"));
  // The default template stays the one-file sample the debugging guide uses.
  assert.strictEqual(env.result.template, "basic");
  assert.ok(!fs.existsSync(path.join(dir, "tests")));
  assert.ok(!cmake.includes("enable_testing()"));
});

test("create without --parent-path makes the app in ~/dali-apps", async () => {
  const home = tmpDir();
  const saved = {
    HOME: process.env.HOME,
    USERPROFILE: process.env.USERPROFILE,
  };
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    const env = await dali.create({ name: "HomeApp" });
    assert.strictEqual(env.status, "success");
    const dir = path.join(home, "dali-apps", "HomeApp");
    assert.strictEqual(env.result.project_path, dir);
    assert.ok(fs.existsSync(path.join(dir, "CMakeLists.txt")));
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("create --template counter adds a DALi-free model and its unit test", async () => {
  const parent = tmpDir();
  const env = await dali.create({
    name: "Counter",
    parentPath: parent,
    template: "counter",
  });
  assert.strictEqual(env.status, "success");
  assert.strictEqual(env.result.template, "counter");
  for (const f of [
    "CMakeLists.txt",
    "src/main.cpp",
    "src/counter_model.h",
    "tests/counter_model_test.cpp",
  ]) {
    assert.ok(env.result.files.includes(f), f);
    assert.ok(fs.existsSync(path.join(parent, "Counter", f)), f);
  }
  const dir = path.join(parent, "Counter");
  const cmake = fs.readFileSync(path.join(dir, "CMakeLists.txt"), "utf8");
  // The app stays the first add_executable(): build, run and debug read it.
  assert.strictEqual(dali.appTargetName(dir), "Counter");
  assert.match(
    cmake,
    /enable_testing\(\)\nadd_executable\(Counter-model-test tests\/counter_model_test\.cpp\)/,
  );
  assert.match(
    cmake,
    /add_test\(NAME counter_model COMMAND Counter-model-test\)/,
  );
  const model = fs.readFileSync(
    path.join(dir, "src", "counter_model.h"),
    "utf8",
  );
  assert.ok(!/#include\s*<dali/.test(model), "the model must not need DALi");
  const unit = fs.readFileSync(
    path.join(dir, "tests", "counter_model_test.cpp"),
    "utf8",
  );
  assert.ok(!/#include\s*<dali/.test(unit), "the test must not need DALi");
  assert.ok(unit.includes('#include "counter_model.h"'));
  const main = fs.readFileSync(path.join(dir, "src", "main.cpp"), "utf8");
  assert.ok(main.includes('#include "counter_model.h"'));
  assert.ok(main.includes("config.Apply();"));
  for (const id of [
    "counter-value",
    "counter-decrement",
    "counter-increment",
    "counter-reset",
  ])
    assert.ok(main.includes(`"${id}"`), id);
});

test("create --template counter adds the UI test hook, off by default, and a script", async () => {
  const parent = tmpDir();
  await dali.create({ name: "Ui", parentPath: parent, template: "counter" });
  const dir = path.join(parent, "Ui");
  const header = fs.readFileSync(
    path.join(dir, "src", "dali-uitest.h"),
    "utf8",
  );
  assert.strictEqual(header, dali.UITEST_HEADER);
  // Without -DDALI_UITEST the macro compiles to nothing.
  assert.match(
    header,
    /#else\n\n#define DALI_UITEST_ENABLE\(application\) \(\(void\)0\)/,
  );
  // printf escapes reach the C++ source as \n, not as a line break.
  assert.ok(header.includes('"UITEST RESULT %s (%zu steps, %d failed)\\n"'));
  // A click checks that the view is usable and that the touch clicked it, and a
  // failed step is saved as a screenshot.
  for (const s of [
    "the view is hidden",
    "the view is disabled",
    "the touch did not click it",
    "DALI_UITEST_SHOTS",
    '"UITEST SHOT step %zu: %s\\n"',
  ])
    assert.ok(header.includes(s), s);
  const cmake = fs.readFileSync(path.join(dir, "CMakeLists.txt"), "utf8");
  assert.ok(cmake.includes('option(DALI_UITEST "Build the UI test hook" OFF)'));
  assert.ok(
    cmake.includes("target_compile_definitions(Ui PRIVATE DALI_UITEST)"),
  );
  assert.strictEqual(dali.appTargetName(dir), "Ui");
  const main = fs.readFileSync(path.join(dir, "src", "main.cpp"), "utf8");
  assert.ok(main.includes('#include "dali-uitest.h"'));
  assert.ok(main.includes("DALI_UITEST_ENABLE(application);"));
  const script = fs.readFileSync(
    path.join(dir, "uitests", "counter.txt"),
    "utf8",
  );
  // Every ID the script uses is set in main.cpp.
  for (const m of script.matchAll(/^(?:click|expect)\s+(\S+)/gm))
    assert.ok(main.includes(`"${m[1]}"`), m[1]);
  assert.strictEqual(dali.uitestHookProblem(dir, "Ui"), null);
  // The basic template stays without the hook.
  await dali.create({ name: "Plain", parentPath: parent });
  assert.ok(!fs.existsSync(path.join(parent, "Plain", "src", "dali-uitest.h")));
});

test("parseUitestLog reads steps, the result and errors through DALi log noise", () => {
  const log = [
    "\u001b[0m\u001b[1;32mINFO:\u001b[21;24m DALI: Adaptor::Start: Started",
    "\u001b[0mUITEST ok   step 1: click counter-increment",
    '\u001b[0mUITEST FAIL step 2: expect counter-value "Count: 5", got "Count: 1"\r',
    "UITEST ok step 3: wait 500",
    "UITEST RESULT FAIL (3 steps, 1 failed)",
  ].join("\n");
  const parsed = dali.parseUitestLog(log);
  assert.deepStrictEqual(
    parsed.steps.map((s) => [s.ok, s.step]),
    [
      [true, 1],
      [false, 2],
      [true, 3],
    ],
  );
  assert.strictEqual(
    parsed.steps[1].text,
    'expect counter-value "Count: 5", got "Count: 1"',
  );
  assert.strictEqual(parsed.result, "FAIL");
  assert.deepStrictEqual(parsed.errors, []);
  const crashed = dali.parseUitestLog(
    "UITEST ok step 1: click a\nUITEST ERROR cannot read /x.txt\n",
  );
  assert.strictEqual(crashed.result, null);
  assert.deepStrictEqual(crashed.errors, ["cannot read /x.txt"]);
  assert.deepStrictEqual(
    dali.parseUitestLog(
      "UITEST FAIL step 2: click b: the view is disabled\nUITEST SHOT step 2: /b/uitest-x-step2.png\r\n",
    ).shots,
    { 2: "/b/uitest-x-step2.png" },
  );
});

test("parseUitestLog reads capture lines; the hook runs capture steps", () => {
  const parsed = dali.parseUitestLog(
    [
      "UITEST CAPTURE step 1: /b/initial.png",
      "UITEST ok step 1: capture initial.png",
      "UITEST ok step 2: click a",
      "UITEST CAPTURE step 3: /b/after.png\r",
      "UITEST ok step 3: capture after.png",
      "UITEST RESULT PASS (3 steps, 0 failed)",
    ].join("\n"),
  );
  assert.deepStrictEqual(parsed.captures, {
    1: "/b/initial.png",
    3: "/b/after.png",
  });
  assert.deepStrictEqual(parsed.shots, {});
  assert.deepStrictEqual(
    dali.parseUitestLog("UITEST RESULT PASS").captures,
    {},
  );
  const h = dali.UITEST_HEADER;
  assert.ok(h.includes('verb == "capture"'));
  // The C++ the template literal produces: escapes survive as written.
  assert.ok(h.includes('std::printf("UITEST CAPTURE step %zu: %s\\n"'));
  assert.ok(h.includes('find_last_of("/\\\\")'));
  // An earlier run's file must not pass for this one.
  assert.ok(h.includes("std::remove(mCapturePath.c_str());"));
  // A second word fails the step instead of being dropped.
  assert.ok(h.includes(": give one file name, without spaces"));
  // An app made before the step keeps its old hook: uitest says so first.
  const old = 'if(verb == "click")';
  assert.match(
    dali.uitestCaptureProblem(old, ["click a\n  capture x\n"], "/a/h"),
    /\/a\/h predates the capture step/,
  );
  assert.strictEqual(
    dali.uitestCaptureProblem(old, ["click a\n"], "/a/h"),
    null,
  );
  assert.strictEqual(
    dali.uitestCaptureProblem(old, ["# capture x\n"], "/a/h"),
    null,
  );
  assert.strictEqual(
    dali.uitestCaptureProblem(h, ["capture x\n"], "/a/h"),
    null,
  );
});

test("uitestLogTail drops DALi INFO lines", () => {
  const log = path.join(tmpDir(), "uitest.log");
  fs.writeFileSync(
    log,
    [
      "UITEST ok step 1: click a",
      ...Array.from({ length: 50 }, (_, i) => `INFO: DALI: frame ${i}`),
      "\u001b[1;31mERROR:\u001b[0m DALI: bad",
      "UITEST ok step 2: click b",
    ].join("\n"),
  );
  assert.deepStrictEqual(dali.uitestLogTail(log), [
    "UITEST ok step 1: click a",
    "ERROR: DALI: bad",
    "UITEST ok step 2: click b",
  ]);
});

test("uitestFailureReason fails a crash after the result, a timeout and a silent exit", () => {
  const pass = dali.parseUitestLog(
    "UITEST ok step 1: click a\nUITEST RESULT PASS (1 steps, 0 failed)\n",
  );
  const cut = dali.parseUitestLog("UITEST ok step 1: click a\n");
  const reason = (parsed, out) =>
    dali.uitestFailureReason(parsed, { timedOut: false, ...out }, 60);
  assert.strictEqual(reason(pass, { code: 0, signal: null }), null);
  assert.match(
    reason(pass, { code: null, signal: "SIGSEGV" }),
    /exited with SIGSEGV after its result/,
  );
  assert.match(reason(pass, { code: 3 }), /exited with 3 after its result/);
  assert.match(
    reason(cut, { code: null, signal: "SIGTERM", timedOut: true }),
    /no result within 60s; it stopped after step 1$/,
  );
  // A crashed app the macOS crash reporter holds does not end when killed.
  assert.match(
    reason(cut, { code: null, signal: null, timedOut: true, stuck: true }),
    /stopped after step 1, and the app did not end when killed/,
  );
  assert.match(
    reason(cut, { code: 1 }),
    /ended after step 1 without a result \(exit 1\)/,
  );
  assert.match(reason(cut, { error: "EACCES" }), /could not start the app/);
});

test("uitestHookProblem names the CMake switch and the macro an app lacks", async () => {
  const parent = tmpDir();
  await dali.create({ name: "Bare", parentPath: parent });
  const dir = path.join(parent, "Bare");
  const problem = dali.uitestHookProblem(dir, "Bare");
  assert.ok(
    problem.includes('option(DALI_UITEST "Build the UI test hook" OFF)'),
  );
  assert.ok(
    problem.includes("target_compile_definitions(Bare PRIVATE DALI_UITEST)"),
  );
  assert.ok(problem.includes("DALI_UITEST_ENABLE(application);"));
});

test("uitestScripts lists uitests/*.txt in order, or the one --script names", () => {
  const dir = tmpDir();
  fs.mkdirSync(path.join(dir, "uitests"));
  for (const n of ["b.txt", "a.txt", "notes.md"])
    fs.writeFileSync(path.join(dir, "uitests", n), "");
  assert.deepStrictEqual(
    dali.uitestScripts(dir).map((f) => path.basename(f)),
    ["a.txt", "b.txt"],
  );
  assert.deepStrictEqual(dali.uitestScripts(dir, "uitests/b.txt"), [
    path.join(dir, "uitests", "b.txt"),
  ]);
  assert.deepStrictEqual(dali.uitestScripts(tmpDir()), []);
});

test("uitest refuses an app without the hook, without scripts or with a bad size, before building", async () => {
  const parent = tmpDir();
  await dali.create({ name: "NoHook", parentPath: parent });
  const noHook = await dali.uitest({
    project: path.join(parent, "NoHook"),
    workspace: tmpDir(),
  });
  assert.strictEqual(noHook.errors[0].error_category, "invalid_parameters");
  assert.ok(noHook.errors[0].message.includes("has no UI test hook"));

  await dali.create({
    name: "NoScripts",
    parentPath: parent,
    template: "counter",
  });
  const dir = path.join(parent, "NoScripts");
  fs.rmSync(path.join(dir, "uitests"), { recursive: true });
  const noScripts = await dali.uitest({ project: dir, workspace: tmpDir() });
  assert.ok(noScripts.errors[0].message.includes("has no UI test scripts"));
  const missing = await dali.uitest({
    project: dir,
    script: "uitests/none.txt",
    workspace: tmpDir(),
  });
  assert.ok(missing.errors[0].message.includes("does not exist"));
  const size = await dali.uitest({ project: dir, width: "wide" });
  assert.ok(size.errors[0].message.includes("--width"));
  assert.ok(!fs.existsSync(path.join(dir, "build-uitest")));
});

test("CLI: uitest is an action and takes --script", () => {
  const { status, json } = cli([
    "uitest",
    "--project",
    tmpDir(),
    "--script",
    "uitests/none.txt",
  ]);
  assert.notStrictEqual(status, 0);
  // Reached the action (an empty folder has no CMakeLists.txt), not a usage error.
  assert.strictEqual(json.errors[0].error_category, "invalid_parameters");
  assert.ok(json.errors[0].message.includes("has no CMakeLists.txt"));
});

test("package spec: Release build without the hook, binary checked for it", () => {
  const spec = dali.rpmSpec("PkgApp");
  assert.match(spec, /^Name:\s+PkgApp$/m);
  for (const req of [
    "pkgconfig(dali3-ui-foundation)",
    "pkgconfig(dali3-adaptor)",
    "pkgconfig(dali3-adaptor-integration)",
  ]) {
    assert.ok(spec.includes(`BuildRequires: ${req}`), req);
  }
  assert.ok(spec.includes("-DCMAKE_BUILD_TYPE=Release -DDALI_UITEST=OFF"));
  assert.ok(spec.includes("-DCMAKE_SKIP_BUILD_RPATH=ON"));
  assert.match(spec, /^# .*Version and License are defaults/m);
  assert.ok(spec.includes("--target PkgApp"));
  // The desktop build/ folder may be in the tarball: never reuse it.
  assert.ok(!/-B build\b(?!-)/.test(spec));
  assert.ok(
    spec.includes("grep -q DALI_UITEST_SCRIPT %{buildroot}%{_bindir}/PkgApp"),
  );
  assert.match(spec, /^%{_bindir}\/PkgApp$/m);
  // The marker is what the hook really reads.
  assert.ok(dali.UITEST_HEADER.includes('getenv("DALI_UITEST_SCRIPT")'));
  assert.deepStrictEqual(dali.PACKAGE_GITIGNORE.split("\n").filter(Boolean), [
    "/build/",
    "/build-uitest/",
  ]);
  assert.match(dali.SNAPSHOT_GBS_CONF, /^profile = profile\.tizen-snapshot$/m);
  assert.match(dali.SNAPSHOT_GBS_CONF, /^buildroot = ~\//m);
});

test("package: hasGbsConf sees the project's and the home folder's", () => {
  const project = tmpDir();
  const home = tmpDir();
  const etc = fs.existsSync("/etc/gbs.conf");
  assert.strictEqual(dali.hasGbsConf(project, home), etc);
  fs.writeFileSync(path.join(home, ".gbs.conf"), "[general]\n");
  assert.strictEqual(dali.hasGbsConf(project, home), true);
  fs.rmSync(path.join(home, ".gbs.conf"));
  fs.writeFileSync(path.join(project, ".gbs.conf"), "[general]\n");
  assert.strictEqual(dali.hasGbsConf(project, home), true);
});

test("package: mainRpm matches the exact package name and architecture", () => {
  const dir = "/r/RPMS";
  const a = (n) => ({ path: `${dir}/${n}` });
  const others = [
    a("Pkg-App-tools-1.0.0-1.x86_64.rpm"),
    a("Pkg-App-debuginfo-1.0.0-1.x86_64.rpm"),
    a("Pkg-App-debugsource-1.0.0-1.x86_64.rpm"),
    a("Pkg-App-1.0.0-1.src.rpm"),
    a("Pkg-App-1.0.0-1.aarch64.rpm"),
  ];
  const expected = a("Pkg-App-1.0.0-1.2.x86_64.rpm");
  assert.strictEqual(
    dali.mainRpm([...others, expected], "Pkg-App", "x86_64"),
    expected,
  );
  assert.strictEqual(dali.mainRpm(others, "Pkg-App", "x86_64"), null);
});

function cpioArchive(entries) {
  const align = (length) => Buffer.alloc((4 - (length % 4)) % 4);
  return Buffer.concat(
    [...entries, ["TRAILER!!!", Buffer.alloc(0)]].flatMap(([name, data]) => {
      const pathname = Buffer.from(`${name}\0`);
      const fields = [
        0,
        0o100755,
        0,
        0,
        1,
        0,
        data.length,
        0,
        0,
        0,
        0,
        pathname.length,
        0,
      ];
      const header = Buffer.from(
        `070701${fields.map((value) => value.toString(16).padStart(8, "0")).join("")}`,
      );
      return [
        header,
        pathname,
        align(header.length + pathname.length),
        data,
        align(data.length),
      ];
    }),
  );
}

test("package: verifies the app and shared libraries from an existing spec", async () => {
  if (process.platform === "win32") return;
  const dir = tmpDir();
  const tools = path.join(dir, "tools");
  const packaging = path.join(dir, "packaging");
  fs.mkdirSync(tools);
  fs.mkdirSync(packaging);
  const spec = path.join(packaging, "PkgApp.spec");
  const customSpec = "Name: PkgApp\n";
  fs.writeFileSync(spec, customSpec);
  fs.writeFileSync(
    path.join(dir, "CMakeLists.txt"),
    "add_executable(PkgApp main.cpp)\n",
  );
  for (const [tool, command] of [
    ["bsdtar", 'cat "${4#@}"'],
    ["rpm2cpio", 'cat "$1"'],
  ]) {
    fs.writeFileSync(path.join(tools, tool), `#!/bin/sh\n${command}\n`, {
      mode: 0o755,
    });
  }

  const project = require("../core/project");
  const buildProject = project.buildProject;
  const oldPath = process.env.PATH;
  const rpm = path.join(dir, "PkgApp-1.0.0-1.x86_64.rpm");
  const elf = Buffer.from([0x7f, 0x45, 0x4c, 0x46]);
  const app = "./usr/bin/PkgApp";
  const library = "./usr/lib/libpkgapp.so";
  const marker = Buffer.from("DALI_UITEST_SCRIPT");
  let artifacts = [{ path: `${dir}/PkgApp-debuginfo-1.0.0-1.x86_64.rpm` }];
  process.env.PATH = `${tools}${path.delimiter}${oldPath}`;
  project.buildProject = async () => ({
    status: "success",
    result: { artifacts },
  });
  try {
    const missing = await dali.package({ project: dir });
    assert.strictEqual(missing.errors[0].error_category, "build_failed");
    assert.match(
      missing.errors[0].message,
      /did not produce the PkgApp binary RPM/,
    );

    artifacts = [{ path: rpm }];
    const unreadable = await dali.package({ project: dir });
    assert.strictEqual(unreadable.errors[0].error_category, "build_failed");
    assert.match(unreadable.errors[0].message, /Could not verify/);

    fs.writeFileSync(rpm, cpioArchive([]));
    const empty = await dali.package({ project: dir });
    assert.strictEqual(empty.errors[0].error_category, "build_failed");
    assert.match(
      empty.errors[0].details[0],
      /does not contain an ELF executable/,
    );

    fs.writeFileSync(rpm, cpioArchive([[app, Buffer.concat([elf, marker])]]));
    const hooked = await dali.package({ project: dir });
    assert.strictEqual(
      hooked.errors[0].error_category,
      "uitest_hook_in_package",
    );

    const hookedLibrary = cpioArchive([
      [app, elf],
      [library, Buffer.concat([elf, Buffer.alloc(64 * 1024 - 5), marker])],
    ]);
    fs.writeFileSync(rpm, hookedLibrary);
    const libraryFailure = await dali.package({ project: dir });
    assert.strictEqual(
      libraryFailure.errors[0].error_category,
      "uitest_hook_in_package",
    );
    assert.match(libraryFailure.errors[0].message, /\/usr\/lib\/libpkgapp\.so/);

    fs.writeFileSync(rpm, hookedLibrary.subarray(0, -10));
    const truncated = await dali.package({ project: dir });
    assert.strictEqual(truncated.errors[0].error_category, "build_failed");
    assert.match(truncated.errors[0].details[0], /Truncated CPIO payload/);

    fs.writeFileSync(
      rpm,
      cpioArchive([
        [app, elf],
        [library, elf],
        ["./usr/share/doc/pkgapp.txt", marker],
      ]),
    );
    const clean = await dali.package({ project: dir });
    assert.strictEqual(clean.result.rpm, rpm);
    assert.strictEqual(clean.result.uitest_hook, "absent");
    assert.strictEqual(fs.readFileSync(spec, "utf8"), customSpec);
  } finally {
    process.env.PATH = oldPath;
    project.buildProject = buildProject;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("package: failures name the hook and a profile without DALi3", () => {
  const fail = (details) => ({
    status: "failure",
    errors: [
      { error_category: "build_failed", message: "Build failed", details },
    ],
  });
  const hook = dali.packageFailure(
    fail(["error: PkgApp contains the UI test hook (DALI_UITEST_SCRIPT): x"]),
    "PkgApp",
    Date.now(),
  );
  assert.strictEqual(hook.errors[0].error_category, "uitest_hook_in_package");
  assert.strictEqual(hook.errors[0].error_code, "TIZEN_SDK_BUILD_E004");
  const header = dali.packageFailure(
    fail([
      "/rpmbuild/BUILD/PkgApp-1.0.0/src/dali-uitest.h:25:10: fatal error: dali/devel-api/events/touch-point.h: No such file or directory",
    ]),
    "PkgApp",
    Date.now(),
  );
  assert.strictEqual(header.errors[0].error_category, "uitest_hook_in_package");
  assert.match(hook.errors[0].message, /if\(DALI_UITEST\)/);
  const profile = dali.packageFailure(
    fail(["nothing provides pkgconfig(dali3-ui-foundation) needed by PkgApp"]),
    "PkgApp",
    Date.now(),
  );
  assert.strictEqual(profile.errors[0].error_category, "build_failed");
  assert.match(profile.errors[0].message, /Tizen snapshot/);
  const other = fail(["main.cpp:3: error: x"]);
  other.command = "tizen-sdk build-project";
  const passed = dali.packageFailure(other, "PkgApp", Date.now());
  assert.strictEqual(passed.command, "tizen-sdk dali-desktop");
  assert.deepStrictEqual(passed.errors, other.errors);
});

test("CLI: package is an action, takes --arch and needs an app folder", () => {
  const { status, json } = cli([
    "package",
    "--project",
    tmpDir(),
    "--arch",
    "x86_64",
  ]);
  assert.notStrictEqual(status, 0);
  assert.strictEqual(json.errors[0].error_category, "invalid_parameters");
  assert.match(
    json.errors[0].message,
    process.platform === "win32" ? /GBS/ : /has no CMakeLists\.txt/,
  );
});

// A small dali-env: a class with a base, a deleted setter, a namespace of
// constants, an enum and a sample that uses the API.
function apiWorkspace() {
  const ws = tmpDir();
  const env = path.join(ws, "dali-env");
  const inc = path.join(env, "include", "dali3");
  const write = (rel, text) => {
    const f = path.join(rel.startsWith("dali-ui/") ? ws : inc, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, text);
  };
  write(
    "dali/public-api/actors/actor.h",
    `namespace Dali
{
class Layer;
/**
 * @brief Actor is the base of everything on screen.
 * @SINCE_1_0.0
 */
class DALI_CORE_API Actor : public Handle
{
public:
  /**
   * @brief Sets the position of the actor.
   * @param[in] position The new position
   */
  void SetPosition(const Vector3& position);
  void Raise() = delete;

  enum State
  {
    DOWN, ///< Pressed.
    UP,
  };
  using SizeType = Vector2;
  Signal<void(Actor, bool)>& TouchedSignal();
  const Actor& operator=(const Actor& rhs);
  typedef int Index;

  struct Property
  {
    enum
    {
      PARENT_ORIGIN = 1, ///< The origin in the parent.
      POSITION,          ///< The actor's position.
    };
  };
};

class DALI_CORE_API CustomActor : public Actor
{
public:
  void Raise();
};
} // namespace Dali
`,
  );
  write(
    "dali/public-api/common/constants.h",
    `namespace Dali
{
/**
 * @brief Color Constants.
 */
namespace Color
{
static constexpr Vector4 WHITE(1.0f, 1.0f, 1.0f, 1.0f);
inline static constexpr char NAME[] = "white";
} // namespace Color
namespace PointState
{
enum Type
{
  STARTED, ///< Touch started.
  FINISHED, /**< Touch stopped */
};
} // namespace PointState
} // namespace Dali
`,
  );
  write(
    "dali-ui-foundation/public-api/views/view.h",
    `namespace Dali
{
namespace Ui
{
/// @brief View is a base UI component.
class DALI_UI_API View : public CustomActor
{
public:
  enum class Mode
  {
    DEFAULT = 0, ///< In the parent's layout.
    STANDALONE,  ///< Placed with SetRequestedX.
  };

  /**
   * @brief Sets the requested width.
   */
  void SetRequestedWidth(float width);

  // The layout owns geometry: use SetRequestedWidth.
private:
  void SetSizeWidth(float width) = delete;
  void SetPosition(const Vector3& position) = delete;

public:

  int Count() const
  {
    return mImpl.Lookup(0);
  }
  bool Empty() const { return Size() == 0; }

  struct Property
  {
    enum : int
    {
      POSITION = 10, ///< The view's own position index.
    };
  };
};
} // namespace Ui
} // namespace Dali
`,
  );
  write(
    "dali-ui/samples/basic/basic-example.cpp",
    `int main()
{
  // SetRequestedWidth in a comment does not count
  View view = View::New();
  view.SetRequestedWidth(100.0f);
}
`,
  );
  fs.mkdirSync(path.dirname(dali.daliEnvMarker(env)), { recursive: true });
  fs.writeFileSync(dali.daliEnvMarker(env), "");
  return ws;
}

test("api: scanHeader finds scopes with bases, members and enumerators", () => {
  const scan = dali.scanHeader(
    "class X;\nclass DALI_API A : public B, private C\n{\n  void F(int a);\n  struct N\n  {\n    int G();\n  };\n  void H();\n};\nenum class E\n{\n  ONE = 1,\n  TWO\n};\n",
  );
  assert.deepStrictEqual(
    scan.classes.map((c) => [c.name, c.kind, c.bases]),
    [
      ["A", "class", ["B", "C"]],
      ["N", "class", []],
      ["E", "enum", []],
    ],
  );
  const owners = Object.fromEntries(scan.members.map((m) => [m.name, m.owner]));
  assert.strictEqual(owners.F, "A");
  assert.strictEqual(owners.G, "N");
  assert.strictEqual(owners.H, "A");
  assert.strictEqual(owners.ONE, "E");
});

test("api: docs, briefs and declarations", () => {
  const lines = [
    "/**",
    " * @brief Sets the width.",
    " * Second line.",
    " * @SINCE_3_0.0",
    " * @param[in] w The width",
    " */",
    "void SetWidth(float w,",
    "              bool now = true);",
  ];
  const doc = dali.docAbove(lines, 6);
  assert.strictEqual(doc[0], "@brief Sets the width.");
  assert.strictEqual(dali.briefOf(doc), "Sets the width. Second line.");
  assert.strictEqual(
    dali.declarationAt(lines, 6),
    "void SetWidth(float w, bool now = true);",
  );
  assert.strictEqual(dali.declarationAt(["  ONE = 1,"], 0), "ONE = 1,");
});

test("api: members through base classes, deleted ones flagged, samples skip comments", async () => {
  const ws = apiWorkspace();
  const pos = await dali.api({ query: "View::SetPosition", workspace: ws });
  assert.strictEqual(pos.status, "success", JSON.stringify(pos));
  assert.deepStrictEqual(
    pos.result.matches.map((m) => [m.symbol, m.deleted]),
    [
      ["View::SetPosition", true],
      ["Actor::SetPosition", false],
    ],
  );
  assert.match(pos.warnings.join("\n"), /deleted/);
  // The comment over the group of deleted members, and no samples for them.
  assert.strictEqual(
    pos.result.matches[0].brief,
    "The layout owns geometry: use SetRequestedWidth.",
  );
  assert.deepStrictEqual(pos.result.samples, []);
  assert.strictEqual(
    pos.result.matches[1].include,
    "#include <dali/public-api/actors/actor.h>",
  );
  assert.strictEqual(
    pos.result.matches[1].brief,
    "Sets the position of the actor.",
  );

  const width = await dali.api({
    query: "Dali::Ui::View::SetRequestedWidth",
    workspace: ws,
  });
  assert.strictEqual(
    width.result.matches[0].brief,
    "Sets the requested width.",
  );
  assert.deepStrictEqual(
    width.result.samples.map((s) => [s.file, s.line]),
    [["dali-ui/samples/basic/basic-example.cpp", 5]],
  );
});

test("api: classes, namespaces and enumerators; a miss suggests names", async () => {
  const ws = apiWorkspace();
  const view = await dali.api({ query: "View", workspace: ws });
  assert.strictEqual(view.result.matches[0].kind, "class");
  assert.deepStrictEqual(view.result.matches[0].bases, ["CustomActor"]);
  assert.ok(view.result.members.includes("SetRequestedWidth"));
  assert.strictEqual(view.result.members_total, view.result.members.length);

  const white = await dali.api({ query: "Color::WHITE", workspace: ws });
  assert.strictEqual(white.result.matches[0].symbol, "Color::WHITE");
  const color = await dali.api({ query: "Color", workspace: ws });
  assert.strictEqual(color.result.matches[0].kind, "namespace");

  const mode = await dali.api({ query: "Mode::STANDALONE", workspace: ws });
  assert.strictEqual(
    mode.result.matches[0].brief,
    "Placed with SetRequestedX.",
  );

  const miss = await dali.api({ query: "View::SetSize", workspace: ws });
  assert.strictEqual(miss.status, "success");
  assert.strictEqual(miss.result.found, false);
  assert.match(miss.warnings[0], /not declared .*do not use it/);
  const sugg = await dali.api({ query: "Requested", workspace: ws });
  assert.ok(sugg.result.suggestions.includes("View::SetRequestedWidth"));
});

test("api: calls in inline bodies are not members; scopes nest in their class", async () => {
  const ws = apiWorkspace();
  const found = async (query) =>
    (await dali.api({ query, workspace: ws })).result.found;
  assert.strictEqual(await found("View::Count"), true);
  assert.strictEqual(await found("View::Empty"), true);
  assert.strictEqual(await found("View::Lookup"), false);
  assert.strictEqual(await found("View::Size"), false);
  assert.strictEqual(await found("View::Mode"), true);
  assert.strictEqual(await found("Actor::Mode"), false);

  // Deleted only further up the base chain: not a deleted API.
  const raise = await dali.api({ query: "CustomActor::Raise", workspace: ws });
  assert.deepStrictEqual(
    raise.result.matches.map((m) => [m.symbol, m.deleted]),
    [
      ["CustomActor::Raise", false],
      ["Actor::Raise", true],
    ],
  );
  assert.ok(!raise.warnings.some((w) => /deleted/.test(w)));
});

test("api: enumerators of an unnamed enum belong to the enclosing struct", async () => {
  const ws = apiWorkspace();
  const pos = async (query) =>
    (await dali.api({ query, workspace: ws })).result.matches.map((m) => [
      m.file,
      m.brief,
    ]);
  assert.deepStrictEqual(await pos("Actor::Property::POSITION"), [
    ["dali/public-api/actors/actor.h", "The actor's position."],
    [
      "dali-ui-foundation/public-api/views/view.h",
      "The view's own position index.",
    ],
  ]);
  assert.deepStrictEqual((await pos("View::Property::POSITION"))[0], [
    "dali-ui-foundation/public-api/views/view.h",
    "The view's own position index.",
  ]);
  const prop = await dali.api({ query: "Actor::Property", workspace: ws });
  assert.strictEqual(prop.result.matches.length, 1);
  assert.deepStrictEqual(prop.result.members, ["PARENT_ORIGIN", "POSITION"]);
});

test("api: unscoped enum values in the enclosing scope, aliases, array constants", async () => {
  const ws = apiWorkspace();
  const look = (query) => dali.api({ query, workspace: ws });
  const down = await look("Actor::DOWN");
  assert.strictEqual(down.result.matches[0].symbol, "Actor::DOWN");
  assert.strictEqual(down.result.matches[0].brief, "Pressed.");
  assert.strictEqual((await look("View::DOWN")).result.found, true);
  assert.strictEqual((await look("Actor::State::UP")).result.found, true);
  assert.strictEqual(
    (await look("PointState::STARTED")).result.matches[0].brief,
    "Touch started.",
  );
  const fin = (await look("PointState::Type::FINISHED")).result.matches[0];
  assert.strictEqual(fin.declaration, "FINISHED,");
  assert.strictEqual(fin.brief, "Touch stopped");
  assert.strictEqual((await look("Actor::SizeType")).result.found, true);
  assert.strictEqual((await look("Actor::Index")).result.found, true);
  assert.strictEqual((await look("Color::NAME")).result.found, true);
  // An enum class keeps its values to itself.
  assert.strictEqual((await look("View::STANDALONE")).result.found, false);

  const actor = await look("Actor");
  for (const name of [
    "DOWN",
    "SizeType",
    "Index",
    "SetPosition",
    "TouchedSignal",
  ]) {
    assert.ok(actor.result.members.includes(name), name);
  }
  // Template arguments and operators are not members.
  for (const name of ["void", "bool", "operator"]) {
    assert.ok(!actor.result.members.includes(name), name);
  }
});

test("api: refuses a non-C++ query and a workspace without DALi", async () => {
  const bad = await dali.api({ query: "View; rm -rf /", workspace: tmpDir() });
  assert.strictEqual(bad.errors[0].error_category, "invalid_parameters");
  const none = await dali.api({ query: "View", workspace: tmpDir() });
  assert.strictEqual(none.errors[0].error_category, "install_required");
  const { status, json } = cli([
    "api",
    "--query",
    "View",
    "--workspace",
    tmpDir(),
  ]);
  assert.notStrictEqual(status, 0);
  assert.strictEqual(json.errors[0].error_category, "install_required");
});

test("create refuses an unknown --template", async () => {
  const parent = tmpDir();
  const env = await dali.create({
    name: "Nope",
    parentPath: parent,
    template: "fancy",
  });
  assert.strictEqual(env.status, "failure");
  assert.match(
    env.errors[0].message,
    /--template must be one of: basic, counter/,
  );
  assert.ok(!fs.existsSync(path.join(parent, "Nope")));
});

test("ctest summaries: all passed (CMake 3 and 4), failures and no summary", () => {
  assert.deepStrictEqual(
    dali.parseCtestOutput("100% tests passed, 0 tests failed out of 2\n"),
    { total: 2, passed: 2, failed: 0, failed_tests: [] },
  );
  // CMake 4 leaves out the failed count when every test passed.
  assert.deepStrictEqual(
    dali.parseCtestOutput("100% tests passed out of 1\n"),
    { total: 1, passed: 1, failed: 0, failed_tests: [] },
  );
  const failed = dali.parseCtestOutput(
    [
      "1/1 Test #1: counter_model ....................***Failed    3.80 sec",
      "0% tests passed, 1 tests failed out of 1",
      "The following tests FAILED:",
      "\t  1 - counter_model (Failed)",
      "Errors while running CTest",
    ].join("\r\n"),
  );
  assert.deepStrictEqual(failed, {
    total: 1,
    passed: 0,
    failed: 1,
    failed_tests: [{ name: "counter_model", reason: "Failed" }],
  });
  assert.strictEqual(dali.parseCtestOutput("No tests were found!!!\n"), null);
});

test("ctest summaries: test output that looks like a summary is not read", () => {
  const out = dali.parseCtestOutput(
    [
      "1/2 Test #1: model with space ....***Failed    0.01 sec",
      "100% tests passed out of 1",
      "  7 - fixture (setup)",
      "/p/App/tests/a.cpp:40: CHECK failed: x == 2",
      "50% tests passed, 1 tests failed out of 2",
      "The following tests FAILED:",
      "\t  1 - model with space (Failed)",
    ].join("\n"),
  );
  assert.deepStrictEqual(out, {
    total: 2,
    passed: 1,
    failed: 1,
    failed_tests: [{ name: "model with space", reason: "Failed" }],
  });
});

test("failed checks: every CHECK line, not only the log tail", () => {
  const lines = Array.from(
    { length: 50 },
    (_, i) => `/p/tests/t.cpp:${i}: CHECK failed: v == ${i}`,
  );
  const text = ["Test project /p/build", ...lines, "0% tests passed"].join(
    "\r\n",
  );
  assert.deepStrictEqual(dali.failedChecks(text), lines);
});

test("stale CTestTestfile.cmake files are removed from the whole build tree", () => {
  const bld = fs.mkdtempSync(path.join(os.tmpdir(), "dali-ctest-"));
  fs.mkdirSync(path.join(bld, "tests"));
  fs.writeFileSync(path.join(bld, "CTestTestfile.cmake"), "");
  fs.writeFileSync(path.join(bld, "tests", "CTestTestfile.cmake"), "");
  fs.writeFileSync(path.join(bld, "keep.txt"), "");
  dali.removeCtestFiles(bld);
  assert.ok(!fs.existsSync(path.join(bld, "CTestTestfile.cmake")));
  assert.ok(!fs.existsSync(path.join(bld, "tests", "CTestTestfile.cmake")));
  assert.ok(fs.existsSync(path.join(bld, "keep.txt")));
  dali.removeCtestFiles(path.join(bld, "missing"));
  fs.rmSync(bld, { recursive: true, force: true });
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
  assert.strictEqual(launch.env.DALI_WINDOW_WIDTH, "1280");
  assert.strictEqual(launch.env.DALI_WINDOW_HEIGHT, "720");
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

test("VS Code files: Windows runs build/Debug/<app>.exe with the DLL folders on Path", () => {
  const files = dali.vscodeFileContents(
    "HelloDali",
    dali.workspacePaths("/ws"),
    {
      platform: "win32",
      arch: "x64",
    },
  );
  const launch = files["launch.json"].configurations[0];
  assert.strictEqual(
    launch.program,
    "${workspaceFolder}/build/Debug/HelloDali.exe",
  );
  const dirs = launch.env.Path.split(";");
  assert.strictEqual(dirs[0], path.join("/ws", "dali-env", "bin"));
  assert.strictEqual(dirs.at(-1), "${env:Path}");
  assert.ok(!("LD_LIBRARY_PATH" in launch.env));
  const task = files["tasks.json"].tasks[0];
  assert.strictEqual(
    task.command,
    dali.windowsBuildTask(
      "HelloDali",
      "cmake -S . -B build -G 'Visual Studio 17 2022' -A x64",
      "cmake --build build --config Debug",
    ),
  );
  // powershell.exe -Command drops double quotes from its command line.
  assert.ok(!task.command.includes('"'), task.command);
  assert.strictEqual(task.options.shell.executable, "powershell.exe");
  assert.deepStrictEqual(task.options.shell.args, ["-NoProfile", "-Command"]);
  assert.ok(!("Path" in task.options.env));
  assert.deepStrictEqual(task.problemMatcher, ["$msCompile"]);
});

test("VS Code files: the Windows build task reads the registry Path and checks /vmg", () => {
  const steps = dali
    .windowsBuildTask("HelloDali", "CONFIGURE", "BUILD")
    .split("; ");
  // A VS Code started before setup installed CMake (per user, through
  // winget) finds it, as the runner does with refreshWindowsPath.
  assert.strictEqual(
    steps[0],
    "$env:Path = $env:Path + ';' + [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')",
  );
  // PowerShell 5 has no "&&": every native step checks its exit code.
  assert.strictEqual(steps[1], "CONFIGURE");
  assert.strictEqual(steps[2], "if ($LASTEXITCODE) { exit $LASTEXITCODE }");
  const check = steps.slice(3, -2).join("; ");
  assert.match(
    check,
    /^if \(-not \(Get-ChildItem build -Recurse -Filter 'HelloDali\.vcxproj' \| Select-String -CaseSensitive -Quiet -Pattern '/,
  );
  assert.ok(check.endsWith("); exit 1 }"));
  // The message is the one build/run/debug give.
  assert.ok(
    check.includes(
      "[Console]::Error.WriteLine('HelloDali is not compiled with /vmg, which DALi is built with: member function callbacks would crash. Add target_compile_options(HelloDali PRIVATE /vmg /utf-8) after add_executable() in CMakeLists.txt.')",
    ),
  );
  assert.deepStrictEqual(steps.slice(-2), ["BUILD", "exit $LASTEXITCODE"]);
  // The pattern is the one windowsAppProblem uses, so both accept the same
  // options.
  const pattern = check.match(/-Pattern '([^']*)'/)[1];
  const re = new RegExp(pattern);
  for (const ok of [
    "/vmg",
    "%(AdditionalOptions) /utf-8 /vmg",
    "<A>-vmg</A>",
  ]) {
    assert.ok(re.test(ok), ok);
  }
  for (const bad of ["/VMG", "/vmgx", "/utf-8"]) {
    assert.ok(!re.test(bad), bad);
  }
  // Single quotes in the target name cannot end the PowerShell string.
  assert.ok(
    dali.windowsBuildTask("it's", "C", "B").includes("'it''s.vcxproj'"),
  );
  const mac = dali.vscodeFileContents(
    "HelloDali",
    dali.workspacePaths("/ws"),
    ARM_MAC,
  );
  assert.ok(!mac["tasks.json"].tasks[0].command.includes("Select-String"));
});

test("VS Code files: paths under home become ${userHome}", () => {
  const home = path.join(path.sep, "home", "dev");
  const other = path.join(path.sep, "opt", "dali");
  const out = dali.portableEnv(
    {
      A: [path.join(home, "ws", "lib"), other].join(path.delimiter),
      B: home,
      C: home + "2",
    },
    home,
  );
  assert.strictEqual(
    out.A,
    ["${userHome}" + path.sep + path.join("ws", "lib"), other].join(
      path.delimiter,
    ),
  );
  assert.strictEqual(out.B, "${userHome}");
  assert.strictEqual(out.C, home + "2", "a sibling of home is not under home");
  const files = dali.vscodeFileContents(
    "App",
    dali.workspacePaths(path.join(os.homedir(), "ws")),
    ARM_MAC,
  );
  const env = files["launch.json"].configurations[0].env;
  assert.ok(env.DYLD_LIBRARY_PATH.startsWith("${userHome}"));
  assert.ok(!JSON.stringify(files).includes(os.homedir()));
});

test("CodeLLDB: macOS gets a pinned VSIX with its SHA-256, Linux the marketplace", () => {
  const arm = dali.codelldbInfo(ARM_MAC);
  assert.strictEqual(arm.vsix, "codelldb-darwin-arm64.vsix");
  assert.ok(
    /\/download\/v\d+\.\d+\.\d+\/codelldb-darwin-arm64\.vsix$/.test(
      arm.vsix_url,
    ),
  );
  assert.ok(/^[0-9a-f]{64}$/.test(arm.vsix_sha256));
  const x64 = dali.codelldbInfo({ platform: "darwin", arch: "x64" });
  assert.ok(/^[0-9a-f]{64}$/.test(x64.vsix_sha256));
  assert.notStrictEqual(arm.vsix_sha256, x64.vsix_sha256);
  const linux = dali.codelldbInfo({ platform: "linux", arch: "x64" });
  assert.deepStrictEqual(
    [linux.vsix, linux.vsix_url, linux.vsix_sha256],
    [null, null, null],
  );
});

test("debug timeout stops lldb and every process below it", async () => {
  // A Node stand-in for lldb whose child plays the app: both must be gone after
  // the timeout (taskkill /T on Windows, the process tree elsewhere).
  const dir = tmpDir();
  const script = path.join(dir, "fake-lldb.js");
  fs.writeFileSync(
    script,
    'const c = require("child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 30000)"], { stdio: "ignore" });\n' +
      'console.log("child=" + c.pid);\nsetTimeout(() => {}, 30000);\n',
  );
  const log = path.join(tmpDir(), "debug.log");
  const res = await dali.runLldb([script], {
    cwd: dir,
    log,
    prefix: [],
    timeoutMs: 1000,
    lldb: process.execPath,
  });
  assert.strictEqual(res.timedOut, true);
  const pid = Number(fs.readFileSync(log, "utf8").match(/child=(\d+)/)[1]);
  assert.ok(await stopped(pid), `process ${pid} is still running`);
});

test("debug finds lldb in the LLVM folder on Windows when it is not on PATH", () => {
  const win = { platform: "win32", arch: "x64" };
  const programFiles = tmpDir();
  const exe = path.join(programFiles, "LLVM", "bin", "lldb.exe");
  const savedPath = process.env.PATH;
  process.env.PATH = "";
  try {
    assert.strictEqual(dali.findLldb(win, programFiles), null);
    fs.mkdirSync(path.dirname(exe), { recursive: true });
    fs.writeFileSync(exe, "");
    assert.strictEqual(dali.findLldb(win, programFiles), exe);
    assert.strictEqual(
      dali.findLldb({ platform: "darwin", arch: "arm64" }),
      "lldb",
    );
  } finally {
    process.env.PATH = savedPath;
  }
});

test("setup clones the pinned commits by default and the branch tips with --latest", () => {
  if (process.platform === "win32") return;
  // A stand-in for git that records its arguments and creates the clone folder.
  const bin = tmpDir();
  const record = path.join(tmpDir(), "git-args");
  fs.writeFileSync(
    path.join(bin, "git"),
    `#!/bin/sh\necho "$*" >> "${record}"\nfor a; do last="$a"; done\ncase "$1" in init|clone) mkdir -p "$last";; esac\n`,
    { mode: 0o755 },
  );
  const savedPath = process.env.PATH;
  process.env.PATH = bin + path.delimiter + savedPath;
  const clone = (latest) => {
    fs.rmSync(record, { force: true });
    const paths = dali.workspacePaths(tmpDir());
    assert.strictEqual(dali.cloneRepos(paths, ["dali-ui"], latest), null);
    return fs.readFileSync(record, "utf8").trim().split("\n");
  };
  let pinned, latest;
  try {
    pinned = clone(false);
    latest = clone(true);
  } finally {
    process.env.PATH = savedPath;
  }
  const pin = dali.DALI_PINS["dali-ui"];
  assert.strictEqual(pin.branch, "devel");
  assert.ok(
    pinned.some((l) => l.endsWith(`fetch --depth 1 origin ${pin.commit}`)),
  );
  assert.ok(
    pinned.some((l) => l.endsWith(`checkout -q -B devel ${pin.commit}`)),
  );
  assert.ok(!pinned.some((l) => l.startsWith("clone")));
  assert.strictEqual(latest.length, 1);
  assert.match(
    latest[0],
    /^clone --depth 1 https:\/\/github\.com\/dalihub\/dali-ui\.git /,
  );
});

test("dali-env is ready by the pkg-config file, on Windows by the CMake config", () => {
  const env = path.join("ws", "dali-env");
  assert.strictEqual(
    dali.daliEnvMarker(env, "darwin"),
    path.join(env, "lib", "pkgconfig", "dali3-ui-foundation.pc"),
  );
  assert.strictEqual(
    dali.daliEnvMarker(env, "linux"),
    dali.daliEnvMarker(env, "darwin"),
  );
  assert.strictEqual(
    dali.daliEnvMarker(env, "win32"),
    path.join(
      env,
      "share",
      "dali3-ui-foundation",
      "dali3-ui-foundation-config.cmake",
    ),
  );
});

test("app build: Visual Studio generator and CMake packages on Windows, Ninja and pkg-config elsewhere", () => {
  const win = { platform: "win32", arch: "x64" };
  const mac = { platform: "darwin", arch: "arm64" };
  assert.deepStrictEqual(dali.appConfigureArgs(win), [
    "-G",
    "Visual Studio 17 2022",
    "-A",
    "x64",
  ]);
  assert.deepStrictEqual(dali.appConfigureArgs(mac).slice(0, 2), [
    "-G",
    "Ninja",
  ]);
  assert.deepStrictEqual(dali.appBuildArgs("b", win), [
    "--build",
    "b",
    "--config",
    "Debug",
  ]);
  assert.deepStrictEqual(dali.appBuildArgs("b", mac), ["--build", "b"]);
  assert.strictEqual(
    dali.binaryPath("app", "Hello", win),
    path.join("app", "build", "Debug", "Hello.exe"),
  );
  assert.strictEqual(
    dali.binaryPath("app", "Hello", mac),
    path.join("app", "build", "Hello"),
  );
  const cm = dali.cmakeListsTemplate("Hello");
  assert.match(
    cm,
    /if\(WIN32\)[\s\S]*find_path\(DALI_INCLUDE_DIR[\s\S]*else\(\)[\s\S]*pkg_check_modules/,
  );
  assert.match(
    cm,
    /foreach\(lib dali3-ui-foundation dali3-adaptor dali3-core\)/,
  );
  // The app must match the member function pointer model DALi is built with.
  assert.match(cm, /target_compile_options\(Hello PRIVATE \/vmg \/utf-8\)/);
});

test("Windows apps without /vmg in the generated vcxproj are refused before building", () => {
  const vcxproj = (options, sub = "") => {
    const bld = tmpDir();
    fs.mkdirSync(path.join(bld, sub), { recursive: true });
    fs.writeFileSync(
      path.join(bld, sub, "Hello.vcxproj"),
      [
        "<ProjectName>demo-vmg</ProjectName>",
        `<ItemDefinitionGroup Condition="'$(Configuration)|$(Platform)'=='Debug|x64'">`,
        `<ClCompile><AdditionalOptions>%(AdditionalOptions) ${options}</AdditionalOptions></ClCompile>`,
        "</ItemDefinitionGroup>",
        `<ItemDefinitionGroup Condition="'$(Configuration)|$(Platform)'=='Release|x64'">`,
        "<ClCompile><AdditionalOptions>%(AdditionalOptions) /vmg</AdditionalOptions></ClCompile>",
        "</ItemDefinitionGroup>",
      ].join("\n"),
    );
    return bld;
  };
  assert.strictEqual(
    dali.windowsAppProblem(vcxproj("/utf-8 /vmg"), "Hello"),
    undefined,
  );
  // A target added with add_subdirectory(), and MSVC's dash form.
  assert.strictEqual(
    dali.windowsAppProblem(vcxproj("-vmg", "app"), "Hello"),
    undefined,
  );
  // A name that merely contains "-vmg" does not count.
  assert.match(
    dali.windowsAppProblem(vcxproj("/utf-8"), "Hello"),
    /Hello is not compiled with \/vmg[\s\S]*target_compile_options\(Hello PRIVATE \/vmg/,
  );
  // Only Debug is built: /vmg in Release alone does not count, and MSVC
  // options are case-sensitive.
  assert.match(dali.windowsAppProblem(vcxproj("/utf-8"), "Hello"), /\/vmg/);
  assert.match(dali.windowsAppProblem(vcxproj("/VMG"), "Hello"), /\/vmg/);
  // No vcxproj (another generator): nothing to check.
  assert.strictEqual(dali.windowsAppProblem(tmpDir(), "Hello"), undefined);
});

test("winget: exit codes for installed, already installed and reboot required", () => {
  assert.strictEqual(dali.wingetResult(0), "installed");
  assert.strictEqual(dali.wingetResult(0x8a15002b), "already");
  // The same codes as a signed 32-bit status.
  assert.strictEqual(dali.wingetResult(0x8a15002b | 0), "already");
  assert.strictEqual(dali.wingetResult(0x8a150061 | 0), "already");
  assert.strictEqual(dali.wingetResult(3010), "reboot");
  assert.strictEqual(dali.wingetResult(0x8a150109 | 0), "reboot");
  assert.strictEqual(dali.wingetResult(1), "failed");
  assert.strictEqual(dali.wingetResult(-1), "failed");
});

test("Windows PATH refresh keeps session-only entries and drops duplicates", () => {
  assert.strictEqual(
    dali.mergePath(
      "C:\\Code\\bin;C:\\Windows;",
      "C:\\windows\\;C:\\Program Files\\CMake\\bin",
    ),
    "C:\\Code\\bin;C:\\Windows;C:\\Program Files\\CMake\\bin",
  );
});

test("Windows tool install: winget runs for each missing tool, then PATH is re-read", () => {
  if (process.platform === "win32") return;
  // Stand-ins: winget records its arguments, powershell prints a PATH that
  // still has no Visual Studio, so the install must end as "still not found".
  const bin = tmpDir();
  const record = path.join(tmpDir(), "winget-args");
  fs.writeFileSync(
    path.join(bin, "winget"),
    `#!/bin/sh\necho "$*" >> "${record}"\nexit ${"$"}{WINGET_EXIT:-0}\n`,
    { mode: 0o755 },
  );
  fs.writeFileSync(path.join(bin, "ps"), `#!/bin/sh\necho "$PATH"\n`, {
    mode: 0o755,
  });
  const paths = dali.workspacePaths(tmpDir());
  const env = new (require("../envelope/envelope").Envelope)("t");
  const saved = { PATH: process.env.PATH, Path: process.env.Path };
  process.env.PATH = bin + path.delimiter + saved.PATH;
  const restore = () => {
    process.env.PATH = saved.PATH;
    if (saved.Path === undefined) delete process.env.Path;
    else process.env.Path = saved.Path;
  };
  let ok, failed;
  try {
    ok = dali.installWindowsTools(env, paths, path.join(bin, "ps"));
    process.env.WINGET_EXIT = "1";
    failed = dali.installWindowsTools(env, paths, path.join(bin, "ps"));
  } finally {
    delete process.env.WINGET_EXIT;
    restore();
  }
  const calls = fs.readFileSync(record, "utf8").trim().split("\n");
  assert.ok(
    calls.some((c) => c.includes("Microsoft.VisualStudio.2022.BuildTools")),
  );
  assert.match(ok.errors[0].message, /still not found: .*visual-studio-cpp/);
  assert.match(ok.errors[0].message, /Visual Studio Installer/);
  assert.match(failed.errors[0].message, /winget install/);
});

test("Windows app env: DALi folders go into the existing Path key, not a second PATH", () => {
  const saved = { PATH: process.env.PATH, Path: process.env.Path };
  delete process.env.PATH;
  process.env.Path = "C:\\Windows";
  let vars;
  try {
    vars = dali.daliEnvVars(dali.workspacePaths(tmpDir()), {
      platform: "win32",
    });
  } finally {
    process.env.PATH = saved.PATH;
    if (saved.Path === undefined) delete process.env.Path;
    else process.env.Path = saved.Path;
  }
  assert.deepStrictEqual(
    Object.keys(vars).filter((k) => k.toUpperCase() === "PATH"),
    ["Path"],
  );
  assert.ok(vars.Path.endsWith("C:\\Windows"));
});

test("a build folder from another CMake generator or platform is detected by its cache", () => {
  const bld = tmpDir();
  const vs = ["-G", "Visual Studio 17 2022", "-A", "x64"];
  assert.strictEqual(dali.staleCache(bld, vs), false);
  const cache = (gen, platform) =>
    fs.writeFileSync(
      path.join(bld, "CMakeCache.txt"),
      `CMAKE_GENERATOR:INTERNAL=${gen}\nCMAKE_GENERATOR_PLATFORM:INTERNAL=${platform}\n`,
    );
  cache("Ninja", "");
  assert.strictEqual(dali.staleCache(bld, vs), true);
  assert.strictEqual(dali.staleCache(bld, ["-G", "Ninja"]), false);
  cache("Visual Studio 17 2022", "Win32");
  assert.strictEqual(dali.staleCache(bld, vs), true);
  cache("Visual Studio 17 2022", "x64");
  assert.strictEqual(dali.staleCache(bld, vs), false);
});

test("Windows tools: winget installs them silently, Visual Studio with the C++ workload", () => {
  assert.deepStrictEqual(Object.keys(dali.WINGET_PACKAGES), [
    "git",
    "cmake",
    "ninja",
    "visual-studio-cpp",
  ]);
  for (const tool of Object.keys(dali.WINGET_PACKAGES)) {
    const args = dali.wingetInstallArgs(tool);
    assert.strictEqual(args[0], "install");
    assert.ok(args.includes(dali.WINGET_PACKAGES[tool].id));
    for (const flag of [
      "--exact",
      "--accept-package-agreements",
      "--accept-source-agreements",
      "--disable-interactivity",
    ]) {
      assert.ok(args.includes(flag), `${tool} ${flag}`);
    }
  }
  assert.ok(dali.wingetInstallArgs("git").includes("--silent"));
  const vs = dali.wingetInstallArgs("visual-studio-cpp");
  const override = vs[vs.indexOf("--override") + 1];
  assert.match(override, /--add Microsoft\.VisualStudio\.Workload\.VCTools/);
  assert.match(override, /--wait/);
  assert.match(override, /--quiet/);
});

test("--latest failure hint keeps the workspace and names the DALi folders", () => {
  const paths = dali.workspacePaths(tmpDir());
  const hint = dali.latestHint(paths);
  for (const r of ["dali-core", "dali-adaptor", "dali-ui"]) {
    assert.ok(hint.includes(path.join(paths.workspace, r)), r);
  }
  assert.match(hint, /setup --skip-deps without --latest/);
  assert.doesNotMatch(hint, /new --workspace/);
});

test("a failed pinned clone leaves no folder behind for the next setup", () => {
  if (process.platform === "win32") return;
  // git init creates the folder, then fetch fails as it would offline.
  const bin = tmpDir();
  fs.writeFileSync(
    path.join(bin, "git"),
    `#!/bin/sh\nfor a; do last="$a"; done\ncase "$*" in init*) mkdir -p "$last";; *fetch*) exit 128;; esac\n`,
    { mode: 0o755 },
  );
  const paths = dali.workspacePaths(tmpDir());
  const savedPath = process.env.PATH;
  process.env.PATH = bin + path.delimiter + savedPath;
  let fail;
  try {
    fail = dali.cloneRepos(paths, ["dali-ui"], false);
  } finally {
    process.env.PATH = savedPath;
  }
  assert.strictEqual(fail.name, "clone-dali-ui");
  assert.strictEqual(fail.res.status, 128);
  assert.ok(!fs.existsSync(path.join(paths.workspace, "dali-ui")));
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

test("vscode warns when build/ was configured with another generator", async () => {
  const parent = tmpDir();
  await dali.create({ name: "StaleApp", parentPath: parent });
  const dir = path.join(parent, "StaleApp");
  const quiet = await dali.vscode({ project: dir });
  assert.ok(!quiet.warnings.some((w) => w.includes("CMake generator")));
  // An older plugin configured build/ with a generator the task does not use.
  fs.mkdirSync(path.join(dir, "build"));
  fs.writeFileSync(
    path.join(dir, "build", "CMakeCache.txt"),
    "CMAKE_GENERATOR:INTERNAL=Unix Makefiles\n",
  );
  const stale = await dali.vscode({ project: dir });
  assert.strictEqual(stale.status, "success");
  const warning = stale.warnings.find((w) => w.includes("CMake generator"));
  assert.match(warning, /"DALi: Build" task would fail/);
  assert.match(warning, /build\/CMakeCache\.txt/);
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

test("check reports branch, tag and commit of each cloned repository", () => {
  const ws = tmpDir();
  const git = (dir, ...args) => {
    const r = spawnSync("git", ["-C", dir, ...args], { encoding: "utf8" });
    assert.strictEqual(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  for (const name of ["dali-core", "dali-ui"]) {
    const dir = path.join(ws, name);
    fs.mkdirSync(dir);
    git(dir, "init", "-q", "-b", "master");
    git(
      dir,
      "remote",
      "add",
      "origin",
      `https://github.com/dalihub/${name}.git`,
    );
    git(
      dir,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "commit",
      "-q",
      "--allow-empty",
      "-m",
      "first",
    );
  }
  const ui = path.join(ws, "dali-ui");
  git(ui, "tag", "v3.0.4");
  git(ui, "checkout", "-q", "--detach");
  const { status, json } = cli(["check", "--workspace", ws]);
  assert.strictEqual(status, 0);
  const revs = json.result.revisions;
  const core = revs["dali-core"];
  assert.strictEqual(core.url, "https://github.com/dalihub/dali-core.git");
  assert.strictEqual(core.branch, "master");
  assert.strictEqual(
    core.commit,
    git(path.join(ws, "dali-core"), "rev-parse", "HEAD"),
  );
  assert.strictEqual(core.subject, "first");
  assert.strictEqual(revs["dali-ui"].branch, null);
  assert.strictEqual(revs["dali-ui"].tag, "v3.0.4");
  assert.strictEqual(revs["dali-adaptor"], null);
  assert.match(
    json.result.message,
    /dali-core master@[0-9a-f]{7}, dali-ui v3\.0\.4@[0-9a-f]{7}/,
  );
  // Neither clone is at its pinned commit: both are reported, dali-adaptor
  // (not cloned) is not.
  assert.deepStrictEqual(
    json.result.pin_drift.map((d) => d.repo),
    ["dali-core", "dali-ui"],
  );
  assert.strictEqual(json.result.pin_drift[0].commit, core.commit);
  assert.strictEqual(
    json.result.pin_drift[0].pinned,
    dali.DALI_PINS["dali-core"].commit,
  );
  assert.strictEqual(json.warnings.length, 1);
  assert.match(json.warnings[0], /^dali-core is at [0-9a-f]{7} \(pinned /);
  assert.match(json.warnings[0], /re-run setup --skip-deps/);
});

test("pinDrift: a clone at its pinned commit is not reported", () => {
  const pin = dali.DALI_PINS["dali-core"];
  const revs = {
    "dali-core": { branch: pin.branch, commit: pin.commit },
    "dali-adaptor": null,
    "dali-ui": { branch: "devel", commit: "f".repeat(40) },
  };
  const drift = dali.pinDrift(revs);
  assert.deepStrictEqual(drift, [
    {
      repo: "dali-ui",
      commit: "f".repeat(40),
      pinned: dali.DALI_PINS["dali-ui"].commit,
    },
  ]);
  const paths = dali.workspacePaths(tmpDir());
  const warning = dali.pinDriftWarning(paths, drift);
  assert.ok(warning.startsWith("dali-ui is at fffffff (pinned "));
  assert.ok(warning.includes(path.join(paths.workspace, "dali-ui")));
  assert.ok(!warning.includes("dali-core"));
  assert.deepStrictEqual(
    dali.pinDrift({ "dali-core": null, "dali-adaptor": null, "dali-ui": null }),
    [],
  );
});

test("CLI: check of an empty workspace reports no pin drift", () => {
  const { status, json } = cli(["check", "--workspace", tmpDir()]);
  assert.strictEqual(status, 0);
  assert.deepStrictEqual(json.result.pin_drift, []);
  assert.deepStrictEqual(json.warnings, []);
});

test("test action: stale tests removed before the build, then passed, failed and no tests", async () => {
  if (process.platform === "win32") return;
  // Stand-ins: cmake writes CTestTestfile.cmake only when CMakeLists.txt has
  // enable_testing(); ctest prints the output named in CTEST_OUT.
  const bin = tmpDir();
  fs.writeFileSync(
    path.join(bin, "cmake"),
    [
      "#!/bin/sh",
      'if [ "$1" = "-S" ]; then',
      '  mkdir -p "$4"',
      '  if grep -q enable_testing "$2/CMakeLists.txt"; then : > "$4/CTestTestfile.cmake"; fi',
      "fi",
      "exit 0",
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  fs.writeFileSync(
    path.join(bin, "ctest"),
    [
      "#!/bin/sh",
      'if [ ! -f CTestTestfile.cmake ]; then echo "No tests were found!!!"; exit 0; fi',
      'printf "%b" "$CTEST_OUT"',
      'exit "${CTEST_EXIT:-0}"',
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  const ws = tmpDir();
  const paths = dali.workspacePaths(ws);
  const marker = dali.daliEnvMarker(paths.daliEnv);
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, "");
  const project = path.join(tmpDir(), "App");
  fs.mkdirSync(path.join(project, "build"), { recursive: true });
  const cmakeLists = path.join(project, "CMakeLists.txt");
  const savedPath = process.env.PATH;
  process.env.PATH = bin + path.delimiter + savedPath;
  const run = () => dali.test({ project, workspace: ws });
  let passed, failed, removed;
  try {
    fs.writeFileSync(
      cmakeLists,
      "add_executable(App main.cpp)\nenable_testing()\n",
    );
    process.env.CTEST_OUT = "100% tests passed, 0 tests failed out of 1\n";
    passed = await run();
    process.env.CTEST_OUT = [
      "/p/App/tests/t.cpp:3: CHECK failed: a",
      "/p/App/tests/t.cpp:4: CHECK failed: b",
      "0% tests passed, 1 tests failed out of 1",
      "The following tests FAILED:",
      "\t  1 - counter_model (Failed)",
      "",
    ].join("\n");
    process.env.CTEST_EXIT = "8";
    failed = await run();
    // enable_testing() taken out: the CTestTestfile.cmake of the last run
    // must not make ctest run the old test.
    fs.writeFileSync(cmakeLists, "add_executable(App main.cpp)\n");
    removed = await run();
  } finally {
    process.env.PATH = savedPath;
    delete process.env.CTEST_OUT;
    delete process.env.CTEST_EXIT;
  }
  assert.strictEqual(passed.status, "success", JSON.stringify(passed));
  assert.strictEqual(passed.result.total, 1);
  assert.strictEqual(passed.result.status, "passed");
  assert.strictEqual(failed.errors[0].error_category, "test_failed");
  assert.match(
    failed.errors[0].message,
    /1 of 1 test\(s\) failed: counter_model/,
  );
  assert.deepStrictEqual(failed.errors[0].details, [
    "/p/App/tests/t.cpp:3: CHECK failed: a",
    "/p/App/tests/t.cpp:4: CHECK failed: b",
  ]);
  assert.strictEqual(removed.errors[0].error_category, "invalid_parameters");
  assert.match(removed.errors[0].message, /defines no tests/);
});

test("setup prechecks git/cmake on macOS, and on Linux only with --skip-deps", () => {
  const none = () => false;
  const all = () => true;
  assert.strictEqual(dali.setupToolsMissing("darwin", false, none), true);
  assert.strictEqual(dali.setupToolsMissing("darwin", false, all), false);
  assert.strictEqual(dali.setupToolsMissing("linux", false, none), false);
  assert.strictEqual(dali.setupToolsMissing("linux", true, none), true);
  assert.strictEqual(dali.setupToolsMissing("linux", true, all), false);
  assert.strictEqual(dali.setupToolsMissing("win32", true, none), false);
});

test("Ubuntu setup: curl conflict, no sudo, apt install, apt and update failures", () => {
  if (process.platform === "win32") return;
  // Stand-ins: dpkg-query reports FAKE_INSTALLED, `sudo -n true` exits
  // FAKE_SUDO, apt-get records its arguments, git fails so setup stops
  // right after the apt step.
  const bin = tmpDir();
  const script = (name, lines) =>
    fs.writeFileSync(
      path.join(bin, name),
      ["#!/bin/sh", ...lines, ""].join("\n"),
      {
        mode: 0o755,
      },
    );
  script("dpkg-query", [
    'for p in $FAKE_INSTALLED; do [ "$p" = "$3" ] && { printf "install ok installed"; exit 0; }; done',
    "exit 1",
  ]);
  script("sudo", [
    'if [ "$1" = "-n" ] && [ "$2" = "true" ]; then exit "${FAKE_SUDO:-1}"; fi',
    "shift",
    'exec "$@"',
  ]);
  script("apt-get", [
    'echo "$*" >> "$APT_ARGS"',
    'case "$*" in *" update") exit "${FAKE_APT_UPDATE:-0}" ;; esac',
    'exit "${FAKE_APT:-0}"',
  ]);
  script("git", ["exit 1"]);
  const ws = tmpDir();
  const paths = dali.workspacePaths(ws);
  const aptArgs = path.join(ws, "apt-args");
  const host = { platform: "linux", arch: "x64" };
  const allButLldb = dali.APT_PACKAGES.filter((p) => p !== "lldb").join(" ");
  const asRoot = process.getuid?.() === 0;
  const saved = { ...process.env };
  const setup = (vars) => {
    Object.assign(process.env, vars);
    fs.rmSync(aptArgs, { force: true });
    const env = new (require("../envelope/envelope").Envelope)("t");
    return dali.setupLinux(env, paths, host, { skipDeps: false });
  };
  let conflict, noSudo, installed, aptFailed, installArgs;
  let updateFailedOnly, bothFailed;
  try {
    process.env.PATH = bin + path.delimiter + saved.PATH;
    process.env.APT_ARGS = aptArgs;
    conflict = setup({ FAKE_INSTALLED: "libcurl4-gnutls-dev", FAKE_SUDO: "0" });
    assert.ok(!fs.existsSync(aptArgs), "apt-get ran despite the conflict");
    if (!asRoot) noSudo = setup({ FAKE_INSTALLED: allButLldb, FAKE_SUDO: "1" });
    installed = setup({
      FAKE_INSTALLED: allButLldb,
      FAKE_SUDO: "0",
      FAKE_APT: "0",
    });
    installArgs = fs.readFileSync(aptArgs, "utf8").trim().split("\n");
    aptFailed = setup({
      FAKE_INSTALLED: allButLldb,
      FAKE_SUDO: "0",
      FAKE_APT: "100",
    });
    updateFailedOnly = setup({
      FAKE_INSTALLED: allButLldb,
      FAKE_SUDO: "0",
      FAKE_APT: "0",
      FAKE_APT_UPDATE: "100",
    });
    bothFailed = setup({
      FAKE_INSTALLED: allButLldb,
      FAKE_SUDO: "0",
      FAKE_APT: "100",
      FAKE_APT_UPDATE: "100",
    });
  } finally {
    for (const k of [
      "PATH",
      "APT_ARGS",
      "FAKE_INSTALLED",
      "FAKE_SUDO",
      "FAKE_APT",
      "FAKE_APT_UPDATE",
    ]) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  }
  assert.strictEqual(conflict.status, "needs_action");
  assert.deepStrictEqual(conflict.errors[0].details, ["libcurl4-gnutls-dev"]);
  assert.strictEqual(
    conflict.errors[0].suggested_fix.command,
    "sudo apt-get remove -y libcurl4-gnutls-dev",
  );
  if (noSudo) {
    assert.strictEqual(noSudo.status, "needs_action");
    assert.deepStrictEqual(noSudo.errors[0].details, ["lldb"]);
    assert.strictEqual(
      noSudo.errors[0].suggested_fix.command,
      "sudo apt-get install -y --no-remove lldb",
    );
  }
  assert.strictEqual(installArgs.length, 2);
  assert.strictEqual(installArgs[0], "-o DPkg::Lock::Timeout=300 update");
  assert.strictEqual(
    installArgs[1],
    "-o DPkg::Lock::Timeout=300 -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold install -y --no-remove lldb",
  );
  // apt succeeded, so setup went on to clone and failed there.
  assert.match(installed.errors[0].message, /clone/);
  assert.strictEqual(aptFailed.errors[0].error_category, "execution_error");
  assert.match(
    aptFailed.errors[0].message,
    /Step 'apt-get install' failed \(exit 100\)/,
  );
  assert.match(JSON.stringify(aptFailed), /dpkg lock/);
  assert.doesNotMatch(JSON.stringify(aptFailed), /update failed/);
  // A failed update alone does not stop the install; setup goes on to clone.
  assert.match(updateFailedOnly.errors[0].message, /clone/);
  assert.match(bothFailed.errors[0].message, /'apt-get install' failed/);
  assert.match(
    JSON.stringify(bothFailed),
    /apt-get update failed too \(exit 100\)/,
  );
});

(async () => {
  for (const t of pending) await t();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})();
