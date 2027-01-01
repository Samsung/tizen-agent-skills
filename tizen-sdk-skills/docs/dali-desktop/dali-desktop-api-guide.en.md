# DALi3 API lookup guide

English | [한국어](dali-desktop-api-guide.md)

This guide shows how to use the `api` action of the `tizen-dali-desktop` skill. It checks a DALi3
class, function, constant or enum value **before you write code with it**. It assumes the DALi
environment (`dali-env`) is ready. If it is not, start at section 4.1 of the
[DALi desktop development guide](dali-desktop-guide.en.md).

## 1. Why look an API up

Most DALi examples on the web, and most of what an AI model remembers, are DALi2. DALi3 removed or
changed many of those APIs, so code written from memory often fails to build:

| DALi2 habit                  | In DALi3                                            |
| ---------------------------- | --------------------------------------------------- |
| `view.SetPosition(...)`      | Deleted on `View`: the layout owns geometry         |
| `animation.SetLooping(true)` | Does not exist: `SetLoopCount` and `SetLoopingMode` |
| `Color` as a type            | A namespace of `Vector4` constants (`Color::WHITE`) |

`api` answers "does this exist in my DALi, and how is it declared?" in one call:

```mermaid
flowchart LR
  subgraph before["Without api"]
    W1[Write from memory] --> B1[Build fails] --> G1[Search headers] --> F1[Fix] --> B1
  end
  subgraph after["With api"]
    Q2[api --query] --> W2[Write with the real declaration] --> B2[Build passes]
  end
```

- **Same version as your build.** It reads the headers in `<workspace>/dali-env/include/dali3`,
  the DALi your app compiles against. Web search and AI memory may describe another version.
- **No setup, nothing stored.** No network, API key, index or cache file. Each call reads the
  headers again and takes about 0.1 second (833 headers).
- **Safe answers.** A name that does not exist comes back as `found: false` with similar names. A
  deleted function comes back with `deleted: true` and a warning.

## 2. Quick start

Ask the agent in plain words:

```
Is View::SetPosition available in DALi3?
How do I make an Animation loop in DALi3?
```

Or run it yourself:

```bash
# The plugin's runner
node <plugin>/lib/cli/dali-desktop-cli.js api --query View::SetPosition

# The standalone tizen-cli
tizen-sdk dali-desktop --action api --query View::SetPosition
```

Add `--workspace <dir>` when DALi is not in the default `~/dali-workspace`.

## 3. What you can ask

`--query` takes a C++ name: letters, digits and `_`, joined with `::`.

| Query                       | What it finds                                                        |
| --------------------------- | -------------------------------------------------------------------- |
| `View::SetRequestedWidth`   | A member function. Base classes are searched too (`View` → `Actor`)  |
| `SetRequestedWidth`         | The name in every class                                              |
| `View`, `Dali::Ui::View`    | A class: its declaration, base classes and member names              |
| `Color`, `Color::WHITE`     | A namespace and its constants                                        |
| `LayoutMode::STANDALONE`    | A value of an `enum class`                                           |
| `KeyEvent::DOWN`            | A value of a plain `enum` through the enclosing class, as C++ allows |
| `Actor::Property::POSITION` | A property index (the unnamed enum in `struct Property`)             |
| `Window::WindowSize`        | A type alias (`using` or `typedef`)                                  |
| `Animation::EndAction`      | A type nested in a class                                             |

Only the last two parts of a long name are used to search. In `Dali::Ui::View::SetRequestedWidth`,
those are `View` and `SetRequestedWidth`. In `Actor::Property::POSITION`, the `Property` struct of
`Actor` is listed first.

## 4. Reading the result

### 4.1 A deleted function

`api --query View::SetPosition` (shortened: `...` marks cut text, and fields not needed here are
left out):

