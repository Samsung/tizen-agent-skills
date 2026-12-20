// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * buildProject() --arch: the target architecture of a Platform or Native build.
 *
 *   - armv7l / aarch64 / i586 / x86_64 reach the build script as --arch="<arch>"
 *     (and as -Arch <arch> on Windows)
 *   - no --arch passes nothing: the script builds x86_64 for Platform and the
 *     yaml's arch for Native
 *   - a near miss ("arm", "arm64", "armv7") is rejected with
 *     invalid_parameters before the script runs, and the message names the
 *     accepted values
 *   - a Native project (tizen_native_project.yaml) gets a note that the yaml
 *     now carries the arch; a DotNET/WebApp/RPK project gets an "ignored"
 *     warning
 *   - a Platform build whose script exits 6 (GBS missing) reports
 *     gbs_not_found with the install command; exit 1 stays build_failed
 *   - the script runs with killTreeOnTimeout, and a build that hits the
 *     script timeout says it timed out instead of "exit 143"
 *
 * plugin-cache and the signing preflight are stubbed, so no SDK, GBS or
 * device is touched; the stub script "produces" one package per run.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const Module = require("module");

console.log("=== build-project --arch Test ===\n");

let failures = 0;

function check(name, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) console.log(`     got:      ${actual}\n     expected: ${expected}`);
}

process.env.TIZEN_RDS_ENABLED = "0";

const calls = [];
let outputDir = null;
let scriptFailure = null;
let scriptTimeout = 1800000;
const projectPath = require.resolve("../core/project");
const originalLoad = Module._load;
Module._load = function mockBuildDeps(request, parent, isMain) {
  if (parent?.filename === projectPath) {
    if (request === "./plugin-cache") {
      return {
        resolveScript: () => ({ scriptPath: "/stub/tizen-build-project.sh" }),
        defaultScriptTimeout: () => scriptTimeout,
        execPluginScript: (_script, winArgs, unixArgs, opts) => {
          calls.push({ winArgs, unixArgs, opts });
          if (scriptFailure) throw scriptFailure;
          const pkg = path.join(outputDir, `app-${calls.length}.rpm`);
          fs.writeFileSync(pkg, "");
          // File times tick coarser than Date.now() on some filesystems (NTFS
          // ~15 ms), so a package written right after startTime can carry an
          // older mtime and be skipped as stale. Date it clearly after.
          const later = new Date(Date.now() + 60000);
          fs.utimesSync(pkg, later, later);
          return "Build completed\n";
        },
      };
    }
    if (request === "./certificate") {
      return { preflightSigningProfile: () => ({ valid: true }) };
    }
  }
  return originalLoad.call(this, request, parent, isMain);
};
delete require.cache[projectPath];
const { buildProject } = require("../core/project");
Module._load = originalLoad;

const root = fs.mkdtempSync(path.join(os.tmpdir(), "build-arch-"));
const platform = path.join(root, "MyPlatformApp");
fs.mkdirSync(path.join(platform, "packaging"), { recursive: true });
fs.writeFileSync(path.join(platform, "CMakeLists.txt"), "");
fs.writeFileSync(path.join(platform, "packaging", "app.spec"), "");
const native = path.join(root, "MyNativeApp01");
fs.mkdirSync(native);
fs.writeFileSync(path.join(native, "tizen_native_project.yaml"), "");

const archOf = (call) => (/--arch="([^"]*)"/.exec(call.unixArgs) || [])[1];
const winArchOf = (call) => (/-Arch (\S+)/.exec(call.winArgs) || [])[1];
const web = path.join(root, "MyWebApp0001");
fs.mkdirSync(web);
fs.writeFileSync(path.join(web, "config.xml"), "");

