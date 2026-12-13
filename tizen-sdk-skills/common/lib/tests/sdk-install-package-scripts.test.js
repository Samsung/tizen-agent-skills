// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Package install scripts (install.sh / install.bat inside each SDK package
 * zip), which the SDK installers used to drop without running.
 *
 * Bash (run in a throwaway SDK folder with fixture scripts):
 *   - reviewed scripts run with INSTALLED_PATH, stdin closed, in a temp dir
 *   - a failing script is a warning, never a failed install
 *   - scripts that need sudo are kept under .package/admin-scripts and their
 *     command is printed (PACKAGE_SCRIPT_NEEDS_ADMIN=), also by --status
 *   - the printed command runs the script and then removes it, passing the
 *     variables the scripts read (TSUDO, OS_NAME)
 *   - the updater keeps the scripts and runs them too, and its result
 *     marker carries the pending commands, so the agent's Phase 1 envelope
 *     (built from the marker, not the updater's stdout) warns about them
 *   - shortcut / IDE / unreviewed scripts are removed without running
 *
 * PowerShell (source guards; no pwsh on every CI host):
 *   - the shared worker keeps install.bat only when the SDK installer or
 *     the updater asks, and both handle the kept scripts
 *   - the same three kinds, with tidlc skipped (it writes the machine PATH
 *     with setx -m, which copies the user PATH and truncates past 1024 chars)
 *   - -Status / -Wait print the pending admin commands
 *
 * Run: node lib/tests/sdk-install-package-scripts.test.js
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

console.log("=== SDK installer package install scripts tests ===\n");

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok && detail) console.log(`     ${detail}`);
}

const scriptDir = path.join(
  __dirname,
  "..",
  "..",
  "scripts",
  "tizen-sdk-install",
);
const sh = path.join(scriptDir, "tizen-sdk-install.sh");
const commonSh = path.join(scriptDir, "..", "lib", "common.sh");

