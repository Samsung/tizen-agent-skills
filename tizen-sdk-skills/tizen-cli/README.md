# tizen-sdk CLI

English | [한국어](README.ko.md)

The third harness of **tizen-sdk-skills** (alongside `claude/` and `cline/`):
exposing the shared workflows as standard CLI commands.

```
tizen-sdk <command> [--options...]             # standalone launcher (bin/tizen-sdk.js)
```

## Commands (flat, 38)

| Command            | Purpose                                                                        |
| ------------------ | ------------------------------------------------------------------------------ |
| `sdk-init`         | Configure the Tizen SDK installation path (writes `~/.tizen.sdk.path.config`)  |
| `sdk-install`      | Install the Tizen SDK (fast pre-check + `suggested_fix` installer command)     |
| `sdk-install-custom-repo` | Install the Tizen SDK from a custom package repository URL (validated against `pkg_list_{OS}-{64,32}`) |
| `validate-repo-url` | Check whether a URL is a usable Tizen package repository (read-only)          |
| `tv-sdk-install`   | Install the TV SDK extension (TV-SAMSUNG-Public)                               |
| `tv-sdk-install-from-zip` | Install the TV SDK extension from a local ZIP file (offline; all packages bundled in the ZIP) |
| `update-package`   | Update installed Tizen SDK packages                                            |
| `sdk-repo-info`    | Show Tizen SDK package repository information (CDN mirrors, internal mirrors, current URL) |
| `download-emulator-package` | Download and install the Tizen emulator package from the package repository |
| `platform-install` | Download and install the Tizen platform package (TIZEN-{version})             |
| `platform-list`    | List the Tizen platform versions in the installed SDK: installed, incomplete or not_installed, with profiles and emulator images |
| `download-mobile-platform` | Download and install the Tizen Mobile platform package (MOBILE-{version}), optionally with IOT-Headed |
| `install-rootstrap` | Install a custom rootstrap ZIP into the Tizen SDK                              |
| `dotnet-setup`     | Verify .NET SDK + install the Tizen .NET workload                              |
| `dali-desktop`     | DALi3 desktop development: build DALi on the host, create/build/run apps in a desktop window, debug with lldb, write VS Code (CodeLLDB) files |
| `check-node`       | Verify Node.js is installed and on PATH                                        |
| `check-disk-space` | Verify free disk space before SDK install                                      |
| `create-project`   | Scaffold a Native/DotNET/WebApp/TV/Platform project from SDK templates (Platform produces .rpm via GBS) |
| `project-delete`   | Delete a Tizen project directory on the SDK host                               |
| `list-templates`   | List available project templates                                               |
| `import-wgt`       | Import an existing .wgt archive as an SDK-generated Web project (`tz import-wgt`) |
| `build-project`    | Build + package a project (.tpk/.wgt/.rpm)                                     |
| `create-emulator`  | Create a custom Tizen emulator VM (also list/delete platforms, templates, VMs) |
| `launch-emulator`  | Launch an existing Tizen emulator VM via em-cli                                |
| `emulator-manager` | Full em-cli surface: create, delete, launch, list, modify, reset, capture VMs |
| `ecp`              | Run one Emulator Control Panel (ecp-cli) request against a running emulator (device list, help, battery, …) |
| `device-manager`   | Find a connected device via sdb, list all devices, or stop a running emulator  |
| `install-app`      | Install (and optionally run) a .tpk/.wgt/.rpm on a device                     |
| `sdb-helper`       | Run the correct sdb command from a natural-language request                    |
| `screenshot`       | Capture a screenshot from a Tizen emulator or device                           |
| `file-transfer`    | Push (host→device) or pull (device→host) files/directories via sdb            |
| `remote-device`    | Scan, connect, disconnect, and manage bookmarked remote Tizen devices          |
| `gdb-debug`        | Set up remote GDB debugging for Native apps (setup-only; refuses WebApps)      |
| `dotnet-debug`     | Set up remote netcoredbg debugging for .NET apps (setup-only; refuses WebApps) |
| `webapp-debug`     | Set up remote Web app debugging via RWI/CDP (setup-only)                        |
| `dlog-analyzer`    | Device logs, one owner: one-shot dump/clear (log-dump, log-clear), collect dlog, detect crashes/exceptions and analyse root causes (start/stop/status, app-launch, error-analyze), crash-worker dump reports for any app or daemon (crash-report) |
| `playwright-test`  | Run (or scaffold) a Playwright test against a Tizen Web app over CDP           |
| `certificate-manager` | Manage Tizen certificates and signing profiles (generate, import, inspect, create/remove profiles, Samsung online-CA) |

