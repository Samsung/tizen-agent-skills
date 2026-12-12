// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

// src/cli/run.ts — runs the bundled tizen-sdk CLI (dist/assets/bin) in a
// child process with VS Code's own Node (ELECTRON_RUN_AS_NODE), so no system
// Node is needed and a long SDK command never blocks the extension host.
import * as vscode from "vscode";
import * as path from "path";
import { spawn } from "child_process";
import { CommandSchema, Envelope } from "./argv";

let channel: vscode.OutputChannel | undefined;

export function cliOutput(): vscode.OutputChannel {
  if (!channel) channel = vscode.window.createOutputChannel("Tizen AI: SDK");
  return channel;
}

export interface CliRun {
  envelope: Envelope;
  cancelled: boolean;
}

export function runCli(
  ctx: vscode.ExtensionContext,
  argv: string[],
  token?: vscode.CancellationToken,
): Promise<CliRun> {
  const bin = path.join(
    ctx.extensionPath,
    "dist",
    "assets",
    "bin",
    "tizen-sdk.js",
  );
  const cwd = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  const out = cliOutput();
  return new Promise((resolve) => {
    // detached on POSIX makes the CLI a process-group leader, so Cancel can
    // stop the scripts, tz and downloads it started, not just the CLI.
    const child = spawn(process.execPath, [bin, ...argv], {
      cwd,
      // No agent is there to run an installer handed back as suggested_fix,
      // so the installer commands (sdk-install, platform-install, …) run it
      // themselves and report the installed result. An inline installer is
      // stopped after TIZEN_TOOL_TIMEOUT (30 min by default); give it an hour,
      // as the mutating-tier test runner does. Cancel still stops it at once.
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        TIZEN_SDK_INLINE_INSTALLER: "1",
        TIZEN_TOOL_TIMEOUT: process.env.TIZEN_TOOL_TIMEOUT || "3600000",
      },
      windowsHide: true,
      detached: process.platform !== "win32",
    });
    let stdout = "";
    let cancelled = false;
    token?.onCancellationRequested(() => {
      cancelled = true;
      if (child.pid !== undefined) killTree(child.pid);
    });
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (d: string) => (stdout += d));
    child.stderr.on("data", (d: string) => out.append(d));
    child.on("error", (e) =>
      resolve({
        envelope: { status: "failure", errors: [{ message: e.message }] },
        cancelled,
      }),
    );
    child.on("close", (code) => {
      let envelope: Envelope;
      try {
        envelope = JSON.parse(stdout) as Envelope;
      } catch {
        const message = cancelled
          ? "cancelled"
          : `tizen-sdk exited with code ${code} without a JSON envelope`;
        envelope = { status: "failure", errors: [{ message }] };
      }
      resolve({ envelope, cancelled });
    });
  });
}

/** Stops the CLI and every process it started. */
function killTree(pid: number): void {
  if (process.platform === "win32") {
    // A failed cancel must not surface as an uncaught extension-host error.
    spawn("taskkill", ["/pid", String(pid), "/T", "/F"], {
      windowsHide: true,
    }).on("error", () => undefined);
    return;
  }
  try {
    process.kill(-pid, "SIGTERM");
  } catch {
    // The group is already gone.
  }
}

let schemaCache: Record<string, CommandSchema> | undefined;

/** The CLI's command catalog (`tizen-sdk --schema`), read once per session. */
export async function loadSchema(
  ctx: vscode.ExtensionContext,
): Promise<Record<string, CommandSchema>> {
  if (schemaCache) return schemaCache;
  const { envelope } = await runCli(ctx, ["--schema"]);
  const commands = (envelope.result as { commands?: unknown } | undefined)
    ?.commands;
  if (envelope.status !== "success" || !commands) {
    throw new Error(
      envelope.errors?.[0]?.message ||
        "tizen-sdk --schema returned no commands",
    );
  }
  schemaCache = commands as Record<string, CommandSchema>;
  return schemaCache;
}