if (process.platform !== "win32") {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pkg-scripts-"));
  process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }));

  const sdk = path.join(tmp, "sdk dir");
  const pkgDir = path.join(sdk, ".package");
  fs.mkdirSync(pkgDir, { recursive: true });
  // Each fixture records that it ran, where, and with which INSTALLED_PATH.
  const fixture = (name, body = "") =>
    fs.writeFileSync(
      path.join(pkgDir, `${name}.install.sh`),
      `#!/bin/sh\necho "$(pwd)|$INSTALLED_PATH|\${TSUDO:-}" > "$INSTALLED_PATH/ran-${name}"\n${body}`,
    );
  fixture(
    "tizen-core",
    'read -r line && echo stdin-open > "$INSTALLED_PATH/stdin"\nexit 0\n',
  );
  fixture("10.0-tidlc", "exit 3\n");
  fixture("10.0-emulator-qemu-x86");
  fixture("heaptrack-prerequisites");
  fixture("emulator-supplements");
  fixture("base-ide-product");
  fixture("brand-new-package");

  const HARNESS = `
set -euo pipefail
source "${commonSh}"
eval "$(awk '/^[a-z_]+\\(\\) \\{$/{f=1} f{print} f&&/^}$/{f=0}' "${sh}")"
eval "$(grep '^HOST_PREREQ_MARKER=' "${sh}")"
host_os_id() { echo ubuntu; }
`;
  const bash = (body) =>
    spawnSync("bash", ["-c", HARNESS + body], {
      encoding: "utf8",
      env: { ...process.env, INSTALL_PATH: sdk },
      input: "should not be read\n",
    });
  const exists = (f) => fs.existsSync(path.join(sdk, f));
  const ran = (name) =>
    exists(`ran-${name}`)
      ? fs.readFileSync(path.join(sdk, `ran-${name}`), "utf8").trim()
      : null;

  console.log("--- run_package_scripts ---");
  const r = bash('run_package_scripts "$INSTALL_PATH"');
  check("exit 0 even though one script failed", r.status === 0, r.stderr);

  const core = ran("tizen-core");
  check("a reviewed script runs", core !== null);
  const [cwd, installed] = (core || "").split("|");
  check("it gets INSTALLED_PATH", installed === sdk, core);
  check(
    "it runs outside the SDK folder (scripts drop temp files in the cwd)",
    cwd && !cwd.startsWith(sdk),
    cwd,
  );
  check("its stdin is closed", !exists("stdin"));
  check(
    "a failing script is a warning with its exit code",
    ran("10.0-tidlc") !== null &&
      /10\.0-tidlc install script failed \(exit 3\)/.test(r.stderr),
    r.stderr,
  );
  check(
    "scripts needing sudo are not run",
    ran("10.0-emulator-qemu-x86") === null &&
      ran("heaptrack-prerequisites") === null,
  );
  check(
    "shortcut and unreviewed scripts are not run",
    ran("base-ide-product") === null && ran("brand-new-package") === null,
  );
  const left = fs.readdirSync(pkgDir).filter((f) => f.endsWith(".install.sh"));
  check("no script is left in .package", left.length === 0, left.join(" "));
  const adminDir = path.join(pkgDir, "admin-scripts");
  const kept = fs.existsSync(adminDir) ? fs.readdirSync(adminDir).sort() : [];
  check(
    "the sudo scripts are kept under admin-scripts",
    kept.join(" ") ===
      "10.0-emulator-qemu-x86.install.sh emulator-supplements.install.sh heaptrack-prerequisites.install.sh",
    kept.join(" "),
  );

  const lines = r.stdout
    .split("\n")
    .filter((l) => l.startsWith("PACKAGE_SCRIPT_NEEDS_ADMIN="));
  check("one command per sudo script on stdout", lines.length === 3, r.stdout);
  const qemuCmd = lines.find((l) => l.includes("qemu")) || "";
  const heapCmd = lines.find((l) => l.includes("heaptrack")) || "";
  check(
    "only the *-prerequisites command sets TSUDO=sudo",
    heapCmd.includes("TSUDO=sudo ") && !qemuCmd.includes("TSUDO"),
    lines.join("\n"),
  );
  const kvmCmd = lines.find((l) => l.includes("emulator-supplements")) || "";
  check(
    "emulator-supplements gets OS_NAME (it enables the KVM service at boot only on ubuntu)",
    kvmCmd.includes("OS_NAME=ubuntu ") && !qemuCmd.includes("OS_NAME"),
    lines.join("\n"),
  );

  console.log("\n--- --status ---");
  const st = bash("print_status");
  check(
    "--status repeats the pending commands",
    st.stdout
      .split("\n")
      .filter((l) => l.startsWith("PACKAGE_SCRIPT_NEEDS_ADMIN=")).length === 3,
    st.stdout,
  );
  fs.writeFileSync(path.join(sdk, ".install-running"), "");
  const busy = bash("print_status");
  check(
    "not while an install is running",
    busy.stdout === "STATUS=running\n",
    busy.stdout,
  );
  fs.rmSync(path.join(sdk, ".install-running"));

  console.log("\n--- the printed command ---");
  const cmd = qemuCmd.replace(/^PACKAGE_SCRIPT_NEEDS_ADMIN=/, "");
  const run = spawnSync("bash", ["-c", cmd], { encoding: "utf8" });
  check("it exits 0", run.status === 0, run.stderr);
  check(
    "it runs the script with INSTALLED_PATH",
    (ran("10.0-emulator-qemu-x86") || "").split("|")[1] === sdk,
    ran("10.0-emulator-qemu-x86"),
  );
  check(
    "it removes the script, so --status stops reporting it",
    !fs.existsSync(path.join(adminDir, "10.0-emulator-qemu-x86.install.sh")),
  );
  // Quotes, $ and backticks in the path are not expanded when pasted, and
  // non-ASCII stays readable (bash 3.2's printf %q writes octal escapes).
  const odd = path.join(tmp, "we\"ird $HOME `x` O'Brien 홍길동");
  fs.mkdirSync(odd);
  const oddScript = path.join(odd, "p.install.sh");
  fs.writeFileSync(
    oddScript,
    'echo "$INSTALLED_PATH" > "$INSTALLED_PATH/got"\n',
  );
  const oddCmd = bash(
    `admin_script_command '${odd.replace(/'/g, "'\\''")}' p '${oddScript.replace(/'/g, "'\\''")}'`,
  ).stdout;
  const oddRun = spawnSync("bash", ["-c", oddCmd], { encoding: "utf8" });
  check(
    "paths with quotes, ', $ and backticks pass through unchanged",
    oddRun.status === 0 &&
      fs.existsSync(path.join(odd, "got")) &&
      fs.readFileSync(path.join(odd, "got"), "utf8").trim() === odd &&
      !fs.existsSync(oddScript),
    oddCmd + "\n" + oddRun.stderr,
  );
  check(
    "non-ASCII in the path stays readable",
    oddCmd.includes("홍길동"),
    oddCmd,
  );

  console.log("\n--- updater result marker ---");
  const updaterSh = path.join(
    scriptDir,
    "..",
    "tizen-update-package",
    "tizen-update-package.sh",
  );
  const marker = spawnSync(
    "bash",
    [
      "-c",
      `set -euo pipefail
source "${commonSh}"
eval "$(awk '/^[a-z_]+\\(\\) \\{$/{f=1} f{print} f&&/^}$/{f=0}' "${updaterSh}")"
FORCE=false DRY_RUN=false OUTDATED_COUNT=1 RESULT_MARKER="$SDK_PATH/.package-update-result"
write_result_marker 0 "updated 1 / skipped 0 / failed 0 / up-to-date 5 (total 6)"`,
    ],
    { encoding: "utf8", env: { ...process.env, SDK_PATH: sdk } },
  );
  check("write_result_marker exits 0", marker.status === 0, marker.stderr);
  const markerText = fs.readFileSync(
    path.join(sdk, ".package-update-result"),
    "utf8",
  );
  const {
    parseUpdateResultMarker,
    packageScriptWarnings,
  } = require("../core/sdk");
  const parsed = parseUpdateResultMarker(markerText);
  check(
    "the marker still parses",
    parsed.exit_code === 0 && parsed.summary && parsed.summary.updated === 1,
    markerText,
  );
  const fromMarker = packageScriptWarnings(markerText);
  check(
    "the marker carries one command per pending admin script",
    fromMarker.length === 2 &&
      fromMarker.some((w) => w.includes("emulator-supplements")) &&
      fromMarker.some((w) => w.includes("heaptrack-prerequisites")),
    markerText,
  );
} else {
  console.log("SKIP bash checks on Windows");
}

