// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Ubuntu host prerequisites (C-Prerequisites) in tizen-sdk-install.sh.
 *
 * Runs the script's own functions in bash against a fixture pkg_list, with
 * dpkg-query, apt-cache, apt-get, id and sudo stubbed as shell functions:
 *   - parse_pkg_list keeps C-Prerequisites in column 6 and matches
 *     "[ubuntu X.Y]" conditions against the host release
 *   - without passwordless sudo the command is printed and recorded, and
 *     packages apt does not know are skipped
 *   - an empty apt index puts "apt-get update" in front of the command
 *   - as root the packages are installed and nothing is recorded
 *   - --status reports only the recorded packages that are still missing
 *   - other OSes are left alone
 *
 * Run: node lib/tests/sdk-install-host-prereq.test.js
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

console.log("=== SDK installer host prerequisites tests ===\n");

if (process.platform === "win32") {
  console.log("SKIP bash installer is not used on Windows");
  process.exit(0);
}

const script = path.join(
  __dirname,
  "..",
  "..",
  "scripts",
  "tizen-sdk-install",
  "tizen-sdk-install.sh",
);
const commonSh = path.join(path.dirname(script), "..", "lib", "common.sh");

const PKG_LIST = `Package : emu
Version : 1.0
Path : /binary/emu.zip
Install-dependency : tool, winonly [windows-64]
C-Prerequisites : libsdl1.2debian, acl,libsm6
Description : emulator

Package : ide
Version : 1.0
Path : /binary/ide.zip
C-Prerequisites : libwebkitgtk-1.0-0 [ubuntu 18.04], gone

Package : tool
Version : 1.0
Path : /binary/tool.zip
`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "host-prereq-"));
const pkgList = path.join(tmp, "pkg_list");
fs.writeFileSync(pkgList, PKG_LIST);
process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }));

// Harness: load the script's functions (not its main body), then the stubs.
// STUB_INSTALLED: packages dpkg reports installed; STUB_UID: id -u;
// STUB_SUDO_OK: 1 when sudo -n works; STUB_INDEX_EMPTY: 1 for an empty index.
const HARNESS = `
set -euo pipefail
source "${commonSh}"
eval "$(awk '/^[a-z_]+\\(\\) \\{$/{f=1} f{print} f&&/^}$/{f=0}' "${script}")"
HOST_PREREQ_MARKER=".host-prerequisites-missing"
host_release() { echo "$STUB_RELEASE"; }
dpkg-query() { case " $STUB_INSTALLED " in *" \${@: -1} "*) echo "install ok installed" ;; *) return 1 ;; esac; }
# The index stays empty until the stubbed apt-get update has run.
index_empty() { [ "\${STUB_INDEX_EMPTY:-0}" = 1 ] && [ ! -f "$INSTALL_PATH/updated" ]; }
apt-cache() {
  case "$1" in
    pkgnames) index_empty || echo acl ;;
    show) ! index_empty && [ "$2" != gone ] ;;
  esac
}
apt-get() {
  echo "apt-get $*" >> "$INSTALL_PATH/apt.log"
  [ "$1" != update ] || touch "$INSTALL_PATH/updated"
}
env() { while [[ "$1" == *=* ]]; do export "$1"; shift; done; "$@"; }
id() { echo "\${STUB_UID:-1000}"; }
sudo() {
  if [ "$1 $2" = "-n true" ]; then [ "\${STUB_SUDO_OK:-0}" = 1 ]; return; fi
  [ "$1" = -n ] && shift
  "$@"
}
`;

function run(body, env = {}) {
  const installPath = fs.mkdtempSync(path.join(tmp, "sdk-"));
  const r = spawnSync("bash", ["-c", HARNESS + body], {
    encoding: "utf8",
    env: {
      ...process.env,
      PKG_OS: "ubuntu-64",
      DRY_RUN: "false",
      INSTALL_PATH: installPath,
      STUB_RELEASE: "ubuntu 22.04",
      STUB_INSTALLED: "",
      ...env,
    },
  });
  const read = (f) => {
    const p = path.join(installPath, f);
    return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
  };
  return { ...r, read, installPath };
}

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok && detail) console.log(`     ${detail}`);
}

const parse = `parse_pkg_list "${pkgList}" "$INSTALL_PATH/db"; cat "$INSTALL_PATH/db"`;
const install = `parse_pkg_list "${pkgList}" "$INSTALL_PATH/db"; install_host_prerequisites "$INSTALL_PATH/db" emu ide tool`;

console.log("--- parse_pkg_list ---");
{
  const r = run(parse);
  const rows = Object.fromEntries(
    r.stdout
      .split("\n")
      .filter(Boolean)
      .map((l) => l.split("\t"))
      .map((c) => [c[0], c]),
  );
  check("exit 0", r.status === 0, r.stderr);
  check(
    "column 6 holds the prerequisites, commas with or without spaces",
    rows.emu?.[5] === "libsdl1.2debian acl libsm6",
    JSON.stringify(rows.emu),
  );
  check(
    "OS conditions in Install-dependency still apply",
    rows.emu?.[3] === "tool",
  );
  check(
    "an [ubuntu 18.04] item is dropped on 22.04",
    rows.ide?.[5] === "gone",
    JSON.stringify(rows.ide),
  );
  check(
    "a package without the field has an empty column 6",
    rows.tool?.[5] === "",
  );
  const r18 = run(parse, { STUB_RELEASE: "ubuntu 18.04" });
  check(
    "an [ubuntu 18.04] item is kept on 18.04",
    /\tlibwebkitgtk-1\.0-0 gone$/m.test(r18.stdout),
    r18.stdout,
  );
}

