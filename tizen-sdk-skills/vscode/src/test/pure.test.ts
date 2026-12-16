// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Samsung Electronics Co., Ltd.

// src/test/pure.test.ts — unit tests for the vscode-free install logic.
//
// Bundled to dist/tests.js by esbuild.config.js and run with `npm test`.
// Kept in the same style as the plain-node tests under common/lib/tests.
import * as assert from "assert";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { createRequire } from "module";
import { matchHostByExtensionId, resolveTargets } from "../install/targets";
import {
  buildCodexHooksJson,
  codexHome,
  codexGuardExtra,
  isOurCodexHooksJson,
} from "../install/codexLayout";
import {
  findOrphanGuardMarkers,
  guardMarkers,
  hasGuardSection,
  stripGuardSection,
  upsertGuardSection,
} from "../install/guardSection";
import {
  HOOK_SPECS,
  HookEntry,
  buildHookEntry,
  describeHooksShapeError,
  detectIndent,
  hookCommandPath,
  hookCommandsOf,
  isOurHookEntry,
  preToolUseEntries,
  stripOurHooks,
} from "../install/claudeSettings";
import {
  isSafeName,
  needsSync,
  readManifest,
  removeManifest,
  staleEntries,
  writeManifest,
} from "../install/manifest";

import {
  CommandSchema,
  Envelope,
  TV_SDK_SOURCES,
  adminCommands,
  adminStepsText,
  buildArgv,
  fileFilters,
  installedPlatforms,
  missingRequired,
  pathKind,
  platformVersionProblem,
  projectNameProblem,
  daliAppNameProblem,
  machOArch,
  sha256Problem,
  summarizeEnvelope,
} from "../cli/argv";

let failures = 0;
let passes = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passes++;
    console.log(`  ok  ${name}`);
  } catch (e: unknown) {
    failures++;
    console.error(`  FAIL ${name}`);
    console.error(`       ${e instanceof Error ? e.message : String(e)}`);
  }
}

console.log("targets.matchHostByExtensionId");

test("Cline's own id resolves to Cline, not Claude", () => {
  // The exact regression the substring matcher had: "saoudrizwan.claude-dev"
  // contains "claude" and does not contain "cline".
  assert.deepStrictEqual(matchHostByExtensionId("saoudrizwan.claude-dev"), {
    claude: false,
    cline: true,
    codex: false,
  });
});

test("Cline nightly resolves to Cline", () => {
  assert.deepStrictEqual(
    matchHostByExtensionId("saoudrizwan.claude-dev-nightly"),
    {
      claude: false,
      cline: true,
      codex: false,
    },
  );
});

test("a Cline fork under another publisher still resolves to Cline", () => {
  assert.deepStrictEqual(matchHostByExtensionId("samsung-sr.cline"), {
    claude: false,
    cline: true,
    codex: false,
  });
  assert.deepStrictEqual(matchHostByExtensionId("samsung-sr.claude-dev"), {
    claude: false,
    cline: true,
    codex: false,
  });
});

test("Claude Code resolves to Claude", () => {
  assert.deepStrictEqual(matchHostByExtensionId("anthropic.claude-code"), {
    claude: true,
    cline: false,
    codex: false,
  });
});

test("OpenAI's Codex extension resolves to Codex", () => {
  assert.deepStrictEqual(matchHostByExtensionId("openai.chatgpt"), {
    claude: false,
    cline: false,
    codex: true,
  });
  // A republished build keeps the name half
  assert.deepStrictEqual(matchHostByExtensionId("someone.codex-preview"), {
    claude: false,
    cline: false,
    codex: true,
  });
});

test("id matching is case-insensitive", () => {
  assert.deepStrictEqual(matchHostByExtensionId("Anthropic.Claude-Code"), {
    claude: true,
    cline: false,
    codex: false,
  });
});

test("unrelated extensions match nothing", () => {
  for (const id of [
    "ms-python.python",
    "acme.claudia-theme",
    "vendor.declineddiff",
    "acme.codexplorer", // "codex" prefix without the separator is not Codex
  ]) {
    assert.deepStrictEqual(
      matchHostByExtensionId(id),
      { claude: false, cline: false, codex: false },
      `${id} should not match a host`,
    );
  }
});

console.log("targets.resolveTargets");

test("explicit settings override detection", () => {
  const none = { claude: false, cline: false, codex: false };
  assert.deepStrictEqual(resolveTargets("claude", none), {
    claude: true,
    cline: false,
    codex: false,
  });
  assert.deepStrictEqual(resolveTargets("cline", none), {
    claude: false,
    cline: true,
    codex: false,
  });
  assert.deepStrictEqual(resolveTargets("codex", none), {
    claude: false,
    cline: false,
    codex: true,
  });
});

test("'both' keeps its pre-Codex meaning; 'all' adds Codex", () => {
  const none = { claude: false, cline: false, codex: false };
  assert.deepStrictEqual(resolveTargets("both", none), {
    claude: true,
    cline: true,
    codex: false,
  });
  assert.deepStrictEqual(resolveTargets("all", none), {
    claude: true,
    cline: true,
    codex: true,
  });
});

test("auto and unknown values fall back to detection", () => {
  const detected = { claude: true, cline: false, codex: true };
  assert.deepStrictEqual(resolveTargets("auto", detected), detected);
  assert.deepStrictEqual(resolveTargets("nonsense", detected), detected);
});

console.log("codexLayout");

