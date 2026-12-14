// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * launch-emulator without --vm-name creates a VM when none of the profile
 * exists, then launches it like any other VM. Run against a stubbed
 * plugin-cache so no SDK, em-cli or device is touched.
 */

const Module = require("module");

console.log("=== launch-emulator creates a missing VM Test ===\n");

let failures = 0;

function check(name, condition, details = "") {
  if (!condition) failures++;
  console.log(`${condition ? "PASS" : "FAIL"} ${name}`);
  if (!condition && details) console.log(`     ${details}`);
}

const calls = [];
const winCalls = [];
let vmList = "";
let createOut = "[OK] done";
let listOk = true;
// A create can be made to "take" createSeconds by moving Date.now forward.
let createSeconds = 0;
let listPlatformSeconds = 0;
let listPlatformFails = false;
let launchErrorOut = "[ERROR] Failed to launch emulator VM";
let clockShift = 0;
const realNow = Date.now;
Date.now = () => realNow() + clockShift;
let launchFails = false;
let launchOkOut = "DEVICE_SERIAL=emulator-26101";

const emulatorPath = require.resolve("../core/emulator");
const originalLoad = Module._load;
let mockApplied = false;
Module._load = function mockPluginCache(request, parent, isMain) {
  if (request === "./plugin-cache" && parent?.filename === emulatorPath) {
    mockApplied = true;
    return {
      resolveScript: () => ({ scriptPath: "/stub/tizen-emulator-manager.sh" }),
      execPluginScript: (_script, winArgs, unixArgs) => {
        calls.push(unixArgs);
        winCalls.push(winArgs);
        if (/-a list-vm/.test(unixArgs)) {
          if (!listOk) return "Error: em-cli failed";
          return vmList;
        }
        // The script lists only the profile's images.
        if (/-a list-platform/.test(unixArgs)) {
          clockShift += listPlatformSeconds * 1000;
          if (listPlatformFails) throw new Error("list-platform failed");
          return /-p tv/.test(unixArgs)
            ? "PLATFORM_LIST=tv-samsung-10.0-x86_64"
            : "PLATFORM_LIST=tizen-8.0-x86_64,tizen-10.0-x86_64";
        }
        if (/-a list-template/.test(unixArgs)) {
          return [
            "TEMPLATE_DETAIL=HD1080|tizen|1920x1080|2048",
            "TEMPLATE_DETAIL=HD1080 TV|tv|1920x1080|2048",
          ].join("\n");
        }
        if (/-a create/.test(unixArgs)) {
          clockShift += createSeconds * 1000;
          return createOut;
        }
        if (/-a launch/.test(unixArgs)) {
          if (launchFails) {
            const error = new Error("Command failed");
            error.stdout = launchErrorOut;
            throw error;
          }
          return launchOkOut;
        }
        return "";
      },
    };
  }
  return originalLoad.call(this, request, parent, isMain);
};
delete require.cache[emulatorPath];
const { launchEmulator } = require("../core/emulator");
Module._load = originalLoad;

check("plugin-cache mock applied to emulator.js", mockApplied);
if (!mockApplied) process.exit(1);

const createCall = () => calls.find((a) => /-a create/.test(a)) || "";
const launchCall = () => calls.find((a) => /-a launch/.test(a)) || "";

