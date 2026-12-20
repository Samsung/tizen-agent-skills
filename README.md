# tizen-agent-skills

English | [한국어](README.ko.md)

**Tizen development skills and plugins for AI coding agents.**

`tizen-agent-skills` is Samsung's open-source collection of agent skills and plugins that bring
the **Tizen** platform development environment to AI coding assistants. Each plugin in this
repository covers one area of Tizen development and can be installed on its own. The first
plugin, `tizen-sdk-skills`, lets your agent install the Tizen SDK, create and build Tizen Web
(.wgt), Native (.tpk), .NET, RPK and RPM packages, run Tizen and Samsung TV emulators, manage
devices over `sdb`, sign packages, debug remotely and analyse `dlog` output from a plain English
or Korean request.

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![CI](https://github.com/Samsung/tizen-agent-skills/actions/workflows/ci.yml/badge.svg)](https://github.com/Samsung/tizen-agent-skills/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/Samsung/tizen-agent-skills?style=social)](https://github.com/Samsung/tizen-agent-skills/stargazers)

> **Found a problem or have an idea?** Open an issue: [report a bug](https://github.com/Samsung/tizen-agent-skills/issues/new?template=bug_report.yml)
> or [request a feature](https://github.com/Samsung/tizen-agent-skills/issues/new?template=feature_request.yml).

## Plugins in this repository

Each top-level directory is one independently versioned plugin with its own README and changelog.
Releases are tagged for the whole repository (`tizen-agent-skills-vX.Y.Z`). More plugins for the
Tizen platform will be added over time.

<!-- plugins:start -->
| Plugin | What it does | Hosts | Version | Install & docs |
|---|---|---|---|---|
| [`tizen-sdk-skills/`](tizen-sdk-skills/) | Automates the Tizen SDK end to end: SDK install, project creation, build, emulator and device management, app install, remote debugging (GDB / netcoredbg / CDP), certificates, dlog analysis, Playwright testing. 36 skills, 30 agents, a standalone `tizen-sdk` CLI and the Tizen AI Extension for VS Code. | Claude Code, Cline, Codex CLI, Gemini CLI, VS Code, standalone CLI | 1.13.0 | [README](tizen-sdk-skills/README.md) · [한국어](tizen-sdk-skills/README.ko.md) |
| [`tizen-action-skills/`](tizen-action-skills/) | Builds Tizen Action Framework providers: picks a default Action category or authors custom `.action`/`.entity` schemas, generates `actionc`/TIDL stubs for C#, C++, JavaScript or Flutter-Tizen/Dart, registers provider metadata and verifies with `action-tool`. 1 skill. | Claude Code | 1.0.0 | [README](tizen-action-skills/README.md) · [한국어](tizen-action-skills/README.ko.md) |
<!-- plugins:end -->

## Quick Start

Prerequisites: **Node.js 22+** and **Git**.

1. Clone the repository.

   ```bash
   git clone https://github.com/Samsung/tizen-agent-skills.git
   ```

2. Open the directory of the plugin you want and follow its Quick Start. Every plugin ships a
   setup script per host (`claude/`, `cline/`, `codex/`, ...) that installs its skills, agents
   and hooks for that host.
3. Restart your AI coding assistant and describe what you want in natural language.

For `tizen-sdk-skills` start with the
[tizen-sdk-skills Quick Start](tizen-sdk-skills/README_FULL.md#quick-start); the first request to
make is "Install the Tizen SDK".

To hear about new versions, choose **Watch → Custom → Releases** on this repository. To update,
`git pull` and re-run the plugin's setup script (see
[Updating to a new release](tizen-sdk-skills/README_FULL.md#updating-to-a-new-release)).

## Featured plugin: tizen-sdk-skills

| Area | Skills |
|---|---|
| SDK setup (10) | `tizen-sdk-install`, `tizen-sdk-install-custom-repo`, `tizen-sdk-init`, `tizen-update-package`, `tizen-platform-install`, `tizen-download-emulator-package`, `tizen-download-mobile-platform`, `tizen-tv-sdk-install`, `tizen-tv-sdk-install-from-zip`, `tizen-install-rootstrap` |
| Environment checks (3) | `tizen-check-node`, `tizen-check-disk-space`, `tizen-dotnet-setup` |
| Project & build (3) | `tizen-create-project` (Web, Native, .NET, TV, RPK, Platform/GBS), `tizen-build-project`, `tizen-gbs-env` (GBS on macOS in an Ubuntu container) |
| Emulator & device (7) | `tizen-create-emulator`, `tizen-launch-emulator`, `tizen-device-manager`, `tizen-remote-device`, `tizen-sdb-helper`, `tizen-file-transfer`, `tizen-screenshot` |
| Install, debug & test (7) | `tizen-install-app`, `tizen-gdb-debug` (Native), `tizen-dotnet-debug` (.NET / netcoredbg), `tizen-webapp-debug` (Web / RWI / CDP), `tizen-playwright-test`, `tizen-gtest` (native gtest), `tizen-dlog-analyzer` |
| Certificates (1) | `tizen-certificate-manager` (local and Samsung online-CA profiles) |
| DALi desktop (1) | `tizen-dali-desktop` (build DALi3 and run DALi C++ apps in a desktop window — verified on macOS, Ubuntu and Windows) |

Details, trigger phrases and the 38 `tizen-sdk` CLI commands are in the plugin's
[README](tizen-sdk-skills/README.md) and [Skills Reference](tizen-sdk-skills/docs/SKILLS_REFERENCE.en.md).

## Featured plugin: tizen-action-skills

`tizen-action-skills` brings the **Tizen Action Framework** to AI coding agents.
The Action Framework is the mechanism that lets an on-device AI Agent use an
app's capabilities. This plugin walks your agent through the entire Action
Provider development flow — from picking a default Action category (or
authoring a custom one) to generating stubs, implementing, registering and
verifying the provider on a device.

| Area | Details |
|---|---|
| Action categories | Picks a default Action Category (e.g. `Tizen.Action.Browser`) or authors a custom `.action`/`.entity` schema, including subscription actions |
| Stub generation | Generates provider stubs with `actionc` for **C#**, **C++**, **JavaScript** or **Flutter-Tizen/Dart** (TIDL protocol 3) |
| Provider implementation & registration | Implements the provider interface and registers provider metadata so the on-device Agent can discover and invoke it |
| Verification | Verifies the provider on a device with `action-tool` |
| Toolchain checks | Validates the Tizen Action Toolchain (`actionc`, `action2tidl`, `tidlc`) and `ACTIONC_DATA_DIR` setup via `scripts/check_toolchain_env.sh` — never installs anything itself |

**Requirements:** Tizen Action Framework with TIDL protocol 3 on the device
(tizen-action 1.4+; subscription actions need 1.6), the Tizen Action Toolchain
from `tools/action-toolchain` in the `platform/core/appfw/tidl` repository, and
Bash 4+ (PowerShell for the Windows check scripts).

Details, the bundled scripts and commonly missed rules are in the plugin's
[README](tizen-action-skills/README.md) and
[skill README](tizen-action-skills/common/skills/tizen-action-skill/README.md).

## Repository structure

```
tizen-agent-skills/
├── .claude-plugin/marketplace.json   # Catalog of every plugin in this repository
├── <plugin-name>/                    # One directory per plugin
│   ├── common/                       #   Plugin root loaded by the AI hosts (skills/, agents/, hooks/, lib/)
│   ├── claude/ cline/ codex/ ...     #   Per-host setup wrappers
│   ├── docs/                         #   Plugin documentation
│   └── README.md · README.ko.md · CHANGELOG.md
├── tizen-sdk-skills/                 # Plugin 1: Tizen SDK automation (+ tizen-cli/, vscode/)
├── llms.txt                          # Machine-readable summary for LLM-based tools
└── CONTRIBUTING.md                   # Repository-wide rules, including "Adding a new plugin"
```

See [Adding a new plugin](CONTRIBUTING.md#adding-a-new-plugin) for the directory and
registration convention a new plugin must follow.

## Related links

- [Tizen](https://www.tizen.org/) · [Tizen developer documentation](https://docs.tizen.org/)
- [Samsung Developers: Smart TV](https://developer.samsung.com/smarttv)
- [Claude Code plugins](https://code.claude.com/docs/en/plugins)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the repository-wide rules and each plugin's own
`CONTRIBUTING.md` for its branch flow, commit style and test tiers. All participants are
expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

AI coding agents should also read [AGENTS.md](AGENTS.md) for a concise summary of the
technical rules that apply when working in this repository.

Security issues: please follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

Copyright 2026 Samsung Electronics Co., Ltd.

Licensed under the [Apache License, Version 2.0](LICENSE). Third-party components bundled by
individual plugins are listed in each plugin's `NOTICE` file.