test("codexHome honours CODEX_HOME and falls back to ~/.codex", () => {
  const home = path.join(os.tmpdir(), "h");
  assert.strictEqual(codexHome(home, {}), path.join(home, ".codex"));
  assert.strictEqual(
    codexHome(home, { CODEX_HOME: "" }),
    path.join(home, ".codex"),
  );
  assert.strictEqual(
    codexHome(home, { CODEX_HOME: "/opt/codex" }),
    "/opt/codex",
  );
});

test("hooks.json we write is valid, tagged, and dispatches to both guards with bash paths", () => {
  const text = buildCodexHooksJson(
    "C:\\Users\\x\\.codex\\hooks\\tizen-sdk-skills",
  );
  const doc = JSON.parse(text);
  assert.strictEqual(doc._source, "tizen-sdk-skills");
  assert.strictEqual(doc.hooks.PreToolUse.length, 2);
  const commands = doc.hooks.PreToolUse.flatMap(
    (e: { hooks: { command: string }[] }) => e.hooks.map((h) => h.command),
  );
  assert.ok(
    commands[0].startsWith('bash "C:/Users/x/.codex/hooks/tizen-sdk-skills/'),
  );
  assert.ok(
    commands.some((c: string) => c.endsWith('check-tizen-commands.sh"')),
  );
  assert.ok(
    commands.some((c: string) => c.endsWith('check-project-writes.sh"')),
  );
  assert.strictEqual(doc.hooks.PreToolUse[1].matcher, "Write|Bash|apply_patch");
  assert.ok(isOurCodexHooksJson(text));
});

test("isOurCodexHooksJson keys on _source, not on a mention of our path", () => {
  assert.ok(
    isOurCodexHooksJson('{"_source":"tizen-sdk-agents","hooks":{}}'),
    "legacy id is ours",
  );
  assert.strictEqual(
    isOurCodexHooksJson(
      '{"hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","command":"bash ~/.codex/hooks/tizen-sdk-skills/check-tizen-commands.sh"}]}]}}',
    ),
    false,
    "a user file that merely references our guard is theirs",
  );
  assert.strictEqual(isOurCodexHooksJson("not json"), false);
  assert.strictEqual(isOurCodexHooksJson("[]"), false);
});

test("the Codex guard extra pins this host's cache root and both operational rules", () => {
  const extra = codexGuardExtra(path.join(os.tmpdir(), "h"));
  assert.ok(extra.includes("This host is Codex CLI"));
  assert.ok(
    extra.includes(
      path.join(
        ".codex",
        "plugins",
        "cache",
        "tizen-platform",
        "tizen-sdk-skills",
      ),
    ),
  );
  assert.ok(extra.includes("job-cli.js wait"));
  assert.ok(extra.includes("sandbox_blocked"));
});

console.log("guardSection");

test("appending to an empty file yields exactly one marked section", () => {
  const out = upsertGuardSection("", "rule 1\nrule 2\n");
  const { begin, end } = guardMarkers();
  assert.strictEqual(out, `${begin}\nrule 1\nrule 2\n${end}\n`);
  assert.ok(hasGuardSection(out));
});

test("appending keeps the user's text and separates with one blank line", () => {
  const out = upsertGuardSection("# My instructions\n\nbe terse\n", "rule");
  assert.ok(
    out.startsWith(
      "# My instructions\n\nbe terse\n\n<!-- tizen-sdk-skills:begin -->\n",
    ),
  );
  assert.ok(out.endsWith("<!-- tizen-sdk-skills:end -->\n"));
});

test("re-running replaces the section in place and is idempotent", () => {
  const once = upsertGuardSection("top\n", "v1", "extra v1");
  const twice = upsertGuardSection(once, "v2", "extra v2");
  assert.ok(twice.startsWith("top\n"));
  assert.ok(twice.includes("v2\n\nextra v2"));
  assert.ok(!twice.includes("v1"));
  assert.strictEqual((twice.match(/tizen-sdk-skills:begin/g) || []).length, 1);
  assert.strictEqual(upsertGuardSection(twice, "v2", "extra v2"), twice);
});

test("a pre-rename section is dropped so the file never holds two", () => {
  const legacy =
    "user\n<!-- tizen-sdk-agents:begin -->\nold rules\n<!-- tizen-sdk-agents:end -->\ntail\n";
  const out = upsertGuardSection(legacy, "new rules");
  assert.ok(!out.includes("tizen-sdk-agents"));
  assert.ok(!out.includes("old rules"));
  assert.ok(out.includes("user\ntail\n"));
  assert.ok(out.includes("new rules"));
});

test("stripping removes only the marked lines and keeps the file's CRLF", () => {
  const text =
    "a\r\n<!-- tizen-sdk-skills:begin -->\r\nrules\r\n<!-- tizen-sdk-skills:end -->\r\nb\r\n";
  assert.strictEqual(stripGuardSection(text), "a\r\nb\r\n");
  assert.strictEqual(stripGuardSection("no section\n"), "no section\n");
});

const BEGIN = guardMarkers().begin;
const END = guardMarkers().end;
const beginCount = (s: string): number =>
  s.split("\n").filter((l) => l.trimEnd() === BEGIN).length;

