# Emulator CPU count and GL backend guide

English | [한국어](emulator-cpu-virgl-guide.ko.md)

The `tizen-create-emulator` skill can change two settings of an emulator VM that
used to need a raw `em-cli` call or a hand-edited file:

- **CPU count** — how many CPUs the VM boots with (`modify --cpu-count N`).
- **GL backend** — virgl (the VirGL renderer) or the older YaGL
  (`create` / `modify --virgl yes|no`).

## Before you begin

Install the plugin and configure the Tizen SDK as described in the
[Quick Start](../../README_FULL.md#quick-start). You need an emulator VM; to
create or list one, see the
[emulator manager walkthrough](emulator-manager-walkthrough.en.md).

## Change the CPU count

Ask your assistant, for example:

- “Set my-vm to 2 CPUs.”
- “Give the tv emulator 6 CPUs.”

The skill runs the plugin's `emulator-manager-cli.js` runner, for example:

```bash
node emulator-manager-cli.js modify --vm-name my-vm --cpu-count 2
```

Rules:

- Use a whole number from 1 to the host's logical CPU count. VMs made from the
  SDK templates start with 4.
- The VM must be powered off. Stop it with `tizen-device-manager` first, and
  launch it again with `tizen-launch-emulator` afterwards.
- Only `modify` takes `--cpu-count`. For a new VM, `create` it first, then run
  `modify --cpu-count`.
- `--cpu-count` can be combined with the other `modify` properties, such as
  `--ram-size`.

em-cli has no flag for the CPU count, so the runner edits two files of the VM
itself. Do not edit them by hand:

| File | Entry | Read by |
|------|-------|---------|
| `vm_config.xml` | `<CPU><value unit="cpu">N</value></CPU>` | em-cli and the Emulator Manager |
| `vm_launch.conf` | `process_num=N` | QEMU, as `-smp N` |

Every check runs before anything is changed, so a refused request leaves the
VM as it was, including the other `modify` properties:

```mermaid
flowchart TD
    A["modify --vm-name my-vm --cpu-count N"] --> B{"N from 1 to<br/>host logical CPUs?"}
    B -- no --> X1["invalid_parameters<br/>nothing changed"]
    B -- yes --> W{"VM exists?"}
    W -- no --> XW["emulator_not_found<br/>nothing changed"]
    W -- yes --> V{"VM folder found?"}
    V -- no --> X0["error: VM folder not found<br/>nothing changed"]
    V -- yes --> C{"VM powered off?"}
    C -- no --> X2["error: VM is running<br/>stop it first"]
    C -- yes --> D{"one CPU entry in<br/>vm_config.xml?"}
    D -- no --> X3["error: no CPU entry<br/>nothing changed"]
    D -- yes --> E["em-cli modify<br/>(other properties, if any)"]
    E --> F["write vm_config.xml<br/>and vm_launch.conf"]
    F --> G["success envelope<br/>vm_detail.cpu_count read back from em-cli"]
```

Report `vm_detail.cpu_count` from the envelope: it is read back from em-cli
after the change, not copied from the request. On Apple Silicon, a tv-samsung
VM booted through emulator-v2 takes its CPU count from the same
`vm_launch.conf`, so the setting applies there too.

## Choose the GL backend (virgl)

Ask your assistant, for example:

- “Turn virgl off on my-vm.”
- “Create a 720 emulator with virgl on.”

The skill runs the plugin's `emulator-manager-cli.js` runner, for example:

```bash
node emulator-manager-cli.js modify --vm-name my-vm --virgl no
node emulator-manager-cli.js create --vm-name my-vm --size 720 --virgl yes
```

- `--virgl yes` selects virgl; `--virgl no` selects YaGL.
- em-cli's launch check rejects virgl with GL acceleration off. To turn GL off
  on a virgl VM, pass both: `--hw-gl-acceleration no --virgl no`.
- em-cli's `detail` does not print either setting, so the envelope cannot
  confirm them. A success envelope means em-cli accepted the change.
- On Apple Silicon, a tv-samsung VM booted through emulator-v2 always renders
  with VirGL and GL on. `--virgl` and `--hw-gl-acceleration` do not change how
  that VM runs.

### An em-cli without `--virgl`

`--virgl` is passed to em-cli as `-z`, which older em-cli builds do not have.
Such an em-cli fails with `'-z' is not a valid option`, and the runner returns
an error that names the fix instead of generic guidance:

```mermaid
flowchart LR
    A["create / modify --virgl no"] --> B["em-cli: '-z' is not a valid option"]
    B --> C["execution_error<br/>update the SDK packages<br/>(tizen-update-package)"]
    C --> D["retry the same command once"]
```

Update the SDK packages with the `tizen-update-package` skill, then retry. The
suggested fix in the envelope carries the exact retry command, `--virgl`
included. A failed create leaves no VM behind, and a TV create does not retry
without its template, since that retry would fail the same way.

## Options that apply to create and modify only

`--virgl`, `--hw-gl-acceleration` and `--hw-virtualization` reach em-cli only
through `create` and `modify`; `--cpu-count` only through `modify`. Other
actions refuse them with `invalid_parameters` instead of dropping them
silently:

| Option | create | modify | any other action |
|--------|:------:|:------:|:-----------------------------------:|
| `--cpu-count` | refused | ✅ | refused |
| `--virgl` | ✅ | ✅ | refused |
| `--hw-gl-acceleration` | ✅ | ✅ | refused |
| `--hw-virtualization` | ✅ | ✅ | refused |

## Errors

| Message | Cause | What to do |
|---------|-------|------------|
| `Invalid cpuCount: … Use a whole number from 1 to N` | Not a whole number, or above the host's logical CPUs | Pick a number in range |
| `No emulator VM named '…' exists.` | No VM by that name | Check the name with `list-vm` |
| `Could not find the folder of VM '…'` | em-cli lists the VM, but its `vm_config.xml` is not under the SDK data folder | Recreate the VM, or change it in the Emulator Manager |
| `VM '…' is running. Stop it (tizen-device-manager), then change the CPU count.` | The VM is booted | Stop it, then retry |
| `cpuCount applies to modify only, not create.` | `--cpu-count` on `create` | Create the VM, then run `modify --cpu-count` |
| `virgl applies to create and modify only, not launch.` | A create/modify option on another action | Use it with `create` or `modify` |
| `This SDK's em-cli does not know the option '-z'` | em-cli predates `--virgl` | Run `tizen-update-package`, then retry |

## Standalone CLI

With the [standalone CLI](../../tizen-cli/README.md) installed, use the same
options from a terminal:

```bash
tizen-sdk emulator-manager --action modify --vm-name my-vm --cpu-count 2
tizen-sdk emulator-manager --action modify --vm-name my-vm --virgl no
```

## Related documents

- [Emulator manager walkthrough](emulator-manager-walkthrough.en.md) — create,
  launch, modify, list and delete VMs
- [tizen-create-emulator skill](../../common/skills/tizen-create-emulator/SKILL.md)
  — every action and option
- [Emulator Control Panel guide](ecp-guide.en.md) — control a running emulator
