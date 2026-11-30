// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * buildProject() — macOS (Apple Silicon) toolchain_host_libs_missing.
 *
 * The SDK's Intel gcc-14.2 toolchains hard-code /usr/local/opt Homebrew
 * dylib paths; dyld kills cc1 at launch on an ARM Mac and the gcc driver
 * only reports "internal compiler error: Abort trap: 6". The runner must:
 *   - preflight it (detectBrokenMacToolchain probes the SDK's own gcc),
 *   - classify a failing build whose log carries the dyld/ICE signature as
 *     toolchain_host_libs_missing (NOT build_failed) with a confirm command,
 *   - never misclassify a normal compile error,
 *   - stay completely inert on non-darwin hosts.
 */

"use strict";

const Module = require("module");
const fs = require("fs");
const os = require("os");
const path = require("path");

let failures = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    failures++;
    console.log(`FAIL ${name}\n     actual:   ${a}\n     expected: ${e}`);
  } else {
    console.log(`ok   ${name}`);
  }
}

process.env.TIZEN_RDS_ENABLED = "0";

// The ICE the gcc driver prints when dyld killed cc1 (real log text from an
// Apple Silicon report), and the direct dyld error a tool shows on its own.
const ICE_LOG =
  "ninja: build stopped: subcommand failed.\n" +
  "FAILED: CMakeFiles/app.dir/main.c.o\n" +
  "x86_64-linux-gnu-gcc: internal compiler error: Abort trap: 6 signal terminated program cc1\n" +
  "Please submit a full bug report, with preprocessed source (by using reportbug).\n";

const DYLD_LOG =
  "dyld: Library not loaded: /usr/local/opt/zstd/lib/libzstd.1.dylib\n" +
  "  Referenced from: <toolchain>/x86_64-linux-gnu/bin/ld\n";

const calls = [];
let scriptFailure = null;
let fakeSdkPath = null;
const projectPath = require.resolve("../core/project");
const originalLoad = Module._load;
Module._load = function mockToolchainDeps(request, parent, isMain) {
  if (parent?.filename === projectPath) {
    if (request === "./plugin-cache") {
      return {
        resolveScript: () => ({ scriptPath: "/stub/tizen-build-project.sh" }),
        execPluginScript: (_script, _winArgs, unixArgs) => {
          calls.push(unixArgs);
          if (scriptFailure) throw scriptFailure;
          return "Build completed\n";
        },
      };
    }
    if (request === "./certificate") {
      return { preflightSigningProfile: () => ({ valid: true }) };
    }
    if (request === "./sdk") {
      const real = originalLoad.call(this, request, parent, isMain);
      return {
        ...real,
        // The preflight must probe the fake SDK, never the machine's real
        // ~/.tizen.sdk.path.config.
        readSdkPath: () => fakeSdkPath,
      };
    }
  }
  return originalLoad.call(this, request, parent, isMain);
};
delete require.cache[projectPath];
const {
  buildProject,
  detectBrokenMacToolchain,
  MAC_TOOLCHAIN_DYLD_RE,
} = require("../core/project");
Module._load = originalLoad;

const root = fs.mkdtempSync(path.join(os.tmpdir(), "toolchain-hostlibs-"));
const native = path.join(root, "MyApp");
fs.mkdirSync(native, { recursive: true });
fs.writeFileSync(path.join(native, "tizen_native_project.yaml"), "");

