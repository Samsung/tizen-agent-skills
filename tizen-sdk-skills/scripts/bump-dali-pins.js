#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

/**
 * bump-dali-pins.js — move DALI_PINS in common/lib/core/dali-desktop.js to the
 * DALi commits a passed DALi Desktop Nightly run built and tested.
 *
 * The nightly (.github/workflows/dali-desktop-nightly.yml) builds the branch
 * tips with `setup --latest`, builds and tests the counter sample, and only
 * then uploads the setup envelope as the `dali-revisions` artifact. Run this
 * before the release bump commit (CONTRIBUTING.md section 9); it needs `gh`
 * signed in to GitHub.
 *
 * Usage:
 *   node scripts/bump-dali-pins.js            # the newest passed run on main
 *   node scripts/bump-dali-pins.js --run <id> # a given run
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const WORKFLOW = "dali-desktop-nightly.yml";
const ARTIFACT = "dali-revisions";
const REPOS = ["dali-core", "dali-adaptor", "dali-ui"];
const SOURCE = path.resolve(
  __dirname,
  "..",
  "common",
  "lib",
  "core",
  "dali-desktop.js",
);
const BLOCK_RE = /const DALI_PINS = \{\n[\s\S]*?\n\};\n/;
const COMMIT_RE = /^[0-9a-f]{40}$/;

function entryRe(name) {
  return new RegExp(
    `("${name}": \\{\\s*branch: "([^"]+)",\\s*commit: ")([0-9a-f]{40})(")`,
  );
}

/** { name: { branch, commit } } from the DALI_PINS block of the source. */
function readPins(source) {
  const block = source.match(BLOCK_RE);
  if (!block) throw new Error("DALI_PINS block not found in dali-desktop.js");
  const pins = {};
  for (const name of REPOS) {
    const m = block[0].match(entryRe(name));
    if (!m) throw new Error(`DALI_PINS has no entry for ${name}`);
    pins[name] = { branch: m[2], commit: m[3] };
  }
  return pins;
}

/** The revisions of a setup envelope, checked against the current pins. */
function revisionsFromSetup(envelope, pins) {
  const revs = envelope && envelope.result && envelope.result.revisions;
  if (!revs) throw new Error("the artifact has no result.revisions");
  const out = {};
  for (const name of REPOS) {
    const r = revs[name];
    if (!r) throw new Error(`the artifact has no revision for ${name}`);
    if (r.branch !== pins[name].branch) {
      throw new Error(
        `${name} was built from ${r.branch || "no branch"}, but DALI_PINS tracks ${pins[name].branch}`,
      );
    }
    if (!COMMIT_RE.test(r.commit || "")) {
      throw new Error(`${name} has no valid commit: ${r.commit}`);
    }
    out[name] = { commit: r.commit, date: r.date, subject: r.subject };
  }
  return out;
}

/** The source with each pinned commit replaced; only the commit lines change. */
function applyPins(source, revs) {
  const block = source.match(BLOCK_RE);
  if (!block) throw new Error("DALI_PINS block not found in dali-desktop.js");
  let text = block[0];
  for (const name of REPOS) {
    if (!entryRe(name).test(text)) {
      throw new Error(`DALI_PINS has no entry for ${name}`);
    }
    text = text.replace(entryRe(name), `$1${revs[name].commit}$4`);
  }
  return source.replace(BLOCK_RE, () => text);
}

/** English and Korean lines for CHANGELOG(.ko).md [Unreleased] → Changed. */
function changelogLines(changes, runDate) {
  const list = changes
    .map((c) => `${c.repo} \`${c.to.slice(0, 7)}\``)
    .join(", ");
  return {
    en: `- **DALi pinned commits** moved to the commits the DALi desktop nightly built and tested on ${runDate}: ${list}.`,
    ko: `- **DALi 고정 커밋**을 ${runDate} DALi 데스크톱 nightly가 빌드하고 테스트한 커밋으로 갱신했습니다: ${list}.`,
  };
}

function gh(args) {
  const r = spawnSync("gh", args, { encoding: "utf8" });
  if (r.error) {
    throw new Error(
      `gh could not run (${r.error.message}); install GitHub CLI`,
    );
  }
  if (r.status !== 0) {
    throw new Error(
      `gh ${args.join(" ")} failed (exit ${r.status}): ${r.stderr.trim()}`,
    );
  }
  return r.stdout;
}

function parseArgs(argv) {
  if (argv.length === 0) return { run: null };
  if (argv.length === 2 && argv[0] === "--run" && /^[0-9]+$/.test(argv[1])) {
    return { run: argv[1] };
  }
  throw new Error("usage: node scripts/bump-dali-pins.js [--run <run-id>]");
}

function findRun(run) {
  if (!run) {
    const list = JSON.parse(
      gh([
        "run",
        "list",
        "--workflow",
        WORKFLOW,
        "--branch",
        "main",
        "--status",
        "success",
        "--limit",
        "1",
        "--json",
        "databaseId",
      ]),
    );
    if (!list.length) throw new Error(`no passed ${WORKFLOW} run on main`);
    run = String(list[0].databaseId);
  }
  const info = JSON.parse(
    gh(["run", "view", run, "--json", "conclusion,createdAt,workflowName,url"]),
  );
  if (info.conclusion !== "success") {
    throw new Error(`run ${run} did not pass (conclusion: ${info.conclusion})`);
  }
  return { id: run, date: info.createdAt.slice(0, 10), url: info.url };
}

function main() {
  const { run } = parseArgs(process.argv.slice(2));
  const found = findRun(run);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dali-pins-"));
  try {
    gh(["run", "download", found.id, "-n", ARTIFACT, "-D", dir]);
    const file = path.join(dir, "setup.json");
    if (!fs.existsSync(file)) {
      throw new Error(
        `artifact ${ARTIFACT} of run ${found.id} has no setup.json`,
      );
    }
    const source = fs.readFileSync(SOURCE, "utf8");
    const pins = readPins(source);
    const revs = revisionsFromSetup(
      JSON.parse(fs.readFileSync(file, "utf8")),
      pins,
    );
    const changes = REPOS.filter((n) => pins[n].commit !== revs[n].commit).map(
      (n) => ({
        repo: n,
        from: pins[n].commit,
        to: revs[n].commit,
        ...revs[n],
      }),
    );
    console.log(`Run ${found.id} (${found.date}): ${found.url}`);
    if (!changes.length) {
      console.log("DALI_PINS already matches this run. Nothing to change.");
      return;
    }
    fs.writeFileSync(SOURCE, applyPins(source, revs));
    for (const c of changes) {
      console.log(
        `${c.repo}: ${c.from.slice(0, 7)} -> ${c.to.slice(0, 7)} (${c.date}, ${c.subject})`,
      );
    }
    const lines = changelogLines(changes, found.date);
    console.log(`\nCHANGELOG.md [Unreleased] → Changed:\n${lines.en}`);
    console.log(`\nCHANGELOG.ko.md [Unreleased] → 변경:\n${lines.ko}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = {
  readPins,
  revisionsFromSetup,
  applyPins,
  changelogLines,
  parseArgs,
};

if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(`bump-dali-pins: ${e.message}`);
    process.exit(1);
  }
}
