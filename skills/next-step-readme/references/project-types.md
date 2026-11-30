# Project type blueprints

Section order and required content for each kind of project. Every blueprint follows the
funnel in SKILL.md; this file says what fills each level and what to leave out.

## Contents

- [How to use a blueprint](#how-to-use-a-blueprint)
- [Library or package](#library-or-package)
- [CLI tool](#cli-tool)
- [Web or mobile application](#web-or-mobile-application)
- [API or backend service](#api-or-backend-service)
- [Data science, ML, or research code](#data-science-ml-or-research-code)
- [Infrastructure and DevOps](#infrastructure-and-devops)
- [Monorepo](#monorepo)
- [Template or starter](#template-or-starter)
- [Plugin, extension, or agent skill](#plugin-extension-or-agent-skill)
- [Internal or private repository](#internal-or-private-repository)
- [Documentation, list, or course repository](#documentation-list-or-course-repository)
- [Profile README](#profile-readme)

## How to use a blueprint

Sections are listed in order. **Bold** sections are required when the fact exists; the others
are added only when the project has real content for them. "Proof" is the demo directly
under the description. "Leave out" names what commonly bloats this kind of README.

Size the README to the project: a 200-line utility gets a 40-line README. If the project has
a documentation site, the README shrinks to description, proof, quick start, and links.

## Library or package

Reader: a developer deciding whether to add a dependency.

1. **Title and description**: what it does, for which language or runtime.
2. **Proof**: the smallest complete example, with imports and its output.
3. Why: the problem, how this differs from the best-known alternative, known limits.
4. **Install**: one command per supported package manager, default first; supported runtime
   versions.
5. **Usage**: two to four common tasks. Each example is complete enough to paste and run.
6. API: a short table of the main exports linking to generated docs. The full API in the
   README only when the library is small enough to fit in about a screen.
7. Compatibility: runtimes, module formats, type definitions, platform support.
8. **Contributing**, changelog link, **License**.

Leave out: build-from-source steps above Usage, internals, every option of every function.

## CLI tool

Reader: someone who wants a task done from the terminal in the next two minutes.

1. **Title and description**.
2. **Proof**: terminal GIF or a `text` block with a real command and its output.
3. **Install**: every channel that exists (package manager, Homebrew, binary releases, from
   source), most common first, others in collapsed sections; how to verify (`tool --version`).
4. **Quick start**: the one command most people came for.
5. **Usage**: common tasks as command and result. A table of the main commands or flags; full
   reference from `tool --help` or docs. Copy help output from a real run.
6. Configuration: file location, environment variables, precedence.
7. Shell completion, exit codes, and scripting notes when they exist.
8. Troubleshooting or FAQ in collapsed sections; uninstall when install touches the system.
9. **Contributing**, **License**.

Leave out: a `$` before commands, output typed from memory, flags that are not in `--help`.

## Web or mobile application

Reader: an evaluator who wants to see it, or a developer who wants to run it.

1. **Title and description**; link to the live instance or store listing when one exists.
2. **Proof**: screenshot of the main screen, or a short GIF of the core interaction.
3. Features: three to six bullets, each a user-visible capability, not a technology.
4. **Run locally**: prerequisites with versions, clone, install, environment setup, start,
   and the URL to open. Name each environment variable; never include secret values.
5. Tech stack: a short list, because contributors and evaluators look for it.
6. Deployment: the supported target and its steps, or a link.
7. Project structure: a trimmed tree of top-level directories with one-line roles, when the
   layout is not obvious.
8. Testing, roadmap link, **Contributing**, **License**.

Leave out: generated framework boilerplate ("This project was bootstrapped with"), a feature
list of libraries used, screenshots of every page.

## API or backend service

Reader: a developer integrating with it or operating it.

1. **Title and description**: what it serves and to whom.
2. **Proof**: one request and its real response.
3. **Run locally**: prerequisites, dependencies such as databases (a compose command if a
   compose file exists), environment variables by name, migrations, start command, health
   check URL.
4. **API overview**: base URL, authentication method, a table of the main endpoints, link to
   the OpenAPI document or reference if the repo has one.
5. Architecture: a Mermaid diagram of the service and what it talks to.
6. Configuration table; testing; deployment; observability (where logs and metrics go).
7. **Contributing**, security contact, **License**.

Leave out: the full endpoint reference when a spec file exists, real tokens or hostnames of
internal systems.

## Data science, ML, or research code

Reader: someone who wants to reproduce a result or reuse a model.

1. **Title and description**; link to the paper, model card, or dataset when they exist.
2. **Proof**: the headline result as a table or plot, with the command that produces it.
3. **Setup**: environment creation with pinned versions, hardware needs (GPU, memory, disk),
   expected runtime.
4. **Data**: where it comes from, how to obtain it, its license, the expected directory
   layout. Never commit or link private data.
5. **Reproduce**: the exact commands for training and evaluation, with seeds and configs.
6. Results: metrics with the conditions they were measured under; pretrained weights link.
7. Repository layout; limitations and intended use.
8. **Citation** (BibTeX, and `CITATION.cff` when present), **License** for code and for
   data or weights when they differ, acknowledgements.

Leave out: numbers the repo cannot reproduce, notebooks as the only instructions.

## Infrastructure and DevOps

Reader: an operator who will run this against real systems.

1. **Title and description**: what it provisions or automates.
2. **Proof**: architecture diagram of the resulting resources.
3. **Prerequisites**: tool versions, cloud accounts, permissions required.
4. **Usage**: the minimal working example, then the plan-and-apply or run sequence.
5. **Inputs and outputs**: tables (generated where a generator exists, such as terraform-docs).
6. One alert stating what the commands create, change, or destroy, and what they may cost.
7. State, secrets handling, upgrade notes, teardown.
8. **Contributing**, **License**.

Leave out: account IDs, real hostnames, credentials, anything that only works in the
author's environment.

## Monorepo

Reader: someone looking for one package, or a contributor finding their way.

1. **Title and description** of the whole.
2. **Packages**: a table with name, one-line purpose, and a link to each package's own README.
   Add version badges only for published packages.
3. **Getting started**: install once at the root, the workspace command to build and test
   everything, and how to work on one package.
4. Architecture: a Mermaid diagram of how packages depend on each other.
5. Conventions: tooling, release process, where shared configuration lives.
6. **Contributing**, **License**.

Each package keeps its own README following its own blueprint. The root README routes; it
does not repeat package documentation.

## Template or starter

Reader: someone about to create a new project from it.

1. **Title and description**: what you get.
2. **Proof**: screenshot or tree of the generated result.
3. **What is included**: a bulleted list of decisions already made (tooling, structure, CI).
4. **Use this template**: the create command or the "Use this template" steps, then the
   list of things to rename or replace afterwards.
5. Commands available after setup; how to remove parts that are not needed.
6. **License**.

## Plugin, extension, or agent skill

Reader: a user of the host application.

1. **Title and description** naming the host.
2. **Proof**: screenshot or GIF inside the host, or an example prompt and result for a skill.
3. **Requirements**: host and version.
4. **Install**: through the host's marketplace or command, then manual install.
5. **Usage**: how to trigger it, commands or settings it adds, an example.
6. Configuration, permissions it needs and why, known limits.
7. **Contributing**, **License**.

## Internal or private repository

Reader: a teammate, often new, often on call.

1. **Title and description**: what the system owns and where it sits among other systems.
2. **Ownership**: team, channel, on-call rotation or escalation path.
3. **Run locally**: prerequisites, access needed, setup, start, test.
4. **Deploy and operate**: how releases happen, environments, dashboards, runbooks, how to
   roll back.
5. Architecture diagram; dependencies upstream and downstream.
6. Common tasks and known gotchas.

Leave out: public badges, a License section unless a license file exists, contribution text
written for outsiders, marketing. Run the linter with `--ignore license`.

## Documentation, list, or course repository

1. **Title and description**: what is collected and for whom.
2. **Contents**: the table of contents is the product here; put it first.
3. How entries are chosen, how to use the material.
4. **Contributing**: criteria and format for additions.
5. **License**, usually a content license rather than a software license.

Install and Usage sections do not apply.

## Profile README

The README in a repository named after the account is shown on the profile page.

1. One or two sentences: what you work on now.
2. Three to five projects with links and a line each; pinned repositories cover the rest.
3. How to reach you.

Leave out: third-party stats cards and long badge walls. They load slowly, break when the
service is down, and say less than one linked project. Add them only on explicit request.
