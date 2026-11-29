/** Construit le site dans dist/ : styles, scripts, serveur Node et Worker Cloudflare. */
import { build, transform } from 'esbuild';
import { compile } from 'tailwindcss';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const require = createRequire(import.meta.url);
const buildId = Date.now().toString(36);

await rm('dist', { recursive: true, force: true });
await mkdir('dist/public/assets', { recursive: true });
await cp('public', 'dist/public', { recursive: true });

// --- Tailwind CSS : relève les classes utilisées dans src/ ---
const sources = (await readdir('src', { recursive: true })).filter((f) => /\.tsx?$/.test(f));
const candidates = new Set();
for (const file of sources) for (const token of (await readFile(join('src', file), 'utf8')).split(/[\s"'`]+/)) if (token) candidates.add(token);
const tailwind = await compile(await readFile('src/styles/main.css', 'utf8'), {
  base: process.cwd(),
  async loadStylesheet(id, base) {
    const path = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : join(base, id);
    return { path, base: dirname(path), content: await readFile(path, 'utf8') };
  },
});
const css = tailwind.build([...candidates]);
await writeFile('dist/public/assets/site.css', (await transform(css, { loader: 'css', minify: true })).code);

// --- Scripts du navigateur ---
const common = { bundle: true, minify: true, logLevel: 'warning', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"', __BUILD_ID__: JSON.stringify(buildId) }, legalComments: 'linked' };
await build({ ...common, entryPoints: { site: 'src/client/site.ts', admin: 'src/client/admin/main.tsx' }, outdir: 'dist/public/assets', format: 'esm', target: 'es2022' });

// --- Serveurs ---
const server = { ...common, format: 'esm', target: 'es2022' };
await build({ ...server, entryPoints: ['src/server/node.ts'], outfile: 'dist/server.mjs', platform: 'node' });
await build({ ...server, entryPoints: ['src/server/worker.ts'], outfile: 'dist/worker.js', platform: 'browser', conditions: ['workerd', 'worker', 'browser'] });

// En-têtes des fichiers statiques sur Cloudflare.
await writeFile('dist/public/_headers', `/*
  X-Content-Type-Options: nosniff
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
`);

console.log('Construction terminée : dist/');
