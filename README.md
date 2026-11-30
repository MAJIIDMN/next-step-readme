# next-step-readme

An Agent Skill that writes, upgrades, and audits project READMEs from facts in your repo, then lints the result.

[![CI](https://github.com/MAJIIDMN/next-step-readme/actions/workflows/ci.yml/badge.svg)](https://github.com/MAJIIDMN/next-step-readme/actions/workflows/ci.yml)

[Why](#why) · [Install](#install) · [Usage](#usage) · [How it works](#how-it-works) · [Linter rules](#linter-rules) · [Contributing](#contributing)

Ask your coding agent for a README and the skill scans the project, picks a blueprint for its
type, drafts each section so it ends at something the reader can do next, and runs a linter
until the file is clean. This is the linter on a README with common mistakes:

```text
warning line 1    description        No sentence under the title says what the project does. Add one before the first section.
note    line 1    license            No license mentioned. Without one, nobody may legally reuse the code; ignore this for private repos.
note    line 1    help-section       No section says where to ask questions or how to contribute.
warning line 7    code-language      Code block has no language. Add one (bash, json, text, ...) for highlighting.
error   line 8    placeholder        Placeholder "your-username" inside a command. Use the real owner and repository so the command runs as pasted.
warning line 11   link-text          Link text "here" says nothing out of context. Name the destination.
error   line 11   broken-anchor      Link #usage-guide matches no heading. Existing anchors include: #-acme, #install, #usage.
warning line 11   hype               Unsupported praise: blazingly fast, powerful. Replace each with a fact a reader can check (a number, a comparison, an example) or delete it.
error   line 15   image-alt          Image docs/screenshot.png has no alt text. Say what it shows, for people and tools that cannot see it.
error   line 15   broken-link        Image docs/screenshot.png points to a file that does not exist.

FAILED: 4 error(s), 4 warning(s), 2 note(s)
```

## Why

Agents asked for a README tend to produce the same file every time: a wall of badges, a
feature list of adjectives, install commands that were never run, and a screenshot path that
does not exist. This skill replaces those habits with checks:

- **Facts come from the repo.** A scanner reads manifests, scripts, license, CI, and media.
  What it cannot find is asked for or left out, never invented.
- **Structure follows the reader.** Sections are ordered by the questions a newcomer asks,
  with a blueprint for each of twelve project types, from libraries to internal services.
- **Interactive elements are used for a reason.** Collapsed sections, alerts, Mermaid
  diagrams, and theme-aware images, each with the limits of where it renders.
- **The rules have sources.** Badge limits, alert limits, and section order come from GitHub's
  documentation, the Standard Readme specification, and three empirical studies. See the
  [research notes](docs/research.md).

It does not generate screenshots or recordings, and it does not check external URLs.

## Install

Requires an agent that supports [Agent Skills](https://agentskills.io/specification), such as
Claude Code, Codex, or Cursor. The bundled scripts need Node.js 20 or later.

With the `skills` CLI:

```bash
npx skills add MAJIIDMN/next-step-readme
```

As a Claude Code plugin, typed inside a session:

```text
/plugin install next-step-readme --marketplace MAJIIDMN/next-step-readme
```

<details>
<summary>From a clone</summary>

```bash
git clone https://github.com/MAJIIDMN/next-step-readme.git
cd next-step-readme
npm install
npm run link
```

`npm run link` symlinks the skill into `~/.claude/skills`. Remove it with `npm run unlink`.

</details>

## Usage

Start a new agent session in your project and ask in your own words:

| You say | The skill does |
| --- | --- |
| "Write a README for this repo" | Scans, drafts from the matching blueprint, verifies commands, lints |
| "Improve our README, it's a wall of text" | Restructures while keeping every fact, link, and credit |
| "Review the README but don't change anything" | Reports prioritized findings and linter results |

It finishes with a report: what changed, which commands it ran, and what only you can supply,
such as a screenshot.

The two scripts also work on their own, without an agent:

```bash
node skills/next-step-readme/scripts/check-readme.mjs README.md
```

```bash
node skills/next-step-readme/scripts/scan-project.mjs .
```

The linter accepts `--strict` to fail on warnings, `--json` for machine-readable output, and
`--ignore rule-a,rule-b` to skip rules. It exits with 1 when the README fails.

## How it works

The skill moves through seven steps and loops on the linter until the README passes.

```mermaid
flowchart LR
  scan[Scan project] --> type[Choose blueprint]
  type --> gaps[Ask for missing facts]
  gaps --> draft[Draft top down]
  draft --> verify[Verify commands]
  verify --> lint{Linter passes?}
  lint -- no --> draft
  lint -- yes --> report[Report to user]
```

| Path | Role |
| --- | --- |
| [`skills/next-step-readme/SKILL.md`](skills/next-step-readme/SKILL.md) | Workflow, section order, writing rules, audit format |
| [`references/project-types.md`](skills/next-step-readme/references/project-types.md) | Blueprints for twelve project types |
| [`references/interactive-elements.md`](skills/next-step-readme/references/interactive-elements.md) | Syntax and rendering limits for GitHub Markdown features |
| [`scripts/scan-project.mjs`](skills/next-step-readme/scripts/scan-project.mjs) | Prints project facts as JSON; reads files only |
| [`scripts/check-readme.mjs`](skills/next-step-readme/scripts/check-readme.mjs) | The linter |
| [`evals/evals.json`](skills/next-step-readme/evals/evals.json) | Five test scenarios |

## Linter rules

Errors fail the check. Warnings fail it with `--strict`. Notes never fail it.

<details>
<summary>All 26 rules</summary>

| Rule | Severity | Reports |
| --- | --- | --- |
| `title` | error | No level-1 heading, or more than one |
| `empty-section` | error | A heading with no content |
| `broken-link` | error | A relative link or image whose file does not exist |
| `broken-anchor` | error | An in-page link that matches no heading |
| `image-alt` | error or warning | Missing alt text; alt text such as "screenshot" |
| `placeholder` | error or warning | Template leftovers, stand-in owner names, promises of future content |
| `unclosed-code-block` | error | A code fence that never closes |
| `size` | error | More than 500 KiB, where GitHub truncates |
| `description` | warning | No sentence under the title |
| `start-section` | warning | No Install, Quick start, or Usage heading |
| `heading-order` | warning | A skipped heading level |
| `code-language` | warning | A code block without a language |
| `shell-prompt` | warning | A command starting with a dollar-sign prompt |
| `badges` | warning | More than five badges, or more than two static ones |
| `alerts` | warning | More than two alerts, consecutive alerts, or an indented alert |
| `hype` | warning | Praise with nothing to back it |
| `link-text` | warning | Link text such as "here" |
| `stripped-html` | warning | Tags and attributes GitHub removes |
| `media-size` | warning | A local image over 5 MB |
| `license` | warning or note | License never mentioned |
| `help-section` | note | No support or contributing section |
| `toc` | note | Over 100 lines with no navigation |
| `first-code` | note | First code block later than line 80 |
| `length` | note | Over 500 lines |
| `emoji-headings` | note | Three or more headings starting with an emoji |
| `registry-images` | note | Relative images in a package published to a registry |

</details>

## Development

```bash
npm install
npm run check
```

`npm run check` validates the skill against the Agent Skills specification and runs the tests
for both scripts. The guides in [`docs/`](docs/) cover writing, testing, and publishing
skills; they come from the [skill-creation](https://github.com/MAJIIDMN/skill-creation)
template this repository is built on.

## Contributing

Bug reports and rule proposals are welcome in the
[issue tracker](https://github.com/MAJIIDMN/next-step-readme/issues). For a new linter rule,
include a README excerpt that should trigger it and the source that justifies it. Setup and
conventions are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
