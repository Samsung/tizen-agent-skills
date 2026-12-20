// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

// src/cli/palette.ts — Command Palette entries that run the tizen-sdk CLI.
// Every option comes from `tizen-sdk --schema`, so a new CLI option shows up
// here without a change to the extension.
import * as vscode from "vscode";
import * as fs from "fs";
import * as path from "path";
import {
  CommandSchema,
  OptionSchema,
  OptionValues,
  TV_SDK_SOURCES,
  adminCommands,
  adminStepsText,
  buildArgv,
  daliAppNameProblem,
  fileFilters,
  installedPlatforms,
  machOArch,
  sha256Problem,
  missingRequired,
  pathKind,
  platformVersionProblem,
  projectNameProblem,
  summarizeEnvelope,
} from "./argv";
import { cliOutput, loadSchema, runCli } from "./run";

interface Shortcut {
  id: string;
  /** The CLI command, or a pick that returns it; undefined cancels. */
  command: string | (() => Promise<string | undefined>);
  /** Fills option values before the prompts; undefined cancels. */
  presets?: () => Promise<OptionValues | undefined>;
  askOptional?: boolean;
  /** Open the output channel on success: the result is a list to read. */
  showResult?: boolean;
}

const SHORTCUTS: readonly Shortcut[] = [
  {
    id: "tizenAiExtension.cli.buildProject",
    command: "build-project",
    presets: async () => {
      const project = await pickFolder("Project to build");
      return project ? { "--project": project } : undefined;
    },
  },
  { id: "tizenAiExtension.cli.installApp", command: "install-app" },
  {
    id: "tizenAiExtension.cli.listDevices",
    command: "device-manager",
    presets: async () => ({ "--action": "list" }),
    askOptional: false,
    showResult: true,
  },
  { id: "tizenAiExtension.cli.launchEmulator", command: "launch-emulator" },
  {
    id: "tizenAiExtension.cli.listTemplates",
    command: "list-templates",
    showResult: true,
  },
  { id: "tizenAiExtension.cli.createProject", command: "create-project" },
  { id: "tizenAiExtension.cli.installSdk", command: "sdk-install" },
  { id: "tizenAiExtension.cli.installTvSdk", command: pickTvSdkSource },
  {
    id: "tizenAiExtension.cli.daliCheck",
    command: "dali-desktop",
    presets: async () => ({ "--action": "check" }),
    askOptional: false,
    showResult: true,
  },
  {
    id: "tizenAiExtension.cli.daliSetup",
    command: "dali-desktop",
    presets: async () => ({ "--action": "setup" }),
    askOptional: false,
    showResult: true,
  },
  {
    id: "tizenAiExtension.cli.daliCreate",
    command: "dali-desktop",
    presets: pickDaliApp,
    askOptional: false,
  },
  {
    id: "tizenAiExtension.cli.daliRun",
    command: "dali-desktop",
    presets: async () => {
      const project = await pickFolder(
        "DALi app to run (folder with CMakeLists.txt)",
      );
      return project ? { "--action": "run", "--project": project } : undefined;
    },
    askOptional: false,
  },
  {
    id: "tizenAiExtension.cli.daliTest",
    command: "dali-desktop",
    presets: async () => {
      const project = await pickFolder(
        "DALi app to test (folder with CMakeLists.txt)",
      );
      return project ? { "--action": "test", "--project": project } : undefined;
    },
    askOptional: false,
    showResult: true,
  },
  {
    id: "tizenAiExtension.cli.daliUiTest",
    command: "dali-desktop",
    presets: async () => {
      const project = await pickFolder(
        "DALi app to UI-test (folder with uitests/*.txt)",
      );
      return project
        ? { "--action": "uitest", "--project": project }
        : undefined;
    },
    askOptional: false,
    showResult: true,
  },
  {
    id: "tizenAiExtension.cli.daliPackage",
    command: "dali-desktop",
    presets: pickDaliPackage,
    askOptional: false,
    showResult: true,
  },
];