test("a begin marker with no end is user text: nothing after it is deleted", () => {
  // A hand-truncated section. The old line-skipping port (and the shell awk
  // twin) dropped every line from the orphan begin to EOF.
  const truncated = `user top\n${BEGIN}\nold rules\nUSER TEXT AFTER\nmore\n`;
  const out = upsertGuardSection(truncated, "new");
  assert.ok(out.includes("USER TEXT AFTER\nmore\n"), "user text survives");
  assert.ok(out.includes("old rules\n"), "text inside the broken section too");
  assert.ok(
    out.includes(`${BEGIN}\nnew\n${END}\n`),
    "a complete section added",
  );
  assert.strictEqual(beginCount(out), 2, "orphan begin left as-is + ours");

  // Idempotent: the orphan is never paired with our end on the next run
  const again = upsertGuardSection(out, "new");
  assert.strictEqual(again, out);

  // Strip leaves the orphan and its trailing text alone; only the marked
  // lines go (the blank separator line we added stays — hooks.ts trims it).
  assert.strictEqual(stripGuardSection(truncated), truncated);
  assert.strictEqual(
    stripGuardSection(out),
    `user top\n${BEGIN}\nold rules\nUSER TEXT AFTER\nmore\n\n`,
  );

  const orphans = findOrphanGuardMarkers(truncated);
  assert.deepStrictEqual(
    orphans.map((o) => [o.pluginName, o.line]),
    [["tizen-sdk-skills", 2]],
  );
  assert.deepStrictEqual(findOrphanGuardMarkers(`${BEGIN}\nx\n${END}\n`), []);
});

test("an indented or quoted marker is not a marker: the section is still installed", () => {
  // The old port tested includes() (substring) but replaced by exact line, so
  // these files ended up with no section at all and no error.
  const indented = `  ${BEGIN}\nold\n  ${END}\n`;
  const quoted = `The tizen block sits between \`${BEGIN}\` and \`${END}\`.\n`;
  for (const input of [indented, quoted]) {
    const out = upsertGuardSection(input, "new");
    assert.ok(
      out.startsWith(input.trimEnd() + "\n\n"),
      "user text kept verbatim",
    );
    assert.strictEqual(beginCount(out), 1, "exactly one real begin line");
    assert.ok(out.includes(`${BEGIN}\nnew\n${END}\n`));
    assert.strictEqual(hasGuardSection(input), false);
    assert.strictEqual(hasGuardSection(out), true);
  }
});

test("a CRLF file stays CRLF on append, refresh and strip", () => {
  const user = "line1\r\nline2\r\n";
  const appended = upsertGuardSection(user, "a\nb", "extra");
  assert.strictEqual(
    appended,
    `line1\r\nline2\r\n\r\n${BEGIN}\r\na\r\nb\r\n\r\nextra\r\n${END}\r\n`,
  );
  const refreshed = upsertGuardSection(appended, "c");
  assert.strictEqual(
    refreshed,
    `line1\r\nline2\r\n\r\n${BEGIN}\r\nc\r\n${END}\r\n`,
  );
  assert.strictEqual(stripGuardSection(refreshed), "line1\r\nline2\r\n\r\n");
  // …and an LF file stays LF
  assert.ok(!upsertGuardSection("x\n", "y").includes("\r"));
});

test("duplicate well-formed sections collapse into one on refresh", () => {
  const dup = `${BEGIN}\na\n${END}\nmid\n${BEGIN}\nb\n${END}\ntail\n`;
  const out = upsertGuardSection(dup, "new");
  assert.strictEqual(beginCount(out), 1);
  assert.strictEqual(out, `${BEGIN}\nnew\n${END}\nmid\ntail\n`);
});

console.log("claudeSettings.hookCommandPath");

test("windows paths are emitted with forward slashes for bash", () => {
  assert.strictEqual(
    hookCommandPath(
      "C:\\Users\\me\\.claude\\hooks\\tizen-sdk-skills",
      "check-tizen-commands.sh",
    ),
    "C:/Users/me/.claude/hooks/tizen-sdk-skills/check-tizen-commands.sh",
  );
});

test("a trailing separator does not produce a doubled slash", () => {
  assert.strictEqual(
    hookCommandPath(
      "/home/me/.claude/hooks/tizen-sdk-skills/",
      "check-project-writes.sh",
    ),
    "/home/me/.claude/hooks/tizen-sdk-skills/check-project-writes.sh",
  );
});

test("entries we build carry no non-schema marker keys", () => {
  const entry = buildHookEntry(
    "/home/me/.claude/hooks/tizen-sdk-skills",
    HOOK_SPECS[0],
  );
  const entryKeys = Object.keys(entry).sort((a, b) => a.localeCompare(b));
  assert.deepStrictEqual(entryKeys, ["hooks", "matcher"]);
  const hookKeys = Object.keys(entry.hooks[0]).sort((a, b) =>
    a.localeCompare(b),
  );
  assert.deepStrictEqual(hookKeys, ["command", "type"]);
});

console.log("claudeSettings.isOurHookEntry / stripOurHooks");

const OUR_DIR = "/home/me/.claude/hooks/tizen-sdk-skills";

test("an entry is recognised by its command path", () => {
  assert.strictEqual(
    isOurHookEntry(buildHookEntry(OUR_DIR, HOOK_SPECS[0])),
    true,
  );
});

test("a windows-style command path is recognised", () => {
  assert.strictEqual(
    isOurHookEntry({
      matcher: "Bash",
      hooks: [
        {
          type: "command",
          command:
            'bash "C:\\Users\\me\\.claude\\hooks\\tizen-sdk-skills\\check-tizen-commands.sh"',
        },
      ],
    }),
    true,
  );
});

