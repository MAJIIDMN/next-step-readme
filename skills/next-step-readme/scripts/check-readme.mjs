#!/usr/bin/env node
// Lints a README against rules that can be checked mechanically: structure, links, media,
// accessibility, and wording. Judgment calls (is the pitch clear? are the commands right?)
// stay with the author.
//
// Usage: node scripts/check-readme.mjs [README.md] [--strict] [--json] [--ignore rule-a,rule-b]
// Exit 0: no errors (and no warnings with --strict). Exit 1: problems found. Exit 2: bad usage.
// Uses only the Node.js standard library so it runs without an install step.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// ---------------------------------------------------------------- limits
// GitHub truncates a README beyond 500 KiB (docs.github.com, "About READMEs").
const MAX_BYTES = 500 * 1024;
// Standard Readme requires a table of contents from 100 lines up.
const TOC_FROM_LINES = 100;
// No source gives a hard number. 500 lines is roughly a dozen screens; past that, reference
// detail is easier to find in docs/ than by scrolling.
const LONG_README_LINES = 500;
// Trockman et al. (ICSE 2018, 294,941 npm packages) found downloads fall off past 5 badges.
const MAX_BADGES = 5;
// Static badges assess nothing; the same study found they are weak signals. Two leaves room
// for a license badge and one more.
const MAX_STATIC_BADGES = 2;
// GitHub's own guidance: one or two alerts per document, never back to back.
const MAX_ALERTS = 2;
// A hero GIF larger than this delays first paint on slow connections; most demo GIFs fit
// when cropped to the terminal or window and kept under 15 seconds.
const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
// A reader should reach something runnable within about two screens.
const FIRST_CODE_BY_LINE = 80;

// Words that claim quality instead of showing it. Readers discount them, and they are the
// most recognizable trait of generated READMEs.
const HYPE = [
  'blazing(ly)? fast', 'lightning[- ]fast', 'powerful', 'robust', 'seamless(ly)?', 'cutting[- ]edge',
  'state[- ]of[- ]the[- ]art', 'revolutionary', 'game[- ]chang(ing|er)', 'next[- ]generation', 'world[- ]class',
  'supercharge', 'effortless(ly)?', 'unleash', 'elevate', 'best[- ]in[- ]class', 'simple yet powerful',
  'feature[- ]rich', 'comprehensive solution', 'enterprise[- ]grade',
];
const VAGUE_LINK_TEXT = /^(click here|here|this|link|this link|read more|more|see here)$/i;
const VAGUE_ALT = /^(image|img|screenshot|screen ?shot|logo|banner|demo|gif|picture|photo|diagram|untitled)$/i;
const BADGE_HOST = /shields\.io|badgen\.net|badge\.fury\.io|\/badge\.svg|\/badges?\/|codecov\.io\/.+\.svg|coveralls\.io\/repos/i;
const STATIC_BADGE = /img\.shields\.io\/(badge|static)\//i;
const SHELL_LANGS = new Set(['bash', 'sh', 'shell', 'zsh', 'fish']);

// ---------------------------------------------------------------- arguments
const args = process.argv.slice(2);
const flags = { strict: false, json: false, ignore: new Set() };
let file = null;
for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--strict') flags.strict = true;
  else if (arg === '--json') flags.json = true;
  else if (arg === '--ignore') (args[++i] ?? '').split(',').forEach((rule) => flags.ignore.add(rule.trim()));
  else if (arg === '-h' || arg === '--help') usage(0);
  else if (arg.startsWith('-')) usage(2, `Unknown option ${arg}.`);
  else file = arg;
}
function usage(code, message) {
  if (message) console.error(message);
  console.error('Usage: node scripts/check-readme.mjs [README.md] [--strict] [--json] [--ignore rule-a,rule-b]');
  process.exit(code);
}
file = resolve(file ?? 'README.md');
if (!existsSync(file) || !statSync(file).isFile()) {
  usage(2, `File not found: ${file}. Pass the path to the README to check.`);
}

// ---------------------------------------------------------------- reading
const text = readFileSync(file, 'utf8');
const baseDir = dirname(file);
let repoRoot = baseDir;
for (let dir = baseDir; ; dir = dirname(dir)) {
  if (existsSync(join(dir, '.git'))) {
    repoRoot = dir;
    break;
  }
  if (dir === dirname(dir)) break;
}

