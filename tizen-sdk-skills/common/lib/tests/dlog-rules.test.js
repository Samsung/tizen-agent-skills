// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * Bundled dlog-analyzer user rules (common/tools/tizen-dlog-analyzer/rules).
 *
 * Runs the shipped analyzer binary's `rules validate` and `rules test` on the
 * rules directory. Skipped when the binary cannot run on this host (for
 * example a build made for a newer macOS).
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { resolveBinary, bundledRulesDir } = require("../core/dlog-analyzer");

const TOOLS = path.join(__dirname, "..", "..", "tools");
let failures = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
  if (!ok) {
    failures++;
    if (detail) console.log(`     ${detail}`);
  }
}

function run(binary, args) {
  const r = spawnSync(binary, args, { encoding: "utf8", timeout: 120000 });
  return { status: r.status, output: `${r.stdout || ""}${r.stderr || ""}` };
}

function audioRoute(volume) {
  return {
    evidences: [
      {
        source: "audio-route",
        compact_text:
          "Name: alsa_output.0\nState: RUNNING\n" +
          `Volume: front-left: ${volume},   front-right: ${volume}\n` +
          "Base Volume: 65536 / 100% / 0.00 dB\nMute: no",
      },
    ],
  };
}

console.log("=== bundled dlog rules ===");
const binary = resolveBinary([TOOLS]);
const rules = binary && bundledRulesDir(binary);
check("the rules/ directory ships next to the binary", Boolean(rules));

const probe = binary ? run(binary, ["--help"]) : { status: null };
if (!rules || probe.status !== 0) {
  console.log("SKIP the analyzer binary does not run on this host");
} else {
  const validate = run(binary, ["rules", "validate", rules]);
  check(
    "every bundled rule is valid",
    validate.status === 0 && /0 problem\(s\)/.test(validate.output),
    validate.output,
  );

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dlog-rules-"));
  const cases = [
    [
      "3 % volume → audio_volume_low",
      "2072 /   3% / -30.00 dB",
      "user.audio_volume_low",
    ],
    ["100 % volume → no conclusion", "65536 / 100% / 0.00 dB", "none"],
    ["10 % volume → no conclusion", "6554 /  10% / -60.00 dB", "none"],
  ];
  for (const [name, volume, expect] of cases) {
    const fixture = path.join(tmp, "fixture.json");
    fs.writeFileSync(fixture, JSON.stringify(audioRoute(volume)));
    const r = run(binary, [
      "rules",
      "test",
      fixture,
      "--rules-dir",
      rules,
      "--expect",
      expect,
    ]);
    check(name, r.status === 0, r.output);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\n${failures === 0 ? "ALL PASS" : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