test("legacy _source-tagged entries are still recognised", () => {
  // Builds before the rename tagged their entries `tizen-sdk-agents`.
  for (const tag of ["tizen-sdk-agents", "tizen-sdk-skills"]) {
    assert.strictEqual(
      isOurHookEntry({
        matcher: "Bash",
        hooks: [
          {
            type: "command",
            command: 'bash "/somewhere/else.sh"',
            _source: tag,
          },
        ],
      }),
      true,
      `hook-level _source ${tag}`,
    );
    assert.strictEqual(
      isOurHookEntry({ _source: tag, hooks: [] }),
      true,
      `entry-level _source ${tag}`,
    );
  }
  assert.strictEqual(
    isOurHookEntry({ _source: "someone-elses-plugin", hooks: [] }),
    false,
  );
});

test("entries pointing into the pre-rename hook directory are ours", () => {
  assert.strictEqual(
    isOurHookEntry({
      matcher: "Bash",
      hooks: [
        {
          type: "command",
          command:
            'bash "/home/me/.claude/hooks/tizen-sdk-agents/check-tizen-commands.sh"',
        },
      ],
    }),
    true,
  );
});

test("foreign entries are not ours", () => {
  assert.strictEqual(
    isOurHookEntry({
      matcher: "Bash",
      hooks: [
        {
          type: "command",
          command: 'bash "/home/me/.claude/hooks/my-own-guard.sh"',
        },
      ],
    }),
    false,
  );
  assert.strictEqual(isOurHookEntry({ matcher: "Bash", hooks: [] }), false);
  assert.strictEqual(isOurHookEntry(null), false);
  assert.strictEqual(isOurHookEntry("nope"), false);
});

test("a mixed entry is left alone rather than half-deleted", () => {
  assert.strictEqual(
    isOurHookEntry({
      matcher: "Bash",
      hooks: [
        {
          type: "command",
          command: `bash "${OUR_DIR}/check-tizen-commands.sh"`,
        },
        { type: "command", command: 'bash "/home/me/mine.sh"' },
      ],
    }),
    false,
  );
});

test("stripOurHooks removes only our entries and reports the count", () => {
  const foreign = {
    matcher: "Bash",
    hooks: [{ type: "command", command: 'bash "/home/me/mine.sh"' }],
  };
  const settings = {
    hooks: {
      PreToolUse: [
        foreign,
        ...HOOK_SPECS.map((s) => buildHookEntry(OUR_DIR, s)),
        {
          _source: "tizen-sdk-agents",
          hooks: [{ type: "command", command: "legacy" }],
        },
      ],
    },
    permissions: { allow: ["Bash"] },
  };

  const removed = stripOurHooks(settings);
  assert.strictEqual(removed, HOOK_SPECS.length + 1);
  assert.deepStrictEqual(settings.hooks.PreToolUse, [foreign]);
  assert.deepStrictEqual(settings.permissions, { allow: ["Bash"] });
});

test("stripOurHooks with an event name strips only that event's entries", () => {
  // The update check setup.sh registers; uninstall removes it explicitly.
  const ourSessionStart = {
    matcher: "startup",
    hooks: [
      {
        type: "command",
        command: `node "${OUR_DIR}/check-update.js" --host claude --cache-root "/c"`,
      },
    ],
  };
  const foreign = {
    matcher: "startup",
    hooks: [{ type: "command", command: 'bash "/home/me/hello.sh"' }],
  };
  const ourPreToolUse = buildHookEntry(OUR_DIR, HOOK_SPECS[0]);
  const settings = {
    hooks: {
      PreToolUse: [ourPreToolUse],
      SessionStart: [foreign, ourSessionStart],
    },
  };

  assert.strictEqual(stripOurHooks(settings, "SessionStart"), 1);
  assert.deepStrictEqual(settings.hooks.SessionStart, [foreign]);
  // The default event (used by install) leaves SessionStart alone.
  assert.deepStrictEqual(settings.hooks.PreToolUse, [ourPreToolUse]);
  assert.strictEqual(
    stripOurHooks({ hooks: { PreToolUse: [] } }, "SessionStart"),
    0,
  );
});

test("re-installing twice does not accumulate entries", () => {
  const settings: { hooks: { PreToolUse: HookEntry[] } } = {
    hooks: { PreToolUse: [] },
  };
  for (let i = 0; i < 3; i++) {
    stripOurHooks(settings);
    for (const spec of HOOK_SPECS)
      settings.hooks.PreToolUse.push(buildHookEntry(OUR_DIR, spec));
  }
  assert.strictEqual(settings.hooks.PreToolUse.length, HOOK_SPECS.length);
});

test("stripOurHooks tolerates a settings file with no hooks", () => {
  assert.strictEqual(stripOurHooks({}), 0);
  assert.strictEqual(stripOurHooks({ hooks: {} }), 0);
  assert.strictEqual(
    stripOurHooks({ hooks: { PreToolUse: "not-an-array" } }),
    0,
  );
  // Not even an object — must not throw on uninstall.
  assert.strictEqual(stripOurHooks(null), 0);
  assert.strictEqual(stripOurHooks("nope"), 0);
  assert.strictEqual(stripOurHooks([1, 2]), 0);
});

console.log("claudeSettings.preToolUseEntries / hookCommandsOf");