export function registerPaletteCommands(ctx: vscode.ExtensionContext): void {
  ctx.subscriptions.push(
    vscode.commands.registerCommand("tizenAiExtension.cli.run", () =>
      promptAndRun(ctx),
    ),
    vscode.commands.registerCommand("tizenAiExtension.cli.daliDebug", () =>
      debugDaliApp(ctx),
    ),
    ...SHORTCUTS.map((s) =>
      vscode.commands.registerCommand(s.id, async () => {
        // Before any pick, so an untrusted workspace is not asked first.
        if (!workspaceTrusted()) return;
        const command =
          typeof s.command === "string" ? s.command : await s.command();
        if (!command) return;
        const presets = s.presets ? await s.presets() : {};
        if (presets) {
          await promptAndRun(
            ctx,
            command,
            presets,
            s.askOptional,
            s.showResult,
          );
        }
      }),
    ),
  );
}

/** Whether the workspace is trusted; warns when it is not. */
function workspaceTrusted(): boolean {
  if (vscode.workspace.isTrusted) return true;
  vscode.window.showWarningMessage(
    "Tizen SDK commands build and run code from this workspace. Trust the workspace first (Workspaces: Manage Workspace Trust).",
  );
  return false;
}

async function promptAndRun(
  ctx: vscode.ExtensionContext,
  name?: string,
  presets: OptionValues = {},
  askOptional = true,
  showResult = false,
): Promise<void> {
  if (!workspaceTrusted()) return;
  let schema: Record<string, CommandSchema>;
  try {
    schema = await loadSchema(ctx);
  } catch (e) {
    vscode.window.showErrorMessage(
      `Could not read the tizen-sdk command list: ${(e as Error).message}`,
    );
    return;
  }

  if (!name) {
    const picked = await vscode.window.showQuickPick(
      Object.entries(schema).map(([label, spec]) => ({
        label,
        detail: spec.description,
      })),
      { placeHolder: "tizen-sdk command to run", matchOnDetail: true },
    );
    if (!picked) return;
    name = picked.label;
  }
  const spec = schema[name];
  const values: OptionValues = { ...presets };

  for (const flag of missingRequired(spec, values)) {
    const value = await ask(ctx, name, flag, spec.args[flag], values);
    if (value === undefined) return;
    values[flag] = value;
  }

  // --prompt-* options read a password from a terminal, which the child
  // process does not have; the masked input of the password option covers them.
  const optional = Object.entries(spec.args).filter(
    ([flag, opt]) =>
      !opt.required && !(flag in values) && !flag.startsWith("--prompt-"),
  );
  if (askOptional && optional.length > 0) {
    const picked = await vscode.window.showQuickPick(
      optional.map(([flag, opt]) => ({
        label: flag,
        description:
          opt.default !== undefined ? `default: ${opt.default}` : undefined,
        detail: opt.description,
      })),
      {
        canPickMany: true,
        placeHolder: `More options for ${name} (Enter to run with defaults)`,
      },
    );
    if (!picked) return;
    for (const item of picked) {
      const value = await ask(
        ctx,
        name,
        item.label,
        spec.args[item.label],
        values,
      );
      if (value === undefined) return;
      values[item.label] = value;
    }
  }

  await execute(ctx, name, spec, values, showResult);
}

