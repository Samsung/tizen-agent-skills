#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * ASan / LSan sanitizer engine for native Tizen projects.
 *
 * Device-side profiling workflow (no server, no UI — the CLI runner and the
 * agent replace the VS Code extension's REST layer and webview panel):
 *
 *   start   — validate preconditions (native project, Debug build, compiler /
 *             platform rules), temporarily inject sanitizer flags into
 *             `tizen_native_project.yaml` (cflags + ldflags), build + install
 *             via buildProject()/installApp(), revert the YAML, launch the app
 *             through `sdb shell launch_app` with the `__AUL_SDK__ ASAN`
 *             environment-forwarding prefix, and record a session file.
 *   stop    — collate the device-side logs (per-PID `asan.log.<pid>` files for
 *             GCC) into `reportASAN.txt`, pull it into the project directory,
 *             clean up the device and uninstall the instrumented package, and
 *             parse the report into structured errors / stack frames.
 *   analyze — parse an existing report file (the agent renders the results —
 *             this replaces the extension's webview panel).
 *
 * ASan and LSan share one implementation: they differ only in flags, launch
 * options and report classification. LSan is embedded in ASan's runtime —
 * on LLVM, `-fsanitize=leak` alone suffices; on GCC, both map onto libasan.
 *
 * GCC vs LLVM asymmetry mirrors the Tizen platform:
 *   - GCC (platform >= 10.0) needs `-static-libasan`/`-static-liblsan` and
 *     explicit ASAN_OPTIONS, and writes per-PID logs that must be collated.
 *   - LLVM (platform <= 9.0) needs just `-fsanitize=address` and defaults.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const { resolveSdbBinary, runSdb, resolveSerial } = require("./sdb");
const { buildProject, installApp } = require("./project");
const { parseManifestPackageId } = require("./rds/app-install-path");
const { compareVersions } = require("./plugin-cache");

const NATIVE_YAML_FILE = "tizen_native_project.yaml";
const LOG_DIR_NAME = "sanitizer-logs";
const LOG_BASE_NAME = "asan.log";
const REPORT_REMOTE_NAME = "reportASAN.txt";
const MAX_REPORT_ERRORS = 50;
const MAX_FRAMES_PER_ERROR = 100;

/** ms to wait before collating GCC logs (runtime flush heuristic). */
const GCC_FLUSH_DELAY_MS = 2000;

/** Command label shared by every envelope this module produces. */
const COMMAND = "tizen-sdk sanitizer";

// Compiler/toolchain configuration (see asan-lsan-extension-integration.md).
const SANITIZER_FLAGS = {
  gcc: {
    asan: ["-fsanitize=address", "-fno-omit-frame-pointer", "-static-libasan"],
    lsan: ["-fsanitize=leak", "-static-liblsan"],
  },
  llvm: {
    asan: ["-fsanitize=address"],
    lsan: ["-fsanitize=leak"],
  },
};

/**
 * Launch options for `sdb shell launch_app <pkgId> "__AUL_SDK__ ASAN <opts>"`.
 * `log_path` points at the device SDK toolpath (not the app sandbox) so the
 * logs survive app termination and are retrievable via sdb; the runtime
 * appends `.<pid>` per process, which is why GCC reports must be collated.
 */
function launchOptionsFor(sanitizerType, compiler, sdkToolpath) {
  if (compiler === "gcc") {
    // GCC runtimes always take an explicit log_path — the collation step in
    // stop() depends on these per-PID `asan.log.<pid>` files existing.
    const base =
      sanitizerType === "asan"
        ? "ASAN_OPTIONS=halt_on_error=false:start_deactivated=true:" +
          "print_cmdline=true:quarantine_size_mb=1:detect_leaks=0:log_path="
        : "LSAN_OPTIONS=detect_leaks=1:log_path=";
    return `${base}${sdkToolpath}/${LOG_DIR_NAME}/${LOG_BASE_NAME}`;
  }
  // LLVM: runtime defaults; only LSan needs leak detection switched on.
  return sanitizerType === "lsan" ? "LSAN_OPTIONS=detect_leaks=1" : null;
}

// ─── Small helpers ───────────────────────────────────────────────────────────

function baseEnvelope(result, warnings, startTime) {
  return {
    status: "success",
    result,
    warnings: warnings && warnings.length ? warnings : [],
    errors: [],
    command: COMMAND,
    duration_ms: Date.now() - startTime,
  };
}

function failureEnvelope(errors, startTime) {
  return {
    status: "failure",
    result: null,
    warnings: [],
    errors: Array.isArray(errors) ? errors : [errors],
    command: COMMAND,
    duration_ms: Date.now() - startTime,
  };
}

function makeError(errorCode, errorCategory, message, suggestedFix) {
  const out = { error_code: errorCode, error_category: errorCategory, message };
  if (suggestedFix) {
    out.suggested_fix = { command: suggestedFix, auto_fixable: false };
  }
  return out;
}

function normalizeSanitizerType(type) {
  const t = String(type || "").toLowerCase();
  if (t === "asan" || t === "address") return "asan";
  if (t === "lsan" || t === "leak") return "lsan";
  return null;
}

function sanitizeDevicePath(p) {
  return typeof p === "string" && /^[\w./-]+$/.test(p) && !p.includes("..")
    ? p
    : null;
}

function sanitizePkgId(id) {
  return typeof id === "string" && /^[A-Za-z0-9._-]+$/.test(id) ? id : null;
}

// ─── Session state ───────────────────────────────────────────────────────────

/**
 * One session per project directory, in the OS temp dir. The stop action can
 * then re-derive everything (device, compiler, pkgId, toolpath) that start
 * learned, so the agent only has to pass the project path again.
 */
function sessionPath(projectDir) {
  const hash = crypto.createHash("sha1").update(projectDir).digest("hex");
  return path.join(os.tmpdir(), `tizen-sanitizer-session-${hash}.json`);
}

function saveSession(session) {
  try {
    fs.writeFileSync(sessionPath(session.projectDir), JSON.stringify(session));
  } catch (_e) {
    // A lost session only degrades `stop` to explicit flags — never fatal.
  }
}

function loadSession(projectDir) {
  try {
    return JSON.parse(fs.readFileSync(sessionPath(projectDir), "utf8"));
  } catch (_e) {
    return null;
  }
}

function deleteSession(projectDir) {
  try {
    fs.unlinkSync(sessionPath(projectDir));
  } catch (_e) {
    // already gone
  }
}

// ─── tizen_native_project.yaml handling ──────────────────────────────────────

function findNativeYaml(projectDir) {
  const p = path.join(projectDir, NATIVE_YAML_FILE);
  return fs.existsSync(p) ? p : null;
}

/**
 * Read the fields the preconditions need from a top-level scan of the YAML.
 * A YAML dependency is deliberately not introduced for five scalar keys and
 * two list keys; malformed values surface as precondition errors instead.
 */
function readNativeYamlInfo(yamlPath) {
  const lines = fs.readFileSync(yamlPath, "utf8").split(/\r?\n/);
  const readScalar = (re) => {
    for (const line of lines) {
      const m = line.match(re);
      if (m && m[1]) return m[1].trim().replace(/^["']|["']$/g, "");
    }
    return null;
  };
  return {
    buildType: readScalar(
      /^\s*(?:build_type|buildType|build-type)\s*:\s*(\S+)/,
    ),
    compiler: readScalar(/^\s*(?:compiler)\s*:\s*(\S+)/),
    platformVersion: readScalar(
      /^\s*(?:platform_version|platformVersion|platform)\s*:\s*(\S+)/,
    ),
    projectType: readScalar(/^\s*(?:project_type|projectType)\s*:\s*(\S+)/),
  };
}

/**
 * Rewrite the YAML's `cflags` / `ldflags` list keys, adding or (with
 * remove=true) dropping the sanitizer flags. Line-based so the rest of the
 * file is preserved. Returns the new content as an array of lines.
 */
function updateYamlFlagsLines(lines, flags, remove) {
  const out = [];
  const itemFlag = (itemLine) => itemLine.trim().replace(/^-\s*/, "").trim();

  let keysHandled = 0;
  let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^(\s*)(cflags|ldflags)\s*:\s*(.*)$/);
    if (!m) {
      out.push(lines[i]);
      i++;
      continue;
    }
    keysHandled++;
    const key = m[2];
    const inline = m[3].trim();
    let j = i + 1;
    const items = [];
    while (j < lines.length && /^\s+-\s+\S/.test(lines[j])) {
      items.push(lines[j]);
      j++;
    }
    if (remove) {
      const kept = items.filter((l) => !flags.includes(itemFlag(l)));
      out.push(`${m[1]}${key}: ${kept.length ? "" : "[]"}`.trimEnd());
      out.push(...kept);
    } else {
      const expanded = inline === "[]" ? [] : items.slice();
      for (const f of flags) {
        if (!expanded.some((l) => itemFlag(l) === f)) {
          expanded.push(`${m[1]}  - ${f}`);
        }
      }
      out.push(`${m[1]}${key}:`);
      out.push(...expanded);
    }
    i = j;
  }

  if (keysHandled === 0 && !remove) {
    out.push("cflags:");
    for (const f of flags) out.push(`  - ${f}`);
    out.push("ldflags:");
    for (const f of flags) out.push(`  - ${f}`);
  } else if (keysHandled === 1 && !remove) {
    const hadCflags = lines.some((l) => /^\s*cflags\s*:/.test(l));
    const key = hadCflags ? "ldflags" : "cflags";
    out.push(`${key}:`);
    for (const f of flags) out.push(`  - ${f}`);
  }
  return out;
}

/**
 * Mutate the project YAML in place to add (or, with remove=true, revert) the
 * sanitizer flags on both cflags and ldflags.
 *
 * @returns {string[]} the flags written, for session bookkeeping / warnings
 */
function updateSanitizerFlags(yamlPath, sanitizerType, compiler, remove) {
  const flags = SANITIZER_FLAGS[compiler][sanitizerType];
  const lines = fs.readFileSync(yamlPath, "utf8").split(/\r?\n/);
  const updated = updateYamlFlagsLines(lines, flags, remove);
  fs.writeFileSync(yamlPath, updated.join("\n"));
  return flags;
}

/**
 * Snapshot the YAML content before the sanitizer flags are injected.
 * Restoring from this snapshot is exact — it can never drop flags the
 * project already carried (which a subtractive revert would).
 *
 * @returns {string|null} the file content, or null when it could not be read
 */
function snapshotYaml(yamlPath) {
  try {
    return fs.readFileSync(yamlPath, "utf8");
  } catch (_e) {
    return null;
  }
}

/**
 * Restore a snapshot taken by snapshotYaml(). Falls back to a subtractive
 * revert (the inverse of updateSanitizerFlags' inject step) when no snapshot
 * exists — e.g. when the pre-injection read failed.
 *
 * @returns {boolean} true when the YAML was written back
 */
function restoreYamlSnapshot(yamlPath, snapshot, sanitizerType, compiler) {
  if (typeof snapshot === "string") {
    try {
      fs.writeFileSync(yamlPath, snapshot);
      return true;
    } catch (_e) {
      return false;
    }
  }
  try {
    updateSanitizerFlags(yamlPath, sanitizerType, compiler, true);
    return true;
  } catch (_e) {
    return false;
  }
}

// ─── Stale-run recovery ──────────────────────────────────────────────────────

/**
 * Per-user state dir for the recovery marker (`~/.tizen-sdk-skills/sanitizer`,
 * overridable via TIZEN_SANITIZER_STATE_DIR for tests and sandboxes). Never
 * inside the project — a leftover marker holds a copy of the project YAML and
 * must not be a file a `git add -A` can pick up — and never the shared OS
 * temp dir, where another local user could pre-create a predictable path and
 * have the next `start` inject chosen cflags/ldflags into the build.
 */
function sanitizerStateDir() {
  return (
    process.env.TIZEN_SANITIZER_STATE_DIR ||
    path.join(os.homedir(), ".tizen-sdk-skills", "sanitizer")
  );
}

function yamlMarkerPath(projectDir) {
  const hash = crypto.createHash("sha1").update(projectDir).digest("hex");
  return path.join(sanitizerStateDir(), `yaml-marker-${hash}.json`);
}

function saveYamlMarker(projectDir, yamlPath, content) {
  try {
    fs.mkdirSync(sanitizerStateDir(), { recursive: true, mode: 0o700 });
    // mkdirSync only applies the mode when it creates the dir — tighten a
    // pre-existing one too.
    fs.chmodSync(sanitizerStateDir(), 0o700);
    const markerPath = yamlMarkerPath(projectDir);
    fs.writeFileSync(markerPath, JSON.stringify({ yamlPath, content }), {
      mode: 0o600,
    });
    // writeFileSync's mode is filtered by the process umask; chmod makes the
    // user-only guarantee hold regardless of it.
    fs.chmodSync(markerPath, 0o600);
  } catch (_e) {
    // Without the marker a rerun cannot auto-recover; the subtractive
    // fallback in restoreYamlSnapshot and a manual revert remain available.
  }
}

function loadYamlMarker(projectDir) {
  try {
    return JSON.parse(
      fs.readFileSync(yamlMarkerPath(projectDir), { encoding: "utf8" }),
    );
  } catch (_e) {
    return null;
  }
}

function deleteYamlMarker(projectDir) {
  try {
    fs.unlinkSync(yamlMarkerPath(projectDir));
  } catch (_e) {
    // already gone
  }
}

/**
 * Recover from a stale `start` run: when a previous start died mid-build,
 * the injected sanitizer flags may still sit in the project YAML. If the
 * marker left by that run exists, restore the recorded pre-injection
 * content first, so the rerun starts from a clean YAML instead of
 * snapshotting and preserving the stale flags.
 *
 * The marker is only applied while the current YAML is still the recorded
 * content — either as-is or with exactly the sanitizer flags this module
 * injects on top. Anything else means the user edited the YAML after the
 * stale run, and a blind restore would revert those edits; the marker is
 * discarded instead, and the caller warns about it (the stale run may have
 * left sanitizer flags in the YAML that only the user can now sort out).
 *
 * @returns {{markerFound: boolean, applied: boolean}}
 */
function recoverFromStaleSession(projectDir, yamlPath, compiler) {
  const marker = loadYamlMarker(projectDir);
  if (!marker || typeof marker.content !== "string") {
    return { markerFound: false, applied: false };
  }
  if (marker.yamlPath && marker.yamlPath !== yamlPath) {
    return { markerFound: true, applied: false };
  }
  let current;
  try {
    current = fs.readFileSync(yamlPath, "utf8");
  } catch (_e) {
    return { markerFound: true, applied: false };
  }
  const normalize = (s) => s.replace(/\r\n/g, "\n");
  const clean = normalize(marker.content);
  const candidates = [clean];
  const flagSets = SANITIZER_FLAGS[compiler] || {};
  for (const type of ["asan", "lsan"]) {
    if (Array.isArray(flagSets[type])) {
      candidates.push(
        normalize(
          updateYamlFlagsLines(
            clean.split(/\r?\n/),
            flagSets[type],
            false,
          ).join("\n"),
        ),
      );
    }
  }
  if (!candidates.includes(normalize(current))) {
    deleteYamlMarker(projectDir);
    return { markerFound: true, applied: false };
  }
  try {
    fs.writeFileSync(yamlPath, marker.content);
  } catch (_e) {
    return { markerFound: true, applied: false };
  }
  deleteYamlMarker(projectDir);
  return { markerFound: true, applied: true };
}

// ─── Preconditions ───────────────────────────────────────────────────────────

/**
 * A session is only allowed when ALL hold:
 *   1. the project is a native Tizen project (tizen_native_project.yaml);
 *   2. build type is Debug (sanitizer builds need debug info);
 *   3. compiler is gcc or llvm (read from the YAML);
 *   4. toolchain/platform rule: llvm <= 9.0, gcc >= 10.0 — the toolchains
 *      that shipped sanitizer-capable runtimes in each platform release.
 *
 * @returns {{yamlPath: string, compiler: string}|{failure: object}}
 */
function checkPreConditions(projectDir, sanitizerType, startTime) {
  const validation = (message, suggestedFix) => ({
    failure: failureEnvelope(
      makeError(
        "SANITIZER_VALIDATION_FAILED",
        "invalid_parameters",
        message,
        suggestedFix,
      ),
      startTime,
    ),
  });

  const yamlPath = findNativeYaml(projectDir);
  if (!yamlPath) {
    return validation(
      `${projectDir} is not a native Tizen project (${NATIVE_YAML_FILE} not found). ` +
        "ASan/LSan profiling works only for native C/C++ projects — not web, .NET or Flutter projects.",
      `node sanitizer-cli.js start --project <native-project-dir> --type ${sanitizerType}`,
    );
  }

  const info = readNativeYamlInfo(yamlPath);
  const buildType = (info.buildType || "Debug").toLowerCase();
  if (buildType !== "debug") {
    return validation(
      `Build type in ${NATIVE_YAML_FILE} is "${info.buildType || "not set"}" — ` +
        "sanitizer builds require Debug (debug info is mandatory for symbolized reports).",
      `Set build_type: Debug in ${NATIVE_YAML_FILE}, then re-run.`,
    );
  }

  const compiler = (info.compiler || "").toLowerCase();
  if (compiler !== "gcc" && compiler !== "llvm") {
    return validation(
      `Compiler in ${NATIVE_YAML_FILE} is "${info.compiler || "not set"}" — must be "gcc" or "llvm".`,
      `Set compiler: gcc (TIZEN >= 10.0) or llvm (TIZEN <= 9.0) in ${NATIVE_YAML_FILE}.`,
    );
  }

  if (info.platformVersion) {
    const platform = info.platformVersion.replace(/^tizen-?/i, "");
    if (compiler === "llvm" && compareVersions(platform, "9.0") > 0) {
      return validation(
        `LLVM sanitizer builds are supported only for platform <= 9.0 (project targets ` +
          `${info.platformVersion}) — switch compiler to gcc for this platform.`,
        null,
      );
    }
    if (compiler === "gcc" && compareVersions(platform, "10.0") < 0) {
      return validation(
        `GCC sanitizer builds are supported only for platform >= 10.0 (project targets ` +
          `${info.platformVersion}) — switch compiler to llvm for this platform.`,
        null,
      );
    }
  }

  return { yamlPath, compiler };
}

// ─── Device operations ───────────────────────────────────────────────────────

/**
 * Resolve the sdb binary and the target serial; query the device's
 * `sdk_toolpath` capability — the on-device root where sanitizer logs and the
 * final report are written.
 *
 * @returns {{sdbPath, serial, sdkToolpath}|{failure: object}}
 */
function setDeviceConfigs(sanitizerType, deviceSerial, startTime) {
  const sdbPath = resolveSdbBinary();
  if (!sdbPath) {
    return {
      failure: failureEnvelope(
        makeError(
          "SANITIZER_SDB_UNAVAILABLE",
          "io_error",
          "sdb not found — install the Tizen SDK first (tizen-sdk-install skill).",
          null,
        ),
        startTime,
      ),
    };
  }
  const target = resolveSerial(sdbPath, deviceSerial || null);
  if (target.errorCategory) {
    return {
      failure: failureEnvelope(
        makeError(
          target.errorCategory === "multiple_devices"
            ? "SANITIZER_MULTIPLE_DEVICES"
            : "SANITIZER_DEVICE_NOT_FOUND",
          target.errorCategory,
          target.message,
          target.errorCategory === "multiple_devices"
            ? `node sanitizer-cli.js start --project <dir> --type ${sanitizerType} --device <serial>`
            : null,
        ),
        startTime,
      ),
    };
  }
  let output;
  try {
    output = runSdb(
      sdbPath,
      `-s "${target.serial}" shell get-capability sdk_toolpath`,
      { timeout: 15000 },
    ).trim();
  } catch (_e) {
    output = "";
  }
  const sdkToolpath = sanitizeDevicePath(
    String(output).split(/\r?\n/)[0].trim(),
  );
  if (!sdkToolpath) {
    return {
      failure: failureEnvelope(
        makeError(
          "SANITIZER_DEVICE_NOT_READY",
          "io_error",
          `Could not read the sdk_toolpath capability from device ${target.serial} — ` +
            "is it a connected Tizen device? Emulators are not supported by this workflow.",
          null,
        ),
        startTime,
      ),
    };
  }
  return { sdbPath, serial: target.serial, sdkToolpath };
}

function sdbShell(sdbPath, serial, command, timeout) {
  return runSdb(sdbPath, `-s "${serial}" shell ${command}`, { timeout });
}

/**
 * Best-effort check for llvm-symbolizer on the device. The binary ships in
 * the SDK's tools/user-demand/symbolizer_<version>_<arch>.tar.gz (package
 * "symbolizer"; arch armel for armv7l, i386 for i586/i686, x86_64 — no
 * aarch64 build). Extracted on the host and pushed to /usr/bin on the
 * device, it makes reports arrive already symbolized with file:line:column.
 * Emits a warning — not an error — when absent, so a missing binary
 * degrades report quality instead of blocking the run.
 */
function checkSymbolizer(sdbPath, serial, warnings) {
  try {
    sdbShell(
      sdbPath,
      serial,
      "ls /usr/bin/llvm-symbolizer* /usr/lib/llvm-*/bin/llvm-symbolizer* 2>/dev/null",
      10000,
    );
  } catch (_e) {
    warnings.push(
      `llvm-symbolizer was not found on device ${serial} — the report ` +
        "arrives unsymbolized (addresses instead of file:line). The binary " +
        "ships in the SDK's tools/user-demand/symbolizer_<version>_<arch>.tar.gz " +
        "(armel for armv7l, i386 for i586/i686, x86_64; no aarch64 build): " +
        "extract it on the host and sdb push it to /usr/bin on the device. " +
        "Requires root (sdb root on) and a writable root filesystem " +
        "— this procedure is not yet verified on a real device. Note: the " +
        "sanitizer launch options do not set ASAN_SYMBOLIZER_PATH, so the " +
        "binary must be found via PATH.",
    );
  }
}

/**
 * Launch the instrumented app:
 *   sdb shell launch_app <pkgId> "__AUL_SDK__ ASAN <options>"
 * The `__AUL_SDK__ ASAN` prefix is the Tizen application-launch framework
 * (AUL) convention that forwards environment variables into the launched
 * process.
 *
 * @returns {{launchOptions: string, launchOutput: string}|{failure: object}}
 */
function launchInstrumentedApp(
  sdbPath,
  serial,
  pkgId,
  sanitizerType,
  compiler,
  sdkToolpath,
  startTime,
) {
  const options = launchOptionsFor(sanitizerType, compiler, sdkToolpath);
  const launchArgs = options
    ? `launch_app ${pkgId} "__AUL_SDK__ ASAN ${options}"`
    : `launch_app ${pkgId}`;
  try {
    const output = sdbShell(sdbPath, serial, launchArgs, 30000).trim();
    return {
      launchOptions: options || "(runtime defaults)",
      launchOutput: output,
    };
  } catch (error) {
    return {
      failure: failureEnvelope(
        makeError(
          "SANITIZER_APP_LAUNCH_FAILED",
          "io_error",
          `Failed to launch "${pkgId}" on ${serial}: ${error.stderr || error.message}`,
          null,
        ),
        startTime,
      ),
    };
  }
}

// ─── Report collation / pull / cleanup ───────────────────────────────────────

function remoteLogDir(sdkToolpath) {
  return `${sdkToolpath}/${LOG_DIR_NAME}`;
}

/** Synchronous sleep — the runner is a one-shot CLI process. */
function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Collate the device-side logs into `<sdk_toolpath>/reportASAN.txt`.
 * GCC writes per-PID `asan.log.<pid>` files that must be concatenated (after
 * a 2 s flush heuristic — a very chatty run could still be flushing); LLVM
 * already produced a single report file.
 *
 * @returns {boolean} true when a report file exists on the device
 */
function collateReport(sdbPath, serial, compiler, sdkToolpath, warnings) {
  const logDir = remoteLogDir(sdkToolpath);
  if (compiler === "gcc") {
    sleepSync(GCC_FLUSH_DELAY_MS);
    try {
      const ls = sdbShell(sdbPath, serial, `ls ${logDir}/`, 15000);
      if (!ls.trim()) return false;
      sdbShell(
        sdbPath,
        serial,
        `cat ${logDir}/${LOG_BASE_NAME}.* > ${sdkToolpath}/${REPORT_REMOTE_NAME}`,
        30000,
      );
      return true;
    } catch (error) {
      warnings.push(`Report collation on device failed: ${error.message}`);
      return false;
    }
  }
  try {
    const ls = sdbShell(
      sdbPath,
      serial,
      `ls ${sdkToolpath}/${REPORT_REMOTE_NAME}`,
      15000,
    );
    return Boolean(ls.trim());
  } catch (_e) {
    return false;
  }
}

/**
 * Pull the report from the device into the project directory.
 *
 * @returns {{localPath: string}|{failure: object}}
 */
function pullReport(sdbPath, serial, sdkToolpath, projectDir, startTime) {
  const localPath = path.join(projectDir, REPORT_REMOTE_NAME);
  try {
    runSdb(
      sdbPath,
      `-s "${serial}" pull "${sdkToolpath}/${REPORT_REMOTE_NAME}" "${localPath}"`,
      { timeout: 60000 },
    );
    if (!fs.existsSync(localPath) || fs.statSync(localPath).size === 0) {
      return {
        failure: failureEnvelope(
          makeError(
            "SANITIZER_REPORT_PULL_FAILED",
            "io_error",
            "sdb pull completed but the report file is missing or empty locally.",
            null,
          ),
          startTime,
        ),
      };
    }
    return { localPath };
  } catch (error) {
    return {
      failure: failureEnvelope(
        makeError(
          "SANITIZER_REPORT_PULL_FAILED",
          "io_error",
          `sdb pull of ${REPORT_REMOTE_NAME} failed: ${error.stderr || error.message}`,
          null,
        ),
        startTime,
      ),
    };
  }
}

/**
 * Delete the device-side logs / report and uninstall the instrumented
 * package (`pkgcmd -u -n <pkgId>`). Both steps are non-fatal.
 */
function cleanupDevice(
  sdbPath,
  serial,
  compiler,
  sdkToolpath,
  pkgId,
  warnings,
) {
  const logDir = remoteLogDir(sdkToolpath);
  try {
    const rm =
      compiler === "gcc"
        ? `rm -rf ${logDir} && rm -f ${sdkToolpath}/${REPORT_REMOTE_NAME}`
        : `rm -f ${sdkToolpath}/${REPORT_REMOTE_NAME}`;
    sdbShell(sdbPath, serial, rm, 15000);
  } catch (error) {
    warnings.push(`Device cleanup failed (non-fatal): ${error.message}`);
  }
  if (pkgId) {
    try {
      sdbShell(sdbPath, serial, `pkgcmd -u -n ${pkgId}`, 30000);
    } catch (error) {
      warnings.push(
        `Uninstalling the instrumented package "${pkgId}" failed (non-fatal): ` +
          `${error.stderr || error.message}`,
      );
    }
  }
}

// ─── Report parsing (the webview parser, now feeding the agent instead) ──────

/**
 * Parse one `#N …` stack frame line. Three formats are recognised:
 *   `in <func> in file <path>:<line>:<column>`  → user code, full coordinates
 *   `in <func> in file <path>:<line>`           → user code, column 0
 *   `(<module>+<offset>)`                        → system frame
 * Anything else falls into a coarse word-split fallback.
 */
function parseStackTraceLine(line) {
  const frame = { is_user_code: false, raw: line.trim() };
  let m = line.match(/in\s+(\S+)\s+in\s+file\s+(.+?):(\d+):(\d+)\s*$/);
  if (m) {
    return Object.assign(frame, {
      function: m[1],
      file: m[2],
      line: parseInt(m[3], 10),
      column: parseInt(m[4], 10),
      is_user_code: true,
      location: `${m[2]}:${m[3]}:${m[4]}`,
    });
  }
  m = line.match(/in\s+(\S+)\s+in\s+file\s+(.+?):(\d+)\s*$/);
  if (m) {
    return Object.assign(frame, {
      function: m[1],
      file: m[2],
      line: parseInt(m[3], 10),
      column: 0,
      is_user_code: true,
      location: `${m[2]}:${m[3]}`,
    });
  }
  m = line.match(/\(?([^\s()]+?)\+(0x[0-9a-fA-F]+|[0-9a-fA-F]+)\)?\s*$/);
  if (m) {
    return Object.assign(frame, {
      module: m[1],
      offset: m[2],
      location: `${m[1]}+${m[2]}`,
    });
  }
  const words = line.trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) frame.function = words[words.length - 1];
  return frame;
}

/**
 * Parse a pulled reportASAN.txt (raw, already-symbolized ASan/LSan output).
 * One session's report may contain several errors — possible because
 * `halt_on_error=false` keeps the process alive — so the report is split on
 * the `==ABORTING` marker, each chunk classified and its sub-errors (blank
 * line separated) reduced to title + subtitle + stack frames.
 */
function parseSanitizerReport(text) {
  const errors = [];
  const chunks = String(text || "").split(/^==ABORTING\s*$/m);
  for (const chunk of chunks) {
    if (!chunk.trim()) continue;

    let errorType = null;
    let title = null;
    for (const line of chunk.split(/\r?\n/)) {
      let m = line.match(/AddressSanitizer:\s*(.+)$/);
      if (m) {
        errorType = "asan";
        title = m[1].trim().split(/\s+/).slice(0, 2).join(" ");
        break;
      }
      m = line.match(/LeakSanitizer:\s*(.+)$/);
      if (m) {
        errorType = "lsan";
        title = m[1].trim();
        break;
      }
    }
    if (!errorType) continue;

    const subErrors = [];
    for (const block of chunk.split(/\n\s*\n/)) {
      const lines = block.split(/\r?\n/);
      const frames = [];
      let subtitle = null;
      for (const line of lines) {
        if (/^\s*#\d+\s/.test(line)) {
          if (frames.length < MAX_FRAMES_PER_ERROR) {
            frames.push(parseStackTraceLine(line));
          }
          continue;
        }
        if (subtitle === null && line.trim()) {
          const t = line.trim();
          if (errorType === "asan" && /thread/.test(t)) {
            subtitle = t.replace(/:$/, "");
          } else if (errorType === "lsan" && /leak of/.test(t)) {
            subtitle = t;
          }
        }
      }
      if (frames.length > 0 || subtitle) {
        subErrors.push({
          subtitle: subtitle || title || "",
          stack_frames: frames,
        });
      }
      if (errors.length >= MAX_REPORT_ERRORS) break;
    }

    const userCodeLocations = [];
    for (const sub of subErrors) {
      for (const f of sub.stack_frames) {
        if (f.is_user_code && !userCodeLocations.includes(f.location)) {
          userCodeLocations.push(f.location);
        }
      }
    }
    errors.push({
      error_type: errorType,
      title: title || "(unclassified error)",
      subtitle: subErrors.length > 0 ? subErrors[0].subtitle : "",
      sub_errors: subErrors,
      user_code_locations: userCodeLocations,
    });
    if (errors.length >= MAX_REPORT_ERRORS) break;
  }
  return {
    error_count: errors.length,
    errors,
    truncated:
      String(text || "").split(/^==ABORTING\s*$/m).length - 1 > errors.length,
  };
}

/** One-screen summary the agent can relay verbatim to the user. */
function summarizeReport(parsed) {
  const lines = [];
  lines.push(
    parsed.error_count === 0
      ? "No sanitizer errors were found in the report."
      : `${parsed.error_count} sanitizer error(s) found:`,
  );
  parsed.errors.forEach((e, i) => {
    lines.push(
      `  ${i + 1}. [${e.error_type.toUpperCase()}] ${e.title}` +
        (e.subtitle ? ` — ${e.subtitle}` : ""),
    );
    for (const loc of e.user_code_locations.slice(0, 3)) {
      lines.push(`       at ${loc}`);
    }
  });
  return lines.join("\n");
}

// ─── Start / stop / analyze ──────────────────────────────────────────────────

/**
 * Start a sanitizer profiling session: validate → inject flags → build →
 * install → revert YAML → launch. The instrumented package stays installed
 * and the app keeps running until stop() is called.
 *
 * @param {object} opts
 * @param {string} opts.projectDir - absolute path to the native project
 * @param {string} opts.sanitizerType - 'asan' | 'lsan' ('address'/'leak' ok)
 * @param {string} [opts.deviceSerial] - target device (auto-select when omitted)
 */
async function startSanitizer(opts) {
  const startTime = Date.now();
  try {
    const sanitizerType = normalizeSanitizerType(opts.sanitizerType);
    if (!sanitizerType) {
      return failureEnvelope(
        makeError(
          "SANITIZER_UNKNOWN_TYPE",
          "invalid_parameters",
          `Unknown sanitizer type "${opts.sanitizerType}" — use "asan" (address) or "lsan" (leak).`,
          "node sanitizer-cli.js start --project <dir> --type asan",
        ),
        startTime,
      );
    }
    const projectDir = path.resolve(opts.projectDir || "");
    if (!opts.projectDir || !fs.existsSync(projectDir)) {
      return failureEnvelope(
        makeError(
          "SANITIZER_PROJECT_NOT_FOUND",
          "invalid_parameters",
          `Project directory does not exist: ${projectDir}`,
          "node sanitizer-cli.js start --project <absolute-project-dir> --type asan",
        ),
        startTime,
      );
    }

    const pre = checkPreConditions(projectDir, sanitizerType, startTime);
    if (pre.failure) return pre.failure;
    const { yamlPath, compiler } = pre;

    const device = setDeviceConfigs(
      sanitizerType,
      opts.deviceSerial,
      startTime,
    );
    if (device.failure) return device.failure;
    const { sdbPath, serial, sdkToolpath } = device;

    const pkgId = sanitizePkgId(parseManifestPackageId(projectDir));
    if (!pkgId) {
      return failureEnvelope(
        makeError(
          "SANITIZER_VALIDATION_FAILED",
          "invalid_parameters",
          `Could not read the package id from tizen-manifest.xml in ${projectDir}.`,
          null,
        ),
        startTime,
      );
    }

    const warnings = [];
    const recovery = recoverFromStaleSession(projectDir, yamlPath, compiler);
    if (recovery.applied) {
      warnings.push(
        `Recovered from a stale sanitizer run — sanitizer flags left in ` +
          `${NATIVE_YAML_FILE} by an earlier start that died mid-build were removed.`,
      );
    } else if (recovery.markerFound) {
      warnings.push(
        `A recovery marker from an earlier start that died mid-build was found but ` +
          `not applied (${NATIVE_YAML_FILE} changed since) — review the file and ` +
          `remove any sanitizer flags (-fsanitize=…, -static-libasan/-static-liblsan) ` +
          `the interrupted run may have left.`,
      );
    }
    checkSymbolizer(sdbPath, serial, warnings);

    // Inject → build → install → revert: the flags touch the project YAML
    // only long enough to produce the instrumented build. The YAML is
    // restored from an exact pre-injection snapshot right after the build —
    // before install — so a failed build or install never leaves the flags
    // behind, and sanitizer flags the project already carried survive. The
    // pre-injection content is also persisted in a marker file before the
    // flags are written, so if the process dies mid-build a rerun of start
    // restores the clean YAML first (recoverFromStaleSession above) and the
    // stale flags never survive the crash.
    const yamlSnapshot = snapshotYaml(yamlPath);
    saveYamlMarker(projectDir, yamlPath, yamlSnapshot);
    const injectedFlags = updateSanitizerFlags(
      yamlPath,
      sanitizerType,
      compiler,
      false,
    );
    let build;
    try {
      build = await buildProject(
        projectDir,
        "Debug",
        undefined,
        undefined,
        false,
        "tizen-sdk sanitizer build",
      );
    } finally {
      // Restore immediately after the build (install not needed to revert).
      // The recovery marker is only dropped once the clean content is back
      // on disk — it must survive a failed restore for the next rerun.
      if (
        restoreYamlSnapshot(yamlPath, yamlSnapshot, sanitizerType, compiler)
      ) {
        deleteYamlMarker(projectDir);
      }
    }
    if (build.status !== "success") {
      return build;
    }
    const artifact = (
      build.result && build.result.artifacts ? build.result.artifacts : []
    ).find((a) => /\.(tpk|rpm)$/i.test(a.path));
    if (!artifact) {
      return failureEnvelope(
        makeError(
          "SANITIZER_BUILD_ARTIFACT_MISSING",
          "io_error",
          "The sanitizer build succeeded but produced no .tpk artifact.",
          null,
        ),
        startTime,
      );
    }

    const install = await installApp(
      artifact.path,
      serial,
      false,
      "tizen-sdk sanitizer install",
    );
    if (install.status !== "success") {
      return install;
    }

    const launch = launchInstrumentedApp(
      sdbPath,
      serial,
      pkgId,
      sanitizerType,
      compiler,
      sdkToolpath,
      startTime,
    );
    if (launch.failure) return launch.failure;

    saveSession({
      projectDir,
      sanitizerType,
      compiler,
      pkgId,
      serial,
      sdkToolpath,
      yamlPath,
      artifactPath: artifact.path,
      startedAt: new Date().toISOString(),
    });

    return baseEnvelope(
      {
        sanitizer_type: sanitizerType,
        project_dir: projectDir,
        compiler,
        package_id: pkgId,
        device_serial: serial,
        sdk_toolpath: sdkToolpath,
        injected_flags: injectedFlags,
        launch_options: launch.launchOptions,
        artifact_path: artifact.path,
        message:
          `Profiling running: "${pkgId}" (${sanitizerType.toUpperCase()}, ${compiler}) is instrumented and ` +
          `running on ${serial}. Exercise the app, then run the stop action to collect the report.`,
      },
      warnings,
      startTime,
    );
  } catch (error) {
    return failureEnvelope(
      makeError("SANITIZER_EXECUTION_ERROR", "execution_error", error.message),
      startTime,
    );
  }
}

/**
 * Stop the session: collate + pull the report, clean up the device, uninstall
 * the instrumented package, parse the report and return its structure.
 *
 * @param {object} opts
 * @param {string} [opts.projectDir] - project (session file provides the rest)
 * @param {string} [opts.sanitizerType] - asan | lsan (falls back to session)
 * @param {string} [opts.deviceSerial] - device (falls back to session)
 */
async function stopSanitizer(opts) {
  const startTime = Date.now();
  try {
    const projectDir = path.resolve(opts.projectDir || "");
    const session = loadSession(projectDir);
    if (!opts.projectDir || !fs.existsSync(projectDir) || !session) {
      return failureEnvelope(
        makeError(
          "SANITIZER_NO_SESSION",
          "invalid_parameters",
          !session && opts.projectDir && fs.existsSync(projectDir)
            ? `No sanitizer session is running for ${projectDir} — run the start action first.`
            : `Project directory does not exist: ${projectDir}`,
          "node sanitizer-cli.js start --project <dir> --type asan",
        ),
        startTime,
      );
    }

    const sanitizerType =
      normalizeSanitizerType(opts.sanitizerType) || session.sanitizerType;
    const compiler = session.compiler;
    const warnings = [];

    const device = setDeviceConfigs(
      sanitizerType,
      opts.deviceSerial || session.serial,
      startTime,
    );
    if (device.failure) return device.failure;
    const { sdbPath, serial, sdkToolpath } = device;

    const reportGenerated = collateReport(
      sdbPath,
      serial,
      compiler,
      sdkToolpath,
      warnings,
    );

    let localPath = null;
    let parsed = { error_count: 0, errors: [], truncated: false };
    if (reportGenerated) {
      const pull = pullReport(
        sdbPath,
        serial,
        sdkToolpath,
        projectDir,
        startTime,
      );
      if (pull.failure) {
        cleanupDevice(
          sdbPath,
          serial,
          compiler,
          sdkToolpath,
          session.pkgId,
          warnings,
        );
        deleteSession(projectDir);
        if (warnings.length) pull.failure.warnings = warnings;
        return pull.failure;
      }
      localPath = pull.localPath;
      parsed = parseSanitizerReport(fs.readFileSync(localPath, "utf8"));
    }

    cleanupDevice(
      sdbPath,
      serial,
      compiler,
      sdkToolpath,
      session.pkgId,
      warnings,
    );
    deleteSession(projectDir);

    return baseEnvelope(
      {
        sanitizer_type: sanitizerType,
        project_dir: projectDir,
        device_serial: serial,
        package_id: session.pkgId,
        report_generated: reportGenerated,
        report_path: localPath,
        error_count: parsed.error_count,
        errors: parsed.errors,
        truncated: parsed.truncated,
        summary: reportGenerated
          ? summarizeReport(parsed)
          : `Profiling completed. No ${sanitizerType === "asan" ? "memory errors" : "memory leaks"} were found.`,
      },
      warnings,
      startTime,
    );
  } catch (error) {
    return failureEnvelope(
      makeError("SANITIZER_EXECUTION_ERROR", "execution_error", error.message),
      startTime,
    );
  }
}

/**
 * Parse an existing report file (replaces the extension's webview panel —
 * the agent renders the parsed structure for the user).
 *
 * @param {object} opts
 * @param {string} opts.reportPath - path to reportASAN.txt
 */
function analyzeSanitizerReport(opts) {
  const startTime = Date.now();
  try {
    const reportPath = path.resolve(opts.reportPath || "");
    if (!opts.reportPath || !fs.existsSync(reportPath)) {
      return failureEnvelope(
        makeError(
          "SANITIZER_REPORT_NOT_FOUND",
          "invalid_parameters",
          `Report file does not exist: ${reportPath}`,
          "node sanitizer-cli.js analyze --report <projectDir>/reportASAN.txt",
        ),
        startTime,
      );
    }
    const text = fs.readFileSync(reportPath, "utf8");
    const parsed = parseSanitizerReport(text);
    return baseEnvelope(
      {
        report_path: reportPath,
        sanitizer_type: /LeakSanitizer/.test(text)
          ? "lsan"
          : /AddressSanitizer/.test(text)
            ? "asan"
            : null,
        error_count: parsed.error_count,
        errors: parsed.errors,
        truncated: parsed.truncated,
        summary: summarizeReport(parsed),
      },
      [],
      startTime,
    );
  } catch (error) {
    return failureEnvelope(
      makeError("SANITIZER_EXECUTION_ERROR", "execution_error", error.message),
      startTime,
    );
  }
}

module.exports = {
  COMMAND,
  NATIVE_YAML_FILE,
  SANITIZER_FLAGS,
  REPORT_REMOTE_NAME,
  launchOptionsFor,
  normalizeSanitizerType,
  findNativeYaml,
  readNativeYamlInfo,
  updateYamlFlagsLines,
  updateSanitizerFlags,
  snapshotYaml,
  restoreYamlSnapshot,
  yamlMarkerPath,
  sanitizerStateDir,
  saveYamlMarker,
  loadYamlMarker,
  deleteYamlMarker,
  recoverFromStaleSession,
  checkPreConditions,
  parseStackTraceLine,
  parseSanitizerReport,
  summarizeReport,
  sessionPath,
  saveSession,
  loadSession,
  deleteSession,
  setDeviceConfigs,
  startSanitizer,
  stopSanitizer,
  analyzeSanitizerReport,
};
