# Research: what makes a README work

The findings behind the `next-step-readme` skill, with sources. Each finding names the rule
it produced. Sources marked *retrieved* were read during this research; the one marked
*from memory* could not be fetched and its details are unverified.

## Contents

- [Summary](#summary)
- [What readers look for](#what-readers-look-for)
- [What correlates with popular repositories](#what-correlates-with-popular-repositories)
- [Badges](#badges)
- [Structure](#structure)
- [What the platform renders](#what-the-platform-renders)
- [Accessibility](#accessibility)
- [Where practitioners disagree](#where-practitioners-disagree)
- [Limits of this research](#limits-of-this-research)
- [Sources](#sources)

## Summary

| Finding | Source | Rule in the skill |
| --- | --- | --- |
| Readers ask four questions: does it solve my problem, can I use it, who made it, how do I learn more | Sullivan | The funnel orders sections by reader question |
| READMEs usually cover "what" and "how" but often omit purpose and status | Prana et al. | Why section and a status line |
| Lists, images, and links are associated with popular repositories; animated images, video, and tables are not | Venigalla and Chimalakonda | Demo media and linked handoffs; no decoration for its own sake |
| Number of lists, number of links, and update frequency best separate popular from unpopular repositories | Wang et al. | Each section ends in a link; facts are checked against the repo so the README stays current |
| Past five badges, downloads fall; badges that measure something are the reliable signals | Trockman et al. | At most five badges, measured ones only |
| GitHub removes scripts, inline styles, `class`, and `id` | github/markup | Interactivity limited to supported elements |
| GitHub truncates a README beyond 500 KiB | GitHub Docs | Linter `size` rule |
| One or two alerts per document, never consecutive or nested | GitHub Docs | Linter `alerts` rule |
| Table of contents required from 100 lines; description under 120 characters | Standard Readme | Linter `toc` note; description limit |
| Screen readers read emoji names aloud; meaning must survive without them | Mintlify accessibility guide | No emoji in headings by default |
| Alt text conveys what the image communicates, not that it is an image | Section 508, Harvard | Linter `image-alt` rule |

## What readers look for

Bane Sullivan's guide reduces the reader's task to four questions answered quickly: *Does
this solve my problem? Can I use this code? Who made this? How can I learn more?* It also
argues for a short highlights list, minimal usage examples with visuals ("most people just
skim looking at the pictures"), a one-line install, and keeping development instructions at
the bottom or in another file because users outnumber contributors.

GitHub's own documentation lists what a README should say: what the project does, why it is
useful, how to get started, where to get help, and who maintains it, and adds that longer
documentation belongs elsewhere.

In a survey inside Prana et al., professionals named usage instructions, license, and purpose
among the most important contents. The same study, which hand-labelled 4,226 sections from
393 repositories, found that "what" and "how" content is common while purpose and status are
frequently missing.

A Hacker News discussion of one company's README guide (51 comments) shows the practitioner
view: readers want what it is, how to use it, and how to build it, ahead of anything else;
several ask for a screenshot whenever one applies; several object to marketing copy and
heavy emoji use.

**Applied as:** the funnel in `SKILL.md`, the quick-start budget, development setup at the
bottom, and the linter's `hype` rule.

## What correlates with popular repositories

Two empirical studies compared READMEs of popular and unpopular repositories. Both report
correlation and say so; neither shows that changing a README causes popularity.

- **Venigalla and Chimalakonda** (about 2,000 repositories, ten languages): images, links,
  links to other GitHub projects, inline code, and (in eight of ten languages) lists were
  significantly associated with popularity. Animated images, video, and tables showed almost
  no association. Among content categories, contribution guidelines and references were
  associated with popularity. Their recommendations: structure with lists, include images,
  link to references, state how to contribute, and say what the project does and who is
  behind it.
- **Wang et al.** (5,000 repositories, more than twenty languages): nearly every measured
  factor differed between the groups. After controlling for repository characteristics, the
  number of lists, the number of links, and how often the README is updated were the
  strongest discriminators. Popular repositories mostly update references; unpopular ones
  mostly rewrite how-to content.

**Applied as:** sections end by linking onward; a static screenshot is preferred to an
animation unless motion is the point; Contributing is part of every public blueprint; the
skill verifies facts against the repo so that updates are cheap.

## Badges

Trockman et al. studied 294,941 npm packages. Badges that display an assessment (build
status, test coverage, dependency freshness) were reliable signals of the practices behind
them. Static badges that assess nothing were weak signals. The relationship between badge
count and downloads was not linear: it turned downward at about five badges.

**Applied as:** at most five badges; each reports something measured and points at a real
target; the linter warns on more than five and on more than two static badges.

## Structure

Standard Readme specifies sections and their order: title, optional banner and badges, a
short description under 120 characters that matches the package and repository
descriptions, optional long description, table of contents (required from 100 lines), then
Security, Background, Install, Usage, API, Maintainers, Thanks, Contributing, and License
last. Install and Usage each require a code block.

*Art of README* (Kira Oakley; from memory) argues for "cognitive funneling": order content
from what the widest audience needs to what the narrowest needs, so a reader can stop as soon
as they know the project is not for them. Its order is name, one-liner, usage, API,
installation, license.

**Applied as:** the description rule, License as the final section, the table-of-contents
threshold, and the funnel itself.

## What the platform renders

From GitHub's documentation and the `github/markup` repository:

- The README is found in `.github`, then the repository root, then `docs`.
- Content beyond 500 KiB is truncated.
- An outline is generated from headings automatically.
- Anchors are the lower-cased heading with punctuation removed and spaces as hyphens;
  repeats get a numeric suffix.
- Relative links and image paths are rewritten per branch and are recommended over absolute
  links for files in the repository.
- After Markdown is converted, the HTML is sanitized: `script` tags, inline styles, and
  `class` and `id` attributes are removed.
- Supported extras: alerts (five types), collapsed sections with `details`, the `picture`
  element, footnotes, task lists, and fenced `mermaid`, `geojson`, `topojson`, and `stl`
  blocks rendered as diagrams, maps, and 3D models.

For terminal demos, VHS renders a GIF from a script file, which makes a demo reproducible
and reviewable.

**Applied as:** `references/interactive-elements.md` and the linter rules `size`,
`stripped-html`, `alerts`, `broken-anchor`, and `broken-link`.

## Accessibility

- Alt text should convey the information the image carries, be short, and not repeat nearby
  text (Section 508). It should relate the image to its context rather than only describe
  appearance (Harvard).
- Emoji are read aloud by name; use them sparingly and never as the only carrier of meaning.
  Heading levels should run in sequence. Link text should name the destination instead of
  "click here" (Mintlify).

**Applied as:** linter rules `image-alt`, `link-text`, `heading-order`, and the
`emoji-headings` note.

## Where practitioners disagree

- **Emoji in headings.** Sullivan uses them as navigation aids; several Hacker News
  commenters call them clutter. The skill follows the project's existing convention and
  defaults to none, because of the anchor and screen-reader costs.
- **README as pitch or as manual.** Sullivan treats it as an elevator pitch that links out;
  others want build and usage detail in the file. The skill sizes the README to the project
  and moves detail to `docs/` once it stops fitting on a few screens.
- **Manual table of contents.** Standard Readme requires one from 100 lines; GitHub generates
  an outline. The linter raises a note, not a warning, because the outline is absent on other
  hosts.

## Limits of this research

- The popularity studies are correlational and cover public GitHub repositories. They say
  nothing about internal repositories.
- The badge study covers npm only.
- How npm and PyPI render alerts, Mermaid, and relative paths was not verified against
  their documentation in this pass; the table in `references/interactive-elements.md` reflects
  prior knowledge and tells the reader to check the published page.
- *Art of README* could not be retrieved (its known URLs returned 404).
- No controlled experiment on README design and adoption was found.

## Sources

Retrieved:

- GitHub Docs, [About the repository README file](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)
- GitHub Docs, [Basic writing and formatting syntax](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
- GitHub Docs, [Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)
- GitHub Docs, [Organizing information with collapsed sections](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections)
- [github/markup](https://github.com/github/markup), the README rendering pipeline
- Richard Litt, [Standard Readme specification](https://github.com/RichardLitt/standard-readme/blob/main/spec.md)
- Bane Sullivan, [How to write a good README](https://github.com/banesullivan/README)
- Venigalla and Chimalakonda, [An Empirical Study On Correlation between Readme Content and Project Popularity](https://arxiv.org/abs/2206.10772)
- Wang et al., [Study the correlation between the readme file of GitHub projects and their popularity](https://doi.org/10.1016/j.jss.2023.111806), Journal of Systems and Software, 2023 (abstract and summary)
- Prana et al., [Categorizing the content of GitHub README files](https://doi.org/10.1007/s10664-018-9660-3), Empirical Software Engineering, 2019
- Trockman et al., [Adding Sparkle to Social Coding: An Empirical Study of Repository Badges in the npm Ecosystem](https://www.cs.cmu.edu/~ckaestne/pdf/icse18badges.pdf), ICSE 2018
- Hacker News, [How to write a great README](https://news.ycombinator.com/item?id=36773022)
- Section 508, [Authoring Meaningful Alternative Text](https://www.section508.gov/create/alternative-text/)
- Harvard Digital Accessibility, [Write helpful Alt Text to describe images](https://accessibility.huit.harvard.edu/describe-content-images)
- Mintlify, [How to create accessible documentation](https://www.mintlify.com/docs/guides/accessibility)
- Charm, [VHS](https://github.com/charmbracelet/vhs)

From memory:

- Kira Oakley, *Art of README*