const findings = [];
const report = (severity, rule, line, message) => {
  if (!flags.ignore.has(rule)) findings.push({ severity, rule, line, message });
};

// Blank out HTML comments but keep line numbers.
const source = text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
const rawLines = source.split(/\r?\n/);

// Classify lines: inside a fenced code block or not.
const lines = [];
let fence = null;
for (let i = 0; i < rawLines.length; i += 1) {
  const raw = rawLines[i];
  const mark = /^\s*(`{3,}|~{3,})\s*([^`]*)$/.exec(raw);
  if (!fence && mark) {
    fence = { char: mark[1][0], size: mark[1].length, lang: mark[2].trim().split(/[\s{]/)[0].toLowerCase(), line: i + 1 };
    lines.push({ raw, code: true, open: fence });
  } else if (fence && mark && mark[1][0] === fence.char && mark[1].length >= fence.size && !mark[2].trim()) {
    lines.push({ raw, code: true, close: true });
    fence = null;
  } else {
    lines.push({ raw, code: !!fence, lang: fence?.lang ?? null });
  }
}
if (fence) report('error', 'unclosed-code-block', fence.line, 'This code block is never closed; everything after it renders as code.');

// Prose: lines outside code blocks, with inline code removed.
const prose = lines.map((line) => (line.code ? '' : line.raw.replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length))));