All commands print a single Standard JSON Envelope to stdout; diagnostics go
to stderr only.

## Command Schema Reference

Each command's options, required flags, and defaults are auto-generated from
the Commander program at build time (`--schema`). Below is the full reference.

| Command            | Required options                                                                 | Optional options                                                                                                                                                                   |
| ------------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sdk-init`         | —                                                                                | `--sdk-path` (default: `~/tizen-sdk`)                                                                                                                                              |
| `sdk-install`      | —                                                                                | `--tizen-version` (`X.Y`; default: newest available), `--label` (default: `tizen`), `--force`, `--repo-url`, `--download-jobs` (1–8)                                                 |
| `sdk-install-custom-repo` | `--repo-url`                                                              | `--platform-version`, `--force`, `--download-jobs` (1–8)                                                                                                                           |
| `validate-repo-url` | `--repo-url`                                                                    | —                                                                                                                                                                                  |
| `tv-sdk-install`   | —                                                                                | `--force`, `--download-jobs` (1–8)                                                                                                                                                 |
| `tv-sdk-install-from-zip` | `--zip-path`                                                              | `--tv-version` (`X.Y`), `--force`                                                                                                                                                  |
| `update-package`   | —                                                                                | `--force`, `--dry-run`, `--download-jobs` (1–8)                                                                                                                                    |
| `sdk-repo-info`    | —                                                                                | —                                                                                                                                                                                  |
| `download-emulator-package` | —                                                                        | `--platform-version`, `--force`, `--download-jobs` (1–8)                                                                                                                           |
| `platform-install` | `--platform-version`                                                             | `--force`, `--download-jobs` (1–8)                                                                                                                                                 |
| `platform-list`    | —                                                                                | —                                                                                                                                                                                  |
| `download-mobile-platform` | —                                                                        | `--platform-version`, `--include-iot-headed`, `--iot-headed-version`, `--force`, `--download-jobs` (1–8)                                                                           |
| `install-rootstrap` | `--zip-path`                                                                   | `--force`                                                                                     |
| `dotnet-setup`     | —                                                                                | `--force`, `--workload-version`, `--no-install-sdk`, `--sdk-channel`, `--dotnet-root`, `--persist-env`                                                                             |
| `dali-desktop`     | —                                                                                | `--action` (check/setup/create/build/run/vscode/debug), `--workspace`, `--name`, `--parent-path`, `--project`, `--width`, `--height`, `--skip-deps`, `--latest`, `--break`, `--print`, `--timeout` |
| `check-node`       | —                                                                                | —                                                                                                                                                                                  |
| `check-disk-space` | —                                                                                | `--path`, `--required-gb` (default: `15`)                                                                                                                                          |
| `create-project`   | `--type` (`native`\|`dotnet`\|`webapp`\|`rpk`\|`tv`\|`platform`), `--template`, `--parent-path`, `--name` | `--force` (replace existing target folder), `--open`, `--platform-version`                                                                                                         |
| `project-delete`   | `--project`                                                                      | `--expect-name` (refuse when the folder name differs), `--dry-run` (report the target without deleting) — server-side delete; refuses non-Tizen-project paths                      |
| `list-templates`   | —                                                                                | `--type` (`native`\|`dotnet`\|`webapp`\|`rpk`\|`tv`\|`platform`), `--platform-version`                                                                                             |
| `import-wgt`       | `--wgt-path` (file name must be `[A-Za-z0-9]`), `--profile` (`tizen`\|`tv-samsung`), `--platform-version` (`X.Y`, an installed profile), `--working-dir` | —                                                                                                                                                                                  |
| `build-project`    | `--project`                                                                      | `--build-type` (default: `Debug`, enum: `Debug`\|`Release`\|`Test`), `--sign-profile`, `--arch` (enum: `armv7l`\|`aarch64`\|`i586`\|`x86_64`; default: Native keeps the `tizen_native_project.yaml` arch, Platform builds `x86_64`), `--clean` (full rebuild) |
| `create-emulator`  | —                                                                                | `--action` (default: `create`, enum: `create`\|`list-platform`\|`list-template`\|`list-vm`\|`delete`), `--vm-name`, `--platform`, `--size`, `--assume-defaults`, `--template`, `--default`, `--profile` (default: `tizen`), `--launch`, `--timeout`, `--raw-image-path` |
| `launch-emulator`  | —                                                                                | `--vm-name` (default: first VM), `--timeout` (default: `300`)                                                                                                                       |
| `emulator-manager` | —                                                                                | `--action` (default: `create`, enum: `create`\|`delete`\|`launch`\|`list-vm`\|`list-platform`\|`list-template`\|`detail`\|`modify`\|`reset`\|`create-image`), `--vm-name`, `--size`, `--assume-defaults`, `--template`, `--default`, `--platform`, `--profile` (default: `tizen`), `--launch`, `--skin`, `--ram-size`, `--file-sharing-path`, `--hw-virtualization`, `--hw-gl-acceleration`, `--virgl`, `--cpu-count`, `--custom-path`, `--raw-image-path`, `--output-dir`, `--compress`, `--confirm`, `--detail`, `--count`, `--timeout` (default: `300`), `--emulator-path` |
| `ecp`              | `--request`                                                                      | `--target`, `--version`, `--profile` |
| `device-manager`   | —                                                                                | `--action` (default: `start`, enum: `start`\|`stop`\|`list`), `--timeout` (default: `300`), `--vm-name` (default: `tizen-vm-default`), `--profile` (default: `tizen`, enum: `tizen`\|`tv`) |
| `install-app`      | `--package`                                                                     | `--serial`, `--run`, `--reset-rds`                                                                                                                                                 |
| `sdb-helper`       | `--request`                                                                      | `--serial`                                                                                                                                                                         |
| `screenshot`       | —                                                                                | `--serial`, `--output` (default: `./emulator_screenshot.png`)                                                                                                                      |
| `file-transfer`    | `--direction` (`push`\|`pull`), `--remote`                                      | `--local` (required for push; defaults to `.` for pull), `--serial`, `--with-utf8`                                                                                                 |
| `remote-device`    | —                                                                                | `--action` (default: `scan`, enum: `scan`\|`connect`\|`disconnect`\|`list`\|`add`\|`remove`\|`edit`\|`list-saved`), `--ip`, `--subnet`, `--port` (default: `26101`), `--timeout` (default: `3000`), `--connected-only`, `--saved-only`, `--name`, `--new-ip`, `--new-port` |
| `gdb-debug`        | `--app-id`, `--binary`                                                          | `--mode` (default: `attach`, enum: `attach`\|`launch`), `--breakpoints`, `--serial`, `--port` (default: `5039`), `--timeout` (default: `30`) |
| `dotnet-debug`     | `--app-id`                                                                       | `--mode` (default: `launch`, enum: `attach`\|`launch`), `--breakpoints`, `--port` (default: `4711`), `--serial`, `--force-install`, `--timeout` (default: `30`), `--project <dir>` (launch mode: writes `<dir>/.vscode/launch.json`) |
| `webapp-debug`     | `--app-id`                                                                       | `--port` (default: `9222`), `--serial`, `--timeout` (default: `30`)                                                                                                                |
| `dlog-analyzer`    | `--action`                                                                       | `--subcommand` (default: `start-monitoring`), `--app-id`, `--serial`, `--format`, `--output-dir`, `--filter` / `--lines` / `--output` (log-dump), `--confirm` (log-clear), `--process` / `--dump-dir` / `--limit` / `--lines` / `--output` (crash-report); search and analysis: `--pattern`, `--category`, `--regex`, `--case-sensitive`, `--invert`, `--all`, `--context`, `--after-context`, `--before-context`, `--count`, `--max-matches`, `--since`, `--until`, `--priority`, `--tag`, `--keyword`, `--max-lines`, `--max-chars`, `--full`, `--refresh`, `--max-age`, `--symptoms`, `--budget`, `--budget-tokens`, `--allow-network-probe`, `--rules-dir`, `--parallel`, `--max-workers`, `--deduplicate`, `--similarity-threshold`, `--allow-heavy`, `--no-noise-filter`, `--fuzzy-symptoms`, `--symptom-map`, `--probe-id`, `--family`, `--expect`, `--file`, `--pid`, `--noise-tag`, `--level`, `--with-dlog`, `--with-context` |
| `playwright-test`  | —                                                                                | `--app-id`, `--test-file`, `--project-dir`, `--port` (default: `9222`), `--serial`, `--setup-timeout` (default: `30`), `--timeout` (default: `120`), `--no-setup`, `--scaffold`, `--force` |
| `certificate-manager` | —                                                                             | `--action` (default: `generate-author`, 21 choices), `--name`, `--password`, `--prompt-password`, `--password-file`, `--file`, `--email`, `--department`, `--organization`, `--city`, `--state`, `--country`, `--identity`, `--type`, `--version`, `--profile-name`, `--author-cert`, `--author-password`, `--prompt-author-password`, `--author-password-file`, `--distributor-type`, `--distributor-version`, `--distributor-password`, `--prompt-distributor-password`, `--distributor-password-file`, `--distributor2-cert`, `--distributor2-password`, `--prompt-distributor2-password`, `--distributor2-password-file`, `--distributor2-ca`, `--distributor2-type`, `--distributor2-version`, `--profiles-xml`, `--active`, `--source`, `--certificate-type`, `--target-file`, `--overwrite`, `--certificate`, `--duid-list`, `--duid-file`, `--privilege`, `--serial` |

> **Note:** The schema is introspected at runtime from the Commander program
> built by `src/commands.ts` from the declarative specs in
> `src/command-specs/` (per-domain modules: sdk, check, project, device, debug,
> test, certificate). Run `tizen-sdk --schema` to get the
> machine-readable JSON version. The `plugin.json` `"commands"` array is
> auto-updated during `pnpm build` (or `npm run build`).

## Long-running operations & timeout

The default MCP/mcporter call timeout is **60 seconds**, which is too short
for some operations. The plugin's `execPluginScript` uses a **30-minute
(1,800,000 ms) default timeout** that can be overridden.

| Operation                        | Typical duration | Mitigation                                                                         |
| -------------------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| `sdk-install`                    | 10–30 min        | Two-phase pattern: fast pre-check → `suggested_fix.command` for background install |
| `sdk-install-custom-repo`        | 10–30 min        | Same two-phase pattern; the URL is validated first, so an invalid repository fails in seconds |
| `device-manager` (device lookup) | < 10 s           | `sdb devices` — no emulator boot; returns `device_not_found` if no device connected |
| `build-project` (large project)  | 1–10 min         | 10-min default timeout; extend via env var                                         |
| `gdb-debug` / `dotnet-debug`     | < 30 s           | Setup-only pattern — no timeout issue                                              |

### Extending the timeout

```bash
# Option 1: Plugin-level timeout (applies to all script executions)
# Value is in milliseconds. Default: 600000 (10 min)
export TIZEN_TOOL_TIMEOUT=1800000   # 30 minutes

