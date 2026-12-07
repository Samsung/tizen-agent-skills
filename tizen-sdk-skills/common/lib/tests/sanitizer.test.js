#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Unit tests for the ASan / LSan sanitizer engine (common/lib/core/sanitizer.js).
 * Pure-logic coverage only — no SDK, sdb or device required.
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

const {
  SANITIZER_FLAGS,
  normalizeSanitizerType,
  launchOptionsFor,
  readNativeYamlInfo,
  updateYamlFlagsLines,
  checkPreConditions,
  parseStackTraceLine,
  parseSanitizerReport,
  summarizeReport,
  findNativeYaml,
  updateSanitizerFlags,
  snapshotYaml,
  restoreYamlSnapshot,
  yamlMarkerPath,
  sanitizerStateDir,
  saveYamlMarker,
  loadYamlMarker,
  deleteYamlMarker,
  recoverFromStaleSession,
  sessionPath,
} = require("../core/sanitizer");

let failures = 0;
let checks = 0;

function check(name, ok) {
  checks++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${name}`);
  }
}

// ─── sanitizer type normalization ────────────────────────────────────────────

check("asan → asan", normalizeSanitizerType("asan") === "asan");
check("address → asan", normalizeSanitizerType("address") === "asan");
check("ASAN → asan", normalizeSanitizerType("ASAN") === "asan");
check("lsan → lsan", normalizeSanitizerType("lsan") === "lsan");
check("leak → lsan", normalizeSanitizerType("leak") === "lsan");
check("unknown → null", normalizeSanitizerType("msan") === null);
check("empty → null", normalizeSanitizerType("") === null);

// ─── flag tables ─────────────────────────────────────────────────────────────

assert.deepStrictEqual(SANITIZER_FLAGS.gcc.asan, [
  "-fsanitize=address",
  "-fno-omit-frame-pointer",
  "-static-libasan",
]);
assert.deepStrictEqual(SANITIZER_FLAGS.gcc.lsan, [
  "-fsanitize=leak",
  "-static-liblsan",
]);
assert.deepStrictEqual(SANITIZER_FLAGS.llvm.asan, ["-fsanitize=address"]);
assert.deepStrictEqual(SANITIZER_FLAGS.llvm.lsan, ["-fsanitize=leak"]);

// ─── launch options ──────────────────────────────────────────────────────────

{
  const o = launchOptionsFor("asan", "gcc", "/opt/usr/apps/res");
  check(
    "gcc asan: halt_on_error=false",
    o.includes("halt_on_error=false:start_deactivated=true"),
  );
  check("gcc asan: quarantine_size_mb=1", o.includes("quarantine_size_mb=1"));
  check("gcc asan: detect_leaks=0", o.includes("detect_leaks=0"));
  check(
    "gcc asan: log_path at toolpath/sanitizer-logs/asan.log",
    o.includes("log_path=/opt/usr/apps/res/sanitizer-logs/asan.log"),
  );
  check(
    "gcc lsan: LSAN_OPTIONS with log_path",
    launchOptionsFor("lsan", "gcc", "/t").startsWith(
      "LSAN_OPTIONS=detect_leaks=1:log_path=",
    ),
  );
  check(
    "llvm asan: runtime defaults (null)",
    launchOptionsFor("asan", "llvm", "/t") === null,
  );
  check(
    "llvm lsan: LSAN_OPTIONS=detect_leaks=1",
    launchOptionsFor("lsan", "llvm", "/t") === "LSAN_OPTIONS=detect_leaks=1",
  );
}

// ─── YAML handling (temp project fixture) ────────────────────────────────────

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sanitizer-test-"));
const YAML = `
project_type: app
platform_version: 10.0
build_type: Debug
compiler: gcc
cflags:
  - -O1
ldflags:
  - -lm
`;
const yamlPath = path.join(tmp, "tizen_native_project.yaml");
fs.writeFileSync(yamlPath, YAML);
check("findNativeYaml finds the yaml", findNativeYaml(tmp) === yamlPath);

{
  const info = readNativeYamlInfo(yamlPath);
  check("yaml buildType Debug", info.buildType === "Debug");
  check("yaml compiler gcc", info.compiler === "gcc");
  check("yaml platformVersion 10.0", info.platformVersion === "10.0");
  check("yaml projectType app", info.projectType === "app");
}

{
  const flags = SANITIZER_FLAGS.gcc.asan;
  const updated = updateYamlFlagsLines(YAML.split(/\r?\n/), flags, false);
  const text = updated.join("\n");
  for (const f of flags) {
    check(
      `inject adds ${f} to cflags`,
      new RegExp(
        `cflags:\\n(\\s+- .*\\n)*\\s+- ${f.replace(/[-/]/g, "\\$&")}`,
      ).test(text),
    );
    check(
      `inject adds ${f} to ldflags`,
      new RegExp(
        `ldflags:\\n(\\s+- .*\\n)*\\s+- ${f.replace(/[-/]/g, "\\$&")}`,
      ).test(text),
    );
  }
  check(
    "inject keeps existing flags",
    text.includes("- -O1") && text.includes("- -lm"),
  );
  // Revert must restore the original list content.
  const reverted = updateYamlFlagsLines(updated, flags, true).join("\n");
  check(
    "revert restores cflags block",
    /cflags:\n\s+- -O1\nldflags:/.test(reverted),
  );
  check("revert restores ldflags block", /ldflags:\n\s+- -lm/.test(reverted));
}

{
  // YAML without cflags/ldflags keys: both lists are appended.
  const bare = "build_type: Debug\ncompiler: llvm\n";
  const flags = SANITIZER_FLAGS.llvm.asan;
  const out = updateYamlFlagsLines(bare.split("\n"), flags, false).join("\n");
  check(
    "append creates cflags+ldflags",
    out.includes("cflags:\n  - -fsanitize=address") &&
      out.includes("ldflags:\n  - -fsanitize=address"),
  );
  // Inline empty list form.
  const empty = "cflags: []\nldflags: []\n";
  const out2 = updateYamlFlagsLines(empty.split("\n"), flags, false).join("\n");
  check("inline [] expands", out2.includes("cflags:\n  - -fsanitize=address"));
}

// ─── YAML snapshot / restore (exact revert) ─────────────────────────────────

{
  // A project that ALREADY carries a sanitizer flag in its cflags: injection
  // must stay idempotent (no duplicate), and the snapshot restore must bring
  // the file back byte-identical instead of dropping the user's own flag —
  // which the subtractive revert would do.
  const withUserFlag =
    "build_type: Debug\ncompiler: gcc\ncflags:\n  - -fsanitize=address\n  - -O1\nldflags:\n  - -lm\n";
  const userYaml = path.join(
    tmp,
    "..",
    "user-flag",
    "tizen_native_project.yaml",
  );
  fs.mkdirSync(path.dirname(userYaml), { recursive: true });
  fs.writeFileSync(userYaml, withUserFlag);

  const snapshot = snapshotYaml(userYaml);
  check("snapshot captures the content", snapshot === withUserFlag);

  const injected = updateYamlFlagsLines(
    fs.readFileSync(userYaml, "utf8").split(/\r?\n/),
    SANITIZER_FLAGS.gcc.asan,
    false,
  ).join("\n");
  const cflagsBlock = (injected.match(/cflags:\n(\s+- .*\n?)+/) || [""])[0];
  check(
    "inject is idempotent for an existing flag",
    (cflagsBlock.match(/-fsanitize=address/g) || []).length === 1,
  );
  fs.writeFileSync(userYaml, injected);

  check(
    "restore from snapshot is byte-identical",
    restoreYamlSnapshot(userYaml, snapshot, "asan", "gcc") === true &&
      fs.readFileSync(userYaml, "utf8") === withUserFlag,
  );

  // Fallback: with no snapshot, restore falls back to the subtractive revert.
  const plainYaml = path.join(
    tmp,
    "..",
    "fallback",
    "tizen_native_project.yaml",
  );
  fs.mkdirSync(path.dirname(plainYaml), { recursive: true });
  fs.writeFileSync(plainYaml, "cflags:\n  - -O1\nldflags:\n  - -lm\n");
  check(
    "fallback revert removes injected flags",
    restoreYamlSnapshot(plainYaml, null, "asan", "gcc") === true,
  );
}

// ─── stale-run recovery (marker file) ────────────────────────────────────────

{
  // The marker lives in a per-user state dir (overridable for tests) — never
  // inside the project, where a leftover marker holding a copy of the YAML
  // could be picked up by `git add -A`, and never the shared temp dir, where
  // another user could pre-create a predictable path.
  const stateDir = path.join(tmp, "..", "sanitizer-state");
  process.env.TIZEN_SANITIZER_STATE_DIR = stateDir;
  check("state dir override works", sanitizerStateDir() === stateDir);
  check(
    "marker lives in the per-user state dir",
    yamlMarkerPath(tmp).startsWith(stateDir + path.sep),
  );
  const staleYaml = path.join(
    tmp,
    "..",
    "stale-run",
    "tizen_native_project.yaml",
  );
  fs.mkdirSync(path.dirname(staleYaml), { recursive: true });
  const original = "build_type: Debug\ncompiler: gcc\ncflags:\n  - -O1\n";
  fs.writeFileSync(staleYaml, original);
  updateSanitizerFlags(staleYaml, "asan", "gcc", false);
  check(
    "stale fixture carries injected flags",
    fs.readFileSync(staleYaml, "utf8") !== original,
  );

  check(
    "recovery is a no-op without a marker",
    recoverFromStaleSession(tmp, staleYaml, "gcc").markerFound === false &&
      fs.readFileSync(staleYaml, "utf8") !== original,
  );

  // mkdirSync only applies the mode on creation: pre-create the state dir
  // with loose permissions and require saveYamlMarker to tighten it.
  fs.mkdirSync(stateDir, { recursive: true, mode: 0o777 });
  saveYamlMarker(tmp, staleYaml, original);
  check("marker round-trips", loadYamlMarker(tmp).content === original);
  check(
    "marker is created user-only (0600)",
    (fs.statSync(yamlMarkerPath(tmp)).mode & 0o777) === 0o600,
  );
  check(
    "pre-existing state dir is tightened to 0700",
    (fs.statSync(stateDir).mode & 0o777) === 0o700,
  );
  check(
    "recovery restores the pre-injection content",
    recoverFromStaleSession(tmp, staleYaml, "gcc").applied === true &&
      fs.readFileSync(staleYaml, "utf8") === original,
  );
  check(
    "recovery consumed the marker",
    loadYamlMarker(tmp) === null &&
      recoverFromStaleSession(tmp, staleYaml, "gcc").markerFound === false,
  );

  // Stale flags injected with the other sanitizer type are recovered too.
  updateSanitizerFlags(staleYaml, "lsan", "gcc", false);
  saveYamlMarker(tmp, staleYaml, original);
  check(
    "recovery also matches the lsan flag set",
    recoverFromStaleSession(tmp, staleYaml, "gcc").applied === true &&
      fs.readFileSync(staleYaml, "utf8") === original,
  );

  // The marker must never revert edits the user made after the stale run:
  // a leftover marker (died after restore, before deleteYamlMarker) with a
  // since-edited YAML is discarded without touching the file — and reported
  // (markerFound, applied:false) so start can warn that a stale run may
  // still have left sanitizer flags behind.
  const edited = original + "# user edit\nldflags:\n  - -lm\n";
  fs.writeFileSync(staleYaml, edited);
  saveYamlMarker(tmp, staleYaml, original);
  const discarded = recoverFromStaleSession(tmp, staleYaml, "gcc");
  check(
    "recovery refuses to overwrite user edits",
    discarded.markerFound === true &&
      discarded.applied === false &&
      fs.readFileSync(staleYaml, "utf8") === edited,
  );
  check("refused marker is discarded", loadYamlMarker(tmp) === null);

  // A marker recorded for a different YAML path must not be applied.
  saveYamlMarker(tmp, path.join(tmp, "other.yaml"), original);
  check(
    "recovery ignores a marker for another yaml path",
    recoverFromStaleSession(tmp, staleYaml, "gcc").applied === false,
  );
  deleteYamlMarker(tmp);
  check("deleteYamlMarker clears it", loadYamlMarker(tmp) === null);
  delete process.env.TIZEN_SANITIZER_STATE_DIR;
}

// ─── preconditions ───────────────────────────────────────────────────────────

{
  const pre = checkPreConditions(tmp, "asan", Date.now());
  check("gcc@10.0 asan passes", !pre.failure && pre.compiler === "gcc");

  // LLVM + platform 12 must fail; GCC + platform 7 must fail.
  const llvmYaml = path.join(tmp, "..", "llvm-proj");
  fs.mkdirSync(llvmYaml, { recursive: true });
  fs.writeFileSync(
    path.join(llvmYaml, "tizen_native_project.yaml"),
    "build_type: Debug\ncompiler: llvm\nplatform_version: 12.0\n",
  );
  check(
    "llvm @ platform 12 rejected",
    checkPreConditions(path.resolve(llvmYaml), "asan", Date.now()).failure
      .errors[0].error_code === "SANITIZER_VALIDATION_FAILED",
  );

  const gccLow = path.join(tmp, "..", "gcc-low");
  fs.mkdirSync(gccLow, { recursive: true });
  fs.writeFileSync(
    path.join(gccLow, "tizen_native_project.yaml"),
    "build_type: Debug\ncompiler: gcc\nplatform_version: 7.0\n",
  );
  check(
    "gcc @ platform 7 rejected",
    checkPreConditions(path.resolve(gccLow), "lsan", Date.now()).failure
      .errors[0].error_code === "SANITIZER_VALIDATION_FAILED",
  );

  const release = path.join(tmp, "..", "release-proj");
  fs.mkdirSync(release, { recursive: true });
  fs.writeFileSync(
    path.join(release, "tizen_native_project.yaml"),
    "build_type: Release\ncompiler: gcc\n",
  );
  check(
    "non-Debug build rejected",
    checkPreConditions(
      path.resolve(release),
      "asan",
      Date.now(),
    ).failure.errors[0].message.includes("Debug"),
  );

  const badCompiler = path.join(tmp, "..", "bad-compiler");
  fs.mkdirSync(badCompiler, { recursive: true });
  fs.writeFileSync(
    path.join(badCompiler, "tizen_native_project.yaml"),
    "build_type: Debug\ncompiler: clang\n",
  );
  check(
    "unknown compiler rejected",
    checkPreConditions(
      path.resolve(badCompiler),
      "asan",
      Date.now(),
    ).failure.errors[0].message.includes("gcc"),
  );

  const notNative = path.join(tmp, "..", "not-native");
  fs.mkdirSync(notNative, { recursive: true });
  check(
    "non-native project rejected",
    checkPreConditions(
      path.resolve(notNative),
      "asan",
      Date.now(),
    ).failure.errors[0].message.includes("not a native Tizen project"),
  );
}

// ─── stack frame parsing ─────────────────────────────────────────────────────

{
  const f = parseStackTraceLine(
    "    #1 0x80136975 in main in file /home/user/abc/service903.c:64:2",
  );
  check("frame: user code", f.is_user_code === true);
  check("frame: func main", f.function === "main");
  check("frame: file", f.file === "/home/user/abc/service903.c");
  check("frame: line 64", f.line === 64);
  check("frame: column 2", f.column === 2);
  check("frame: location", f.location === "/home/user/abc/service903.c:64:2");

  const f2 = parseStackTraceLine(
    "    #1 0x80136975 in main in file /home/user/abc/service903.c:64",
  );
  check(
    "frame (no column): line 64 col 0",
    f2.line === 64 && f2.column === 0 && f2.is_user_code,
  );

  const f3 = parseStackTraceLine(
    "    #2 0xb75f4f54 in __libc_start_main (/lib/libc.so.6+0x1df54)",
  );
  check("frame: system frame not user code", f3.is_user_code === false);
  check("frame: module libc", f3.module === "/lib/libc.so.6");
  check("frame: location", f3.location === "/lib/libc.so.6+0x1df54");
}

// ─── report parsing ──────────────────────────────────────────────────────────

const SAMPLE_ASAN = `==12345==ERROR: AddressSanitizer: heap-buffer-overflow on address 0x…
WRITE of size 4 at 0x… thread T0
    #0 0x800fad0a in free in file /path/asan_malloc_linux.cpp:123:3
    #1 0x80136975 in main in file /home/user/abc/service903.c:64:2
    #2 0xb75f4f54 in __libc_start_main (/lib/libc.so.6+0x1df54)
==ABORTING
`;

{
  const parsed = parseSanitizerReport(SAMPLE_ASAN);
  check("asan: one error", parsed.error_count === 1);
  check("asan: type asan", parsed.errors[0].error_type === "asan");
  check(
    "asan: title = first two words after marker",
    parsed.errors[0].title === "heap-buffer-overflow on",
  );
  const frames = parsed.errors[0].sub_errors[0].stack_frames;
  check("asan: 3 frames parsed", frames.length === 3);
  check(
    "asan: user frame found",
    parsed.errors[0].user_code_locations.includes(
      "/home/user/abc/service903.c:64:2",
    ),
  );
  const summary = summarizeReport(parsed);
  check(
    "asan: summary lists the error",
    summary.includes("heap-buffer-overflow"),
  );
}

const SAMPLE_LSAN = `==12688==ERROR: LeakSanitizer: detected memory leaks

Direct leak of 4 byte(s) in 1 object(s) allocated from:
    #0 0x800fad0a in malloc in file /path/asan_malloc_linux.cpp:123:3
    #1 0x80136975 in main in file /home/user/abc/service903.c:60:5
==ABORTING
`;

{
  const parsed = parseSanitizerReport(SAMPLE_LSAN);
  check("lsan: one error", parsed.error_count === 1);
  check("lsan: type lsan", parsed.errors[0].error_type === "lsan");
  check(
    "lsan: title full remainder",
    parsed.errors[0].title === "detected memory leaks",
  );
  check(
    "lsan: subtitle contains leak of",
    /leak of/.test(parsed.errors[0].subtitle),
  );
}

{
  // halt_on_error=false: one session can capture multiple errors.
  const parsed = parseSanitizerReport(SAMPLE_ASAN + SAMPLE_LSAN);
  check("multi-error report: 2 errors", parsed.error_count === 2);
  check("multi-error: asan first", parsed.errors[0].error_type === "asan");
  check("multi-error: lsan second", parsed.errors[1].error_type === "lsan");
}

{
  check("empty report → 0 errors", parseSanitizerReport("").error_count === 0);
  check(
    "noise-only report → 0 errors",
    parseSanitizerReport("hello world\n").error_count === 0,
  );
}

// ─── session path stability ──────────────────────────────────────────────────

check(
  "session path deterministic",
  sessionPath("/a/b") === sessionPath("/a/b"),
);
check(
  "session path differs per project",
  sessionPath("/a/b") !== sessionPath("/a/c"),
);

// Clean up the fixture tree.
fs.rmSync(tmp, { recursive: true, force: true });
fs.rmSync(path.join(tmp, "..", "llvm-proj"), { recursive: true, force: true });
fs.rmSync(path.join(tmp, "..", "gcc-low"), { recursive: true, force: true });
fs.rmSync(path.join(tmp, "..", "release-proj"), {
  recursive: true,
  force: true,
});
fs.rmSync(path.join(tmp, "..", "bad-compiler"), {
  recursive: true,
  force: true,
});
fs.rmSync(path.join(tmp, "..", "not-native"), { recursive: true, force: true });

console.log(
  failures === 0
    ? `PASS sanitizer (${checks} checks)`
    : `${failures}/${checks} checks failed`,
);
process.exit(failures === 0 ? 0 : 1);
