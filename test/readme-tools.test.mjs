import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const scripts = join(repoRoot, 'skills/next-step-readme/scripts');

function project(files) {
  const dir = mkdtempSync(join(tmpdir(), 'readme-test-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

function lint(readme, files = {}, args = []) {
  const dir = project({ 'README.md': readme, ...files });
  const run = spawnSync(process.execPath, [join(scripts, 'check-readme.mjs'), join(dir, 'README.md'), '--json', ...args], { encoding: 'utf8' });
  const report = JSON.parse(run.stdout);
  return { status: run.status, report, rules: report.findings.map((finding) => `${finding.severity}:${finding.rule}`) };
}

const GOOD = `# Acme

Acme converts CSV files to JSON from the command line.

## Install

\`\`\`bash
npm install acme
\`\`\`

## Usage

Run it on a file. Full options are in [the guide](docs/guide.md#options).

## Contributing

Open an issue first. See [Install](#install) to set up.

## License

[MIT](LICENSE)
`;

test('a sound README passes with no findings', () => {
  const { status, report } = lint(GOOD, { 'docs/guide.md': '# Guide\n', LICENSE: 'MIT License\n' });
  assert.equal(status, 0);
  assert.deepEqual(report.findings, []);
});

test('title, empty sections, and heading order are checked', () => {
  const { status, rules } = lint('Some text.\n\n## Install\n\n#### Deep\n\ntext\n\n## Empty\n\n## License\n\nMIT\n');
  assert.equal(status, 1);
  assert.ok(rules.includes('error:title'));
  assert.ok(rules.includes('error:empty-section'));
  assert.ok(rules.includes('warning:heading-order'));
});

test('broken links, broken anchors, and missing alt text are errors', () => {
  const { rules } = lint(GOOD.replace('Run it on a file.', 'Run it. See [setup](#nope), [api](docs/api.md), ![](shot.png).'), { 'docs/guide.md': '', LICENSE: '' });
  assert.ok(rules.includes('error:broken-anchor'));
  assert.equal(rules.filter((rule) => rule === 'error:broken-link').length, 2);
  assert.ok(rules.includes('error:image-alt'));
});

test('anchors follow the GitHub rules for emoji, punctuation, and repeats', () => {
  const readme = `# T\n\nA tool that does a thing for people who need it.\n\n## 🚀 Usage\n\nx\n\n## What's new?\n\nx\n\n## Usage\n\nx\n\n## License\n\n[a](#-usage) [b](#whats-new) [c](#usage) [d](#top)\n`;
  const { rules } = lint(readme);
  assert.ok(!rules.includes('error:broken-anchor'), rules.join(', '));
});

test('placeholders, shell prompts, and unlabeled code blocks are reported', () => {
  const readme = GOOD.replace('npm install acme', '$ npm install your-username/acme').replace('Run it on a file.', 'TODO: describe.\n\n```\nacme in.csv\n```\n');
  const { rules } = lint(readme, { 'docs/guide.md': '', LICENSE: '' });
  assert.equal(rules.filter((rule) => rule === 'error:placeholder').length, 2);
  assert.ok(rules.includes('warning:shell-prompt'));
  assert.ok(rules.includes('warning:code-language'));
});

test('too many badges, unsupported praise, and stacked alerts warn', () => {
  const badges = Array.from({ length: 6 }, (_, i) => `![b${i}](https://img.shields.io/npm/v/p${i})`).join(' ');
  const readme = GOOD.replace('Acme converts', `${badges}\n\nA powerful, seamless tool. Acme converts`).replace('## Usage', '> [!NOTE]\n> a\n\n> [!TIP]\n> b\n\n## Usage');
  const { status, rules } = lint(readme, { 'docs/guide.md': '', LICENSE: '' });
  assert.equal(status, 0);
  assert.ok(rules.includes('warning:badges'));
  assert.ok(rules.includes('warning:hype'));
  assert.ok(rules.includes('warning:alerts'));
});

test('--strict fails on warnings and --ignore silences a rule', () => {
  const readme = GOOD.replace('Run it on a file.', 'A robust tool. Run it on a file.');
  const files = { 'docs/guide.md': '', LICENSE: '' };
  assert.equal(lint(readme, files).status, 0);
  assert.equal(lint(readme, files, ['--strict']).status, 1);
  assert.equal(lint(readme, files, ['--strict', '--ignore', 'hype']).status, 0);
});

test('text inside code blocks and HTML comments is not linted as prose', () => {
  const readme = GOOD.replace('Run it on a file.', 'Run it.\n\n```text\nTODO: [x](missing.md) powerful\n```\n\n<!-- TODO: [y](gone.md) -->\n');
  const { report } = lint(readme, { 'docs/guide.md': '', LICENSE: '' });
  assert.deepEqual(report.findings, []);
});

test('a missing file is a usage error with exit code 2', () => {
  const run = spawnSync(process.execPath, [join(scripts, 'check-readme.mjs'), 'no-such-file.md'], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /File not found/);
});

test('scan-project reports facts and what is missing', () => {
  const dir = project({
    'package.json': JSON.stringify({ name: 'acme', description: 'Converts CSV to JSON.', bin: { acme: 'cli.js' }, scripts: { test: 'node --test' }, engines: { node: '>=20' } }),
    'package-lock.json': '{}',
    LICENSE: 'MIT License\n\nCopyright (c) Someone\n',
    '.github/workflows/ci.yml': 'name: CI\n',
    '.env.example': 'API_KEY=\nexport PORT=3000\n',
    'docs/images/demo.gif': 'x',
    '.git/config': '[remote "origin"]\n\turl = git@github.com:someone/acme.git\n',
    '.git/HEAD': 'ref: refs/heads/main\n',
  });
  const run = spawnSync(process.execPath, [join(scripts, 'scan-project.mjs'), dir], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const facts = JSON.parse(run.stdout);
  assert.equal(facts.name, 'acme');
  assert.equal(facts.license.detected, 'MIT');
  assert.equal(facts.commands.packageManager, 'npm');
  assert.deepEqual(facts.commands.bin, { acme: 'cli.js' });
  assert.equal(facts.git.webUrl, 'https://github.com/someone/acme');
  assert.deepEqual(facts.envExample.variables, ['API_KEY', 'PORT']);
  assert.deepEqual(facts.ci.githubWorkflows, ['.github/workflows/ci.yml']);
  assert.ok(facts.projectTypeSignals.some((signal) => signal.type === 'cli'));
  assert.ok(facts.media.some((item) => item.path === 'docs/images/demo.gif'));
  assert.equal(facts.readme.path, null);
  assert.deepEqual(facts.missing, []);
});

test('scan-project reads pyproject.toml and lists missing facts', () => {
  const dir = project({ 'pyproject.toml': '[project]\nname = "nik-validator"\nversion = "0.2.0"\nrequires-python = ">=3.10"\n\n[project.scripts]\nnik = "nik.cli:main"\n' });
  const facts = JSON.parse(spawnSync(process.execPath, [join(scripts, 'scan-project.mjs'), dir], { encoding: 'utf8' }).stdout);
  assert.equal(facts.name, 'nik-validator');
  assert.equal(facts.runtime.python, '>=3.10');
  assert.deepEqual(facts.commands.pythonScripts, { nik: 'nik.cli:main' });
  assert.ok(facts.missing.some((item) => item.startsWith('license')));
  assert.ok(facts.missing.some((item) => item.startsWith('one-sentence description')));
});