console.log("\n--- PowerShell (source) ---");
// The .ps1 files are checked out with CRLF.
const ps1 = fs
  .readFileSync(path.join(scriptDir, "tizen-sdk-install.ps1"), "utf8")
  .replace(/\r\n/g, "\n");
const commonPs1 = fs
  .readFileSync(path.join(scriptDir, "..", "lib", "common.ps1"), "utf8")
  .replace(/\r\n/g, "\n");
check(
  "the admin command runs the script with & and doubles ' (a space in the path stays one argument)",
  /& '\$bat'/.test(commonPs1) &&
    /\$Script -replace "'", "''"/.test(commonPs1) &&
    !/`"`"\$Script`"`"/.test(commonPs1),
);
check(
  "the worker copies install.bat only when asked",
  /if \(\$KeepInstallScript -and \(Test-Path -LiteralPath \$installScript\)\)/.test(
    commonPs1,
  ),
);
const updaterPs1 = fs
  .readFileSync(
    path.join(
      scriptDir,
      "..",
      "tizen-update-package",
      "tizen-update-package.ps1",
    ),
    "utf8",
  )
  .replace(/\r\n/g, "\n");
const updaterSh = fs.readFileSync(
  path.join(scriptDir, "..", "tizen-update-package", "tizen-update-package.sh"),
  "utf8",
);
check(
  "the SDK installer asks for the scripts and handles them",
  /-OptionalPattern "-rs-" -KeepInstallScripts/.test(ps1) &&
    /Invoke-PackageScripts -SdkPath \$Path/.test(ps1),
);
check(
  "the updater asks for the scripts and handles them (.ps1)",
  /-Total \$total -KeepInstallScripts/.test(updaterPs1) &&
    /Invoke-PackageScripts -SdkPath \$SdkPath/.test(updaterPs1),
);
const sdkJs = fs.readFileSync(
  path.join(__dirname, "..", "core", "sdk.js"),
  "utf8",
);
check(
  "the Phase 1 envelope reads the warnings from the marker",
  /const warnings = packageScriptWarnings\(markerText\);/.test(sdkJs),
);
check(
  "the .ps1 marker writer appends the pending commands",
  /foreach \(\$line in @\(Get-AdminScriptCommandLines \$SdkPath\)\) \{ \$content \+= "\$line`n" \}/.test(
    updaterPs1,
  ),
);
check(
  "the updater keeps install.sh and handles it (.sh)",
  /cp -f "\$\{STAGE\}\/install\.sh" "\$\{PKG_INFO_DIR\}\/\$\{PKG\}\.install\.sh"/.test(
    updaterSh,
  ) && /^run_package_scripts "\$SDK_PATH"$/m.test(updaterSh),
);
const otherCallers = fs
  .readdirSync(path.join(scriptDir, ".."))
  .filter(
    (d) =>
      d !== "tizen-sdk-install" && d !== "tizen-update-package" && d !== "lib",
  )
  .flatMap((d) => {
    const dir = path.join(scriptDir, "..", d);
    return fs.statSync(dir).isDirectory()
      ? fs
          .readdirSync(dir)
          .filter((f) => f.endsWith(".ps1"))
          .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
      : [];
  });