test("preToolUseEntries returns the list only when it really is one", () => {
  const list = [buildHookEntry(OUR_DIR, HOOK_SPECS[0])];
  assert.strictEqual(preToolUseEntries({ hooks: { PreToolUse: list } }), list);
  assert.strictEqual(
    preToolUseEntries({ hooks: { PreToolUse: {} } }),
    undefined,
  );
  assert.strictEqual(preToolUseEntries({ hooks: [] }), undefined);
  assert.strictEqual(preToolUseEntries({}), undefined);
  assert.strictEqual(preToolUseEntries(null), undefined);
});

test("hookCommandsOf collects only string commands and tolerates junk", () => {
  assert.deepStrictEqual(
    hookCommandsOf({
      matcher: "Bash",
      hooks: [
        { type: "command", command: "a" },
        { type: "command" },
        null,
        "x",
        { type: "command", command: 42 },
        { type: "command", command: "b" },
      ],
    }),
    ["a", "b"],
  );
  assert.deepStrictEqual(hookCommandsOf({ hooks: "nope" }), []);
  assert.deepStrictEqual(hookCommandsOf(null), []);
});

console.log("claudeSettings.detectIndent");

test("the existing indent unit is detected", () => {
  assert.strictEqual(detectIndent('{\n  "a": 1\n}'), "  ");
  assert.strictEqual(detectIndent('{\n    "a": 1\n}'), "    ");
  assert.strictEqual(detectIndent('{\n\t"a": 1\n}'), "\t");
  assert.strictEqual(detectIndent('{\r\n    "a": 1\r\n}'), "    ");
});

test("nesting does not confuse the detected unit", () => {
  assert.strictEqual(
    detectIndent('{\n    "a": {\n        "b": 1\n    }\n}'),
    "    ",
  );
});

test("minified, mixed and implausible indents fall back to the default", () => {
  assert.strictEqual(detectIndent('{"a":1}'), "  ");
  assert.strictEqual(detectIndent(""), "  ");
  assert.strictEqual(detectIndent('{\n \t "a": 1\n}'), "  "); // mixed space+tab
  assert.strictEqual(detectIndent("{\n" + " ".repeat(12) + '"a": 1\n}'), "  "); // implausible
});

console.log("claudeSettings.describeHooksShapeError");

test("a mergeable settings object reports no error", () => {
  assert.strictEqual(describeHooksShapeError({}), undefined);
  assert.strictEqual(describeHooksShapeError({ permissions: {} }), undefined);
  assert.strictEqual(describeHooksShapeError({ hooks: {} }), undefined);
  assert.strictEqual(
    describeHooksShapeError({ hooks: { PreToolUse: [] } }),
    undefined,
  );
  // null is treated as absent, not as a shape error
  assert.strictEqual(describeHooksShapeError({ hooks: null }), undefined);
  assert.strictEqual(
    describeHooksShapeError({ hooks: { PreToolUse: null } }),
    undefined,
  );
  // sibling events of any shape are none of our business
  assert.strictEqual(
    describeHooksShapeError({ hooks: { PostToolUse: "weird" } }),
    undefined,
  );
});

test("a wrong-typed hooks section is described rather than coerced", () => {
  const assertMatch = (input: unknown, re: RegExp): void => {
    const msg = describeHooksShapeError(input);
    assert.ok(
      typeof msg === "string",
      `expected an error message for ${JSON.stringify(input)}`,
    );
    assert.match(msg, re);
  };
  assertMatch({ hooks: "x" }, /"hooks" is a string/);
  assertMatch({ hooks: 42 }, /"hooks" is a number/);
  assertMatch({ hooks: [] }, /"hooks" is an array/);
  assertMatch(
    { hooks: { PreToolUse: "x" } },
    /"hooks\.PreToolUse" is a string/,
  );
  assertMatch({ hooks: { PreToolUse: {} } }, /"hooks\.PreToolUse" is a object/);
  assertMatch([], /the top level is an array/);
  assertMatch(null, /the top level is null/);
  assertMatch("nope", /the top level is a string/);
});

console.log("manifest");

test("isSafeName rejects anything that could escape the skills directory", () => {
  for (const good of ["tizen-build-project", "my-skill", "agent.md"]) {
    assert.strictEqual(isSafeName(good), true, `${good} should be safe`);
  }
  for (const bad of [
    "..",
    ".",
    "",
    "../../etc/passwd",
    "a/b",
    "a\\b",
    42,
    null,
    undefined,
  ]) {
    assert.strictEqual(
      isSafeName(bad),
      false,
      `${String(bad)} should be rejected`,
    );
  }
});

test("needsSync re-syncs after an uninstall that left globalState behind", () => {
  // The regression this guards: VS Code keeps globalState in the shared
  // state.vscdb and does not clear it on uninstall, so `installedVersion` can
  // still say 1.0.0 while uninstall.js has deleted every installed file.
  // Trusting globalState alone leaves the user with nothing installed and no
  // notification.
  assert.strictEqual(needsSync("1.0.0", "1.0.0", [undefined]), true);
  assert.strictEqual(needsSync("1.0.0", "1.0.0", ["1.0.0", undefined]), true);

  // steady state: globalState and every targeted host agree → no work
  assert.strictEqual(needsSync("1.0.0", "1.0.0", ["1.0.0"]), false);
  assert.strictEqual(needsSync("1.0.0", "1.0.0", ["1.0.0", "1.0.0"]), false);

  // a genuine upgrade, and a stale manifest from an older version
  assert.strictEqual(needsSync("1.0.1", "1.0.0", ["1.0.0"]), true);
  assert.strictEqual(needsSync("1.0.1", "1.0.1", ["1.0.0"]), true);

  // first ever run: nothing recorded anywhere
  assert.strictEqual(needsSync("1.0.0", undefined, [undefined]), true);

  // no host targeted → nothing to install, so the version alone decides
  assert.strictEqual(needsSync("1.0.0", "1.0.0", []), false);
  assert.strictEqual(needsSync("1.0.0", undefined, []), true);
});