// ---------------------------------------------------------------- headings
const headings = [];
prose.forEach((line, index) => {
  const atx = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
  if (atx) return headings.push({ level: atx[1].length, text: atx[2], line: index + 1 });
  const html = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/i.exec(line);
  if (html) return headings.push({ level: Number(html[1]), text: html[2].replace(/<[^>]+>/g, '').trim(), line: index + 1 });
  const previous = index > 0 ? prose[index - 1].trim() : '';
  if (/^(=+|-+)\s*$/.test(line) && line.trim().length >= 2 && previous && !/^([|>#-]|\d+\.)/.test(previous)) {
    headings.push({ level: line.trim()[0] === '=' ? 1 : 2, text: previous, line: index });
  }
});

// GitHub's anchor rule: lower-case, drop everything except letters, digits, spaces, hyphens,
// and underscores, then turn spaces into hyphens. Repeats get -1, -2, ...
function slugify(heading) {
  return heading
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[*`]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}
const anchors = new Set(['top']);
const seen = new Map();
for (const heading of headings) {
  const base = slugify(heading.text);
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  heading.slug = count ? `${base}-${count}` : base;
  anchors.add(heading.slug);
}
for (const [, value] of source.matchAll(/<[a-z][^>]*\s(?:name|id)\s*=\s*["']([^"']+)["']/gi)) anchors.add(value.toLowerCase());

const h1 = headings.filter((heading) => heading.level === 1);
if (h1.length === 0) report('error', 'title', 1, 'No level-1 heading. Start with `# Project name`.');
if (h1.length > 1) report('error', 'title', h1[1].line, `${h1.length} level-1 headings. Keep one title and demote the rest to ##.`);
headings.forEach((heading, index) => {
  const previous = headings[index - 1];
  if (previous && heading.level > previous.level + 1) {
    report('warning', 'heading-order', heading.line, `Heading jumps from level ${previous.level} to ${heading.level}. Screen readers and the outline rely on levels in sequence.`);
  }
  const next = headings[index + 1];
  const end = next ? next.line - 1 : lines.length;
  const body = lines.slice(heading.line, end).some((line) => line.raw.trim() !== '');
  if (!body && (!next || next.level <= heading.level)) {
    report('error', 'empty-section', heading.line, `Section "${heading.text}" has no content. Fill it or delete the heading.`);
  }
});
const emojiHeadings = headings.filter((heading) => /^\p{Extended_Pictographic}/u.test(heading.text));
// Three or more means emoji are a convention in this file, not a one-off.
if (emojiHeadings.length >= 3) {
  report('note', 'emoji-headings', emojiHeadings[0].line, `${emojiHeadings.length} headings start with an emoji. Their anchors get a leading hyphen (#-usage) and screen readers read each emoji name aloud; keep them only if the project's voice calls for it.`);
}

// ---------------------------------------------------------------- links and images
const links = [];
function collect(textLine, lineNumber) {
  const inline = /(!?)\[((?:[^[\]]|\[[^[\]]*\])*)\]\(\s*<?([^)\s>]*)>?(?:\s+["'][^)]*)?\s*\)/g;
  for (const match of textLine.matchAll(inline)) {
    links.push({ image: match[1] === '!', text: match[2], target: match[3], line: lineNumber });
    if (match[2].includes('](')) collect(match[2], lineNumber);
  }
  for (const [tag] of textLine.matchAll(/<img\b[^>]*>/gi)) {
    const src = /\ssrc\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? '';
    const alt = /\salt\s*=\s*["']([^"']*)["']/i.exec(tag);
    links.push({ image: true, text: alt ? alt[1] : null, target: src, line: lineNumber, html: true });
  }
  for (const [, href] of textLine.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']*)["']/gi)) {
    links.push({ image: false, text: null, target: href, line: lineNumber, html: true });
  }
  for (const [, srcset] of textLine.matchAll(/<source\b[^>]*\ssrcset\s*=\s*["']([^"']*)["']/gi)) {
    links.push({ image: true, text: 'source', target: srcset.split(/\s+/)[0], line: lineNumber, html: true, source: true });
  }
  const definition = /^ {0,3}\[[^\]]+\]:\s*<?(\S+?)>?(\s|$)/.exec(textLine);
  if (definition) links.push({ image: false, text: null, target: definition[1], line: lineNumber });
}
prose.forEach((line, index) => collect(line, index + 1));

const isExternal = (target) => /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target);
let relativeImages = 0;
for (const link of links) {
  const { target, line } = link;
  if (link.image && !link.source) {
    if (link.text === null || link.text.trim() === '') {
      report('error', 'image-alt', line, `Image ${target || '(no src)'} has no alt text. Say what it shows, for people and tools that cannot see it.`);
    } else if (VAGUE_ALT.test(link.text.trim())) {
      report('warning', 'image-alt', line, `Alt text "${link.text.trim()}" names the kind of image, not what it shows. Describe the content.`);
    }
  }
  if (!link.image && link.text !== null && VAGUE_LINK_TEXT.test(link.text.trim())) {
    report('warning', 'link-text', line, `Link text "${link.text.trim()}" says nothing out of context. Name the destination.`);
  }
  if (!target) {
    report('error', 'broken-link', line, 'Link or image has an empty target.');
    continue;
  }
  if (target.startsWith('#')) {
    let anchor = target.slice(1).toLowerCase();
    try {
      anchor = decodeURIComponent(anchor);
    } catch {
      // keep the raw fragment
    }
    if (anchor && !anchors.has(anchor)) {
      report('error', 'broken-anchor', line, `Link ${target} matches no heading. Existing anchors include: ${[...anchors].filter((a) => a !== 'top').slice(0, 6).map((a) => `#${a}`).join(', ')}.`);
    }
    continue;
  }
  if (isExternal(target)) continue;
  let path = target.replace(/[#?].*$/, '');
  try {
    path = decodeURI(path);
  } catch {
    // keep the raw path
  }
  if (!path) continue;
  const full = path.startsWith('/') ? join(repoRoot, path) : resolve(baseDir, path);
  if (!existsSync(full)) {
    report('error', 'broken-link', line, `${link.image ? 'Image' : 'Link'} ${target} points to a file that does not exist.`);
    continue;
  }
  if (link.image) {
    relativeImages += 1;
    const size = statSync(full).size;
    if (size > MAX_MEDIA_BYTES) {
      report('warning', 'media-size', line, `${target} is ${(size / 1024 / 1024).toFixed(1)} MB. Crop, shorten, or compress it below ${MAX_MEDIA_BYTES / 1024 / 1024} MB.`);
    }
  }
}

const badges = links.filter((link) => link.image && BADGE_HOST.test(link.target));
if (badges.length > MAX_BADGES) {
  report('warning', 'badges', badges[0].line, `${badges.length} badges. Keep at most ${MAX_BADGES}, choosing ones that report something measured (build, coverage, version).`);
}
const staticBadges = badges.filter((link) => STATIC_BADGE.test(link.target));
if (staticBadges.length > MAX_STATIC_BADGES) {
  report('warning', 'badges', staticBadges[0].line, `${staticBadges.length} static badges. They assess nothing; say it in text or drop them.`);
}

// ---------------------------------------------------------------- code blocks
let firstCode = null;
lines.forEach((line, index) => {
  if (line.open) {
    firstCode ??= index + 1;
    if (!line.open.lang) {
      report('warning', 'code-language', index + 1, 'Code block has no language. Add one (bash, json, text, ...) for highlighting.');
    }
  } else if (line.code && !line.close) {
    if (SHELL_LANGS.has(line.lang) && /^\s*\$ /.test(line.raw)) {
      report('warning', 'shell-prompt', index + 1, 'Command starts with "$ ". The copy button copies it too, and the paste fails. Remove the prompt.');
    }
    // Only in runnable blocks: a `text` block may legitimately quote such a string as output.
    const runnable = SHELL_LANGS.has(line.lang) || !line.lang;
    const stub = runnable ? /\b(your[-_]?username|your[-_]org|your[-_]repo)\b/i.exec(line.raw) : null;
    if (stub) report('error', 'placeholder', index + 1, `Placeholder "${stub[0]}" inside a command. Use the real owner and repository so the command runs as pasted.`);
  }
});

// ---------------------------------------------------------------- content
const fullProse = prose.join('\n');
const headingText = headings.map((heading) => heading.text.toLowerCase()).join('\n');

if (Buffer.byteLength(text) > MAX_BYTES) {
  report('error', 'size', 1, `README is ${(Buffer.byteLength(text) / 1024).toFixed(0)} KiB. GitHub truncates past ${MAX_BYTES / 1024} KiB; move detail into docs/.`);
}
if (h1.length > 0) {
  const firstSection = headings.find((heading) => heading.line > h1[0].line);
  const intro = prose
    .slice(h1[0].line, firstSection ? firstSection.line - 1 : prose.length)
    .join(' ')
    .replace(/!?\[[^\]]*\]\([^)]*\)/g, (m) => (m.startsWith('!') ? '' : m.replace(/^\[([^\]]*)\].*$/, '$1')))
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L} ]/gu, ' ');
  // Shorter than this cannot say what the project does and for whom.
  if (intro.replace(/\s+/g, ' ').trim().length < 30) {
    report('warning', 'description', h1[0].line, 'No sentence under the title says what the project does. Add one before the first section.');
  }
}
if (!/install|getting started|get started|quick ?start|set ?up|usage|how to use|running|run |try it|deploy|develop/.test(headingText)) {
  report('warning', 'start-section', 1, 'No section tells the reader how to start (Install, Quick start, Usage, ...).');
}
if (firstCode === null) {
  report('note', 'first-code', 1, 'No code block at all. If the project can be installed or run, show the command.');
} else if (firstCode > FIRST_CODE_BY_LINE) {
  report('note', 'first-code', firstCode, `The first code block is on line ${firstCode}. Move a quick start above line ${FIRST_CODE_BY_LINE}.`);
}
if (!/licen[sc]e/i.test(fullProse)) {
  const hasLicenseFile = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'COPYING'].some((name) => existsSync(join(repoRoot, name)));
  report(hasLicenseFile ? 'warning' : 'note', 'license', 1, hasLicenseFile
    ? 'A license file exists but the README never mentions it. End with a License section naming it.'
    : 'No license mentioned. Without one, nobody may legally reuse the code; ignore this for private repos.');
}
if (!/contribut|support|help|community|feedback|questions|contact|maintain/.test(headingText)) {
  report('note', 'help-section', 1, 'No section says where to ask questions or how to contribute.');
}
if (lines.length > TOC_FROM_LINES) {
  const hasToc = /^#{1,6}\s*(table of )?contents\b/im.test(fullProse) || links.filter((link) => link.target.startsWith('#') && link.line < 60).length >= 3;
  if (!hasToc) {
    report('note', 'toc', 1, `${lines.length} lines and no table of contents or navigation row near the top.`);
  }
}
if (lines.length > LONG_README_LINES) {
  report('note', 'length', 1, `${lines.length} lines. Move reference material (full API, every option) into docs/ and link to it.`);
}