async function execute(
  ctx: vscode.ExtensionContext,
  name: string,
  spec: CommandSchema,
  values: OptionValues,
  showResult: boolean,
): Promise<void> {
  const argv = buildArgv(name, spec, values);
  const out = cliOutput();
  const shown = argv.map((a, i) =>
    i > 0 && spec.args[argv[i - 1]]?.sensitive ? "***" : a,
  );
  out.appendLine(`\n$ tizen-sdk ${shown.join(" ")}`);

  const { envelope, cancelled } = await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `tizen-sdk ${name}`,
      cancellable: true,
    },
    (_progress, token) => runCli(ctx, argv, token),
  );
  out.appendLine(JSON.stringify(envelope, null, 2));

  if (cancelled) {
    vscode.window.showInformationMessage(`tizen-sdk ${name} was cancelled.`);
    return;
  }
  if (showResult && envelope.status === "success") out.show(true);
  const text = summarizeEnvelope(`tizen-sdk ${name}`, envelope);
  const projectPath = (envelope.result as { project_path?: unknown } | null)
    ?.project_path;
  const created =
    name === "create-project" ||
    (name === "dali-desktop" && values["--action"] === "create");
  const openable = created && typeof projectPath === "string";
  const admin = envelope.status === "success" ? adminCommands(envelope) : [];
  const buttons = [
    ...(openable ? ["Open Project"] : []),
    ...(admin.length > 0 ? [ADMIN_BUTTON] : []),
    "Show Output",
  ];
  const choice = await (envelope.status !== "success"
    ? vscode.window.showErrorMessage(text, "Show Output")
    : admin.length > 0
      ? vscode.window.showWarningMessage(text, ...buttons)
      : vscode.window.showInformationMessage(text, ...buttons));
  if (choice === "Show Output") out.show(true);
  if (choice === ADMIN_BUTTON) await offerAdminCommands(admin);
  if (choice === "Open Project" && openable) {
    // Prefer the .code-workspace create-project writes next to the sources.
    const ws = path.join(
      projectPath,
      `${path.basename(projectPath)}.code-workspace`,
    );
    await vscode.commands.executeCommand(
      "vscode.openFolder",
      vscode.Uri.file(fs.existsSync(ws) ? ws : projectPath),
      { forceNewWindow: true },
    );
  }
}

// Windows commands need an elevated PowerShell, which a VS Code terminal is not,
// so there the command is copied instead of typed into a terminal.
const ADMIN_BUTTON =
  process.platform === "win32" ? "Copy Admin Command" : "Open in Terminal";

/**
 * Lets the user pick an administrator command (when there are several) and
 * hands it over, then offers the ones left until there are none or the user
 * dismisses the offer.
 */
async function offerAdminCommands(commands: string[]): Promise<void> {
  const remaining = [...commands];
  while (remaining.length > 0) {
    const command =
      remaining.length === 1
        ? remaining[0]
        : await vscode.window.showQuickPick(remaining, {
            title: "Setup step to run with administrator rights",
          });
    if (!command) return;
    await handOverAdminCommand(command);
    remaining.splice(remaining.indexOf(command), 1);
    if (remaining.length === 0) return;
    const next = await vscode.window.showWarningMessage(
      adminStepsText(remaining.length, true),
      ADMIN_BUTTON,
    );
    if (next !== ADMIN_BUTTON) return;
  }
}

/**
 * Types the command into a new terminal without running it: the user reads
 * it, presses Enter and types the sudo password. A new terminal each time, so
 * two unsent commands never end up on one line. On Windows it is copied.
 */
async function handOverAdminCommand(command: string): Promise<void> {
  if (process.platform === "win32") {
    await vscode.env.clipboard.writeText(command);
    vscode.window.showInformationMessage(
      "Copied. Paste it into a PowerShell opened with Run as administrator.",
    );
    return;
  }
  const terminal = vscode.window.createTerminal({ name: "Tizen SDK setup" });
  terminal.show();
  terminal.sendText(command, false);
}

/**
 * Asks for one option. create-project's --template is picked from what
 * `list-templates` returns for the chosen --type, and its --name is checked
 * against the CLI's 10-letters/digits rule; everything else is askOption().
 */
async function ask(
  ctx: vscode.ExtensionContext,
  command: string,
  flag: string,
  opt: OptionSchema,
  values: OptionValues,
): Promise<string | boolean | undefined> {
  const type = values["--type"];
  if (command === "create-project" && flag === "--template" && type) {
    // Templates differ per platform, so the version comes first.
    if (!("--platform-version" in values)) {
      const version = await pickPlatformVersion(ctx);
      if (version === undefined) return undefined;
      if (version) values["--platform-version"] = version;
    }
    return pickTemplate(
      ctx,
      String(type),
      opt,
      values["--platform-version"] as string | undefined,
    );
  }
  if (command === "create-project" && flag === "--name") {
    return vscode.window.showInputBox({
      title: `${flag} — ${opt.description}`,
      ignoreFocusOut: true,
      validateInput: (v) => projectNameProblem(v),
    });
  }
  return askOption(flag, opt);
}