/** Create <sdk>/tools/<name>/bin/<tuple>-gcc as a stub with fixed behaviour. */
function makeFakeSdk(name, script) {
  const sdk = fs.mkdtempSync(path.join(os.tmpdir(), "fake-sdk-"));
  const bin = path.join(sdk, "tools", name, "bin");
  fs.mkdirSync(bin, { recursive: true });
  const gcc = path.join(bin, "x86_64-linux-gnu-gcc");
  fs.writeFileSync(gcc, `#!/bin/sh\n${script}\n`, "utf-8");
  fs.chmodSync(gcc, 0o755);
  return sdk;
}
// __TEST_MAIN__
(async () => {
  try {
    // --- signature regex ---------------------------------------------------
    check(
      "driver ICE wording matches",
      MAC_TOOLCHAIN_DYLD_RE.test(ICE_LOG),
      true,
    );
    check(
      "direct dyld error matches",
      MAC_TOOLCHAIN_DYLD_RE.test(DYLD_LOG),
      true,
    );
    check(
      "a normal compile error does NOT match",
      MAC_TOOLCHAIN_DYLD_RE.test(
        "main.c:12:5: error: 'foo' undeclared (first use in this function)",
      ),
      false,
    );

    // --- output classification (any host, preflight inert) ------------------
    fakeSdkPath = path.join(root, "no-such-sdk");
    scriptFailure = Object.assign(new Error("exit 1"), {
      status: 1,
      stdout: ICE_LOG,
      stderr: "",
    });
    let r = await buildProject(native, "Debug");
    let err = (r.errors && r.errors[0]) || {};
    check(
      "ICE log: category",
      err.error_category,
      "toolchain_host_libs_missing",
    );
    check("ICE log: error_code", err.error_code, "TIZEN_SDK_BUILD_E003");
    check(
      "ICE log: message says do not retry",
      /do NOT retry the build/.test(err.message || ""),
      true,
    );
    check(
      "ICE log: message names the Homebrew paths",
      /\/usr\/local\/opt\/isl/.test(err.message || "") &&
        /libzstd/.test(err.message || ""),
      true,
    );
    check(
      "ICE log: brew-install-is-no-fix caveat present",
      /brew install isl` is NOT a fix/.test(err.message || ""),
      true,
    );
    check(
      "ICE log: DYLD fallback dead end noted",
      /DYLD_FALLBACK_LIBRARY_PATH/.test(err.message || ""),
      true,
    );
    check(
      "ICE log: package-update re-apply note",
      /re-apply the fix instead of re-diagnosing/.test(err.message || ""),
      true,
    );
    check(
      "ICE log: suggested_fix carries the confirm command",
      /^echo 'int main\(void\)\{return 0;\}' > \/tmp\/tizen-icetest\.c/.test(
        (err.suggested_fix && err.suggested_fix.command) || "",
      ),
      true,
    );
    check(
      "ICE log: diagnostics still inline",
      (err.details || []).some((l) => /Abort trap: 6/.test(l)),
      true,
    );

    // A real compile error must stay build_failed.
    scriptFailure = Object.assign(new Error("exit 1"), {
      status: 1,
      stdout: "main.c:12:5: error: 'foo' undeclared here\n",
      stderr: "",
    });
    r = await buildProject(native, "Debug");
    err = (r.errors && r.errors[0]) || {};
    check(
      "normal compile error: still build_failed",
      err.error_category,
      "build_failed",
    );

    scriptFailure = null;

    if (process.platform === "win32") {
      // The stub-gcc probe cannot run on Windows; the classification above is
      // the cross-platform part.
      console.log("skip detectBrokenMacToolchain probe tests on win32");
    } else {
      await probeTests();
    }
  } catch (e) {
    failures++;
    console.log(`FAIL unexpected error: ${e.stack}`);
  }

  if (failures) {
    console.log(`\n${failures} test(s) FAILED`);
    process.exit(1);
  }
  console.log("\nAll toolchain-host-libs tests passed");
})();
// __PROBE_TESTS__
async function probeTests() {
  // --- detectBrokenMacToolchain ----------------------------------------------
  check(
    "non-darwin platform: inert",
    detectBrokenMacToolchain(
      makeFakeSdk(
        "x86_64-linux-gnu-gcc-14.2",
        "echo 'dyld: Library not loaded: /usr/local/opt/isl/lib/libisl.23.dylib' >&2; exit 134",
      ),
      "linux",
    ),
    null,
  );
  check("no sdk path: inert", detectBrokenMacToolchain("", "darwin"), null);
  check(
    "missing tools dir: inert",
    detectBrokenMacToolchain(path.join(root, "no-such-sdk"), "darwin"),
    null,
  );

  const brokenSdk = makeFakeSdk(
    "x86_64-linux-gnu-gcc-14.2",
    "echo 'dyld: Library not loaded: /usr/local/opt/isl/lib/libisl.23.dylib' >&2; exit 134",
  );
  const found = detectBrokenMacToolchain(brokenSdk, "darwin");
  check(
    "broken toolchain: detected",
    found && path.basename(found.gccPath),
    "x86_64-linux-gnu-gcc",
  );
  check(
    "broken toolchain: evidence carries the dyld line",
    /Library not loaded/.test((found && found.evidence) || ""),
    true,
  );

  const okSdk = makeFakeSdk("x86_64-linux-gnu-gcc-14.2", "exit 0");
  check(
    "healthy toolchain: null",
    detectBrokenMacToolchain(okSdk, "darwin"),
    null,
  );
  const unrelatedSdk = makeFakeSdk(
    "x86_64-linux-gnu-gcc-14.2",
    "echo 'fatal error: cannot find spec file' >&2; exit 1",
  );
  check(
    "unrelated gcc failure: null (never guess)",
    detectBrokenMacToolchain(unrelatedSdk, "darwin"),
    null,
  );

  // --- preflight integration: the build script must not run -------------------
  fakeSdkPath = brokenSdk;
  const realPlatform = process.platform;
  Object.defineProperty(process, "platform", { value: "darwin" });
  try {
    calls.length = 0;
    const r = await buildProject(native, "Debug");
    const err = (r.errors && r.errors[0]) || {};
    check(
      "preflight: category",
      err.error_category,
      "toolchain_host_libs_missing",
    );
    check("preflight: build script not run", calls.length, 0);
    check(
      "preflight: message says the build was not started",
      /build was NOT started/.test(err.message || ""),
      true,
    );
    check(
      "preflight: suggested_fix has the concrete gcc path",
      /x86_64-linux-gnu-gcc/.test(
        (err.suggested_fix && err.suggested_fix.command) || "",
      ),
      true,
    );
  } finally {
    Object.defineProperty(process, "platform", { value: realPlatform });
  }

  // A platform (GBS) project must skip the probe — those builds never touch
  // the macOS toolchain binaries.
  const platform = path.join(root, "MyPlatformApp");
  fs.mkdirSync(path.join(platform, "packaging"), { recursive: true });
  fs.writeFileSync(path.join(platform, "packaging", "app.spec"), "");
  fs.writeFileSync(path.join(platform, "CMakeLists.txt"), "");
  calls.length = 0;
  await buildProject(platform, "Debug");
  check("platform project: preflight skipped, script ran", calls.length, 1);
}