# Option 2: MCP/mcporter call timeout
export MCPORTER_CALL_TIMEOUT=1800000

# Option 3: Per-call timeout (programmatic, in opts.timeout)
# Used internally by specific commands that need custom limits
```

> **Note:** For SDK installation, the two-phase pattern is preferred over
> extending the timeout — the pre-check returns quickly (< 60s) with a
> `suggested_fix.command` that the agent runs in the background.

## Architecture — no vendor copy

This harness has **no `vendor/`
snapshot**: esbuild bundles the shared sources directly.

```
src/               TypeScript plugin shell (command engine + declarative specs in
                   command-specs/ per-domain modules: sdk, check, project, device,
                   debug, test, certificate — envelope adapter,
                   --schema/--doctor/--capabilities) — requires ../common/lib/core
../common/lib/     Shared CommonJS domain logic (single source of truth)
../common/scripts/ Platform .ps1/.sh feature scripts → copied to dist/scripts
skills/            33 SKILL.md files for agents driving tizen-sdk (31 + umbrella router + tizen-list-templates) → dist/skills
bin/               Standalone launcher (tizen-sdk.js): loads the bundle and calls
                   run() → copied to dist/bin
```

- `common/lib/core/plugin-cache.js` resolves `scripts/` for every harness
  (env override → next to the bundle → repo/cache-relative → legacy scan of
  the `.claude/.cline/.codex/.gemini` caches), so no harness-specific patch is needed.
- The plugin runs **in-process** — no `process.exit()`
  anywhere; failures propagate through `run()`'s return value.
- Long-running SDK installs use the two-phase pattern: fast pre-check; on
  failure `errors[0].suggested_fix.command` carries the installer command to
  run in the background.

## Build

```
cd tizen-cli
pnpm install         # or npm install
pnpm build            # bundles src → dist/tizen-sdk.js, copies
                      # plugin.json + ../common/scripts + skills/ + bin/,
                      # auto-updates plugin.json "commands" via --schema