const OTHER_VERSION = "Other version...";
const NEWEST_ON_DISK = "Newest installed platform";

/**
 * Picks one of the installed platforms, newest first and marked as the
 * recommended one. platform-list reads the install record, while
 * create-project accepts any platform on disk (one Tizen Studio installed,
 * for example), so "Other version..." lets the user type one the list does
 * not show. When the list is empty — every platform came from Tizen Studio,
 * say — "Newest installed platform" returns "" and create-project uses its
 * own default, the newest platform on disk.
 */
async function pickPlatformVersion(
  ctx: vscode.ExtensionContext,
): Promise<string | undefined> {
  const { envelope } = await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: "Reading installed Tizen platforms...",
    },
    () => runCli(ctx, ["platform-list"]),
  );
  const platforms =
    envelope.status === "success" ? installedPlatforms(envelope.result) : [];
  const listed =
    platforms.length > 0
      ? platforms.map((p, i) => ({
          label: p.version,
          description: i === 0 ? "newest installed (recommended)" : undefined,
          detail: p.profiles.length
            ? `profiles: ${p.profiles.join(", ")}`
            : undefined,
        }))
      : [
          {
            label: NEWEST_ON_DISK,
            description: "recommended",
            detail:
              "No recorded platform install; create-project uses the newest platform in the SDK",
          },
        ];
  const picked = await vscode.window.showQuickPick(
    listed.concat({
      label: OTHER_VERSION,
      description: undefined,
      detail: "Type an installed X.Y version that is not listed",
    }),
    { title: "--platform-version — installed Tizen platform to use" },
  );
  if (picked?.label === NEWEST_ON_DISK) return "";
  if (picked?.label !== OTHER_VERSION) return picked?.label;
  const typed = await vscode.window.showInputBox({
    title: "--platform-version — installed Tizen platform to use (X.Y)",
    ignoreFocusOut: true,
    validateInput: (v) => platformVersionProblem(v),
  });
  return typed?.trim();
}

async function pickTemplate(
  ctx: vscode.ExtensionContext,
  type: string,
  opt: OptionSchema,
  platformVersion?: string,
): Promise<string | undefined> {
  const args = ["list-templates", "--type", type];
  if (platformVersion) args.push("--platform-version", platformVersion);
  const { envelope } = await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: `Reading ${type} templates...`,
    },
    () => runCli(ctx, args),
  );
  const templates = (
    envelope.result as { templates?: Record<string, unknown> } | null
  )?.templates?.[type];
  if (envelope.status !== "success" || !Array.isArray(templates)) {
    cliOutput().appendLine(JSON.stringify(envelope, null, 2));
    vscode.window.showErrorMessage(
      summarizeEnvelope(`tizen-sdk list-templates --type ${type}`, envelope),
    );
    return undefined;
  }
  return vscode.window.showQuickPick(templates.map(String), {
    title: `--template — ${opt.description}`,
  });
}

async function askOption(
  flag: string,
  opt: OptionSchema,
): Promise<string | boolean | undefined> {
  const title = `${flag} — ${opt.description}`;
  if (opt.type === "boolean") {
    const picked = await vscode.window.showQuickPick(["Yes", "No"], {
      title,
    });
    return picked === undefined ? undefined : picked === "Yes";
  }
  if (opt.enum) {
    const def = opt.default !== undefined ? String(opt.default) : undefined;
    const items = def ? [def, ...opt.enum.filter((e) => e !== def)] : opt.enum;
    return vscode.window
      .showQuickPick(
        items.map((label) => ({
          label,
          description: label === def ? "default" : undefined,
        })),
        { title },
      )
      .then((p) => p?.label);
  }
  const kind = pathKind(flag);
  if (kind) {
    const uris = await vscode.window.showOpenDialog({
      title,
      canSelectFiles: kind === "file",
      canSelectFolders: kind === "folder",
      canSelectMany: false,
      filters: fileFilters(flag),
      defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri,
    });
    return uris?.[0]?.fsPath;
  }
  return vscode.window.showInputBox({
    title,
    value: opt.default !== undefined ? String(opt.default) : undefined,
    password: opt.sensitive === true,
    ignoreFocusOut: true,
  });
}

