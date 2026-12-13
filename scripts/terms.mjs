// Generates hashed term list. Run privately: node scripts/terms.mjs "term one" "term two"
// Only the hashes are committed, so the list of private topics is not readable here.
import { createHash } from 'node:crypto';

export const hash = (text) => createHash('sha256').update(`soulsoothe-boundary:${text.toLowerCase()}`).digest('hex').slice(0, 16);

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(process.argv.slice(2).map(hash)));
}
