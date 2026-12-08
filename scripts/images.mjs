/** Génère les versions WebP (480/800/1200 px) des affiches de public/images/metiers/*.jpg. Relancer : node scripts/images.mjs */
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire('/home/claude/.npm-global/lib/node_modules/');
const sharp = require('sharp');
const dir = fileURLToPath(new URL('../public/images/metiers/', import.meta.url));
for (const f of readdirSync(dir).filter((n) => n.endsWith('.jpg'))) {
  for (const w of [480, 800, 1200]) await sharp(dir + f).resize({ width: w }).webp({ quality: 78 }).toFile(`${dir}${f.replace('.jpg', '')}-${w}.webp`);
}
console.log('Versions WebP générées.');