```json
{
  "status": "success",
  "result": {
    "query": "View::SetPosition",
    "found": true,
    "total_matches": 2,
    "matches": [
      {
        "symbol": "View::SetPosition",
        "kind": "member",
        "file": "dali-ui-foundation/public-api/views/view.h",
        "line": 1186,
        "include": "#include <dali-ui-foundation/public-api/views/view.h>",
        "declaration": "void SetPosition(const Vector3& position) = delete;",
        "deleted": true,
        "brief": "The Dali::Actor geometry setters below are deleted on View because ... Public callers use the layout-aware API (SetRequestedWidth/Height, SetRequestedX/Y) ...",
        "doc": ["..."]
      },
      {
        "symbol": "Actor::SetPosition",
        "kind": "member",
        "file": "dali/public-api/actors/actor.h",
        "line": 1430,
        "include": "#include <dali/public-api/actors/actor.h>",
        "declaration": "void SetPosition(const Vector3& position);",
        "deleted": false,
        "brief": "Sets the position of the actor."
      }
    ],
    "samples": [],
    "headers": "~/dali-workspace/dali-env/include/dali3"
  },
  "warnings": [
    "View::SetPosition is deleted (= delete) in DALi3: read the doc of the match for the replacement."
  ]
}
```

The first match is the nearest class: `View` deletes `SetPosition`, and its comment names the
replacement. The `Actor` version exists but cannot be called on a `View`. A deleted function gets
no `samples`.

### 4.2 A name that does not exist

`api --query Animation::SetLooping` (shortened: 4 of the 6 `suggestions`, and only `result` and
`warnings`):

```json
{
  "result": {
    "query": "Animation::SetLooping",
    "found": false,
    "total_matches": 0,
    "matches": [],
    "samples": [],
    "suggestions": [
      "VideoPlayer::SetLooping",
      "Animation::SetLoopingMode",
      "VideoPlayerPlugin::SetLooping",
      "LottieAnimationView::SetLoopingMode"
    ]
  },
  "warnings": [
    "Animation::SetLooping is not declared in the DALi3 headers of this workspace: do not use it as a DALi API. Similar names are in result.suggestions."
  ]
}
```

Pick the right name from `suggestions` (here `Animation::SetLoopingMode`) and look it up again.

### 4.3 Fields

| Field                   | Meaning                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `found`                 | `true` when at least one declaration matched. `false`: do not use the name                |
| `matches[]`             | Up to 8 declarations, nearest class first, then `public-api` before `devel-api`           |
| `matches[].symbol`      | `Class::name` as it was found (the base class for an inherited member)                    |
| `matches[].kind`        | `member`, `class`, `enum` or `namespace`                                                  |
| `matches[].include`     | The `#include` line to add                                                                |
| `matches[].declaration` | The declaration, joined over up to 4 lines                                                |
| `matches[].deleted`     | `true` for `= delete`: do not call it                                                     |
| `matches[].brief`       | The `@brief` text, or the comment above the declaration                                   |
| `matches[].doc`         | Up to 15 lines of the comment                                                             |
| `matches[].bases`       | Base classes, for a class                                                                 |
| `members`               | Member names of a class, namespace or enum (up to 250); `members_total` is the full count |
| `samples[]`             | Up to 3 lines in `dali-ui/samples` that use the name, with 2 lines around each            |
| `suggestions`           | Up to 10 similar names, when nothing matched                                              |
| `headers`               | The header folder that was read                                                           |

`samples` are matched by name only. `SetPosition` in a sample may belong to another class, so check
the variable's type in the snippet.

## 5. Common uses

| You want to                       | Query                     | Look at                               |
| --------------------------------- | ------------------------- | ------------------------------------- |
| Check a call before writing it    | `View::SetRequestedWidth` | `found`, `deleted`, `declaration`     |
| Find the header to include        | `Label`                   | `matches[0].include`                  |
| See what a class offers           | `Label`                   | `members`                             |
| Find a replacement for an old API | `Animation::SetLooping`   | `suggestions`, then look that name up |
| Read why an API is gone           | `View::SetSize`           | `brief`, `doc` of the deleted match   |
| Find a property index             | `Actor::Property::SIZE`   | `declaration`, `brief`                |
| See real usage                    | `View::SetRequestedWidth` | `samples[].snippet`                   |

## 6. Working with the agent

The `tizen-dali-desktop` skill and agent look an API up before writing DALi code they have not
checked:

