# DALi Desktop Nightly CI and Pinned Commits

English | [한국어](dali-desktop-nightly-ci.md)

`tizen-dali-desktop` builds dali-core, dali-adaptor and dali-ui at **pinned commits** known to
build together (`DALI_PINS` in `common/lib/core/dali-desktop.js`). This document explains how those
pins are kept fresh: a nightly CI run checks the newest DALi every day, maintainers move the pins to
the last commits that passed at release time, and users with an older workspace are told about it.

## 1. At a glance

- **Every day at 03:00 KST**, GitHub Actions builds the newest DALi from dalihub, then builds,
  unit-tests and UI-tests a sample app and runs an API lookup. A failed scheduled run opens an issue.
- **At release time**, `node scripts/bump-dali-pins.js` sets `DALI_PINS` to the commits of the last
  nightly run that passed.
- **For users**, `check` and `setup` report a workspace that is still on other commits through
  `pin_drift` and a warning. Nothing is moved automatically.

```mermaid
flowchart LR
  subgraph ci["Nightly CI (every day, Ubuntu)"]
    A1[setup --latest<br/>newest DALi] --> A2[Build the<br/>counter sample] --> A3[Unit test<br/>UI test<br/>API lookup] --> A4[dali-revisions<br/>artifact]
    A3 -. scheduled run fails .-> A5[Open or comment on<br/>the failure issue]
  end
  subgraph release["Release (maintainer)"]
    B1[bump-dali-pins.js] --> B2[DALI_PINS updated<br/>+ changelog lines]
  end
  subgraph user["User workspace"]
    C1[check / setup] --> C2{At the pins?}
    C2 -- no --> C3[pin_drift warning<br/>user moves the folders]
  end
  A4 --> B1
  B2 --> C1
```

Only a run that passed every step leaves the artifact, so a pin always comes from commits that
built and tested together.

## 2. Why

Before the nightly CI there were three gaps:

- **Nobody knew when the newest DALi broke.** Whether the newest commits still built together was
  only known when someone ran `setup --latest` by hand.
- **Updating the pins was manual.** Before a release, a maintainer ran `setup --latest` on macOS and
  copied the commits by hand.
- **Existing users never got the new pins.** `setup` leaves existing clone folders alone, so after a
  release changed the pins, older workspaces silently stayed on the old commits.

## 3. The nightly workflow

`.github/workflows/dali-desktop-nightly.yml` runs on Ubuntu 24.04:

- daily at 18:00 UTC (03:00 KST), on manual dispatch (`workflow_dispatch`), and once on a pull
  request that changes the workflow.

| Step                     | What it does                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Build latest DALi        | `dali-desktop-cli.js setup --latest`: dali-core and dali-adaptor `master`, dali-ui `devel`                                   |
| Record DALi revisions    | Writes the commits it built to the job summary as a table                                                                    |
| Create sample app, Build | Creates the `counter` sample and builds it                                                                                   |
| Unit test                | `test` (CTest)                                                                                                               |
| UI test                  | `uitest` on an Xvfb virtual display with Mesa software OpenGL                                                                |
| API lookup               | `api --query View`; fails when nothing is found                                                                              |
| Upload DALi revisions    | Uploads `setup.json` as the `dali-revisions` artifact. It is the last step, so it runs only when every step before it passed |
| Upload UI test results   | Only on failure: UI test screenshots and logs as the `dali-uitest-results` artifact                                          |

When a **scheduled** run fails, the `report-failure` job opens the issue "DALi desktop nightly fails
with the newest DALi", or comments on it when it is already open. A run takes about 6 to 8 minutes:
about 7 minutes of DALi build and a few seconds for the tests and the API lookup.

## 4. Updating the pins at release time

Maintainers follow CONTRIBUTING.md section 9 ("DALi pinned commits"):

1. Before the version bump commit, run this in `tizen-sdk-skills/` (needs `gh` signed in):

   ```bash
   node scripts/bump-dali-pins.js            # last passed nightly on main
   node scripts/bump-dali-pins.js --run <id> # a specific run
   ```

   The script downloads the `dali-revisions` artifact, checks that each repository is on the same
   branch as in `DALI_PINS` and has a 40-character commit, and changes only the three `commit:`
   lines. It exits with 1 and writes nothing when a check fails.

2. Paste the English and Korean lines it prints under `[Unreleased]` → Changed in `CHANGELOG.md` and
   `CHANGELOG.ko.md`.
3. If you can, run `dali-desktop setup` and `run` once on macOS with the new pins. The nightly only
   checks Ubuntu.
4. If no nightly has passed recently, keep the current pins.

## 5. Outdated workspaces (`pin_drift`)

`check` and `setup` compare each cloned repository with `DALI_PINS`. Each one that is not at its
pinned commit is listed in `result.pin_drift` as `{ repo, commit, pinned }`, with a warning that
names the folders to move.

- To build the new pins, move the folders the warning names out of the workspace and run
  `setup --skip-deps`. The vcpkg dependencies stay, so nothing is rebuilt from scratch.
- After `setup --latest` or `git pull`, the warning is expected. `setup --latest` itself gives none.
- The runner never moves or resets a clone, so local changes in it are safe.

## 6. When the nightly fails

- Open the run from the issue and read the job summary to see which DALi commits were built.
- If the UI test failed, look at the screenshots and logs in the `dali-uitest-results` artifact.
- If the cause is in DALi, report it to dalihub; if it is in the runner, fix `dali-desktop.js`.
  Close the issue once a run passes again.

## 7. Limits

- **Ubuntu only.** macOS and Windows are left to the manual check before a release. A macOS runner
  was left out because the vcpkg build makes it much slower.
- **UI test timing.** The UI test runs on a virtual display; rule out Xvfb timing before treating a
  UI test failure as a DALi problem.
- **Artifacts are kept for 90 days by default.** The workflow sets no `retention-days`, so the repository's retention setting applies. If the nightly fails for longer than that,
  `bump-dali-pins.js` finds no artifact and fails. Keep the current pins in that case.

## Related documents

- [DALi desktop development guide](dali-desktop-guide.en.md): `setup`, `--latest` and which
  commits are cloned
- [DALi desktop app UI test guide](dali-desktop-uitest-guide.en.md)
- [DALi3 API lookup guide](dali-desktop-api-guide.en.md)