test("staleEntries finds what the previous version shipped and this one does not", () => {
  assert.deepStrictEqual(staleEntries(["a", "b", "c"], ["a", "c"]), ["b"]);
  assert.deepStrictEqual(staleEntries(["a"], ["a"]), []);
  assert.deepStrictEqual(staleEntries([], ["a"]), []);
  // a rename shows up as one stale entry
  assert.deepStrictEqual(staleEntries(["tizen-old"], ["tizen-new"]), [
    "tizen-old",
  ]);
  // no previous manifest → a first install must prune nothing
  assert.deepStrictEqual(staleEntries(undefined, ["a"]), []);
});

test("manifest round-trips and unsafe entries are dropped on read", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-manifest-"));
  try {
    writeManifest(dir, {
      version: "1.0.0",
      installedAt: "2026-08-20T00:00:00.000Z",
      skills: ["tizen-build-project", "../escape"],
      agents: ["tizen-build-project.md"],
    });

    const read = readManifest(dir);
    assert.ok(read, "manifest should be readable");
    assert.strictEqual(read.version, "1.0.0");
    assert.deepStrictEqual(read.skills, ["tizen-build-project"]);
    assert.deepStrictEqual(read.agents, ["tizen-build-project.md"]);

    removeManifest(dir);
    assert.strictEqual(readManifest(dir), undefined);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a missing or malformed manifest reads as undefined", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-manifest-"));
  try {
    assert.strictEqual(readManifest(dir), undefined);

    fs.writeFileSync(
      path.join(dir, ".tizen-sdk-skills-manifest.json"),
      "{ not json",
      "utf-8",
    );
    assert.strictEqual(readManifest(dir), undefined);

    fs.writeFileSync(
      path.join(dir, ".tizen-sdk-skills-manifest.json"),
      '{"skills":"x"}',
      "utf-8",
    );
    assert.strictEqual(readManifest(dir), undefined);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a manifest written by a pre-rename release is read, then superseded", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tizen-manifest-"));
  const legacyFile = path.join(dir, ".tizen-sdk-agents-manifest.json");
  const currentFile = path.join(dir, ".tizen-sdk-skills-manifest.json");
  try {
    fs.writeFileSync(
      legacyFile,
      JSON.stringify({
        version: "0.9.0",
        installedAt: "2026-07-01T00:00:00.000Z",
        skills: ["tizen-old-skill"],
        agents: ["tizen-old-agent.md"],
      }),
      "utf-8",
    );

    // Only the legacy file exists: it is what the previous install owns.
    const legacy = readManifest(dir);
    assert.ok(legacy, "legacy manifest should be readable");
    assert.strictEqual(legacy.version, "0.9.0");
    assert.deepStrictEqual(legacy.skills, ["tizen-old-skill"]);

    // Writing the current manifest retires the legacy file.
    writeManifest(dir, {
      version: "1.0.0",
      installedAt: "2026-09-03T00:00:00.000Z",
      skills: ["tizen-build-project"],
      agents: [],
    });
    assert.strictEqual(fs.existsSync(legacyFile), false);
    assert.strictEqual(fs.existsSync(currentFile), true);
    assert.strictEqual(readManifest(dir)?.version, "1.0.0");

    // removeManifest clears every name it may have been written under.
    fs.writeFileSync(legacyFile, '{"skills":[],"agents":[]}', "utf-8");
    removeManifest(dir);
    assert.strictEqual(fs.existsSync(legacyFile), false);
    assert.strictEqual(fs.existsSync(currentFile), false);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

console.log("cli.argv");

const BUILD: CommandSchema = {
  description: "Build a project",
  args: {
    "--project": { type: "string", description: "Project", required: true },
    "--build-type": {
      type: "string",
      description: "Build configuration",
      default: "Debug",
      enum: ["Debug", "Release", "Test"],
    },
    "--sign-profile": { type: "string", description: "Signing profile" },
    "--clean": { type: "boolean", description: "Clean first" },
  },
};

test("buildArgv passes every chosen build option", () => {
  assert.deepStrictEqual(
    buildArgv("build-project", BUILD, {
      "--project": "/ws/My App",
      "--build-type": "Release",
      "--sign-profile": "dev",
      "--clean": true,
    }),
    [
      "build-project",
      "--project",
      "/ws/My App",
      "--build-type",
      "Release",
      "--sign-profile",
      "dev",
      "--clean",
    ],
  );
});

test("buildArgv leaves out false booleans, empty strings and defaults", () => {
  assert.deepStrictEqual(
    buildArgv("build-project", BUILD, {
      "--project": "/ws/app",
      "--build-type": "Debug",
      "--sign-profile": "",
      "--clean": false,
    }),
    ["build-project", "--project", "/ws/app"],
  );
});

test("buildArgv refuses an option the schema does not know", () => {
  assert.throws(
    () => buildArgv("build-project", BUILD, { "--nope": "x" }),
    /Unknown option --nope/,
  );
});

test("missingRequired lists required options without a value", () => {
  assert.deepStrictEqual(missingRequired(BUILD, {}), ["--project"]);
  assert.deepStrictEqual(missingRequired(BUILD, { "--project": "/ws" }), []);
});

test("pathKind picks file and folder dialogs", () => {
  assert.strictEqual(pathKind("--package"), "file");
  assert.strictEqual(pathKind("--password-file"), "file");
  assert.strictEqual(pathKind("--project"), "folder");
  assert.strictEqual(pathKind("--output-dir"), "folder");
  assert.strictEqual(pathKind("--sign-profile"), undefined);
});

test("fileFilters offers only .zip files for --zip-path", () => {
  assert.deepStrictEqual(fileFilters("--zip-path"), {
    "ZIP archives": ["zip"],
  });
  assert.strictEqual(fileFilters("--package"), undefined);
});

test("Install TV SDK offers the repository first, then a local ZIP", () => {
  assert.deepStrictEqual(
    TV_SDK_SOURCES.map((s) => s.command),
    ["tv-sdk-install", "tv-sdk-install-from-zip"],
  );
  assert.strictEqual(TV_SDK_SOURCES[0].description, "default");
});

test("every palette shortcut is contributed in package.json, and only those", () => {
  const root = path.join(__dirname, "..");
  const palette = fs.readFileSync(
    path.join(root, "src", "cli", "palette.ts"),
    "utf-8",
  );
  // Shortcuts, plus commands registered on their own (Debug App), not run.
  const registered = [
    ...palette.matchAll(
      /(?:id: |registerCommand\()"(tizenAiExtension\.cli\.\w+)"/g,
    ),
  ]
    .map((m) => m[1])
    .filter((c) => c !== "tizenAiExtension.cli.run");
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, "package.json"), "utf-8"),
  );
  const contributed = (pkg.contributes.commands as { command: string }[])
    .map((c) => c.command)
    .filter(
      (c) =>
        c.startsWith("tizenAiExtension.cli.") &&
        c !== "tizenAiExtension.cli.run",
    );
  assert.ok(registered.includes("tizenAiExtension.cli.installTvSdk"));
  assert.ok(registered.includes("tizenAiExtension.cli.daliDebug"));
  assert.deepStrictEqual([...registered].sort(), [...contributed].sort());
});