console.log("\n--- sudo needs a password ---");
{
  const r = run(install, { STUB_INSTALLED: "acl" });
  check("exit 0", r.status === 0, r.stderr);
  check(
    "the command names only the missing, known packages",
    r.stdout.trim() ===
      "HOST_PREREQUISITES_MISSING=sudo apt-get install -y libsdl1.2debian libsm6",
    r.stdout,
  );
  check(
    "an unknown package is skipped with a warning",
    /skipped: gone/.test(r.stderr),
  );
  check(
    "the packages are recorded for --status",
    r.read(".host-prerequisites-missing") === " libsdl1.2debian libsm6\n",
  );
  check("apt-get is not run", r.read("apt.log") === null);
}

console.log("\n--- empty apt index ---");
{
  const r = run(install, { STUB_INDEX_EMPTY: "1" });
  check(
    "apt-get update comes first and every package counts as missing",
    r.stdout.trim() ===
      "HOST_PREREQUISITES_MISSING=sudo apt-get update && sudo apt-get install -y libsdl1.2debian acl libsm6 gone",
    r.stdout,
  );
}
{
  const r = run(install, { STUB_INDEX_EMPTY: "1", STUB_UID: "0" });
  check(
    "as root the index is refreshed, then unknown packages are left out",
    r.read("apt.log") ===
      "apt-get update\napt-get install -y libsdl1.2debian acl libsm6\n",
    r.read("apt.log"),
  );
  check(
    "the package left out is named in a warning",
    /skipped: gone/.test(r.stderr),
  );
  check("nothing is recorded", r.read(".host-prerequisites-missing") === null);
}

console.log("\n--- root / passwordless sudo ---");
{
  const r = run(install, { STUB_UID: "0" });
  check("exit 0", r.status === 0, r.stderr);
  check(
    "apt-get installs the missing packages",
    r.read("apt.log") === "apt-get install -y libsdl1.2debian acl libsm6\n",
    r.read("apt.log"),
  );
  check(
    "nothing is printed or recorded",
    r.stdout === "" && r.read(".host-prerequisites-missing") === null,
  );
}
{
  const r = run(install, { STUB_SUDO_OK: "1" });
  check(
    "passwordless sudo installs too",
    r.read("apt.log") === "apt-get install -y libsdl1.2debian acl libsm6\n",
    r.read("apt.log"),
  );
}

console.log("\n--- dry run and other OSes ---");
{
  const r = run(install, { DRY_RUN: "true" });
  check(
    "dry run only logs the command",
    r.stdout === "" &&
      /\[DRY-RUN\].*sudo apt-get install -y/.test(r.stderr) &&
      r.read("apt.log") === null,
  );
}
{
  const r = run(install, { PKG_OS: "macos-64", STUB_UID: "0" });
  check(
    "macOS: nothing happens",
    r.stdout === "" && r.read("apt.log") === null,
  );
}

console.log("\n--- --status ---");
{
  const body = `printf 'EXIT=0\\n' > "$INSTALL_PATH/.install-result"; printf ' a b\\n' > "$INSTALL_PATH/$HOST_PREREQ_MARKER"; print_status`;
  const r = run(body, { STUB_INSTALLED: "a" });
  check(
    "reports the recorded packages still missing",
    r.stdout ===
      "STATUS=done EXIT=0\nHOST_PREREQUISITES_MISSING=sudo apt-get install -y b\n",
    r.stdout,
  );
  const all = run(body, { STUB_INSTALLED: "a b" });
  check(
    "nothing more once they are installed",
    all.stdout === "STATUS=done EXIT=0\n",
    all.stdout,
  );
  const empty = run(body, { STUB_INDEX_EMPTY: "1" });
  check(
    "an empty index puts apt-get update in front",
    empty.stdout.endsWith(
      "HOST_PREREQUISITES_MISSING=sudo apt-get update && sudo apt-get install -y a b\n",
    ),
    empty.stdout,
  );
  const unknown = `printf 'EXIT=0\\n' > "$INSTALL_PATH/.install-result"; printf ' a gone\\n' > "$INSTALL_PATH/$HOST_PREREQ_MARKER"; print_status`;
  const known = run(unknown);
  check(
    "with an apt index, packages apt does not know are left out",
    known.stdout ===
      "STATUS=done EXIT=0\nHOST_PREREQUISITES_MISSING=sudo apt-get install -y a\n",
    known.stdout,
  );
  const onlyUnknown = run(unknown, { STUB_INSTALLED: "a" });
  check(
    "no line when only unknown packages are left",
    onlyUnknown.stdout === "STATUS=done EXIT=0\n",
    onlyUnknown.stdout,
  );
  const noIndex = run(unknown, { STUB_INDEX_EMPTY: "1" });
  check(
    "without an index nothing can be checked, so every package stays",
    noIndex.stdout.endsWith(
      "HOST_PREREQUISITES_MISSING=sudo apt-get update && sudo apt-get install -y a gone\n",
    ),
    noIndex.stdout,
  );
  const plain = run(
    `printf 'EXIT=0\\n' > "$INSTALL_PATH/.install-result"; print_status`,
  );
  check(
    "no marker: status unchanged",
    plain.stdout === "STATUS=done EXIT=0\n",
    plain.stdout,
  );
}

console.log(`\n${failures === 0 ? "All passed" : `${failures} failed`}`);
process.exit(failures ? 1 : 0);