```

`pnpm build` empties `dist/` first, so files from an earlier build (a renamed
bundle, a deleted script or skill) never leak into the dist output.

> **Note:** pnpm is the preferred package manager (used by ahub CI).
> A `pnpm-workspace.yaml` is included to allow esbuild's postinstall
> script. npm also works as a fallback.

## Install / usage

`bin/tizen-sdk.js` is a thin launcher that `require()`s the built bundle and
calls its `run(args)`. Nothing is reimplemented: the launcher only locates
`dist/tizen-sdk.js`, forwards argv, and maps `run()`'s result to the exit code
(`0` success, `1` failure).

```bash
cd tizen-cli && pnpm install && pnpm build   # the launcher needs dist/tizen-sdk.js

node bin/tizen-sdk.js --capabilities         # from the checkout
node bin/tizen-sdk.js check-node
node bin/tizen-sdk.js build-project --project ~/tizen-apps/MyApp

pnpm add -g .                                # optional: put `tizen-sdk` on PATH
tizen-sdk --doctor                           # (also what tests/runner.mjs falls back to)

node dist/bin/tizen-sdk.js --schema          # release ZIP / dist-only layout
```

- Output is the same single Standard JSON Envelope on stdout; diagnostics stay
  on stderr.
- Without a build, the launcher prints a `PLUGIN_NOT_BUILT` failure envelope
  whose `suggested_fix.command` is the build command, and exits `1`.
- `user_command` in the envelope is rendered with the prefix the user typed:
  `tizen-sdk …`. Set `TIZEN_SDK_USER_COMMAND_PREFIX` to override it (for
  example from an alias or wrapper script).
- `pnpm add -g .` is pnpm's documented replacement for global linking
  (verified on pnpm 11.22.0). It registers this checkout as a global package
  and drops a `tizen-sdk` shim into pnpm's global bin directory (a link, not a
  copy, so a fresh `pnpm build` is picked up immediately). Undo with
  `pnpm remove -g tizen-cli-plugin-tizen-sdk` (the `name` in `package.json`).
- How `pnpm link` changed across versions: pnpm 9 and earlier link the current
  package globally with `pnpm link --global` (or `-g`). pnpm 10 removed that
  flag and made the no-argument `pnpm link` do the global link. pnpm 11 removed
  the no-argument form as well, so on pnpm 11+ both `pnpm link --global` and
  `pnpm link` fail with `ERR_PNPM_LINK_BAD_PARAMS: You must provide a
  parameter`. `pnpm link <dir>` only links a package into the current project.
- If `pnpm add -g .` fails with `ERR_PNPM_NO_GLOBAL_BIN_DIR`, or it succeeds
  but `tizen-sdk` is still not found, pnpm's global bin directory
  (`pnpm bin -g`) is missing or not on PATH: run `pnpm setup` and restart the
  shell.
- On Windows run it as `node bin\tizen-sdk.js …`, or use the `tizen-sdk.CMD`
  shim that `pnpm add -g .` creates.

## Not included (future work)

- The Claude/Cline-specific layers (`../common/agents`, `hooks`, setup scripts)
  are not part of this plugin.
