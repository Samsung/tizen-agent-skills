#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * CLI runner for DALi3 desktop development (lib/core/dali-desktop.js).
 *
 *   node <plugin>/lib/cli/dali-desktop-cli.js check  [--workspace <dir>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js setup  [--workspace <dir>] [--skip-deps] [--latest] [--jobs <n>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js create --name <AppName> [--parent-path <dir>] [--template basic|counter]
 *   node <plugin>/lib/cli/dali-desktop-cli.js build  --project <dir> [--workspace <dir>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js test   --project <dir> [--workspace <dir>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js uitest --project <dir> [--script <file>] [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js run    --project <dir> [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js vscode --project <dir> [--workspace <dir>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js debug  --project <dir> [--break <file:line|function>[,...]] [--print <expr>[;...]] [--timeout <s>]
 *   node <plugin>/lib/cli/dali-desktop-cli.js package --project <dir> [--arch x86_64|aarch64|armv7l|i586]
 *   node <plugin>/lib/cli/dali-desktop-cli.js api    --query <Class|member|Class::member> [--workspace <dir>]
 *
 * setup clones and builds vcpkg dependencies plus dali-core, dali-adaptor and
 * dali-ui: 30–90 minutes on a first run. Run it with --background and poll
 * job-cli.js wait --id <job_id>. Re-running setup is incremental.
 *
 * Exit code: success=0, failure/error/needs_action=1
 */

const {
  check,
  setup,
  create,
  build,
  test,
  uitest,
  run,
  vscode,
  debug,
  package: packageApp,
  api,
} = require("../core/dali-desktop");
const { runCli, parseArgsOrExit, exitWithUsageError } = require("./cli-runner");

const COMMAND = "tizen-sdk dali-desktop";
const USAGE =
  "check [--workspace <dir>] | setup [--workspace <dir>] [--skip-deps] [--latest] [--jobs <n>] | " +
  "create --name <AppName> [--parent-path <dir>] [--template basic|counter] | build --project <dir> [--workspace <dir>] | " +
  "test --project <dir> [--workspace <dir>] | " +
  "uitest --project <dir> [--script <file>] [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>] | " +
  "run --project <dir> [--workspace <dir>] [--width <px>] [--height <px>] [--timeout <s>] | " +
  "vscode --project <dir> [--workspace <dir>] | " +
  "debug --project <dir> [--break <file:line|function>[,...]] [--print <expr>[;...]] [--timeout <s>] [--workspace <dir>] | " +
  "package --project <dir> [--arch x86_64|aarch64|armv7l|i586] | " +
  "api --query <Class|member|Class::member> [--workspace <dir>]";

const { options, positional } = parseArgsOrExit(
  COMMAND,
  USAGE,
  process.argv.slice(2),
  {
    "--workspace": "workspace",
    "--jobs": "jobs",
    "--name": "name",
    "--parent-path": "parentPath",
    "--template": "template",
    "--project": "project",
    "--width": "width",
    "--height": "height",
    "--timeout": "timeout",
    "--break": "breakAt",
    "--print": "print",
    "--script": "script",
    "--arch": "arch",
    "--query": "query",
  },
  { "--skip-deps": "skipDeps", "--latest": "latest" },
);

const [action = "check", ...extra] = positional;
const actions = {
  check,
  setup,
  create,
  build,
  test,
  uitest,
  run,
  vscode,
  debug,
  package: packageApp,
  api,
};
if (!actions[action] || extra.length) {
  exitWithUsageError(
    COMMAND,
    USAGE,
    `Unknown action or extra arguments: ${positional.join(" ")}`,
  );
}
if (
  options.timeout !== undefined &&
  !/^[1-9][0-9]{0,2}$/.test(options.timeout)
) {
  exitWithUsageError(COMMAND, USAGE, "--timeout must be 1-999 seconds");
}

runCli(COMMAND, () => actions[action](options));