test("palette shortcuts check workspace trust before any pick", () => {
  const palette = fs.readFileSync(
    path.join(__dirname, "..", "src", "cli", "palette.ts"),
    "utf-8",
  );
  const handler = palette.slice(palette.indexOf("registerCommand(s.id"));
  const trust = handler.indexOf("if (!workspaceTrusted()) return;");
  assert.ok(trust > 0, "the shortcut handler checks workspace trust");
  assert.ok(trust < handler.indexOf("await s.command()"));
  assert.ok(trust < handler.indexOf("await s.presets()"));
});

test("summarizeEnvelope reports success, failure and the suggested fix", () => {
  assert.strictEqual(
    summarizeEnvelope("tizen-sdk build-project", { status: "success" }),
    "tizen-sdk build-project succeeded.",
  );
  assert.strictEqual(
    summarizeEnvelope("x", {
      status: "success",
      result: { message: "App launched" },
    }),
    "x: App launched",
  );
  assert.strictEqual(
    summarizeEnvelope("x", {
      status: "failure",
      errors: [
        {
          message: "SDK path is not configured",
          suggested_fix: { description: "Run sdk-init" },
        },
      ],
    }),
    "x failed: SDK path is not configured — Fix: Run sdk-init",
  );
  assert.strictEqual(
    summarizeEnvelope("x", { status: "failure", errors: [] }),
    "x failed: no error message",
  );
  assert.strictEqual(
    summarizeEnvelope("x", {
      status: "success",
      warnings: ["No device is connected."],
    }),
    "x succeeded. Warning: No device is connected.",
  );
});

// The warnings come from sdk.js itself, so a change to their wording there
// fails here instead of silently dropping the button.
const sdkJs = createRequire(__filename)(
  path.join(__dirname, "..", "..", "common", "lib", "core", "sdk.js"),
) as {
  hostPrerequisiteWarning: (_installerOutput: string) => string | null;
  packageScriptWarnings: (_installerOutput: string) => string[];
};
const ADMIN_ENVELOPE: Envelope = {
  status: "success",
  warnings: [
    sdkJs.hostPrerequisiteWarning(
      "HOST_PREREQUISITES_MISSING=sudo apt-get install -y acl",
    ) as string,
    ...sdkJs.packageScriptWarnings(
      [
        "PACKAGE_SCRIPT_NEEDS_ADMIN=(cd \"$(mktemp -d)\" && bash '/sdk/a.install.sh') && rm -f '/sdk/a.install.sh'",
        "PACKAGE_SCRIPT_NEEDS_ADMIN=(cd \"$(mktemp -d)\" && bash '/sdk/b.install.sh') && rm -f '/sdk/b.install.sh'",
      ].join("\n"),
    ),
    "SDK installed successfully at /sdk.",
    'SDK path config could not be written automatically. Run "tizen-sdk sdk-init" manually.',
  ],
};

