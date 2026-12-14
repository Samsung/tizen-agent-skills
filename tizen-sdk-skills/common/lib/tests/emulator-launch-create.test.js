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
let vmList = "";
let createOut = "[OK] done";
let launchFails = false;

const emulatorPath = require.resolve("../core/emulator");
const originalLoad = Module._load;
let mockApplied = false;
Module._load = function mockPluginCache(request, parent, isMain) {
  if (request === "./plugin-cache" && parent?.filename === emulatorPath) {
    mockApplied = true;
    return {
      resolveScript: () => ({ scriptPath: "/stub/tizen-emulator-manager.sh" }),
      execPluginScript: (_script, _winArgs, unixArgs) => {
        calls.push(unixArgs);
        if (/-a list-vm/.test(unixArgs)) return vmList;
        if (/-a list-platform/.test(unixArgs)) {
          return "PLATFORM_LIST=tizen-8.0-x86_64,tv-samsung-10.0-x86_64,tizen-10.0-x86_64";
        }
        if (/-a list-template/.test(unixArgs)) {
          return [
            "TEMPLATE_DETAIL=HD1080|tizen|1920x1080|2048",
            "TEMPLATE_DETAIL=HD1080 TV|tv|1920x1080|2048",
          ].join("\n");
        }
        if (/-a create/.test(unixArgs)) return createOut;
        if (/-a launch/.test(unixArgs)) {
          if (launchFails) {
            const error = new Error("Command failed");
            error.stdout = "[ERROR] Failed to launch emulator VM";
            throw error;
          }
          return "DEVICE_SERIAL=emulator-26101";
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
    "a create that left no VM → failure, no launch",
    r.status === "failure" && !launchCall(),
    JSON.stringify(r).slice(0, 400),
  );
  createOut = "[OK] done";

  vmList = [
    "VM_LIST=Tizen-VM",
    "VM_DETAIL=Tizen-VM|tv-samsung-10.0-x86_64|HD1080 TV|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "a TV VM named 'Tizen-VM' holds the name case-insensitively → 'tizen-vm-2'",
    r.status === "success" && /-n "tizen-vm-2"/.test(createCall()),
    createCall(),
  );

  calls.length = 0;
  await launchEmulator({ profile: "tv" });
  check(
    "a VM of the profile exists → launches it, creates nothing",
    !createCall() && /-n "Tizen-VM"/.test(launchCall()),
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