1. The agent runs `api --query` for each class or function it is not sure of.
2. `found: false` or `deleted: true`: it does not use the name. It looks up a name from
   `suggestions` or from the deleted match's comment instead.
3. It writes the code with the returned `include` line and `declaration`.
4. It builds with `build` or `run`.

You can also ask directly: "DALi3에 Animation::SetLooping 있어?" or "Label에 어떤 함수가 있어?".

## 7. When the API changes

`api` keeps nothing between calls, so it always reflects the headers that are installed now:

| What you run     | DALi in `dali-env`                                                   | Next `api` call       |
| ---------------- | -------------------------------------------------------------------- | --------------------- |
| `setup`          | Commits pinned in the runner, verified to build together             | Reads those headers   |
| `setup --latest` | Branch tips (`dali-core`/`dali-adaptor` `master`, `dali-ui` `devel`) | Reads the new headers |
| Nothing          | Unchanged                                                            | Same answer as before |

No folder or file is created. `api` only reads `<workspace>/dali-env/include/dali3` and
`<workspace>/dali-ui/samples`.

## 8. How it works and its limits

`api` reads each header line by line, skips comments, and tracks `{` `}` to know which class,
namespace or enum a line belongs to. It records:

- classes and structs with their base classes;
- namespaces, enums and their values;
- member functions, constants (including arrays) and type aliases.

Lines inside an inline function body are not members, and neither are C++ keywords or type names
in template arguments (`Signal<void(View)>`).

```mermaid
flowchart LR
  H[Read headers] --> I[In-memory index] --> S[Match the name] --> R[Result]
  S -. none .-> G[Similar names]
```

What it reads stays in memory:

- `scopes`: class, enum and namespace definitions by name;
- `members`: each member's name, owning class, file and line;
- `files`: the lines of each file, used to attach the declaration and comment to a match.

To find `View::SetRequestedWidth`, it:

1. splits the query at `::` into a class (`View`) and a name (`SetRequestedWidth`);
2. follows `View`'s base classes into an inheritance chain (`View` → `Actor` → …, at most 12);
3. keeps the members of those classes whose name is **exactly** the same;
4. orders them nearest class first, then `public-api`, `devel-api` and the rest.

With no match, it collects class and member names that contain the query, ignoring case, and returns
the shortest first. It does no typo correction or semantic (embedding) search.

Measured on the pinned headers:

- Every `X::Y` name used in `dali-ui/samples` that belongs to a DALi class or namespace is found.
- 8 of about 20,000 members are false: names called in constructor initializer lists.

It is a text scanner, not a C++ compiler, so:

- A class or enum written on one line (`struct A { int x; };`) is not opened as a scope.
- A name produced by a macro is not seen.
- Template parameters and overloads are not resolved. All overloads are listed, and the compiler
  picks one.
- `samples` match by name only (section 4.3).

When `api` and the compiler disagree, the compiler is right. Read the header at `file:line` from the
match.

## 9. Troubleshooting

| Message                                           | What to do                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `install_required` — `DALi is not built in ...`   | Run `setup` (or pass the right `--workspace`)                                           |
| `invalid_parameters` — `--query needs a C++ name` | Use letters, digits, `_` and `::` only, for example `View::SetRequestedWidth`           |
| `found: false` for a name you know exists         | Check the spelling, try the last part alone (`SetRequestedWidth`), then read the header |
| Too many `matches`                                | Qualify the name: `Actor::Property::POSITION` instead of `POSITION`                     |

## 10. Related documents

- [DALi desktop development guide](dali-desktop-guide.en.md): setup, running, unit tests,
  debugging. Section 4.4 lists the DALi3 differences found most often.
- [DALi desktop app UI test guide](dali-desktop-uitest-guide.en.md)
- [DALi desktop nightly CI and pinned commits](dali-desktop-nightly-ci.en.md): the daily run that
  also checks the API lookup (`api --query View`) against the newest DALi
- Skill definition: [common/skills/tizen-dali-desktop/SKILL.md](../../common/skills/tizen-dali-desktop/SKILL.md)
- Skill reference: [SKILLS_REFERENCE.en.md](../SKILLS_REFERENCE.en.md) — 34. tizen-dali-desktop
