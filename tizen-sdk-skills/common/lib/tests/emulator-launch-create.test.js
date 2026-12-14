// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * launch-emulator without --vm-name creates and launches a VM when none of
 * the profile exists, run against a stubbed plugin-cache so no SDK, em-cli or
 * device is touched.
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
          return "PLATFORM_LIST=tizen-10.0-x86_64,tv-samsung-10.0-x86_64";
        }
        if (/-a list-template/.test(unixArgs)) {
          return [
            "TEMPLATE_DETAIL=HD1080|tizen|1920x1080|2048",
            "TEMPLATE_DETAIL=HD1080 TV|tv|1920x1080|2048",
          ].join("\n");
        }
        return "[OK] done";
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

(async () => {
  vmList = "VM_LIST=";
  calls.length = 0;
  let r = await launchEmulator({});
  check(
    "no VMs at all → creates 'tizen-vm' at 1080 and launches it",
    r.status === "success" &&
      /-n "tizen-vm"/.test(createCall()) &&
      /-p tizen/.test(createCall()) &&
      /-T "HD1080"/.test(createCall()) &&
      / -l /.test(createCall()),
    `${createCall()} | ${JSON.stringify(r).slice(0, 300)}`,
  );
  check(
    "the envelope says the VM was created",
    /'tizen-vm' was created/.test(r.warnings?.[0] || ""),
    r.warnings?.[0],
  );

  vmList = [
    "VM_LIST=tizen-vm",
    "VM_DETAIL=tizen-vm|tv-samsung-10.0-x86_64|HD1080 TV|1920x1080|2048|x86_64|4|default|/skins",
  ].join("\n");
  calls.length = 0;
  r = await launchEmulator({});
  check(
    "only a TV VM holding the name → creates 'tizen-vm-2'",
    r.status === "success" && /-n "tizen-vm-2"/.test(createCall()),
    createCall(),
  );

  calls.length = 0;
  await launchEmulator({ profile: "tv" });
  check(
    "a VM of the profile exists → launches it, creates nothing",
    !createCall() &&
      calls.some((a) => /-a launch -p tizen -n "tizen-vm"/.test(a)),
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