/** Install TV SDK: the package repository (default) or a local ZIP file. */
async function pickTvSdkSource(): Promise<string | undefined> {
  const picked = await vscode.window.showQuickPick(TV_SDK_SOURCES, {
    title: "Install the Tizen TV SDK from",
  });
  return picked?.command;
}

async function pickFolder(title: string): Promise<string | undefined> {
  const folders = vscode.workspace.workspaceFolders ?? [];
  if (folders.length === 1) return folders[0].uri.fsPath;
  if (folders.length > 1) {
    const picked = await vscode.window.showWorkspaceFolderPick({
      placeHolder: title,
    });
    return picked?.uri.fsPath;
  }
  const uris = await vscode.window.showOpenDialog({
    title,
    canSelectFolders: true,
    canSelectFiles: false,
  });
  return uris?.[0]?.fsPath;
}

/**
 * DALi Desktop: Create App — the app name, the template, then the folder to
 * create it in.
 */
async function pickDaliApp(): Promise<OptionValues | undefined> {
  const name = await vscode.window.showInputBox({
    title: "--name — DALi app name",
    ignoreFocusOut: true,
    validateInput: (v) => daliAppNameProblem(v),
  });
  if (!name) return undefined;
  const template = await vscode.window.showQuickPick(
    [
      { label: "basic", description: "One-file sample (default)" },
      {
        label: "counter",
        description: "Counter app with its logic in a header and a unit test",
      },
    ],
    { title: "--template — app template", ignoreFocusOut: true },
  );
  if (!template) return undefined;
  const uris = await vscode.window.showOpenDialog({
    title: "--parent-path — folder to create the app in",
    canSelectFolders: true,
    canSelectFiles: false,
    defaultUri: vscode.workspace.workspaceFolders?.[0]?.uri,
  });
  const parent = uris?.[0]?.fsPath;
  if (!parent) return undefined;
  return {
    "--action": "create",
    "--name": name,
    "--template": template.label,
    "--parent-path": parent,
  };
}

/** DALi Desktop: Package as RPM — the app folder, then the RPM architecture. */
async function pickDaliPackage(): Promise<OptionValues | undefined> {
  const project = await pickFolder(
    "DALi app to package (folder with CMakeLists.txt)",
  );
  if (!project) return undefined;
  const arch = await vscode.window.showQuickPick(
    [
      { label: "x86_64", description: "Emulator (default)" },
      { label: "aarch64", description: "64-bit ARM device" },
      { label: "armv7l", description: "32-bit ARM device" },
      { label: "i586", description: "32-bit x86" },
    ],
    { title: "--arch — RPM architecture", ignoreFocusOut: true },
  );
  if (!arch) return undefined;
  return { "--action": "package", "--project": project, "--arch": arch.label };
}

interface CodelldbInfo {
  extension: string;
  vsix: string | null;
  vsix_url: string | null;
  vsix_sha256: string | null;
}

const DALI_LAUNCH = "DALi: Debug";

/**
 * DALi Desktop: Debug App — writes the missing .vscode files with the CLI,
 * makes sure CodeLLDB is there, then starts the "DALi: Debug" configuration,
 * whose pre-launch task builds the app.
 */