(async () => {
  try {
    outputDir = platform;
    for (const arch of ["armv7l", "aarch64", "i586", "x86_64"]) {
      calls.length = 0;
      const r = await buildProject(platform, "Debug", undefined, arch);
      check(`platform --arch ${arch}: success`, r.status, "success");
      check(
        `platform --arch ${arch}: script gets --arch="${arch}"`,
        calls[0] && archOf(calls[0]),
        arch,
      );
    }

    calls.length = 0;
    let r = await buildProject(platform, "Debug");
    check("platform, no --arch: success", r.status, "success");
    check(
      "platform, no --arch: no --arch reaches the script (it defaults to x86_64)",
      calls[0] && archOf(calls[0]),
      undefined,
    );
    check(
      "platform, no --arch: no arch warning",
      (r.warnings || []).some((w) => w.includes("--arch")),
      false,
    );

    for (const arch of ["arm", "arm64", "armv7", "ARMV7L", "x86_64;id"]) {
      calls.length = 0;
      r = await buildProject(platform, "Debug", undefined, arch);
      check(`--arch ${arch}: rejected`, r.status, "failure");
      const error = (r.errors && r.errors[0]) || {};
      check(
        `--arch ${arch}: invalid_parameters`,
        error.error_category,
        "invalid_parameters",
      );
      check(
        `--arch ${arch}: message lists the accepted values`,
        /armv7l, aarch64, i586, x86_64/.test(error.message || ""),
        true,
      );
      check(`--arch ${arch}: script not run`, calls.length, 0);
    }

    // The script exits 6 when GBS is missing; other exits stay build_failed.
    scriptFailure = Object.assign(new Error("exit 6"), {
      status: 6,
      stderr: "[ERROR] GBS is not available.\n",
    });
    r = await buildProject(platform, "Debug");
    let error = (r.errors && r.errors[0]) || {};
    check(
      "platform, exit 6: gbs_not_found",
      error.error_category,
      "gbs_not_found",
    );
    // On a Mac the fix is the GBS container (gbs-env setup), elsewhere apt.
    check(
      "platform, exit 6: suggested fix installs gbs",
      (process.platform === "darwin"
        ? /gbs-env-cli\.js setup/
        : /apt-get install gbs/
      ).test(error.suggested_fix?.command || ""),
      true,
    );
    scriptFailure.status = 1;
    r = await buildProject(platform, "Debug");
    error = (r.errors && r.errors[0]) || {};
    check(
      "platform, exit 1: build_failed",
      error.error_category,
      "build_failed",
    );
    check(
      "build script runs with killTreeOnTimeout",
      calls[calls.length - 1].opts?.killTreeOnTimeout,
      true,
    );

    // A timed-out build: execSync's ETIMEDOUT, exit 143 from the killed tree.
    scriptFailure = Object.assign(new Error("spawnSync /bin/sh ETIMEDOUT"), {
      code: "ETIMEDOUT",
      status: 143,
    });
    r = await buildProject(platform, "Debug");
    error = (r.errors && r.errors[0]) || {};
    check("timeout: build_failed", error.error_category, "build_failed");
    check(
      "timeout: message says it timed out after 30 minutes",
      /Build timed out after 30 minutes/.test(error.message || ""),
      true,
    );
    check(
      "timeout: message does not read as exit 143",
      /exit 143/.test(error.message || ""),
      false,
    );
    // A timeout under a minute is given in seconds, not as "0 minutes".
    scriptTimeout = 20000;
    r = await buildProject(platform, "Debug");
    check(
      "timeout under a minute: message says 20 seconds",
      /Build timed out after 20 seconds/.test(r.errors?.[0]?.message || ""),
      true,
    );
    scriptTimeout = 1800000;
    scriptFailure = null;

    outputDir = native;
    for (const [arch, tzArch] of [
      ["armv7l", "arm"],
      ["aarch64", "aarch64"],
      ["i586", "x86"],
      ["x86_64", "x86_64"],
    ]) {
      calls.length = 0;
      r = await buildProject(native, "Debug", undefined, arch);
      check(`native --arch ${arch}: success`, r.status, "success");
      check(
        `native --arch ${arch}: script gets --arch="${arch}"`,
        calls[0] && archOf(calls[0]),
        arch,
      );
      check(
        `native --arch ${arch}: Windows script gets -Arch ${arch}`,
        calls[0] && winArchOf(calls[0]),
        arch,
      );
      check(
        `native --arch ${arch}: notes the yaml now builds ${tzArch}`,
        (r.warnings || []).some((w) => w.includes(`now has arch: ${tzArch},`)),
        true,
      );
      check(
        `native --arch ${arch}: not reported as ignored`,
        (r.warnings || []).some((w) => w.includes("was ignored")),
        false,
      );
    }
    calls.length = 0;
    r = await buildProject(native, "Debug");
    check(
      "native, no --arch: no arch passed to either script",
      calls[0] && [archOf(calls[0]), winArchOf(calls[0])].join(","),
      ",",
    );
    check(
      "native, no --arch: no arch warning",
      (r.warnings || []).some((w) => w.includes("--arch")),
      false,
    );

    outputDir = web;
    calls.length = 0;
    r = await buildProject(web, "Debug", undefined, "armv7l");
    check("webapp --arch armv7l: success", r.status, "success");
    check(
      "webapp --arch armv7l: warns that --arch was ignored",
      (r.warnings || []).some((w) => /--arch armv7l was ignored/.test(w)),
      true,
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log(`\n${failures ? `${failures} FAILED` : "All tests passed"}`);
  process.exit(failures ? 1 : 0);
})();
