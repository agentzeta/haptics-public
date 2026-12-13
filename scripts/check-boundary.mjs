#!/usr/bin/env node
// Fails if any committed text file mentions a topic that belongs only in the private repository.
// Terms are stored as salted hashes so this public file does not list them.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { hash } from './terms.mjs';

const blocked = new Set(JSON.parse(readFileSync(new URL('./boundary-hashes.json', import.meta.url), 'utf8')));
const skip = /\.(png|jpg|jpeg|gif|ico|woff2?|ttf)$|^scripts\/boundary-hashes\.json$|^landing\/fonts\/OFL-[a-z]+\.txt$/;

let files;
try {
  files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' }).split('\n').filter(Boolean);
} catch {
  console.error('Run inside the git repository.');
  process.exit(2);
}

const problems = [];
for (const file of files) {
  if (skip.test(file)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const words = line.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    for (let w = 0; w < words.length; w += 1) {
      const one = words[w];
      const two = w + 1 < words.length ? `${one} ${words[w + 1]}` : null;
      if (blocked.has(hash(one)) || (two && blocked.has(hash(two)))) {
        problems.push(`${file}:${i + 1}: private topic word "${two && blocked.has(hash(two)) ? two : one}"`);
      }
    }
  });
}

if (problems.length) {
  console.error(`Public boundary check failed (${problems.length}):\n${problems.join('\n')}`);
  process.exit(1);
}
console.log(`Public boundary check passed (${files.length} files).`);