async function debugDaliApp(ctx: vscode.ExtensionContext): Promise<void> {
  if (!workspaceTrusted()) return;
  const apps = (vscode.workspace.workspaceFolders ?? []).filter((f) =>
    fs.existsSync(path.join(f.uri.fsPath, "CMakeLists.txt")),
  );
  if (apps.length === 0) {
    const choice = await vscode.window.showInformationMessage(
      "Open the DALi app folder (with CMakeLists.txt) first, then run DALi Desktop: Debug App again.",
      "Open Folder",
    );
    if (choice) await vscode.commands.executeCommand("vscode.openFolder");
    return;
  }
  const folder =
    apps.length === 1
      ? apps[0]
      : await vscode.window.showWorkspaceFolderPick({
          placeHolder: "DALi app to debug",
        });
  if (!folder) return;

  const argv = [
    "dali-desktop",
    "--action",
    "vscode",
    "--project",
    folder.uri.fsPath,
  ];
  const out = cliOutput();
  out.appendLine(`\n$ tizen-sdk ${argv.join(" ")}`);
  const { envelope } = await runCli(ctx, argv);
  out.appendLine(JSON.stringify(envelope, null, 2));
  if (envelope.status !== "success") {
    const choice = await vscode.window.showErrorMessage(
      summarizeEnvelope("tizen-sdk dali-desktop", envelope),
      "Show Output",
    );
    if (choice) out.show(true);
    return;
  }
  const info = (envelope.result as { codelldb: CodelldbInfo }).codelldb;
  const problem = codelldbProblem(info);
  if (problem) {
    const choice = await vscode.window.showWarningMessage(
      problem,
      "Install CodeLLDB",
    );
    if (choice) await installCodelldb(ctx, info);
    return;
  }
  if (!(await vscode.debug.startDebugging(folder, DALI_LAUNCH))) {
    vscode.window.showErrorMessage(
      `Could not start "${DALI_LAUNCH}". Check .vscode/launch.json and the "DALi: Build" task output.`,
    );
  }
}

/** Why the installed CodeLLDB cannot debug the app, or undefined when it can. */
function codelldbProblem(info: CodelldbInfo): string | undefined {
  const ext = vscode.extensions.getExtension(info.extension);
  if (!ext) return "DALi debugging needs the CodeLLDB extension.";
  if (!info.vsix?.includes("arm64")) return undefined;
  const adapter = path.join(ext.extensionPath, "adapter", "codelldb");
  let arch: string | undefined;
  try {
    const fd = fs.openSync(adapter, "r");
    const header = Buffer.alloc(8);
    fs.readSync(fd, header, 0, 8, 0);
    fs.closeSync(fd);
    arch = machOArch(header);
  } catch {
    return undefined;
  }
  return arch === "x64"
    ? "The installed CodeLLDB is the x64 build, which cannot debug an arm64 app. Install its arm64 build."
    : undefined;
}

async function installCodelldb(
  ctx: vscode.ExtensionContext,
  info: CodelldbInfo,
): Promise<void> {
  try {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: "Installing CodeLLDB",
      },
      async () => {
        if (!info.vsix || !info.vsix_url || !info.vsix_sha256) {
          await vscode.commands.executeCommand(
            "workbench.extensions.installExtension",
            info.extension,
          );
          return;
        }
        // The marketplace picks the build for VS Code's own architecture,
        // which is x64 under Rosetta, so the right build is downloaded.
        const res = await fetch(info.vsix_url);
        if (!res.ok) throw new Error(`${info.vsix_url}: HTTP ${res.status}`);
        const data = Buffer.from(await res.arrayBuffer());
        const bad = sha256Problem(data, info.vsix_sha256);
        if (bad) throw new Error(`${info.vsix}: ${bad}`);
        const dir = ctx.globalStorageUri.fsPath;
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, info.vsix);
        fs.writeFileSync(file, data);
        await vscode.commands.executeCommand(
          "workbench.extensions.installExtension",
          vscode.Uri.file(file),
        );
      },
    );
  } catch (e) {
    vscode.window.showErrorMessage(
      `CodeLLDB could not be installed: ${(e as Error).message}`,
    );
    return;
  }
  const choice = await vscode.window.showInformationMessage(
    "CodeLLDB is installed. Reload the window, then run DALi Desktop: Debug App again.",
    "Reload Window",
  );
  if (choice) {
    await vscode.commands.executeCommand("workbench.action.reloadWindow");
  }
}
