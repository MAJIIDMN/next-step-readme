# Interactive elements

Syntax that works in a README on GitHub, when each element helps, and where it stops working.

## Contents

- [What GitHub allows](#what-github-allows)
- [Demo media](#demo-media)
- [Recording a terminal demo](#recording-a-terminal-demo)
- [Theme-aware images](#theme-aware-images)
- [Collapsed sections](#collapsed-sections)
- [Alerts](#alerts)
- [Diagrams](#diagrams)
- [Navigation](#navigation)
- [Badges](#badges)
- [Try-it buttons](#try-it-buttons)
- [Small touches](#small-touches)
- [Other renderers](#other-renderers)

## What GitHub allows

GitHub renders Markdown to HTML and then sanitizes it: `script` tags, inline styles, and
`class` and `id` attributes are removed. Interactivity therefore comes from a fixed set of
features: collapsible sections, rendered diagrams, copy buttons on code blocks (automatic),
links, and media. There is no custom JavaScript or CSS.

Attributes that survive and are useful: `align`, `width`, `height`, `alt`, `href`, `src`,
`name`, and `open` on `details`.

## Demo media

Put one piece of media directly under the description. Choose by project type:

| Project | Best proof |
| --- | --- |
| CLI or TUI | Short terminal GIF, or a `text` block with real output |
| Web or mobile app | Screenshot of the main screen; GIF only for an interaction |
| Library | A code sample with its output; an image only if the output is visual |
| API service | A request and its real response |
| Data or ML | A result plot or a table of metrics |
| Infrastructure | An architecture diagram |

Rules:

- Store media in the repo (`docs/images/` or `.github/assets/`) and link it with a relative path,
  unless the package is published to a registry (see [Other renderers](#other-renderers)).
- Constrain width with HTML when the image is large: `<img src="docs/images/main.png" alt="Dashboard listing three projects with build status" width="720">`.
- Keep a GIF under about 15 seconds and 5 MB: crop to the window, lower the frame rate, and
  show one task from start to finish.
- A video (`.mp4`, `.mov`) embeds as a player only when it was uploaded through GitHub's web
  editor, which produces a `https://github.com/user-attachments/assets/...` URL placed on its
  own line. A relative path to a video file in the repo renders as a plain link.
- Animated media has no pause control in a README. Say in the adjacent text what it shows so
  nobody has to watch it to follow along.

## Recording a terminal demo

Use VHS (`charmbracelet/vhs`), which renders a GIF from a script, so the demo can be
regenerated when the output changes. It needs `vhs`, `ttyd`, and `ffmpeg` installed; check with
`vhs --version` and, if it is missing, paste real terminal output in a `text` block instead of
installing tools unasked.

```text
# docs/demo.tape
Output docs/images/demo.gif
Set FontSize 18
Set Width 1000
Set Height 520
Type "csv2json data.csv --pretty"
Sleep 500ms
Enter
Sleep 3s
```

```bash
vhs docs/demo.tape
```

Commit the tape file next to the GIF.

## Theme-aware images

A logo with dark text disappears on GitHub's dark theme. Serve one image per theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" alt="Project name" width="320">
</picture>
```

Only use this when both files exist. With a single image, give it a transparent background
and colors that read on both themes.

## Collapsed sections

For content most readers skip: full option lists, per-platform install variants,
troubleshooting, long example output.

```html
<details>
<summary>Install on Windows</summary>

Markdown works here, including code blocks, as long as a blank line follows the summary.

</details>
```

- The blank line after `</summary>` and before `</details>` is required for Markdown inside to
  render.
- Add `open` (`<details open>`) for the variant most readers need.
- The summary text is what readers scan and what browser search can find; collapsed body text
  is not found by in-page search in every browser, so never collapse the quick start, the
  license, or anything a reader must see.

## Alerts

```markdown
> [!WARNING]
> Version 2 changes the config file format. Run `tool migrate` before upgrading.
```

Types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`. GitHub's guidance is one or two per
document, never consecutive, and never nested inside a list or another block. Reserve them
for what causes data loss, a breaking change, or a failed install if missed.

## Diagrams

A fenced block with the language `mermaid` renders as a diagram that readers can pan and zoom.
The source stays reviewable in diffs.

````markdown
```mermaid
flowchart LR
  client[Browser] --> api[API server]
  api --> db[(PostgreSQL)]
  api --> queue[[Job queue]] --> worker[Worker]
```
````

- Draw only what the code contains. Take node names from real modules, services, or commands.
- Keep it to about ten nodes. A diagram the reader has to study is documentation; link to it
  from `docs/` instead.
- Useful kinds: `flowchart` for architecture and data flow, `sequenceDiagram` for a request
  path or protocol, `stateDiagram-v2` for lifecycles, `erDiagram` for a data model.
- Add one sentence above the diagram stating what it shows, for readers who cannot see it.

GitHub also renders `geojson` and `topojson` blocks as interactive maps and `stl` blocks as a
3D viewer. Use them only when the project's subject is maps or 3D models.

Math renders from `$inline$`, `$$block$$`, or a fenced block with the language `math`.

## Navigation

GitHub generates an outline from headings (the list icon at the top of the rendered file),
but readers on other sites do not get it and many never notice it. From about 100 lines up, add
one of these under the demo:

```markdown
[Quick start](#quick-start) · [Usage](#usage) · [Configuration](#configuration) · [Contributing](#contributing)
```

A full bulleted table of contents suits a README over about 300 lines. Anchor rules: lower-case
the heading, drop punctuation, replace spaces with hyphens; a repeated heading gets `-1`,
`-2`. A heading that starts with an emoji gets a leading hyphen (`## 🚀 Usage` becomes
`#-usage`). The linter verifies every anchor.

## Badges

Use the badge the service itself provides, or shields.io. Substitute the uppercase parts with
values from the scan; add a badge only if its target exists.

| Reports | Markdown | Add only when |
| --- | --- | --- |
| Build | `[![CI](https://github.com/OWNER/REPO/actions/workflows/FILE.yml/badge.svg)](https://github.com/OWNER/REPO/actions/workflows/FILE.yml)` | that workflow file exists |
| npm version | `[![npm](https://img.shields.io/npm/v/PACKAGE)](https://www.npmjs.com/package/PACKAGE)` | the package is published |
| PyPI version | `[![PyPI](https://img.shields.io/pypi/v/PACKAGE)](https://pypi.org/project/PACKAGE/)` | the package is published |
| crates.io version | `[![crates.io](https://img.shields.io/crates/v/CRATE)](https://crates.io/crates/CRATE)` | the crate is published |
| License | `[![License](https://img.shields.io/github/license/OWNER/REPO)](LICENSE)` | a license file exists and the repo is public |
| Downloads | `[![Downloads](https://img.shields.io/npm/dm/PACKAGE)](https://www.npmjs.com/package/PACKAGE)` | the number helps the project's case |

- Put all badges on one line under the description, each linked to the page that explains it.
- Whether a package is published cannot be told from the manifest. Ask the user, or check the
  registry if network access is available.
- Skip static badges ("made with", "PRs welcome"): they report nothing. Say it in a sentence.
- A private repository gets no shields.io badges; they cannot read it.

## Try-it buttons

Add one only when the target works for this repo.

| Target | Markdown | Works when |
| --- | --- | --- |
| GitHub Codespaces | `[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/OWNER/REPO)` | the repo is on GitHub; best with a `.devcontainer` |
| StackBlitz | `[Open in StackBlitz](https://stackblitz.com/github/OWNER/REPO)` | a browser-runnable Node or front-end project |
| Hosted demo | `[Live demo](URL)` | the user confirms the URL is live and maintained |

Deploy buttons (Vercel, Netlify, Render, Railway) need provider-specific configuration in the
repo; add one only if that configuration exists, using the provider's documented button.

## Small touches

- Keys: `<kbd>Ctrl</kbd> + <kbd>K</kbd>`.
- Centered header block: `<div align="center"> ... </div>`, with blank lines inside so Markdown
  renders. Center the logo and tagline at most; body text stays left-aligned.
- Side-by-side screenshots: a two-column table with one image per cell.
- Footnotes: `Claim[^1]` and `[^1]: Source.` for citations that would clutter a sentence.
- Task lists (`- [x] done`, `- [ ] planned`) for a short roadmap; link to the issue tracker for
  anything longer, because a stale roadmap misleads.
- Other languages: separate files (`README.id.md`) linked from a line under the title, such as
  `English · [Bahasa Indonesia](README.id.md)`.

## Other renderers

The same file is displayed on package registries and other hosts, which support less.

| Element | GitHub | npm package page | PyPI project page |
| --- | --- | --- | --- |
| Relative links | resolved | resolved through the `repository` field | not resolved |
| Relative images | resolved | resolved through the `repository` field | not resolved |
| Collapsed sections | yes | yes | yes |
| Alerts | yes | plain blockquote | plain blockquote |
| Mermaid | yes | shown as code | shown as code |
| Theme-aware picture | yes | falls back to the `img` | falls back to the `img` |

When the package is published to a registry:

- Use absolute URLs for images that must appear on the package page
  (`https://raw.githubusercontent.com/OWNER/REPO/BRANCH/docs/images/demo.gif`). For PyPI, use
  absolute URLs for links as well.
- Keep the first screen meaningful without Mermaid or alerts, since they degrade to text.
- Renderers change. After the first release, open the package page and look; that is the only
  reliable check.

GitLab, Bitbucket, Codeberg, and local editors each differ. If the repository's primary home
is not GitHub, test the elements there before relying on them, and prefer plain Markdown.