const placeholder = /\b(TODO|FIXME|TBD)(:|\s*$|\s*[)\]|])|lorem ipsum|\b(your[-_]?username|your[-_]org|your[-_]repo|your[-_]project|project[-_]name|username\/repo(sitory)?|user\/repo|owner\/repo)\b|\[(Insert|Add|Describe|Your|Project)\b[^\]]*\](?!\()/i;
prose.forEach((line, index) => {
  const match = placeholder.exec(line);
  if (match) report('error', 'placeholder', index + 1, `Placeholder text "${match[0].trim()}". Replace it with the real value or remove the line.`);
  if (/\bcoming soon\b/i.test(line)) {
    report('warning', 'placeholder', index + 1, '"Coming soon" documents nothing. Remove it, or link to the issue that tracks the work.');
  }
  const stripped = /<(script|style|iframe)\b|\sstyle\s*=\s*["']/i.exec(line);
  if (stripped) {
    report('warning', 'stripped-html', index + 1, `GitHub removes ${stripped[1] ? `<${stripped[1]}>` : 'style attributes'} when rendering. Use Markdown or the align/width/height attributes.`);
  }
  if (/^\s+>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(line)) {
    report('warning', 'alerts', index + 1, 'Alerts do not render inside lists or other blocks. Move this one to the top level.');
  }
});

const hypePattern = new RegExp(`\\b(${HYPE.join('|')})\\b`, 'gi');
const hype = new Map();
prose.forEach((line, index) => {
  for (const [word] of line.matchAll(hypePattern)) if (!hype.has(word.toLowerCase())) hype.set(word.toLowerCase(), index + 1);
});
if (hype.size > 0) {
  report('warning', 'hype', [...hype.values()][0], `Unsupported praise: ${[...hype.keys()].join(', ')}. Replace each with a fact a reader can check (a number, a comparison, an example) or delete it.`);
}

const alertLines = prose.map((line, index) => (/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i.test(line) ? index : -1)).filter((index) => index >= 0);
if (alertLines.length > MAX_ALERTS) {
  report('warning', 'alerts', alertLines[0] + 1, `${alertLines.length} alerts. GitHub recommends one or two per document; turn the rest into plain sentences.`);
}
for (const start of alertLines) {
  let index = start + 1;
  while (index < prose.length && prose[index].startsWith('>')) index += 1;
  while (index < prose.length && prose[index].trim() === '') index += 1;
  if (alertLines.includes(index)) report('warning', 'alerts', index + 1, 'Two alerts in a row. Merge them or separate them with content.');
}

if (relativeImages > 0) {
  const pkgFile = join(baseDir, 'package.json');
  let npm = false;
  try {
    npm = existsSync(pkgFile) && JSON.parse(readFileSync(pkgFile, 'utf8')).private !== true;
  } catch {
    // an unreadable package.json is not this script's concern
  }
  const pypi = existsSync(join(baseDir, 'pyproject.toml')) || existsSync(join(baseDir, 'setup.py'));
  if (npm || pypi) {
    report('note', 'registry-images', 1, `${relativeImages} image(s) use relative paths. ${pypi ? 'PyPI does not resolve them' : 'npm resolves them only when package.json has a repository field'}; use absolute URLs if the package page must show them.`);
  }
}

// ---------------------------------------------------------------- output
findings.sort((a, b) => a.line - b.line);
const count = (severity) => findings.filter((finding) => finding.severity === severity).length;
const errors = count('error');
const warnings = count('warning');
const failed = errors > 0 || (flags.strict && warnings > 0);

if (flags.json) {
  console.log(JSON.stringify({ file, errors, warnings, notes: count('note'), passed: !failed, findings }, null, 2));
} else {
  for (const finding of findings) {
    console.log(`${finding.severity.padEnd(7)} line ${String(finding.line).padEnd(4)} ${finding.rule.padEnd(18)} ${finding.message}`);
  }
  if (findings.length > 0) console.log('');
  if (errors === 0 && warnings === 0) console.log(count('note') ? `OK (${count('note')} note(s) to consider)` : 'OK');
  else console.log(`${failed ? 'FAILED' : 'PASSED with warnings'}: ${errors} error(s), ${warnings} warning(s), ${count('note')} note(s)`);
}
process.exit(failed ? 1 : 0);