(async () => {
  vmList = "VM_LIST=";
  calls.length = 0;
  let r = await launchEmulator({ emulatorPath: "/sdk/emulator/bin" });
  check(
    "no VMs → creates 'tizen-vm' at 1080 on the newest tizen platform, without -l",
    /-n "tizen-vm"/.test(createCall()) &&
      /-P "tizen-10.0-x86_64"/.test(createCall()) &&
      /-T "HD1080"/.test(createCall()) &&
      !/ -l\b/.test(createCall()),
    createCall(),
  );
  check(
    "then launches it through the launch path, with the launch options",
    /-n "tizen-vm"/.test(launchCall()) &&
      launchCall().includes("/sdk/emulator/bin"),
    launchCall(),
  );
  check(
    "the result is the launch result, and its first warning names the VM and platform",
    r.status === "success" &&
      r.result?.status === "launched" &&
      r.result?.device_type === "emulator" &&
      /'tizen-vm' was created at 1080 on tizen-10.0-x86_64/.test(
        r.warnings?.[0] || "",
      ),
    JSON.stringify(r).slice(0, 400),
  );

  check(
    "a tizen VM created in this call is launched without -B: only a TV disk is rebased",
    !/ -B\b/.test(launchCall()),
    launchCall(),
  );

  launchOkOut =
    "TV_V2_LAUNCH=1\nTV_V2_DISK_REBASED=1\nDEVICE_SERIAL=emulator-26101";
  calls.length = 0;
  r = await launchEmulator({ profile: "tv" });
  check(
    "a TV VM created in this call is launched with -B and gets no 'apps and data are gone' warning",
    r.status === "success" &&
      / -B\b/.test(launchCall()) &&
      !r.warnings?.some((w) =>
        /apps and data installed before are gone/.test(w),
      ),
    JSON.stringify(r.warnings),
  );
  vmList = [
    "VM_LIST=my-tv",
    "VM_DETAIL=my-tv|tv-samsung-10.0-x86_64|HD1080 TV|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  r = await launchEmulator({ profile: "tv" });
  check(
    "an existing TV VM whose disk was rebased still gets that warning",
    r.status === "success" &&
      r.warnings?.some((w) =>
        /apps and data installed before are gone/.test(w),
      ),
    JSON.stringify(r.warnings),
  );
  vmList = "VM_LIST=";
  launchOkOut = "DEVICE_SERIAL=emulator-26101";

  listPlatformFails = true;
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a failed platform listing is said in the warnings (the platform may not be the newest)",
    r.status === "success" &&
      r.warnings?.some((w) => /Could not list the installed platforms/.test(w)),
    JSON.stringify(r.warnings),
  );
  listPlatformFails = false;

  launchFails = true;
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a failed launch of the new VM is a failure that still names the new VM",
    r.status === "failure" && /'tizen-vm' was created/.test(r.warnings?.[0]),
    JSON.stringify(r).slice(0, 400),
  );
  launchFails = false;

  createOut = "Cleaning up partial VM 'tizen-vm'";
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a create that left no VM → failure, no launch, no warnings misfiled as details",
    r.status === "failure" && !launchCall() && !r.errors?.[0]?.details?.length,
    JSON.stringify(r).slice(0, 400),
  );
  createOut = "[OK] done";

  createOut = "TEMPLATE_FALLBACK=HD1080";
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a create that fell back from the 1080 template does not claim 1080",
    r.status === "success" &&
      /em-cli's default size/.test(r.warnings?.[0] || "") &&
      !/created at 1080/.test(r.warnings?.[0] || ""),
    JSON.stringify(r.warnings),
  );
  createOut = "[OK] done";

  createSeconds = 100;
  calls.length = 0;
  r = await launchEmulator({ timeoutSec: 540 });
  const launchWait = Number((launchCall().match(/-t (\d+)/) || [])[1]);
  check(
    "a 100 s create leaves the boot wait at most 410 s (540 - 30 s launch overhead - 100), and says so",
    r.status === "success" &&
      launchWait <= 410 &&
      launchWait >= 400 &&
      r.warnings?.some((w) => /boot wait was shortened/.test(w)),
    `${launchCall()} | ${JSON.stringify(r.warnings)}`,
  );
  launchFails = true;
  launchErrorOut =
    "LAUNCH_DIAG=phase|connect_timeout\nLAUNCH_DIAG=vm|tizen-vm\n[ERROR] no sdb";
  createSeconds = 100;
  winCalls.length = 0;
  await launchEmulator({ timeoutSec: 540 });
  const winLaunch = winCalls.find((a) => /-Action launch/.test(a)) || "";
  check(
    "after a shortened wait the .ps1 gets -RetryTimeout 540 for its relaunch lines",
    /-Timeout 4[01]\d\b/.test(winLaunch) &&
      /-RetryTimeout 540\b/.test(winLaunch),
    winLaunch,
  );
  createSeconds = 0;
  launchFails = false;
  launchErrorOut = "[ERROR] Failed to launch emulator VM";

  launchFails = true;
  launchErrorOut = "TV_V2_NEEDS=clear_quarantine";
  calls.length = 0;
  r = await launchEmulator({ profile: "tv" });
  check(
    "a just-created TV VM's consent retry carries --rebase-disk: its empty disk needs no second ask",
    r.status === "failure" &&
      /--clear-quarantine/.test(r.errors?.[0]?.suggested_fix?.command || "") &&
      /--rebase-disk/.test(r.errors?.[0]?.suggested_fix?.command || ""),
    JSON.stringify(r.errors?.[0]).slice(0, 400),
  );
  launchFails = false;
  launchErrorOut = "[ERROR] Failed to launch emulator VM";

  createSeconds = 500;
  calls.length = 0;
  r = await launchEmulator({ profile: "tv", timeoutSec: 540 });
  check(
    "too little time after creating a TV VM: the retry carries --rebase-disk for the unbooted VM",
    r.status === "failure" &&
      !launchCall() &&
      r.errors?.[0]?.suggested_fix?.command ===
        "node emulator-manager-cli.js launch --vm-name tv-vm --timeout 540 --rebase-disk",
    JSON.stringify(r.errors?.[0]).slice(0, 400),
  );
  createSeconds = 0;

  createSeconds = 500;
  calls.length = 0;
  r = await launchEmulator({ timeoutSec: 540 });
  check(
    "a 500 s create leaves too little time: no launch, a retry that keeps --timeout 540",
    r.status === "failure" &&
      !launchCall() &&
      r.errors?.[0]?.suggested_fix?.command ===
        "node emulator-manager-cli.js launch --vm-name tizen-vm --timeout 540" &&
      /'tizen-vm' was created/.test(r.warnings?.[0] || ""),
    JSON.stringify(r).slice(0, 500),
  );
  createSeconds = 470;
  calls.length = 0;
  r = await launchEmulator({ timeoutSec: 30 });
  check(
    "a short --timeout that still fits after the create is launched, not refused",
    r.status === "success" && / -t 30\b/.test(launchCall()),
    launchCall() || JSON.stringify(r).slice(0, 400),
  );
  createSeconds = 100;
  launchFails = true;
  launchErrorOut =
    "LAUNCH_DIAG=phase|connect_timeout\nLAUNCH_DIAG=vm|tizen-vm\n[ERROR] no sdb";
  calls.length = 0;
  r = await launchEmulator({ timeoutSec: 540 });
  check(
    "a boot timeout after a shortened wait reports the time actually waited",
    r.status === "failure" &&
      /within 4[01]\ds/.test(r.errors?.[0]?.message || "") &&
      !/within 540s/.test(r.errors?.[0]?.message || ""),
    r.errors?.[0]?.message,
  );
  launchFails = false;
  launchErrorOut = "[ERROR] Failed to launch emulator VM";
  createSeconds = 0;

  listPlatformSeconds = 490;
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a slow platform listing stops before the create: nothing is created, and the listing is named",
    r.status === "failure" &&
      !createCall() &&
      /listings took too long/.test(r.errors?.[0]?.message || "") &&
      /Nothing was created/.test(r.errors?.[0]?.message || ""),
    JSON.stringify(r).slice(0, 300),
  );
  listPlatformSeconds = 0;

  listOk = false;
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a VM listing with no VM_LIST= line is not 'no VMs': nothing is created, and it says the list was not read",
    r.status === "failure" &&
      !createCall() &&
      r.errors?.[0]?.error_category === "execution_error" &&
      /Could not read the emulator VM list/.test(r.errors?.[0]?.message || ""),
    JSON.stringify(r).slice(0, 300),
  );
  listOk = true;

  vmList = [
    "VM_LIST=my-tv",
    "VM_DETAIL=my-tv|tv-samsung-10.0-x86_64|HD1080 TV|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "only a VM of another profile exists → the profile error, nothing created",
    r.status === "failure" &&
      r.errors?.[0]?.error_category === "emulator_not_found" &&
      !createCall(),
    JSON.stringify(r).slice(0, 300),
  );

  vmList = [
    "VM_LIST=my-vm",
    "VM_DETAIL=my-vm|my-captured-image|HD1080|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a VM on a user-captured image (no known profile) → no new VM is created",
    r.status === "failure" && !createCall(),
    JSON.stringify(r).slice(0, 300),
  );

  vmList = [
    "VM_LIST=my-tv",
    "VM_DETAIL=my-tv|tv-samsung-10.0-x86_64|HD1080 TV|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  calls.length = 0;
  await launchEmulator({ profile: "tv" });
  check(
    "a VM of the profile exists → launches it without -B, creates nothing",
    !createCall() &&
      /-n "my-tv"/.test(launchCall()) &&
      !/ -B\b/.test(launchCall()),
    calls.join(" || "),
  );

  vmList = "VM_LIST=";
  calls.length = 0;
  r = await launchEmulator({ profile: "mobile" });
  check(
    "a profile create cannot make (mobile) → the no-VM error, nothing created",
    r.status === "failure" &&
      r.errors?.[0]?.error_category === "emulator_not_found" &&
      !createCall(),
    JSON.stringify(r).slice(0, 300),
  );

  calls.length = 0;
  await launchEmulator({ vmName: "absent-vm" });
  check(
    "an explicit --vm-name is never created",
    !createCall(),
    calls.join(" || "),
  );

  console.log(`\n${failures ? `${failures} FAILED` : "All tests passed"}`);
  process.exit(failures ? 1 : 0);
})();
