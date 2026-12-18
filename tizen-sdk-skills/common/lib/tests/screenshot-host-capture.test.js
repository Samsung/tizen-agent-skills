// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * tizen-screenshot host-side window capture helpers (tizen-screenshot.sh).
 *
 *   1. VM name and window matching (needs bash; skipped otherwise):
 *      `emulator_vm_name` reads this serial's VM from a stub `sdb devices`;
 *      `pick_x11_emulator_window` keeps only the emulator's own windows and
 *      prefers the one naming this VM, whatever the title format; the macOS
 *      owner pattern accepts the emulator binary but not the Control Panel or
 *      Manager.
 *   2. Post-processing (needs bash and a `python3` with Pillow; skipped
 *      otherwise): `postprocess_window_capture` crops a window out of a
 *      whole-screen PNG and converts an XWD dump.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const SH = path.join(
  __dirname,
  "..",
  "..",
  "scripts",
  "tizen-screenshot",
  "tizen-screenshot.sh",
);
const sh = fs.readFileSync(SH, "utf8");

let failures = 0;
function check(name, condition, details = "") {
  if (!condition) failures++;
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition && details) console.log(`     ${details}`);
}

// A top-level function definition, from `name() {` to the first `}` line.
function extractFunction(name) {
  const lines = sh.split("\n");
  const start = lines.findIndex((l) => l === `${name}() {`);
  if (start === -1) return null;
  const end = lines.findIndex((l, i) => i > start && l === "}");
  return end === -1 ? null : lines.slice(start, end + 1).join("\n");
}

const fns = [
  "emulator_vm_name",
  "pick_x11_emulator_window",
  "postprocess_window_capture",
];
const defs = fns.map(extractFunction);
fns.forEach((n, i) => check(`sh: ${n} found`, defs[i] !== null));

// --- macOS owner pattern (pure regex, always runs) ---------------------------

const ownerMatch = sh.match(/^MACOS_EMULATOR_OWNER_RE='([^']+)'$/m);
check("sh: MACOS_EMULATOR_OWNER_RE found", ownerMatch !== null);
if (ownerMatch) {
  const re = new RegExp(ownerMatch[1], "i");
  for (const owner of [
    "emulator-x86_64",
    "emulator-x86_64.bin",
    "qemu-system-x86_64",
  ]) {
    check(`owner pattern accepts ${owner}`, re.test(owner));
  }
  for (const owner of [
    "emulator-control-panel",
    "emulator-manager",
    "Code",
    "Terminal",
  ]) {
    check(`owner pattern rejects ${owner}`, !re.test(owner));
  }
}

// --- bash-backed checks -------------------------------------------------------

const hasBash =
  process.platform !== "win32" &&
  spawnSync("bash", ["-c", "true"]).status === 0;

