#!/usr/bin/env node
// Generates release title + body for GitHub Actions (`softprops/action-gh-release`).
// Usage: node scripts/release-notes.js [version]
// Writes:
//   dist/release-title.txt
//   dist/release-body.md
// If docs/releases/v<version>.md exists, uses its first line as the title and the rest as body.
// Otherwise extracts the matching section from CHANGELOG.md and appends Installing / Updating.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const pkg = require(path.join(ROOT, 'package.json'));
const ver = (process.argv[2] || pkg.version).replace(/^v/, '');
const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });

const customPath = path.join(ROOT, 'docs', 'releases', `v${ver}.md`);
let title = `📱 Aurora for iPhone ${ver}`;
let body = '';

if (fs.existsSync(customPath)) {
  const lines = fs.readFileSync(customPath, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const firstIdx = lines.findIndex((l) => l.trim().length > 0);
  if (firstIdx !== -1) {
    title = lines[firstIdx].replace(/^#\s*/, '').trim();
    body = lines.slice(firstIdx + 1).join('\n').trim() + '\n';
  }
} else {
  const cl = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');
  const re = new RegExp(`^##\\s+v?${ver.replace(/\./g, '\\.')}\\b.*\\n([\\s\\S]*?)(?=^##\\s+|$(?!\\n))`, 'm');
  const m = cl.match(re);
  body = [
    m ? m[1].trim() : `Aurora for iPhone ${ver}.`,
    '',
    '## 📲 Installing / Updating',
    `1. Download **Aurora-iOS-${ver}.ipa** below.`,
    '2. Install it with **Sideloadly** the same way as before. Your library and settings stay.',
    '',
  ].join('\n');
}

fs.writeFileSync(path.join(outDir, 'release-title.txt'), title, 'utf8');
fs.writeFileSync(path.join(outDir, 'release-body.md'), body, 'utf8');
console.log(`release-notes: ${title} (${body.length} chars)`);
