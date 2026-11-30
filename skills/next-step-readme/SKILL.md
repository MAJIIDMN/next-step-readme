---
name: next-step-readme
description: "Writes, rewrites, and audits README files for any kind of project (library, CLI, web app, API service, data or ML, infrastructure, monorepo, internal tool) so that each section hands the reader a next step: understand it, try it, use it, go deeper, contribute. Scans the repo for real facts, adds interactive GitHub Markdown where it earns its place (demo media, collapsible sections, alerts, Mermaid diagrams, theme-aware images), and checks the result with a bundled linter. Use when the user asks to create, write, generate, improve, polish, modernize, review, or audit a README or README.md, document a repository, make a project presentable or open-source ready, or says 'buatkan README', 'perbaiki README', or 'rapikan README'."
license: MIT
compatibility: Bundled scripts need Node.js 20 or later. Without Node.js, follow the workflow by hand and skip the two script steps.
metadata:
  version: "0.1.0"
---

# Next-step README

A README succeeds when a stranger can answer four questions in order and act on each answer:
what is this, should I care, how do I try it, where do I go next. Write every section so it
answers one reader question and ends at an action: a command to paste, a link to follow, or a
decision the reader can now make.

## Non-negotiables

- **Facts come from the repo or the user.** Never invent a command, flag, URL, badge, feature,
  benchmark, screenshot path, or maintainer. A missing fact is asked for or its section is left
  out and listed in the final report. A wrong install command costs more trust than a missing
  section.
- **Commands are checked.** Each command in the README either ran successfully in this session
  or maps to something that exists (a script in the manifest, a Makefile target, a file).
  Do not run commands that publish, deploy, delete, or need credentials.
- **Existing content is preserved.** When rewriting, keep every fact, link, credit, sponsor,
  and legal notice from the old README. Content that no longer fits moves to `docs/` with a
  link; it is not silently dropped.
- **The linter passes.** Finish only when `scripts/check-readme.mjs` reports no errors, and
  each remaining warning is either fixed or explained to the user.

## Workflow

Pick the mode from the request: **create** (no README or a stub), **upgrade** (a README exists
and the user wants it better), or **audit** (the user wants a review; change nothing).

```
- [ ] 1. Scan the project
- [ ] 2. Choose the project type and read its blueprint
- [ ] 3. Close fact gaps (ask once, in one message)
- [ ] 4. Draft from the top down
- [ ] 5. Verify commands
- [ ] 6. Lint, fix, rerun
- [ ] 7. Report
```

1. **Scan the project.** Run the scanner, do not read it:

   ```bash
   node scripts/scan-project.mjs path/to/project
   ```

   It prints JSON: name, description, license, runtime versions, scripts, CI files, git
   remote, existing README outline, media files, and a `missing` list. Then read the files
   that explain what the project does: the entry point, the main module, one test or example,
   and the existing README if there is one.
2. **Choose the project type.** `projectTypeSignals` is a guess; confirm it against the code.
   Read the matching blueprint in [references/project-types.md](references/project-types.md).
   A project with two types (a library with a CLI) takes the blueprint of its main audience
   and borrows one section from the other.
3. **Close fact gaps.** For items in `missing` and anything the blueprint needs that the repo
   does not show, ask the user once, in one batched message. If the user is unavailable or
   says to proceed, leave those sections out.