test("adminCommands returns the commands of sdk.js's admin warnings, in order", () => {
  assert.deepStrictEqual(adminCommands(ADMIN_ENVELOPE), [
    "sudo apt-get install -y acl",
    "(cd \"$(mktemp -d)\" && bash '/sdk/a.install.sh') && rm -f '/sdk/a.install.sh'",
    "(cd \"$(mktemp -d)\" && bash '/sdk/b.install.sh') && rm -f '/sdk/b.install.sh'",
  ]);
  assert.deepStrictEqual(adminCommands({ status: "success" }), []);
});

test("adminStepsText counts the steps, and the ones left", () => {
  assert.strictEqual(
    adminStepsText(1),
    "1 setup step needs administrator rights.",
  );
  assert.strictEqual(
    adminStepsText(2, true),
    "2 more setup steps need administrator rights.",
  );
});

test("after one admin step, the ones left are offered again", () => {
  const palette = fs.readFileSync(
    path.join(__dirname, "..", "src", "cli", "palette.ts"),
    "utf-8",
  );
  const offer = palette.slice(
    palette.indexOf("async function offerAdminCommands"),
  );
  const body = offer.slice(0, offer.indexOf("\n}\n"));
  assert.ok(/while \(remaining\.length > 0\)/.test(body));
  assert.ok(/remaining\.splice\(remaining\.indexOf\(command\), 1\)/.test(body));
  assert.ok(/adminStepsText\(remaining\.length, true\)/.test(body));
  // One terminal per step: two unsent commands must not share a prompt line.
  assert.ok(
    /createTerminal\(\{ name: "Tizen SDK setup" \}\);[\s\S]*sendText\(command, false\)/.test(
      palette.slice(palette.indexOf("async function handOverAdminCommand")),
    ),
  );
});

test("summarizeEnvelope counts admin commands instead of quoting them", () => {
  const text = summarizeEnvelope("tizen-sdk sdk-install", ADMIN_ENVELOPE);
  assert.strictEqual(
    text,
    "tizen-sdk sdk-install succeeded. Warning: SDK installed successfully at /sdk. 3 setup steps need administrator rights.",
  );
  assert.strictEqual(
    summarizeEnvelope("x", {
      status: "success",
      warnings: [ADMIN_ENVELOPE.warnings![0]],
    }),
    "x succeeded. 1 setup step needs administrator rights.",
  );
});

test("projectNameProblem applies the 10 letters/digits rule", () => {
  assert.strictEqual(projectNameProblem("MyTizenWebApp"), undefined);
  assert.strictEqual(projectNameProblem("my-tizen-app-1"), undefined);
  assert.match(projectNameProblem("MyApp") ?? "", /has 5/);
  assert.match(projectNameProblem("") ?? "", /Enter an app name/);
  assert.match(projectNameProblem("ws/MyTizenWebApp") ?? "", /not a path/);
});

test("sha256Problem accepts only the expected digest", () => {
  const data = new TextEncoder().encode("abc");
  const abc =
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  assert.strictEqual(sha256Problem(data, abc), undefined);
  assert.strictEqual(sha256Problem(data, abc.toUpperCase()), undefined);
  assert.ok(sha256Problem(data, "0".repeat(64))?.includes("mismatch"));
});

test("machOArch reads the CPU type of a Mach-O header", () => {
  const header = (magic: number, cpu: number, le = true) => {
    const b = new Uint8Array(8);
    const v = new DataView(b.buffer);
    v.setUint32(0, magic, le);
    v.setUint32(4, cpu, true);
    return b;
  };
  assert.strictEqual(machOArch(header(0xfeedfacf, 0x0100000c)), "arm64");
  assert.strictEqual(machOArch(header(0xfeedfacf, 0x01000007)), "x64");
  assert.strictEqual(machOArch(header(0xcafebabe, 0, false)), "universal");
  assert.strictEqual(machOArch(header(0x464c457f, 0)), undefined);
  assert.strictEqual(machOArch(new Uint8Array(3)), undefined);
});

test("daliAppNameProblem: a letter first, no path characters", () => {
  assert.strictEqual(daliAppNameProblem("HelloDali"), undefined);
  assert.strictEqual(daliAppNameProblem("my-app_1"), undefined);
  for (const bad of ["", "1app", "../x", "a b", "a/b"]) {
    assert.ok(daliAppNameProblem(bad), bad);
  }
});

test("platformVersionProblem accepts X.Y only", () => {
  assert.strictEqual(platformVersionProblem("9.0"), undefined);
  assert.strictEqual(platformVersionProblem(" 10.0 "), undefined);
  assert.match(platformVersionProblem("9") ?? "", /X\.Y/);
  assert.match(platformVersionProblem("tizen-9.0") ?? "", /X\.Y/);
  assert.match(platformVersionProblem("") ?? "", /X\.Y/);
});

test("installedPlatforms lists installed versions newest first", () => {
  const result = {
    platforms: [
      { version: "9.0", status: "installed", profiles: ["tizen", "tv"] },
      { version: "10.0", status: "installed", profiles: ["tizen"] },
      { version: "8.0", status: "not_installed", profiles: [] },
      { version: "11.0", status: "incomplete", profiles: ["tizen"] },
    ],
  };
  assert.deepStrictEqual(installedPlatforms(result), [
    { version: "10.0", profiles: ["tizen"] },
    { version: "9.0", profiles: ["tizen", "tv"] },
  ]);
  assert.deepStrictEqual(installedPlatforms(null), []);
  assert.deepStrictEqual(installedPlatforms({ platforms: "x" }), []);
});

console.log("");
console.log(`${passes} passed, ${failures} failed`);
if (failures > 0) process.exit(1);
