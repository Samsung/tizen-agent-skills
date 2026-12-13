// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * The script installers (common/setup/setup.sh / setup.ps1) keep one plugin
 * cache version: after the new version is copied, the other X.Y.Z dirs under
 * the cache root are removed, and anything not named like a version stays.
 *
 * Bash runs the real helper in a temp dir. PowerShell runs it when pwsh is
 * installed; the call site is checked from source either way.
 *
 * Run: node lib/tests/setup-prune-cache.test.js
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

console.log("=== Setup plugin cache version pruning tests ===\n");

let failures = 0;
function check(name, ok, detail) {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok && detail) console.log(`  ${detail}`);
}

const setupDir = path.resolve(__dirname, "..", "..", "setup");
const KEEP = "1.12.0";

function makeCacheRoot() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "prune-cache-"));
  for (const name of ["1.10.0", "1.11.0", KEEP, "notes", "1.2"]) {
    fs.mkdirSync(path.join(root, name, "lib"), { recursive: true });
  }
  return root;
}

function left(root) {
  return fs.readdirSync(root).sort().join(",");
}

const expected = ["1.12.0", "1.2", "notes"].join(",");

if (process.platform !== "win32") {
  const root = makeCacheRoot();
  const r = spawnSync(
    "bash",
    [
      "-c",
      'source "$1/setup-lib.sh" && prune_cache_versions "$2" "$3"',
      "bash",
      setupDir,
      root,
      KEEP,
    ],
    { encoding: "utf8" },
  );
  check("bash: helper exits 0", r.status === 0, r.stderr);
  check(
    "bash: only the kept version and non-version dirs remain",
    left(root) === expected,
    left(root),
  );
  check(
    "bash: each removed version is reported",
    /stale plugin cache version: 1\.10\.0/.test(r.stdout) &&
      /stale plugin cache version: 1\.11\.0/.test(r.stdout),
    r.stdout,
  );
  fs.rmSync(root, { recursive: true, force: true });
}

const pwsh = spawnSync("pwsh", ["-NoProfile", "-Command", "exit 0"]);
if (pwsh.status === 0) {
  const root = makeCacheRoot();
  const r = spawnSync(
    "pwsh",
    [
      "-NoProfile",
      "-Command",
      `. '${path.join(setupDir, "setup-lib.ps1")}'; Remove-StaleCacheVersions '${root}' '${KEEP}'`,
    ],
    { encoding: "utf8" },
  );
  check("pwsh: helper exits 0", r.status === 0, r.stderr);
  check(
    "pwsh: only the kept version and non-version dirs remain",
    left(root) === expected,
    left(root),
  );
  fs.rmSync(root, { recursive: true, force: true });
} else {
  console.log("SKIP pwsh not installed");
}

const sh = fs.readFileSync(path.join(setupDir, "setup.sh"), "utf8");
const ps1 = fs.readFileSync(path.join(setupDir, "setup.ps1"), "utf8");
check(
  "setup.sh prunes right after the new version is copied",
  /sync_cache [^\n]+\nprune_cache_versions "\$HOST_HOME\/\$CACHE_TAIL" "\$PLUGIN_VERSION"/.test(
    sh,
  ),
);
check(
  "setup.ps1 prunes right after the new version is copied",
  /Sync-Cache [^\n]+\r?\n\s+Remove-StaleCacheVersions \(Join-Path \$script:HostHome \$script:CacheTail\) \$pluginVersion/.test(
    ps1,
  ),
);

console.log(`\n${failures === 0 ? "All passed" : `${failures} failed`}`);
process.exit(failures ? 1 : 0);
