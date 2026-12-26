// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * bump-dali-pins tests
 *
 * Covers the pure functions of scripts/bump-dali-pins.js: reading DALI_PINS
 * from the real dali-desktop.js, checking a setup envelope, and replacing the
 * pinned commits.
 */

const fs = require("fs");
const path = require("path");
const {
  readPins,
  revisionsFromSetup,
  applyPins,
  changelogLines,
  parseArgs,
} = require("../../../scripts/bump-dali-pins");
const { DALI_PINS } = require("../core/dali-desktop");

console.log("=== bump-dali-pins Test ===\n");

let failures = 0;

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${name}` +
      (ok
        ? ""
        : ` — got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`),
  );
}

function error(fn) {
  try {
    fn();
    return null;
  } catch (e) {
    return e.message;
  }
}

const source = fs.readFileSync(
  path.join(__dirname, "..", "core", "dali-desktop.js"),
  "utf8",
);
const pins = readPins(source);
const sha = (c) => c.repeat(40);
const envelope = (overrides = {}) => ({
  result: {
    revisions: {
      "dali-core": {
        branch: "master",
        commit: sha("a"),
        date: "d",
        subject: "s",
      },
      "dali-adaptor": {
        branch: "master",
        commit: sha("b"),
        date: "d",
        subject: "s",
      },
      "dali-ui": { branch: "devel", commit: sha("c"), date: "d", subject: "s" },
      ...overrides,
    },
  },
});

check("readPins matches DALI_PINS", pins, DALI_PINS);

const revs = revisionsFromSetup(envelope(), pins);
check(
  "revisionsFromSetup keeps the commits",
  Object.values(revs).map((r) => r.commit),
  [sha("a"), sha("b"), sha("c")],
);
check(
  "branch mismatch refused",
  error(() =>
    revisionsFromSetup(
      envelope({ "dali-ui": { branch: "master", commit: sha("c") } }),
      pins,
    ),
  ),
  "dali-ui was built from master, but DALI_PINS tracks devel",
);
check(
  "short commit refused",
  error(() =>
    revisionsFromSetup(
      envelope({ "dali-core": { branch: "master", commit: "abc1234" } }),
      pins,
    ),
  ),
  "dali-core has no valid commit: abc1234",
);
check(
  "missing repository refused",
  error(() => revisionsFromSetup(envelope({ "dali-adaptor": null }), pins)),
  "the artifact has no revision for dali-adaptor",
);
check(
  "envelope without revisions refused",
  error(() => revisionsFromSetup({ status: "error" }, pins)),
  "the artifact has no result.revisions",
);

const bumped = applyPins(source, revs);
check("applyPins replaces the three commits", readPins(bumped), {
  "dali-core": { branch: "master", commit: sha("a") },
  "dali-adaptor": { branch: "master", commit: sha("b") },
  "dali-ui": { branch: "devel", commit: sha("c") },
});
check(
  "applyPins changes only the commit lines",
  bumped.split("\n").filter((l, i) => l !== source.split("\n")[i]).length,
  3,
);
check(
  "applyPins with the same commits is a no-op",
  applyPins(source, pins) === source,
  true,
);
check(
  "missing DALI_PINS block refused",
  error(() => applyPins("const X = 1;\n", revs)),
  "DALI_PINS block not found in dali-desktop.js",
);

const lines = changelogLines(
  [{ repo: "dali-core", to: sha("a") }],
  "2026-12-27",
);
check(
  "changelog lines name the short commit and date",
  [lines.en.includes("dali-core `aaaaaaa`"), lines.ko.includes("2026-12-27")],
  [true, true],
);

check("no arguments", parseArgs([]), { run: null });
check("--run id", parseArgs(["--run", "123"]), { run: "123" });
check(
  "bad --run refused",
  error(() => parseArgs(["--run", "abc"])),
  "usage: node scripts/bump-dali-pins.js [--run <run-id>]",
);

console.log(`\n${failures ? `${failures} FAILED` : "All tests passed"}`);
process.exit(failures ? 1 : 0);
