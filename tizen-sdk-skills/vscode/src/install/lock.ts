// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

// src/install/lock.ts — one install or removal at a time across VS Code windows.
//
// Every open window activates the extension, and each one starts the auto-sync
// when the version changes. Without a lock they mirror and prune the same
// directories at once: one window deletes a cache folder while another copies
// into it, and the install ends up missing files. The lock is a directory,
// because mkdir either creates it or fails with EEXIST on every platform. It
// only marks "an install is running" for this extension; it does not stop
// anything else from reading or writing the installed files.

import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";

export const INSTALL_LOCK_NAME = ".tizen-sdk-skills-install.lock";

/** A lock older than this was left by a window that died mid-install. */
export const STALE_LOCK_MS = 10 * 60 * 1000;

/** Holds the token of the window that owns the lock. */
const OWNER_FILE = "owner";

/**
 * Takes the install lock under `home`.
 *
 * @returns a function that releases the lock, or undefined when another
 *          window holds it
 */
export function acquireInstallLock(
  home: string,
  now: number = Date.now(),
): (() => void) | undefined {
  const dir = path.join(home, INSTALL_LOCK_NAME);
  const release = tryTake(dir);
  if (release) return release;
  let age = Infinity; // the holder released it between mkdir and stat
  try {
    age = now - fs.statSync(dir).mtimeMs;
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  if (age < STALE_LOCK_MS) return undefined;
  fs.rmSync(dir, { recursive: true, force: true });
  // undefined when another window took over the stale lock first
  return tryTake(dir);
}

/**
 * Creates the lock directory with a fresh owner token. The release function
 * removes the directory only while it still holds that token: a window whose
 * install outlived STALE_LOCK_MS may have lost the lock to another window,
 * and must not delete the lock that window now holds.
 */
function tryTake(dir: string): (() => void) | undefined {
  try {
    fs.mkdirSync(dir);
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") return undefined;
    throw e;
  }
  const token = crypto.randomUUID();
  const owner = path.join(dir, OWNER_FILE);
  try {
    fs.writeFileSync(owner, token, "utf-8");
  } catch (e: unknown) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw e;
  }
  return () => {
    let current: string;
    try {
      current = fs.readFileSync(owner, "utf-8");
    } catch (e: unknown) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return; // taken over and released
      throw e;
    }
    if (current === token) fs.rmSync(dir, { recursive: true, force: true });
  };
}
