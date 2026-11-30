#!/usr/bin/env node
// Collects verifiable facts about a project so a README can be written without guessing.
//
// Usage: node scripts/scan-project.mjs [project-dir]
// Prints JSON to stdout. Reads files only: it never runs project code and never uses the network.
// Uses only the Node.js standard library so it runs without an install step.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? '.');
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`"${root}" is not a directory. Pass the project root: node scripts/scan-project.mjs path/to/project`);
  process.exit(2);
}

const problems = [];
const has = (path) => existsSync(join(root, path));
const read = (path) => {
  try {
    return readFileSync(join(root, path), 'utf8');
  } catch {
    return null;
  }
};
const readJson = (path) => {
  const text = read(path);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    problems.push(`${path} is not valid JSON, so its fields are missing from this scan.`);
    return null;
  }
};
const entries = (path = '') => {
  try {
    return readdirSync(join(root, path), { withFileTypes: true });
  } catch {
    return [];
  }
};
const firstExisting = (paths) => paths.find(has) ?? null;

// Minimal TOML reader: string values of one table. Enough for names, versions, and script
// tables; a full parser would need a dependency, which skills should avoid.
function tomlTable(text, table) {
  if (!text) return {};
  const out = {};
  let inside = false;
  for (const line of text.split(/\r?\n/)) {
    const header = /^\s*\[\[?([^\]]+)\]\]?\s*(#.*)?$/.exec(line);
    if (header) {
      inside = header[1].trim() === table;
      continue;
    }
    if (!inside) continue;
    const pair = /^\s*([A-Za-z0-9_.-]+|"[^"]+")\s*=\s*(.+?)\s*$/.exec(line);
    if (!pair) continue;
    const value = /^["'](.*)["']$/.exec(pair[2].replace(/\s+#.*$/, ''));
    out[pair[1].replace(/"/g, '')] = value ? value[1] : pair[2];
  }
  return out;
}
const tomlHasTable = (text, table) => !!text && new RegExp(`^\\s*\\[\\[?${table.replace('.', '\\.')}\\]\\]?`, 'm').test(text);

// ---------------------------------------------------------------- manifests
const pkg = readJson('package.json');
const pyproject = read('pyproject.toml');
const cargo = read('Cargo.toml');
const goMod = read('go.mod');
const composer = readJson('composer.json');
const pubspec = read('pubspec.yaml');

const pyProject = tomlTable(pyproject, 'project');
const pyPoetry = tomlTable(pyproject, 'tool.poetry');
const cargoPackage = tomlTable(cargo, 'package');

const manifestFiles = [
  'package.json', 'pyproject.toml', 'setup.py', 'setup.cfg', 'requirements.txt', 'Pipfile', 'environment.yml',
  'Cargo.toml', 'go.mod', 'pom.xml', 'build.gradle', 'build.gradle.kts', 'Gemfile', 'composer.json', 'mix.exs',
  'pubspec.yaml', 'Package.swift', 'CMakeLists.txt', 'meson.build', 'deno.json', 'deno.jsonc', 'Makefile',
  'justfile', 'Justfile', 'Taskfile.yml', 'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml', 'compose.yml',
  'compose.yaml', 'Chart.yaml', 'Pulumi.yaml', 'serverless.yml', 'flake.nix',
].filter(has);
const rootFiles = entries().filter((entry) => entry.isFile()).map((entry) => entry.name);
for (const pattern of [/\.csproj$/, /\.sln$/, /\.gemspec$/, /\.tf$/, /\.ipynb$/]) {
  const match = rootFiles.find((name) => pattern.test(name));
  if (match) manifestFiles.push(match);
}

const goModule = goMod ? (/^module\s+(\S+)/m.exec(goMod)?.[1] ?? null) : null;
const name =
  pkg?.name ?? pyProject.name ?? pyPoetry.name ?? cargoPackage.name ?? composer?.name ??
  (goModule ? goModule.split('/').pop() : null) ?? (pubspec ? (/^name:\s*(\S+)/m.exec(pubspec)?.[1] ?? null) : null);
const description =
  pkg?.description ?? pyProject.description ?? pyPoetry.description ?? cargoPackage.description ??
  composer?.description ?? null;
const version = pkg?.version ?? pyProject.version ?? pyPoetry.version ?? cargoPackage.version ?? null;

// ---------------------------------------------------------------- license
function detectLicense() {
  const file = firstExisting([
    'LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'LICENCE.md', 'COPYING', 'COPYING.md', 'UNLICENSE',
  ]);
  const declared =
    (typeof pkg?.license === 'string' ? pkg.license : null) ?? cargoPackage.license ?? pyPoetry.license ??
    (typeof composer?.license === 'string' ? composer.license : null) ?? null;
  let spdx = null;
  if (file) {
    // The license name is in the first lines of every standard license text.
    const head = (read(file) ?? '').slice(0, 1200);
    const rules = [
      [/MIT License|Permission is hereby granted, free of charge/i, 'MIT'],
      [/Apache License[\s\S]*Version 2\.0/i, 'Apache-2.0'],
      [/GNU AFFERO GENERAL PUBLIC LICENSE/i, 'AGPL-3.0'],
      [/GNU LESSER GENERAL PUBLIC LICENSE/i, 'LGPL'],
      [/GNU GENERAL PUBLIC LICENSE[\s\S]*Version 3/i, 'GPL-3.0'],
      [/GNU GENERAL PUBLIC LICENSE[\s\S]*Version 2/i, 'GPL-2.0'],
      [/Mozilla Public License[\s\S]*2\.0/i, 'MPL-2.0'],
      [/BSD 3-Clause|Neither the name of/i, 'BSD-3-Clause'],
      [/BSD 2-Clause/i, 'BSD-2-Clause'],
      [/ISC License/i, 'ISC'],
      [/This is free and unencumbered software/i, 'Unlicense'],
      [/Creative Commons|CC0/i, 'Creative Commons (read the file for the exact variant)'],
    ];
    spdx = rules.find(([pattern]) => pattern.test(head))?.[1] ?? 'unrecognized (read the file)';
  }
  return { file, detected: spdx, declaredInManifest: declared };
}

// ---------------------------------------------------------------- git
function detectGit() {
  const config = read('.git/config');
  if (!config) return null;
  const url = /\[remote "origin"\][^[]*?url\s*=\s*(\S+)/.exec(config)?.[1] ?? null;
  const branch = /ref: refs\/heads\/(\S+)/.exec(read('.git/HEAD') ?? '')?.[1] ?? null;
  if (!url) return { remote: null, currentBranch: branch };
  const parsed = /^(?:git@|ssh:\/\/git@|https?:\/\/(?:[^@/]+@)?)([^:/]+)[:/](.+?)(?:\.git)?\/?$/.exec(url);
  if (!parsed) return { remote: url, currentBranch: branch };
  const [, host, path] = parsed;
  const [owner, ...rest] = path.split('/');
  return { host, owner, repo: rest.join('/'), webUrl: `https://${host}/${path}`, currentBranch: branch };
}

// ---------------------------------------------------------------- readme
function detectReadme() {
  // GitHub shows the first README it finds in this order: .github, root, docs.
  const candidates = [];
  for (const dir of ['.github', '', 'docs']) {
    for (const entry of entries(dir)) {
      if (entry.isFile() && /^readme(\.[a-z-]+)*(\.(md|markdown|rst|txt|adoc|org))?$/i.test(entry.name)) {
        candidates.push(dir ? `${dir}/${entry.name}` : entry.name);
      }
    }
  }
  const main = candidates.find((path) => /(^|\/)readme(\.(md|markdown|rst|txt|adoc|org))?$/i.test(path)) ?? null;
  if (!main) return { path: null, others: candidates };
  const text = read(main) ?? '';
  const headings = [];
  let fence = null;
  for (const line of text.split(/\r?\n/)) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark) {
      if (!fence) fence = mark[0];
      else if (mark[0] === fence) fence = null;
      continue;
    }
    if (!fence && /^#{1,3}\s+\S/.test(line)) headings.push(line.trim());
  }
  return {
    path: main,
    lines: text.split(/\r?\n/).length,
    bytes: Buffer.byteLength(text),
    headings,
    others: candidates.filter((path) => path !== main),
  };
}

// ---------------------------------------------------------------- media
function detectMedia() {
  const MEDIA = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.mp4', '.webm', '.tape', '.cast']);
  // Where projects conventionally keep README media. Scanning the whole tree would list
  // application assets that have nothing to do with documentation.
  const dirs = ['', '.github', 'docs', 'doc', 'assets', 'images', 'img', 'media', 'screenshots', 'demo', 'examples', 'public', 'static'];
  // Deep enough for docs/images/x.png, shallow enough to stay fast on large repos.
  const MAX_DEPTH = 2;
  // Enough to choose a hero image from without flooding the output.
  const MAX_RESULTS = 40;
  const found = [];
  const walk = (dir, depth) => {
    for (const entry of entries(dir)) {
      if (found.length >= MAX_RESULTS) return;
      const path = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (depth < MAX_DEPTH && dir !== '' && !entry.name.startsWith('.') && entry.name !== 'node_modules') walk(path, depth + 1);
      } else if (MEDIA.has(extname(entry.name).toLowerCase())) {
        found.push({ path, kilobytes: Math.round(statSync(join(root, path)).size / 1024) });
      }
    }
  };
  for (const dir of dirs) if (dir === '' || has(dir)) walk(dir, 0);
  return found;
}

// ---------------------------------------------------------------- commands
function detectCommands() {
  const lock = firstExisting(['pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb', 'package-lock.json', 'uv.lock', 'poetry.lock', 'Pipfile.lock', 'pdm.lock', 'Cargo.lock', 'go.sum', 'Gemfile.lock', 'composer.lock']);
  const managerByLock = {
    'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'bun.lock': 'bun', 'bun.lockb': 'bun', 'package-lock.json': 'npm',
    'uv.lock': 'uv', 'poetry.lock': 'poetry', 'Pipfile.lock': 'pipenv', 'pdm.lock': 'pdm', 'Cargo.lock': 'cargo',
    'go.sum': 'go', 'Gemfile.lock': 'bundler', 'composer.lock': 'composer',
  };
  const targets = (file, pattern) =>
    [...(read(file) ?? '').matchAll(pattern)].map((match) => match[1]).filter((target) => !target.startsWith('.'));
  const makefile = has('Makefile') ? [...new Set(targets('Makefile', /^([A-Za-z0-9_.-]+)\s*:(?!=)/gm))] : [];
  const justfile = firstExisting(['justfile', 'Justfile']);
  return {
    packageManager: pkg?.packageManager?.split('@')[0] ?? managerByLock[lock] ?? null,
    lockfile: lock,
    packageJsonScripts: pkg?.scripts ?? null,
    makeTargets: makefile,
    justRecipes: justfile ? [...new Set(targets(justfile, /^([A-Za-z0-9_-]+)[^:\n]*:(?!=)/gm))] : [],
    pythonScripts: tomlTable(pyproject, 'project.scripts'),
    bin: typeof pkg?.bin === 'string' ? { [pkg.name]: pkg.bin } : (pkg?.bin ?? null),
  };
}

// ---------------------------------------------------------------- project type
function detectTypes() {
  const signals = [];
  const add = (type, why) => signals.push({ type, why });
  const deps = { ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies };
  const dep = (names) => names.find((n) => n in deps);
  const pyText = `${pyproject ?? ''}\n${read('requirements.txt') ?? ''}`.toLowerCase();
  const py = (names) => names.find((n) => new RegExp(`(^|["'\\s])${n}([\\s"'=<>~\\[,]|$)`, 'm').test(pyText));

  if (pkg?.workspaces || has('pnpm-workspace.yaml') || has('turbo.json') || has('nx.json') || has('lerna.json') || has('go.work') || tomlHasTable(cargo, 'workspace')) {
    add('monorepo', 'workspace configuration found');
  }
  if (has('SKILL.md') || has('skills') && entries('skills').some((e) => e.isDirectory() && has(`skills/${e.name}/SKILL.md`))) {
    add('agent-skill', 'SKILL.md found');
  }
  if (pkg?.bin) add('cli', 'package.json has a bin field');
  if (Object.keys(tomlTable(pyproject, 'project.scripts')).length) add('cli', 'pyproject.toml declares [project.scripts]');
  if (has('src/main.rs') || tomlHasTable(cargo, 'bin')) add('cli', 'Rust binary target found');
  if (has('main.go') || has('cmd')) add('cli', 'Go main package or cmd/ directory found');

  const web = dep(['next', 'nuxt', '@sveltejs/kit', 'astro', '@remix-run/react', 'react-scripts', '@angular/core', 'vite', 'gatsby', 'solid-start']);
  if (web) add('web-app', `depends on ${web}`);
  const server = dep(['express', 'fastify', 'hono', '@nestjs/core', 'koa', '@hapi/hapi', 'elysia']);
  if (server) add('service', `depends on ${server}`);
  const pyServer = py(['fastapi', 'flask', 'django', 'starlette', 'litestar', 'aiohttp']);
  if (pyServer) add('service', `depends on ${pyServer}`);
  if (has('pubspec.yaml') || has('android') && has('ios') || dep(['expo', 'react-native'])) add('mobile-app', 'mobile project files found');
  if (pkg?.engines?.vscode || readJson('manifest.json')?.manifest_version) add('extension', 'editor or browser extension manifest found');

  const ml = py(['torch', 'tensorflow', 'scikit-learn', 'jax', 'transformers', 'pandas', 'xgboost', 'lightgbm']);
  if (ml || has('notebooks') || rootFiles.some((n) => n.endsWith('.ipynb'))) add('data-ml', ml ? `depends on ${ml}` : 'notebooks found');
  if (rootFiles.some((n) => n.endsWith('.tf')) || has('Chart.yaml') || has('Pulumi.yaml') || has('kustomization.yaml') || has('ansible.cfg') || has('playbooks')) {
    add('infrastructure', 'infrastructure-as-code files found');
  }
  const publishable = pkg && !pkg.private && (pkg.main || pkg.exports || pkg.module || pkg.types);
  if (publishable && !pkg.bin) add('library', 'package.json exposes main/exports and is not private');
  if (has('src/lib.rs')) add('library', 'Rust library target found');
  if (pyproject && !Object.keys(tomlTable(pyproject, 'project.scripts')).length && !pyServer && !ml) add('library', 'pyproject.toml without scripts or a server framework');
  if (goMod && !has('main.go') && !has('cmd')) add('library', 'Go module without a main package');
  if (!manifestFiles.length && rootFiles.some((n) => /\.(md|rst|adoc)$/i.test(n))) add('docs-or-list', 'no build manifest; documentation files only');
  return signals;
}

// ---------------------------------------------------------------- assemble
const community = {};
for (const [key, paths] of Object.entries({
  contributing: ['CONTRIBUTING.md', '.github/CONTRIBUTING.md', 'docs/CONTRIBUTING.md'],
  codeOfConduct: ['CODE_OF_CONDUCT.md', '.github/CODE_OF_CONDUCT.md'],
  security: ['SECURITY.md', '.github/SECURITY.md'],
  support: ['SUPPORT.md', '.github/SUPPORT.md'],
  changelog: ['CHANGELOG.md', 'CHANGES.md', 'HISTORY.md', 'NEWS.md'],
  citation: ['CITATION.cff'],
  funding: ['.github/FUNDING.yml'],
  agentGuide: ['AGENTS.md', 'CLAUDE.md'],
})) community[key] = firstExisting(paths);

const envFile = firstExisting(['.env.example', '.env.sample', '.env.template', '.env.dist']);
const license = detectLicense();
const git = detectGit();
const readme = detectReadme();
const types = detectTypes();

const facts = {
  root,
  name,
  description,
  version,
  private: pkg?.private === true,
  manifests: manifestFiles,
  projectTypeSignals: types,
  runtime: {
    node: pkg?.engines?.node ?? read('.nvmrc')?.trim() ?? null,
    python: pyProject['requires-python'] ?? read('.python-version')?.trim() ?? null,
    go: goMod ? (/^go\s+(\S+)/m.exec(goMod)?.[1] ?? null) : null,
    rust: cargoPackage['rust-version'] ?? null,
    toolVersionsFile: has('.tool-versions') ? '.tool-versions' : null,
  },
  commands: detectCommands(),
  publishableTo: {
    npm: !!pkg && !pkg.private && !!pkg.name,
    pypi: !!(pyProject.name || pyPoetry.name || has('setup.py')),
    cratesIo: !!cargoPackage.name && cargoPackage.publish !== 'false',
  },
  license,
  git,
  ci: {
    githubWorkflows: entries('.github/workflows').filter((e) => /\.ya?ml$/.test(e.name)).map((e) => `.github/workflows/${e.name}`),
    other: ['.gitlab-ci.yml', '.circleci/config.yml', 'azure-pipelines.yml', 'Jenkinsfile', '.travis.yml'].filter(has),
  },
  community,
  directories: ['docs', 'examples', 'example', 'tests', 'test', 'spec', 'benchmarks', 'notebooks', 'scripts', 'packages', 'apps', 'data']
    .filter((dir) => has(dir) && statSync(join(root, dir)).isDirectory()),
  containers: ['Dockerfile', 'docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml', '.devcontainer'].filter(has),
  envExample: envFile
    ? { file: envFile, variables: [...(read(envFile) ?? '').matchAll(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/gm)].map((m) => m[1]) }
    : null,
  homepage: pkg?.homepage ?? tomlTable(pyproject, 'project.urls').Homepage ?? cargoPackage.homepage ?? null,
  readme,
  media: detectMedia(),
};

// Facts a README needs that the repo does not provide. Ask the user or leave the section out;
// never fill these in from imagination.
const missing = [];
if (!name) missing.push('project name (no manifest declares one)');
if (!description) missing.push('one-sentence description (no manifest declares one)');
if (!license.file && !license.declaredInManifest) missing.push('license (no LICENSE file and none declared)');
if (!git?.webUrl) missing.push('repository URL (no git remote named origin)');
if (!types.length) missing.push('project type (no recognizable signals; ask what this project is)');
if (!facts.media.some((m) => /\.(png|jpe?g|gif|webp|mp4|webm)$/i.test(m.path))) missing.push('screenshot or demo media (none found)');
if (!facts.ci.githubWorkflows.length && !facts.ci.other.length) missing.push('CI configuration (do not add a build badge)');

console.log(JSON.stringify({ ...facts, missing, problems }, null, 2));