4. **Draft from the top down** using the order in [The funnel](#the-funnel). Start from
   [assets/readme-skeleton.md](assets/readme-skeleton.md) and delete what does not apply; an
   absent section is better than a hollow one. Write in the language of the existing README,
   or of the user's request when there is none.
5. **Verify commands.** Run the install, build, and test commands when that is safe and
   quick. Paste real output into the README where output is shown; never write it from
   expectation.
6. **Lint, fix, rerun** until it prints `OK`:

   ```bash
   node scripts/check-readme.mjs path/to/README.md
   ```

   Use `--ignore rule-a,rule-b` only for a rule that truly does not apply (for example
   `license` in a private repo), and say so in the report.
7. **Report** to the user: what changed, which sections were left out and why, which commands
   were run versus only cross-checked, and a short list of things only they can add (a
   screenshot, a demo recording, a missing license).

In **audit** mode, do steps 1, 2, and 6, then report findings ordered by reader impact using
the [audit format](#audit-format). Edit nothing.

## The funnel

Order sections by how many readers need them. Each level loses readers, so the widest
questions go first.

| # | Reader's question | Section | Hands off to |
| --- | --- | --- | --- |
| 1 | What is this? | Title, one-sentence description | the proof |
| 2 | Is it real, does it work? | Demo: screenshot, GIF, or a code sample with its output | quick start |
| 3 | Is it for me? | Why or Features: the problem, what is different, when not to use it | quick start |
| 4 | How do I try it? | Quick start: prerequisites, install, first success, expected result | usage |
| 5 | How do I do my task? | Usage: the two to four most common tasks | docs for the rest |
| 6 | Where is the detail? | Configuration, API, architecture: short, or a link, or collapsed | docs |
| 7 | Where do I get help or pitch in? | Support, Contributing, Security | issue tracker, CONTRIBUTING |
| 8 | May I use it, who made it? | License, credits, maintainers | the license file |

Rules that hold for every type:

- **Above the first heading**: title, description, at most five badges, the demo. A reader who
  stops there must still know what the project is.
- **One sentence of description, under 120 characters**, saying what it does and for whom,
  identical to the package description and the repository's About text. If they differ,
  propose updating them; do not change repository settings without being asked.
- **Quick start reaches a visible result in five steps or fewer.** State prerequisites with
  versions. Show what success looks like. Anything longer belongs in docs.
- **End sections with their handoff** when one exists: "All options: [docs/configuration.md]".
- **Development setup goes near the bottom** or in CONTRIBUTING. Users outnumber contributors.

## Interactive elements

Use an element when it removes work for the reader, not for decoration. Exact syntax,
rendering limits, and the registry caveats are in
[references/interactive-elements.md](references/interactive-elements.md); read it before
adding any of these.

| Need | Element |
| --- | --- |
| Show the product working | Screenshot, GIF, or video directly under the description |
| Explain how parts connect | Mermaid diagram |
| Keep long or optional detail out of the way | Collapsed section |
| One thing the reader must not miss | A single alert |
| Per-platform or per-package-manager commands | Collapsed sections or a table, default path first |
| Long README | Navigation row or table of contents |
| Logo on light and dark themes | Theme-aware picture element |
| Try without installing | A link or button to a real playground, Codespace, or deploy target |

Media that does not exist yet: for a CLI, record one from a script (see the reference) or
paste real terminal output in a `text` block; for architecture, write a Mermaid diagram from
the actual modules. Otherwise name the missing media in the report. Never reference an image
file that is not in the repo.

## Writing rules

- **Show, then tell.** An example with its output persuades; an adjective does not. Replace
  "fast" with the measurement and how to reproduce it, or cut the claim.
- **Address the reader as "you", in the imperative**: "Run", "Add", "Open".
- **Commands are copy-paste ready**: no `$` prompt, one fenced block per step, language set,
  real names instead of placeholders. Where a value must be substituted, use an uppercase
  name and say so in the sentence above the block.
- **Badges report something measured**: build status, published version, license, coverage,
  downloads. Each must point to something that exists (the workflow file, the published
  package). Five at most; past that, a large npm study found downloads fall.
- **Headings are plain words** a reader would search for: Install, Usage, Configuration. Match
  the existing convention on emoji; with none, use none, since an emoji changes the anchor to
  `#-usage` and is read aloud by screen readers.
- **Images carry alt text that states what they show**, and links carry text that names the
  destination.
- **State the status honestly**: experimental, stable, or unmaintained, in one line near the top
  when it would change a reader's decision.
- **Relative links for files in the repo**, so they work on every branch and in clones.

## Audit format

```markdown
## README audit: <project>

**Verdict:** <one sentence: can a newcomer get from landing to first success?>

| Priority | Finding | Why it matters to the reader | Fix |
| --- | --- | --- | --- |

**Linter:** <errors, warnings, notes from scripts/check-readme.mjs>
**Missing facts only you can supply:** <list>
```

Order findings by the funnel: a broken quick start outranks a missing changelog link.
