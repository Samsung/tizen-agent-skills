#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * CLI runner for the ASan / LSan sanitizer profiling workflow.
 *
 * Actions:
 *   start   — validate, inject sanitizer flags into tizen_native_project.yaml,
 *             build + install the instrumented app, revert the YAML and launch
 *             the app on a real device via sdb.
 *   stop    — collate the device-side logs into reportASAN.txt, pull it into
 *             the project directory, clean up and uninstall, then parse the
 *             report into structured errors / stack frames.
 *   analyze — parse an existing report file (reportASAN.txt) without a device.
 *
 * Usage:
 *   node sanitizer-cli.js start   --project <dir> --type <asan|lsan> [--device <serial>]
 *   node sanitizer-cli.js stop    --project <dir> [--type <asan|lsan>] [--device <serial>]
 *   node sanitizer-cli.js analyze --report <reportASAN.txt>
 *
 * Each action prints a Standard JSON Envelope; exit code: success=0, else 1.
 */

const {
  startSanitizer,
  stopSanitizer,
  analyzeSanitizerReport,
} = require("../core/sanitizer");
const { runCli, getFlagValue } = require("./cli-runner");

const args = process.argv.slice(2);
const action = args[0];
const usage = (what) =>
  `Unknown action "${what}". Usage:\n` +
  "  node sanitizer-cli.js start   --project <dir> --type <asan|lsan> [--device <serial>]\n" +
  "  node sanitizer-cli.js stop    --project <dir> [--type <asan|lsan>] [--device <serial>]\n" +
  "  node sanitizer-cli.js analyze --report <reportASAN.txt>";

runCli("tizen-sdk sanitizer", async () => {
  switch (action) {
    case "start":
      return startSanitizer({
        projectDir: getFlagValue(args, "--project"),
        sanitizerType:
          getFlagValue(args, "--type") || getFlagValue(args, "--sanitizer"),
        deviceSerial:
          getFlagValue(args, "--device") || getFlagValue(args, "--serial"),
      });
    case "stop":
      return stopSanitizer({
        projectDir: getFlagValue(args, "--project"),
        sanitizerType:
          getFlagValue(args, "--type") || getFlagValue(args, "--sanitizer"),
        deviceSerial:
          getFlagValue(args, "--device") || getFlagValue(args, "--serial"),
      });
    case "analyze":
      return analyzeSanitizerReport({
        reportPath: getFlagValue(args, "--report"),
      });
    default:
      return {
        status: "failure",
        result: null,
        warnings: [],
        errors: [
          {
            error_code: "SANITIZER_INVALID_ACTION",
            error_category: "invalid_parameters",
            message: usage(action),
          },
        ],
        command: "tizen-sdk sanitizer",
        duration_ms: 0,
      };
  }
});
