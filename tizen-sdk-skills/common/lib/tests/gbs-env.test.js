// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * gbs-env tests: the image, the VM start arguments, the container mounts that
 * keep gbs paths equal to host paths, and how a Platform build on a Mac picks
 * the gbs shim. No VM, container or gbs run happens here.
 *
 * Run: node lib/tests/gbs-env.test.js
 */

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const gbsEnv = require("../core/gbs-env");
const { gbsShimEnv } = require("../core/project");

const CLI = path.join(__dirname, "..", "cli", "gbs-env-cli.js");
const SHIM = path.join(
  __dirname,
  "..",
  "..",
  "scripts",
  "tizen-gbs-env",
  "bin",
  "gbs",
);

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${name}`);
    console.log(`       ${e.message}`);
  }
}

function cli(args) {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  // Usage errors print their envelope on stderr.
  return { code: r.status, env: JSON.parse(r.stdout || r.stderr) };
}

test("the image is x86_64 Ubuntu 24.04 with gbs from the Tizen tools repository", () => {
  const d = gbsEnv.DOCKERFILE;
  assert.match(d, /^FROM --platform=linux\/amd64 ubuntu:24\.04$/m);
  assert.ok(
    d.includes(
      "https://download.tizen.org/tools/latest-release/Ubuntu_24.04/ /",
    ),
  );
  assert.match(d, /apt-get install -y --no-install-recommends gbs/);
  // Line continuations reach the Dockerfile as a backslash, not a line break.
  assert.ok(d.includes("apt-get update \\\n && apt-get install"));
});

test("the VM uses Rosetta on Apple Silicon only", () => {
  const opts = { cpu: 4, memory: 8, disk: 80 };
  const arm = gbsEnv.colimaStartArgs({ arch: "arm64", ...opts });
  assert.deepStrictEqual(arm.slice(0, 4), [
    "start",
    "tizen-gbs",
    "--vm-type",
    "vz",
  ]);
  assert.ok(arm.includes("--vz-rosetta"));
  assert.deepStrictEqual(
    arm.slice(arm.indexOf("--arch"), arm.indexOf("--arch") + 2),
    ["--arch", "aarch64"],
  );
  const intel = gbsEnv.colimaStartArgs({ arch: "x64", ...opts });
  assert.ok(!intel.includes("--vz-rosetta"));
  assert.ok(!intel.includes("--arch"));
  assert.deepStrictEqual(intel.slice(-8), [
    "--cpu",
    "4",
    "--memory",
    "8",
    "--disk",
    "80",
    "--runtime",
    "docker",
  ]);
});

test("colima list: the tizen-gbs line among other profiles", () => {
  const text = [
    '{"name":"default","status":"Stopped"}',
    "not json",
    '{"name":"tizen-gbs","status":"Running","arch":"aarch64"}',
  ].join("\n");
  assert.strictEqual(gbsEnv.parseColimaList(text).status, "Running");
  assert.strictEqual(gbsEnv.parseColimaList('{"name":"default"}'), null);
  assert.strictEqual(gbsEnv.parseColimaList(""), null);
});

test("gbs runs with host paths: tree, build root volume, ~/.gbs.conf and HOME", () => {
  const args = gbsEnv.gbsRunArgs({
    cwd: "/Users/user/apps/App",
    tree: "/Users/user/apps/App",
    buildRoot: "/Users/user/GBS-ROOT",
    home: "/Users/user",
    gbsConf: "/Users/user/.gbs.conf",
  });
  const mounts = args.flatMap((a, i) => (args[i - 1] === "-v" ? [a] : []));
  assert.deepStrictEqual(mounts, [
    "/Users/user/apps/App:/Users/user/apps/App",
    `${gbsEnv.volumeName("/Users/user/GBS-ROOT")}:/Users/user/GBS-ROOT`,
    "/Users/user/.gbs.conf:/Users/user/.gbs.conf:ro",
  ]);
  assert.ok(args.includes("--privileged"));
  assert.deepStrictEqual(
    args.slice(args.indexOf("-w"), args.indexOf("-w") + 3),
    ["-w", "/Users/user/apps/App", gbsEnv.IMAGE],
  );
  assert.ok(args.includes("HOME=/Users/user"));
  assert.ok(!args.some((a) => a.startsWith("TIZEN_BUILD_ROOT=")));
  // gbs arguments are appended after the "gbs" $0 of bash -c.
  assert.strictEqual(args[args.length - 1], "gbs");
  // No ~/.gbs.conf: no mount for it; TIZEN_BUILD_ROOT is passed on.
  const bare = gbsEnv.gbsRunArgs({
    cwd: "/Users/user/a",
    tree: "/Users/user/a",
    buildRoot: "/Users/user/r",
    home: "/Users/user",
    gbsConf: null,
    buildRootEnv: "/Users/user/r",
  });
  assert.strictEqual(bare.filter((a) => a === "-v").length, 2);
  assert.ok(bare.includes("TIZEN_BUILD_ROOT=/Users/user/r"));
});

test("build roots get their own volume; RPMs are copied back with timestamps", () => {
  const a = gbsEnv.volumeName("/Users/user/GBS-ROOT-10.0");
  const b = gbsEnv.volumeName("/Users/user/GBS-ROOT-snapshot");
  assert.match(a, /^tizen-gbs-root-[0-9a-f]{12}$/);
  assert.notStrictEqual(a, b);
  assert.strictEqual(a, gbsEnv.volumeName("/Users/user/GBS-ROOT-10.0"));
  const copy = gbsEnv.copyBackArgs("/Users/user/GBS-ROOT");
  assert.ok(
    copy.includes(`${gbsEnv.volumeName("/Users/user/GBS-ROOT")}:/gbs-root:ro`),
  );
  assert.ok(copy.includes("/Users/user/GBS-ROOT/local:/host-local"));
  // cp -a keeps mtimes: only this build's RPMs are newer than the build start.
  assert.match(
    copy[copy.length - 1],
    /cp -a \/gbs-root\/local\/repos\/\. \/host-local\/repos\//,
  );
});

test("only folders under home reach the VM", () => {
  assert.ok(gbsEnv.underHome("/Users/user/apps/App", "/Users/user"));
  assert.ok(!gbsEnv.underHome("/Users/user", "/Users/user"));
  assert.ok(!gbsEnv.underHome("/tmp/App", "/Users/user"));
  assert.ok(!gbsEnv.underHome("/Users/username/App", "/Users/user"));
});

test("a git tree outside home, or home itself, is refused with the reason", () => {
  assert.strictEqual(
    gbsEnv.treeProblem("/Users/user/apps/App", "/Users/user"),
    null,
  );
  assert.match(
    gbsEnv.treeProblem("/tmp/App", "/Users/user"),
    /outside your home folder/,
  );
  // A home folder kept in git (dotfiles): the project needs its own repository.
  assert.match(
    gbsEnv.treeProblem("/Users/user", "/Users/user"),
    /git repository of your home folder.*git init in the project folder/,
  );
});

test("the shim is used only when setup built the current image", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gbs-env-"));
  const marker = path.join(dir, "image");
  assert.strictEqual(gbsEnv.imageMarked(marker), false);
  fs.writeFileSync(marker, `${gbsEnv.IMAGE}\n`);
  assert.strictEqual(gbsEnv.imageMarked(marker), true);
  // An older tag after a plugin update: run setup again.
  fs.writeFileSync(marker, "tizen-gbs-env:0\n");
  assert.strictEqual(gbsEnv.imageMarked(marker), false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("Platform builds on a Mac without gbs put the shim first on PATH", () => {
  const script = "/p/scripts/tizen-build-project/tizen-build-project.sh";
  const base = { hasGbs: false, envReady: true, env: { PATH: "/usr/bin" } };
  const env = gbsShimEnv(script, { platform: "darwin", ...base });
  assert.strictEqual(
    env.PATH,
    `${path.join("/p/scripts/tizen-gbs-env/bin")}${path.delimiter}/usr/bin`,
  );
  // Linux, a gbs already on PATH, or no VM: the script's own environment.
  assert.strictEqual(
    gbsShimEnv(script, { ...base, platform: "linux" }),
    undefined,
  );
  assert.strictEqual(
    gbsShimEnv(script, { ...base, platform: "darwin", hasGbs: true }),
    undefined,
  );
  assert.strictEqual(
    gbsShimEnv(script, { ...base, platform: "darwin", envReady: false }),
    undefined,
  );
});

test("the shim calls the runner's exec action from the plugin root", () => {
  const text = fs.readFileSync(SHIM, "utf8");
  assert.match(text, /^#!\/usr\/bin\/env bash/);
  assert.ok(
    text.includes(
      'exec node "$here/../../../lib/cli/gbs-env-cli.js" exec -- "$@"',
    ),
  );
  assert.ok(
    fs.existsSync(
      path.join(path.dirname(SHIM), "../../../lib/cli/gbs-env-cli.js"),
    ),
  );
});

test("CLI: remove needs --confirm; bad sizes and actions are usage errors", () => {
  if (process.platform === "darwin") {
    const r = cli(["remove"]);
    assert.strictEqual(r.code, 1);
    assert.strictEqual(r.env.errors[0].error_category, "user_input_required");
  } else {
    const r = cli(["check"]);
    assert.strictEqual(r.env.errors[0].error_category, "invalid_parameters");
    assert.match(r.env.errors[0].message, /for macOS/);
  }
  assert.strictEqual(cli(["setup", "--cpu", "0"]).code, 1);
  assert.match(
    JSON.stringify(cli(["setup", "--memory", "x"]).env),
    /--memory must be/,
  );
  assert.strictEqual(cli(["build"]).code, 1);
});

/** withVm with recorded steps: start and stop exit with the given codes. */
function vmRun(running, { start = 0, stop = 0, run = () => 0 } = {}) {
  const calls = [];
  const step = (name, status) => () => {
    calls.push(name);
    return { status };
  };
  let code;
  let thrown;
  try {
    code = gbsEnv.withVm(
      running,
      {
        start: step("start", start),
        stop: step("stop", stop),
        run: () => {
          calls.push("run");
          return run();
        },
      },
      () => {},
    );
  } catch (e) {
    thrown = e.message;
  }
  return { calls, code, thrown };
}

test("a VM that was already running is never stopped", () => {
  assert.deepStrictEqual(vmRun(true, { run: () => 3 }), {
    calls: ["run"],
    code: 3,
    thrown: undefined,
  });
});

test("a VM the build started is stopped after a passing or failing build", () => {
  for (const exit of [0, 3]) {
    assert.deepStrictEqual(vmRun(false, { run: () => exit }), {
      calls: ["start", "run", "stop"],
      code: exit,
      thrown: undefined,
    });
  }
});

test("a VM the build started is stopped when the build throws", () => {
  const r = vmRun(false, {
    run: () => {
      throw new Error("boom");
    },
  });
  assert.deepStrictEqual(r.calls, ["start", "run", "stop"]);
  assert.strictEqual(r.thrown, "boom");
});

test("a failed stop keeps the build's exit code", () => {
  assert.strictEqual(vmRun(false, { stop: 1, run: () => 0 }).code, 0);
});

test("a failed start returns 1 without building or stopping", () => {
  assert.deepStrictEqual(vmRun(false, { start: 1 }), {
    calls: ["start"],
    code: 1,
    thrown: undefined,
  });
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