check(
  "no other installer keeps the scripts",
  otherCallers.every((src) => !src.includes("-KeepInstallScripts")),
);
const kind = (re) => (commonPs1.match(re) || [""])[0];
check(
  "run: efl-tools, *-efl-tools, tizen-core, sdb",
  /\$Pkg -eq 'efl-tools' -or \$Pkg -like '\*-efl-tools' -or \$Pkg -eq 'tizen-core' -or \$Pkg -eq 'sdb'\) \{ return 'run' \}/.test(
    commonPs1,
  ),
  kind(/.*return 'run'.*/),
);
check(
  "admin: intelhaxm only; tidlc (setx -m) is skipped",
  /if \(\$Pkg -eq 'intelhaxm'\) \{ return 'admin' \}/.test(commonPs1) &&
    !/tidlc'?\)? *\{ return/.test(commonPs1),
  kind(/.*return 'admin'.*/),
);
const invokeBody = (commonPs1.match(
  /function Invoke-PackageScripts[\s\S]*?\n}\n/,
) || [""])[0];
check(
  "the file is kept before switch rebinds $_",
  /\$file = \$_/.test(invokeBody) && !/\$_\.(Name|FullName)/.test(invokeBody),
);
check(
  "a failed script is a warning",
  /install script failed \(exit \$rc\); the package files are installed/.test(
    invokeBody,
  ),
);
check(
  "-Status and -Wait both print the pending commands",
  (ps1.match(/^\s+Write-AdminScriptCommands$/gm) || []).length === 2,
);

console.log(`\n${failures === 0 ? "All passed" : `${failures} failed`}`);
process.exit(failures ? 1 : 0);
