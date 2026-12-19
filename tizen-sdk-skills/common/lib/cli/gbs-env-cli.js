#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * CLI runner for the macOS GBS environment (lib/core/gbs-env.js).
 *
 *   node <plugin>/lib/cli/gbs-env-cli.js check
 *   node <plugin>/lib/cli/gbs-env-cli.js setup  [--cpu <n>] [--memory <GiB>] [--disk <GiB>]
 *   node <plugin>/lib/cli/gbs-env-cli.js start
 *   node <plugin>/lib/cli/gbs-env-cli.js stop
 *   node <plugin>/lib/cli/gbs-env-cli.js remove --confirm
 *   node <plugin>/lib/cli/gbs-env-cli.js exec -- <gbs arguments>
 *
 * setup installs Colima and the Docker CLI with Homebrew, starts the tizen-gbs
 * VM and builds the GBS image: a few minutes on a first run.
 * exec runs gbs in the container and prints its output, not an envelope; it
 * exits with gbs's exit code. scripts/tizen-gbs-env/bin/gbs calls it.
 *
 * Exit code: success=0, failure/error/needs_action=1
 */

const core = require("../core/gbs-env");
const { runCli, parseArgsOrExit, exitWithUsageError } = require("./cli-runner");

const COMMAND = core.COMMAND;
const USAGE =
  "check | setup [--cpu <n>] [--memory <GiB>] [--disk <GiB>] | start | stop | remove --confirm | exec -- <gbs arguments>";

const argv = process.argv.slice(2);
if (argv[0] === "exec") {
  const rest = argv.slice(1);
  process.exit(core.execGbs(rest[0] === "--" ? rest.slice(1) : rest));
}

const { options, positional } = parseArgsOrExit(
  COMMAND,
  USAGE,
  argv,
  { "--cpu": "cpu", "--memory": "memory", "--disk": "disk" },
  { "--confirm": "confirm" },
);

const [action = "check", ...extra] = positional;
const actions = {
  check: core.check,
  setup: core.setup,
  start: core.start,
  stop: core.stop,
  remove: core.remove,
};
if (!actions[action] || extra.length) {
  exitWithUsageError(
    COMMAND,
    USAGE,
    `Unknown action or extra arguments: ${positional.join(" ")}`,
  );
}
for (const [flag, max] of [
  ["cpu", 64],
  ["memory", 256],
  ["disk", 2048],
]) {
  const v = options[flag];
  if (v !== undefined && !(/^[1-9][0-9]*$/.test(v) && Number(v) <= max)) {
    exitWithUsageError(COMMAND, USAGE, `--${flag} must be 1-${max}`);
  }
}

runCli(COMMAND, () => actions[action](options));
