// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

// src/cli/argv.ts — vscode-free helpers for the palette commands: the CLI
// schema types, argv building and envelope summaries. Unit-tested in
// test/pure.test.ts.

import { createHash } from "crypto";

/** One option as `tizen-sdk --schema` describes it. */
export interface OptionSchema {
  type: string;
  description: string;
  required?: boolean;
  default?: string | boolean;
  enum?: string[];
  sensitive?: boolean;
}

export interface CommandSchema {
  description: string;
  args: Record<string, OptionSchema>;
}

/** Value chosen for an option: a string, or true for a boolean flag. */
export type OptionValues = Record<string, string | boolean>;

/**
 * argv for `tizen-sdk <command> ...`. A boolean option is passed as a bare
 * flag only when true (the CLI rejects `--run false`); an empty string or a
 * value equal to the option's default is left out.
 */
export function buildArgv(
  command: string,
  schema: CommandSchema,
  values: OptionValues,
): string[] {
  const argv = [command];
  for (const [flag, value] of Object.entries(values)) {
    const opt = schema.args[flag];
    if (!opt) throw new Error(`Unknown option ${flag} for ${command}`);
    if (opt.type === "boolean") {
      if (value === true) argv.push(flag);
      continue;
    }
    if (typeof value !== "string" || value === "") continue;
    if (!opt.required && value === String(opt.default ?? "")) continue;
    argv.push(flag, value);
  }
  return argv;
}

/** Required options that have no value yet. */
export function missingRequired(
  schema: CommandSchema,
  values: OptionValues,
): string[] {
  return Object.entries(schema.args)
    .filter(([flag, opt]) => opt.required && !values[flag])
    .map(([flag]) => flag);
}

const FILE_OPTIONS = new Set([
  "--package",
  "--zip-path",
  "--wgt-path",
  "--raw-image-path",
  "--profiles-xml",
  "--test-file",
  "--file",
]);
const FOLDER_OPTIONS = new Set([
  "--project",
  "--parent-path",
  "--sdk-path",
  "--path",
  "--custom-path",
  "--file-sharing-path",
]);

/** Whether an option is picked with a file dialog, a folder dialog or typed. */
export function pathKind(flag: string): "file" | "folder" | undefined {
  if (FILE_OPTIONS.has(flag) || flag.endsWith("-file")) return "file";
  if (FOLDER_OPTIONS.has(flag) || flag.endsWith("-dir")) return "folder";
  return undefined;
}

/** File dialog filters for a file option: --zip-path offers only .zip files. */
export function fileFilters(
  flag: string,
): Record<string, string[]> | undefined {
  return flag === "--zip-path" ? { "ZIP archives": ["zip"] } : undefined;
}

/**
 * Where Tizen AI: Install TV SDK installs from, and the CLI command for each.
 * The repository is first: it is the default.
 */
export const TV_SDK_SOURCES: readonly {
  label: string;
  description?: string;
  detail: string;
  command: string;
}[] = [
  {
    label: "From the Tizen package repository",
    description: "default",
    detail: "Downloads TV-SAMSUNG-Public and the packages it needs",
    command: "tv-sdk-install",
  },
  {
    label: "From a local ZIP file...",
    detail: "Offline: a TV SDK ZIP that already bundles every package",
    command: "tv-sdk-install-from-zip",
  },
];

/**
 * Why a create-project --name would be refused, or undefined when it is fine.
 * Tizen derives the 10-character package ID from its ASCII letters/digits.
 * Mirrors validatePackageId() in common/lib/core/project.js, which the CLI
 * applies; change both together.
 */
export function projectNameProblem(name: string): string | undefined {
  if (!name.trim()) return "Enter an app name.";
  if (/[\\/]/.test(name)) return "The name is a folder name, not a path.";
  const count = (name.match(/[A-Za-z0-9]/g) || []).length;
  return count >= 10
    ? undefined
    : `Needs at least 10 ASCII letters/digits (has ${count}), e.g. MyTizenWebApp.`;
}

/** Why a DALi desktop app name is refused (the dali-desktop create rule). */
export function daliAppNameProblem(name: string): string | undefined {
  return /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(name)
    ? undefined
    : "A letter, then letters, digits, '-' or '_' (64 characters at most).";
}

/** Why a typed --platform-version is refused, or undefined when it is X.Y. */
export function platformVersionProblem(version: string): string | undefined {
  return /^\d+\.\d+$/.test(version.trim())
    ? undefined
    : "Enter a version as X.Y, e.g. 9.0.";
}

