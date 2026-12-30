// Rebuilds the trimmed Three.js each page ships: only the parts that page's own code names as T.Something.
// Run it after using a new T.Name, or the page will say it is not a constructor.
//
//   npm install --no-save three@0.187.0 esbuild@0.28.2
//   node tools/three.mjs                 every page
//   node tools/three.mjs splash attic    just these
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), ALL = ['motion', 'tempad', 'attic', 'music-box', 'splash'], want = process.argv.slice(2);
for (const site of want.length ? want : ALL) {
  const dir = join(ROOT, site, 'js'); if (!existsSync(join(dir, 'three.min.js'))) { console.log(`${site}: does not use Three.js`); continue; }
  const code = readdirSync(dir).filter(f => f.endsWith('.js') && !f.endsWith('.min.js')).map(f => readFileSync(join(dir, f), 'utf8')).join('\n');
  const names = [...new Set([...code.matchAll(/\bT\.([A-Z][A-Za-z0-9]+)/g)].map(m => m[1]))].sort();
  await build({ stdin: { contents: `export { ${names.join(', ')} } from 'three';`, resolveDir: ROOT }, bundle: true, minify: true, format: 'esm', legalComments: 'eof', outfile: join(dir, 'three.min.js') });
  console.log(`${site}: ${names.length} parts`);
}
