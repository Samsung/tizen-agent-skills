# Emulator Control Panel guide

English | [한국어](ecp-guide.ko.md)

The `tizen-ecp` skill sends one Emulator Control Panel (ECP) request to a
running Tizen emulator. Use it to inspect available controls, query or change
the battery, and send other commands supported by the emulator's ECP.

## Before you begin

Install the plugin and configure the Tizen SDK as described in the
[Quick Start](../../README_FULL.md#quick-start). The SDK must include the
emulator package, and at least one emulator must be running, including when
asking which devices a platform version supports. To create or launch one, see
the [emulator manager walkthrough](emulator-manager-walkthrough.en.md).

## Use the skill

Ask your assistant for one action at a time, for example:

- “What ECP commands are available?”
- “Show the emulator battery status.”
- “Set the emulator battery level to 50.”
- “What devices are available for version 9.0, profile tv?”

The last request lists ECP devices supported by a platform version, not the
emulator VMs installed on the host. Supply both version and profile. To list
VMs, ask the `tizen-create-emulator` skill instead.

To select a particular running emulator, include its VM name or
`emulator-<port>` serial in the request. When omitted, the runner selects a
running emulator. Ask for ECP help to discover other supported commands; their
availability depends on the emulator.

## Standalone CLI

With the [standalone CLI](../../tizen-cli/README.md) installed, use the same
requests from a terminal:

```bash
tizen-sdk ecp --request "help"
tizen-sdk ecp --request "battery status"
tizen-sdk ecp --request "battery level 50" --target emulator-26101
tizen-sdk ecp --request "what devices are available for version 9.0, profile tv"
```

`--request` is required. `--target` selects a running VM name or serial;
`--version` and `--profile` can explicitly supply values for the supported
device list. The runner returns a Standard JSON Envelope: inspect `status`,
`result.output` on success, or `errors` on failure. A successful control
request changes the selected emulator's state.

## Troubleshooting

| Result                     | What to do                                                           |
| -------------------------- | -------------------------------------------------------------------- |
| No running emulator        | Launch one with `tizen-launch-emulator`, then retry.                 |
| SDK path not configured    | Configure it with `tizen-sdk-init`.                                  |
| ECP executable missing     | Install the emulator package with `tizen-download-emulator-package`. |
| Unknown target             | Choose a running emulator from the targets reported in the error.    |
| Missing version or profile | Include both in the device-list request or pass both options.        |
| ECP command failed         | Check the error details and ECP help for supported commands.         |

For VM creation, listing and deletion use `tizen-create-emulator`; for launch
use `tizen-launch-emulator`; for stopping a VM use `tizen-device-manager`.
See the [skill definition](../../common/skills/tizen-ecp/SKILL.md) for runner
options, error codes and host-specific invocation instructions.