export interface InstalledPlatform {
  version: string;
  profiles: string[];
}

/**
 * The installed platforms in a `platform-list` result, newest first, so the
 * first one is what create-project uses when --platform-version is omitted.
 */
export function installedPlatforms(result: unknown): InstalledPlatform[] {
  const platforms = (result as { platforms?: unknown } | null)?.platforms;
  if (!Array.isArray(platforms)) return [];
  const key = (v: string) => v.split(".").map(Number);
  return platforms
    .filter(
      (p) => p?.status === "installed" && /^\d+\.\d+$/.test(String(p.version)),
    )
    .map((p) => ({
      version: String(p.version),
      profiles: Array.isArray(p.profiles) ? p.profiles.map(String) : [],
    }))
    .sort((a, b) => {
      const [am, an] = key(a.version);
      const [bm, bn] = key(b.version);
      return bm - am || bn - an;
    });
}

interface EnvelopeError {
  message?: string;
  suggested_fix?: string | { description?: string; command?: string };
}

export interface Envelope {
  status?: string;
  result?: unknown;
  warnings?: string[];
  errors?: EnvelopeError[];
}

/**
 * The warnings sdk.js writes for a command the user has to run with
 * administrator rights (hostPrerequisiteWarning, packageScriptWarnings in
 * common/lib/core/sdk.js); the command follows the prefix.
 */
export const ADMIN_COMMAND_PREFIXES = [
  "Some host packages the SDK needs are not installed. Run: ",
  "A package setup step needs administrator rights and was not run. Run it yourself: ",
];

function adminCommand(warning: string): string | undefined {
  const prefix = ADMIN_COMMAND_PREFIXES.find((p) => warning.startsWith(p));
  return prefix ? warning.slice(prefix.length).trim() || undefined : undefined;
}

/** The administrator commands an envelope's warnings ask the user to run. */
export function adminCommands(env: Envelope): string[] {
  return (env.warnings ?? [])
    .map(adminCommand)
    .filter((c): c is string => c !== undefined);
}

/** "2 setup steps need administrator rights." ("2 more …" with more). */
export function adminStepsText(count: number, more = false): string {
  const steps = count === 1 ? "setup step needs" : "setup steps need";
  return `${count}${more ? " more" : ""} ${steps} administrator rights.`;
}

/** One-line notification text for an envelope. */
export function summarizeEnvelope(command: string, env: Envelope): string {
  if (env.status === "success") {
    const msg = (env.result as { message?: unknown } | null)?.message;
    let text =
      typeof msg === "string" && msg
        ? `${command}: ${msg}`
        : `${command} succeeded.`;
    // Administrator commands are counted, not quoted: the notification
    // offers them through its own button.
    const warning = env.warnings?.find((w) => adminCommand(w) === undefined);
    if (warning) text += ` Warning: ${warning}`;
    const admin = adminCommands(env).length;
    if (admin > 0) text += ` ${adminStepsText(admin)}`;
    return text;
  }
  const err = env.errors?.[0];
  let text = `${command} failed: ${err?.message || "no error message"}`;
  const fix = err?.suggested_fix;
  const fixText =
    typeof fix === "string" ? fix : fix?.description || fix?.command;
  if (fixText) text += ` — Fix: ${fixText}`;
  return text;
}

/**
 * CPU type of a Mach-O executable from its first 8 bytes: "arm64", "x64",
 * "universal", or undefined when it is not Mach-O.
 */
export function machOArch(header: Uint8Array): string | undefined {
  if (header.length < 8) return undefined;
  const view = new DataView(header.buffer, header.byteOffset, 8);
  if (view.getUint32(0, false) === 0xcafebabe) return "universal";
  if (view.getUint32(0, true) !== 0xfeedfacf) return undefined;
  const cpu = view.getUint32(4, true);
  return cpu === 0x0100000c ? "arm64" : cpu === 0x01000007 ? "x64" : undefined;
}

/** Why `data` does not have the expected SHA-256, or undefined when it does. */
export function sha256Problem(
  data: Uint8Array,
  expected: string,
): string | undefined {
  const actual = createHash("sha256").update(data).digest("hex");
  return actual === expected.toLowerCase()
    ? undefined
    : `SHA-256 mismatch (expected ${expected}, got ${actual}); the file was not installed.`;
}