if (!hasBash || defs.includes(null)) {
  console.log("SKIP  bash cases need bash and every helper");
} else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-shot-host-"));
  const lib = path.join(tmp, "fns.sh");
  fs.writeFileSync(lib, defs.join("\n\n") + "\n");
  const sdb = path.join(tmp, "sdb");
  fs.writeFileSync(
    sdb,
    "#!/bin/bash\n" +
      "printf 'List of devices attached \\r\\n" +
      "emulator-26101          device          T-10.0-x86_64\\r\\n" +
      "emulator-26111          device          other-vm\\r\\n'\n",
  );
  fs.chmodSync(sdb, 0o755);

  const bash = (script, env = {}) =>
    spawnSync("bash", ["-c", `source "${lib}"\n${script}`], {
      encoding: "utf8",
      env: { ...process.env, SDB: sdb, ...env },
    });

  // 1. VM name and the Linux title pattern ------------------------------------
  const vm = bash("emulator_vm_name", { SERIAL: "emulator-26101" });
  check(
    "emulator_vm_name reads the VM of this serial",
    vm.stdout === "T-10.0-x86_64\n",
    JSON.stringify(vm.stdout),
  );
  const none = bash("emulator_vm_name", { SERIAL: "emulator-26121" });
  check(
    "emulator_vm_name is empty for an unlisted serial",
    none.status === 0 && none.stdout === "",
    JSON.stringify(none.stdout),
  );

  // `xwininfo -root -tree` lines: id, "name": ("instance" "Class"), geometry.
  const tree = [
    '     0x1c00003 "tizen-screenshot.sh - tizenskills": ("code" "Code")  1440x876+0+0  +0+0',
    '     0x2c00003 "~/vms/T-10.0-x86_64 - Files": ("nautilus" "Nautilus")  800x600+0+0  +0+0',
    '     0x3a00007 "other-vm": ("emulator-x86_64" "Tizen Emulator")  720x1280+0+0  +0+0',
    '     0x3b00007 "T-10.0-x86_64 : 26101": ("emulator-x86_64" "Tizen Emulator")  720x1280+0+0  +0+0',
  ].join("\n");
  const pick = (vmName, lines = tree) =>
    bash(`printf '%s\\n' "$TREE" | pick_x11_emulator_window "$VM"`, {
      TREE: lines,
      VM: vmName,
    }).stdout.trim();
  check(
    "x11 pick prefers the emulator window naming this VM",
    pick("T-10.0-x86_64") === "0x3b00007",
    pick("T-10.0-x86_64"),
  );
  check(
    "x11 pick falls back to the first emulator window",
    pick("") === "0x3a00007" && pick("missing-vm") === "0x3a00007",
    `${pick("")} / ${pick("missing-vm")}`,
  );
  check(
    "x11 pick ignores non-emulator windows that mention tizen or the VM",
    pick("T-10.0-x86_64", tree.split("\n").slice(0, 2).join("\n")) === "",
  );
  // The controller sits above the display in z-order and shares its WM_CLASS.
  const withController = [
    '     0x3a0000c "Controller": ("emulator-x86_64" "Tizen Emulator")  134x480+730+0  +730+0',
    '     0x3a00007 "Emulator": ("emulator-x86_64" "Tizen Emulator")  720x1280+0+0  +0+0',
  ].join("\n");
  check(
    "x11 pick takes the largest emulator window over a smaller one above it",
    pick("", withController) === "0x3a00007",
    pick("", withController),
  );

  // 2. Post-processing ----------------------------------------------------------
  const pil =
    spawnSync("python3", ["-c", "from PIL import Image"]).status === 0;
  if (!pil) {
    console.log("SKIP  post-processing cases need python3 with Pillow");
  } else {
    const run = (code) =>
      spawnSync("python3", ["-c", code], { encoding: "utf8" });
    const screen = path.join(tmp, "screen.png");
    const out = path.join(tmp, "out.png");
    // Black screen with a 400x400 red "window" at (100,50).
    run(
      "from PIL import Image\n" +
        "im = Image.new('RGB', (800, 600), (0, 0, 0))\n" +
        "im.paste((200, 30, 30), (100, 50, 500, 450))\n" +
        `im.save(${JSON.stringify(screen)})`,
    );
    const crop = bash(
      `postprocess_window_capture "${screen}" "${out}" 100,50,400,400`,
    );
    const cropInfo = run(
      "from PIL import Image\n" +
        `im = Image.open(${JSON.stringify(out)}).convert('RGB')\n` +
        "print(im.size, im.getextrema())",
    ).stdout.trim();
    check(
      "crop box cuts the window out of a screen capture",
      crop.status === 0 &&
        cropInfo === "(400, 400) ((200, 200), (30, 30), (30, 30))",
      cropInfo || crop.stderr,
    );

    // Minimal 32-bpp LSBFirst XWD (header 100 bytes) filled with red.
    const xwd = path.join(tmp, "win.xwd");
    run(
      "import struct\n" +
        "w, h = 300, 200\n" +
        "hdr = [100,7,2,24,w,h,0,0,32,0,32,0,0,0,w*4,4,0,0,0,8,256,0,0,0,0]\n" +
        `open(${JSON.stringify(xwd)}, 'wb').write(struct.pack('>25I', *hdr) + bytes([0, 0, 255, 0]) * (w * h))`,
    );
    const conv = bash(`postprocess_window_capture "${xwd}" "${out}"`);
    const convInfo = run(
      "from PIL import Image\n" +
        `im = Image.open(${JSON.stringify(out)}).convert('RGB')\n` +
        "print(im.size, im.getpixel((5, 5)))",
    ).stdout.trim();
    check(
      "XWD dump converts to PNG",
      conv.status === 0 && convInfo === "(300, 200) (255, 0, 0)",
      convInfo || conv.stderr,
    );
  }

  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(
  failures === 0 ? "\nAll checks passed" : `\n${failures} check(s) failed`,
);
process.exit(failures === 0 ? 0 : 1);
