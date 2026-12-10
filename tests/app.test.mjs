/** Tests de bout en bout : serveur Node réel et Worker avec un KV simulé. Lancer : npm test */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = 4100 + (process.pid % 500);
const base = `http://localhost:${port}`;
const password = 'mot-de-passe-de-test';
const secrets = { ADMIN_PASSWORD: password, SESSION_SECRET: 'cle-de-test-'.repeat(4) };
let server;
let dataDir;
let cookie = '';

before(async () => {
  dataDir = await mkdtemp(join(tmpdir(), 'prp-'));
  server = spawn(process.execPath, [join(root, 'dist/server.mjs')], { cwd: dataDir, env: { ...process.env, ...secrets, PORT: String(port), DATA_DIR: dataDir, SITE_URL: '', TRUST_PROXY: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((resolve, reject) => {
    server.stdout.once('data', resolve);
    server.once('exit', () => reject(new Error('Le serveur ne démarre pas.')));
  });
});
after(async () => {
  server.kill();
  await rm(dataDir, { recursive: true, force: true });
});

const call = (path, { method = 'GET', body, headers = {}, auth = true, raw } = {}) =>
  fetch(base + path, {
    method,
    redirect: 'manual',
    headers: { ...(method !== 'GET' ? { origin: base } : {}), ...(auth && cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
const content = async () => (await call('/api/admin/content')).json();
const defaults = JSON.parse(await readFile(join(root, 'content/default.json'), 'utf8'));

test('toutes les pages publiques répondent et les liens officiels sont intacts', async () => {
  for (const path of ['/', '/metiers', '/galerie', '/actualites', '/equipe', '/faq', '/candidature', '/reglement', '/contact', '/confidentialite', '/admin', '/robots.txt', '/sitemap.xml', `/metiers/${defaults.jobs.items[0].id}`]) {
    assert.equal((await call(path)).status, 200, path);
  }
  const home = await (await call('/')).text();
  for (const url of Object.values(defaults.links)) assert.ok(home.includes(`href="${url.replaceAll('&', '&amp;')}"`), url);
  assert.equal((home.match(/<h1/g) ?? []).length, 1);
});

test('chaque ressource locale et chaque lien interne existe', async () => {
  const seen = new Set();
  for (const page of ['/', '/metiers', '/galerie', '/actualites', '/equipe', '/faq', '/candidature', '/reglement', '/contact', '/confidentialite', `/metiers/${defaults.jobs.items[0].id}`]) {
    const html = await (await call(page)).text();
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#]*)/g)) seen.add(url);
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, anchor] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(anchor), `${page} #${anchor}`);
  }
  const css = await (await call('/assets/site.css')).text();
  for (const [, url] of css.matchAll(/url\("?(\/[^")]+)/g)) seen.add(url);
  for (const url of seen) assert.equal((await call(url)).status, 200, url);
  for (const item of [...defaults.jobs.items, ...defaults.gallery.items]) assert.equal((await call(item.image)).status, 200, item.image);
});

test('erreurs 404, traversée de dossiers et en-têtes de sécurité', async () => {
  assert.equal((await call('/inconnue')).status, 404);
  assert.equal((await call('/actualites/modele-maj')).status, 404, 'un brouillon reste privé');
  for (const path of ['/..%2fserver.mjs', '/assets/..%2f..%2fserver.mjs', '/%E0%A4%A']) assert.notEqual((await call(path)).status, 200, path);
  assert.equal((await call('//exemple.test/')).headers.get('location')?.startsWith('//') ?? false, false);
  const home = await call('/');
  assert.match(home.headers.get('content-security-policy'), /script-src 'self'/);
});

test('administration : accès refusé sans session ou avec un cookie falsifié', async () => {
  for (const [path, method] of [['content', 'GET'], ['content', 'PUT'], ['applications', 'GET'], ['media', 'GET'], ['media', 'POST']]) {
    assert.equal((await call(`/api/admin/${path}`, { method })).status, 401, `${method} ${path}`);
  }
  const forged = `prp_session=${Date.now() + 100000}.${'a'.repeat(64)}`;
  assert.equal((await call('/api/admin/content', { headers: { cookie: forged }, auth: false })).status, 401);
  assert.equal((await call('/api/admin/login', { method: 'POST', body: { password: 'faux' }, headers: { 'x-forwarded-for': '10.0.0.1' } })).status, 401);
  assert.equal((await call('/api/admin/login', { method: 'POST', body: { password }, headers: { origin: 'https://pirate.example' } })).status, 403);
});

test('administration : limite de tentatives de connexion', async () => {
  const attempt = () => call('/api/admin/login', { method: 'POST', body: { password: 'faux' }, headers: { 'x-forwarded-for': '10.0.0.2' } });
  const statuses = await Promise.all(Array.from({ length: 12 }, attempt));
  assert.equal(statuses.filter((r) => r.status === 401).length, 5);
  assert.equal(statuses.filter((r) => r.status === 429).length, 7);
});

test('administration : connexion puis publication d’une actualité', async () => {
  const login = await call('/api/admin/login', { method: 'POST', body: { password } });
  assert.equal(login.status, 200);
  const set = login.headers.get('set-cookie');
  assert.match(set, /HttpOnly; SameSite=Strict/);
  cookie = set.split(';')[0];

  const draft = await content();
  draft.news.items[0] = { ...draft.news.items[0], title: 'Annonce <script>alert(1)</script>', summary: 'Résumé', published: true };
  const saved = await call('/api/admin/content', { method: 'PUT', body: draft });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).revision, 1);
  const html = await (await call('/actualites/modele-maj')).text();
  assert.ok(html.includes('Annonce &lt;script&gt;') && !html.includes('<script>alert'));
  assert.equal((await call('/api/admin/content', { method: 'PUT', body: draft })).status, 409, 'révision périmée');
});

test('administration : validation des contenus', async () => {
  for (const change of [(c) => (c.links.discord = 'javascript:alert(1)'), (c) => (c.home.image = '//pirate.example/x.png'), (c) => (c.jobs.items[1].id = c.jobs.items[0].id)]) {
    const draft = await content();
    change(draft);
    assert.equal((await call('/api/admin/content', { method: 'PUT', body: draft })).status, 422);
  }
});

test('images : envoi, affichage, protection et suppression', async () => {
  const png = await readFile(join(root, 'public/apple-touch-icon.png'));
  const send = (raw, type) => call('/api/admin/media', { method: 'POST', raw, headers: { 'content-type': type } });
  assert.equal((await send('<svg onload="alert(1)"/>', 'image/png')).status, 415);
  assert.equal((await send(new Uint8Array(3 * 1024 * 1024), 'image/png')).status, 413);
  const upload = await send(png, 'image/png');
  assert.equal(upload.status, 201);
  const { url } = await upload.json();
  const served = await call(url);
  assert.equal(served.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await served.arrayBuffer()), png);
  const draft = await content();
  draft.team.members[0].avatar = url;
  await call('/api/admin/content', { method: 'PUT', body: draft });
  const remove = () => call(`/api/admin/media/${url.split('/').pop()}`, { method: 'DELETE' });
  assert.equal((await remove()).status, 409);
  const next = await content();
  next.team.members[0].avatar = '';
  await call('/api/admin/content', { method: 'PUT', body: next });
  assert.equal((await remove()).status, 200);
  assert.equal((await call(url)).status, 404);
});

test('candidatures : fermées, envoyées, validées, limitées et gérées', async () => {
  const form = { roblox: 'Joueur_Test', discord: 'joueur', position: 'Modérateur', availability: 'Week-end uniquement', motivation: 'Je souhaite aider la communauté de Paris RP à grandir sereinement.', consent: 'on' };
  const apply = (data, ip = '10.0.1.1') => call('/candidature', { method: 'POST', auth: false, raw: new URLSearchParams(data).toString(), headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': ip } });
  assert.equal((await apply(form)).status, 403, 'fermé par défaut');
  const draft = await content();
  draft.recruitment.open = true;
  await call('/api/admin/content', { method: 'PUT', body: draft });
  assert.equal((await apply({ ...form, motivation: 'court' })).status, 422);
  assert.equal((await apply({ ...form, position: 'Fondateur' })).status, 422);
  assert.equal((await apply({ ...form, website: 'spam' })).status, 303);
  for (let i = 0; i < 3; i++) assert.equal((await apply(form)).status, 303);
  assert.equal((await apply(form)).status, 303); // plus de limite d'envois

  const list = await (await call('/api/admin/applications')).json();
  assert.equal(list.length, 4);
  const path = `/api/admin/applications/${list[0].id}`;
  assert.equal((await (await call(path, { method: 'PATCH', body: { status: 'acceptee', note: 'ok' } })).json()).status, 'acceptee');
  assert.equal((await call(path, { method: 'DELETE' })).status, 200);
  assert.equal((await (await call('/api/admin/applications')).json()).length, 3);
});

test('Worker Cloudflare : pages, connexion et stockage KV', async () => {
  const data = new Map();
  const DATA = {
    get: async (key) => data.get(key) ?? null,
    put: async (key, value) => void data.set(key, value),
    delete: async (key) => void data.delete(key),
    list: async ({ prefix }) => ({ keys: [...data.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
  };
  const { default: worker } = await import('../dist/worker.js');
  const env = { ...secrets, DATA };
  const run = (path, init) => worker.fetch(new Request(`https://parisrp.test${path}`, init), env);
  assert.equal((await run('/')).status, 200);
  const login = await run('/api/admin/login', { method: 'POST', headers: { origin: 'https://parisrp.test', 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
  assert.match(login.headers.get('set-cookie'), /Secure/);
  const session = { cookie: login.headers.get('set-cookie').split(';')[0], origin: 'https://parisrp.test', 'content-type': 'application/json' };
  const draft = await (await run('/api/admin/content', { headers: session })).json();
  draft.home.slogan = 'Slogan modifié';
  assert.equal((await run('/api/admin/content', { method: 'PUT', headers: session, body: JSON.stringify(draft) })).status, 200);
  assert.ok((await (await run('/')).text()).includes('Slogan modifié'));
  assert.equal((await worker.fetch(new Request('https://parisrp.test/api/admin/content'), { DATA })).status, 503, 'sans secrets, administration fermée');
});

test('V3 : nouvelles pages, fiches métiers, redirection et recherche', async () => {
  assert.equal((await call('/recrutement')).status, 308);
  assert.equal((await call('/recrutement')).headers.get('location'), '/candidature');
  assert.equal((await call('/metiers/inconnu')).status, 404);
  const jobs = await (await call('/metiers')).text();
  assert.ok(jobs.includes('data-search-input') && jobs.includes('Découvrir le métier'));
  for (const job of defaults.jobs.items) assert.ok(jobs.includes(`href="/metiers/${job.id}"`), job.id);
  const home = await (await call('/')).text();
  assert.ok(home.includes('Version 3.0') && home.includes('Jouer maintenant'));
  const rules = await (await call('/reglement')).text();
  for (const category of defaults.rules.categories) assert.ok(rules.includes(`id="regle-${category.id}"`), category.id);
  const sitemap = await (await call('/sitemap.xml')).text();
  for (const path of ['/reglement', '/contact', '/faq', `/metiers/${defaults.jobs.items[0].id}`]) assert.ok(sitemap.includes(path), path);
});

test('V3 : aperçu de l’administration (sans enregistrer)', async () => {
  const preview = (body, path = '/', headers = {}) => call(`/api/admin/preview?path=${encodeURIComponent(path)}`, { method: 'POST', raw: body, headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers } });
  const draft = await content();
  draft.home.slogan = 'Slogan visible uniquement dans apercu.';
  const form = (data) => new URLSearchParams({ content: JSON.stringify(data) }).toString();

  const anonymous = await call('/api/admin/preview', { method: 'POST', auth: false, raw: form(draft), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.equal(anonymous.status, 401);
  assert.equal((await preview(form(draft), '/', { origin: 'https://pirate.example' })).status, 403, 'origine refusée');

  const ok = await preview(form(draft));
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.match(ok.headers.get('content-security-policy'), /frame-ancestors 'self'/);
  const html = await ok.text();
  assert.ok(html.includes('Slogan visible uniquement dans apercu.') && html.includes('noindex'));
  assert.ok(!(await (await call('/')).text()).includes('Slogan visible uniquement dans apercu.'), 'rien n’est publié');

  draft.news.items[0].summary = 'x'.repeat(301);
  assert.equal((await preview(form(draft))).status, 422);
  assert.equal((await preview('content=pas-du-json')).status, 400);
  assert.equal((await call('/admin')).headers.get('x-frame-options'), 'DENY');
  assert.equal((await call('/api/admin/content')).headers.get('x-frame-options'), 'DENY');
});

test('V3 : un contenu enregistré avant la V3 reste lisible et enregistrable', async () => {
  const legacy = structuredClone(defaults);
  delete legacy.site; delete legacy.rules; delete legacy.contact;
  for (const j of legacy.jobs.items) for (const k of ['missions', 'requirements', 'recruiting', 'details']) delete j[k];
  for (const i of legacy.gallery.items) delete i.description;
  for (const n of legacy.news.items) delete n.featured;
  for (const m of legacy.team.members) delete m.bio;
  legacy.news.items.push({ id: 'ancienne', title: 'Ancienne actu', date: '2026-01-01', category: 'Session RP', summary: 'Résumé', body: '', image: '', published: true });
  const data = new Map([['content', JSON.stringify({ ...legacy, revision: 7 })]]);
  const DATA = {
    get: async (key) => data.get(key) ?? null,
    put: async (key, value) => void data.set(key, value),
    delete: async (key) => void data.delete(key),
    list: async ({ prefix }) => ({ keys: [...data.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
  };
  const { default: worker } = await import('../dist/worker.js');
  const env = { ...secrets, DATA };
  const run = (path, init) => worker.fetch(new Request(`https://parisrp.test${path}`, init), env);
  for (const path of ['/', '/metiers', '/reglement', '/contact', '/equipe', '/actualites/ancienne']) assert.equal((await run(path)).status, 200, path);
  const login = await run('/api/admin/login', { method: 'POST', headers: { origin: 'https://parisrp.test', 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
  const session = { cookie: login.headers.get('set-cookie').split(';')[0], origin: 'https://parisrp.test', 'content-type': 'application/json' };
  const loaded = await (await run('/api/admin/content', { headers: session })).json();
  assert.equal(loaded.revision, 7);
  assert.equal(loaded.jobs.items[0].recruiting, 'a-confirmer');
  assert.equal(loaded.news.items.at(-1).category, 'Session RP', 'anciennes catégories conservées');
  const saved = await run('/api/admin/content', { method: 'PUT', headers: session, body: JSON.stringify(loaded) });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).revision, 8);
});

test('Discord : statistiques du serveur et webhook des candidatures', async () => {
  const { build } = await import('esbuild');
  const outfile = join(dataDir, 'discord.mjs');
  await build({ entryPoints: [join(root, 'src/server/discord.ts')], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent' });
  const d = await import(outfile);
  const memoryStore = () => { const m = new Map(); return { getText: async (k) => m.get(k) ?? null, put: async (k, v) => void m.set(k, String(v)), getBytes: async () => null, delete: async () => {}, list: async () => [] }; };

  assert.equal(d.inviteCode('https://discord.gg/K6VXe2UcX6'), 'K6VXe2UcX6');
  assert.equal(d.inviteCode('https://discord.com/invite/abc123?x=1'), 'abc123');
  assert.equal(d.inviteCode('https://exemple.fr/K6VXe2UcX6'), null);

  const ok = async (url) => { assert.match(String(url), /\/invites\/TESTCODE\?with_counts=true$/); return Response.json({ approximate_member_count: 1234, approximate_presence_count: 56 }); };
  assert.deepEqual(await d.discordStats('https://discord.gg/TESTCODE', memoryStore(), ok), { members: 1234, online: 56 });
  // Discord injoignable : on reprend la dernière valeur connue, sinon rien (jamais de chiffre inventé).
  const store = memoryStore();
  await d.discordStats('https://discord.gg/OTHERCODE', store, async () => Response.json({ approximate_member_count: 10, approximate_presence_count: 2 }), 0);
  const down = async () => new Response('x', { status: 500 });
  assert.deepEqual(await d.discordStats('https://discord.gg/OTHERCODE', store, down, 10 * 60 * 1000), { members: 10, online: 2 });
  assert.equal(await d.discordStats('https://discord.gg/NEVERSEEN', memoryStore(), down), null);

  const hook = 'https://discord.com/api/webhooks/123456789/abc-DEF_ghi';
  assert.equal(d.webhookUrl({ DISCORD_WEBHOOK_URL: hook }), hook);
  assert.equal(d.webhookUrl({ DISCORD_WEBHOOK_URL: 'https://exemple.fr/hook' }), null);
  assert.equal(d.webhookUrl({}), null);

  let sent;
  await d.notifyApplication(hook, { roblox: 'Joueur_1', discord: 'joueur', position: 'Modérateur', availability: 'Le soir', motivation: '@everyone '.repeat(300), id: 'x', createdAt: new Date().toISOString(), status: 'nouvelle', note: '' }, 'https://site.fr', async (url, init) => { sent = { url, body: JSON.parse(init.body) }; return new Response(null, { status: 204 }); });
  assert.equal(sent.url, hook);
  assert.deepEqual(sent.body.allowed_mentions, { parse: [] });
  assert.ok(sent.body.embeds[0].fields.every((f) => f.value.length <= 1024));
  await assert.rejects(d.notifyApplication(hook, {}, 'https://site.fr', async () => new Response(null, { status: 404 })));
});

test('ancienne invitation Discord enregistrée : remplacée par la nouvelle', async () => {
  const draft = await content();
  draft.links.discord = 'https://discord.gg/K6VXe2UcX6';
  assert.equal((await call('/api/admin/content', { method: 'PUT', body: draft })).status, 200);
  const page = await (await call('/')).text();
  assert.ok(page.includes('discord.gg/9ugBszVnaM'));
  assert.ok(!page.includes('K6VXe2UcX6'));
});

test('Statistiques en direct : Roblox, YouTube, TikTok (sources simulées) et page /statistiques', async () => {
  const { build } = await import('esbuild');
  const outfile = join(dataDir, 'social.mjs');
  await build({ entryPoints: [join(root, 'src/server/social.ts')], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent' });
  const sx = await import(outfile);
  assert.equal(sx.robloxGroupId('https://www.roblox.com/share/g/418023531'), '418023531');
  assert.equal(sx.tiktokHandle('https://www.tiktok.com/@parisrp_roblox?_r=1'), 'parisrp_roblox');
  assert.equal(sx.parseTikTokFollowers('x{"followerCount":4321,"heartCount":9}'), 4321);
  assert.equal(sx.parseTikTokFollowers('rien'), null);
  const yt = (t) => `{"subscriberCountText":{"accessibility":{"accessibilityData":{"label":"x"}},"simpleText":"${t}"}}`;
  assert.equal(sx.parseYouTubeSubscribers(yt('1 abonné')), 1);
  assert.equal(sx.parseYouTubeSubscribers(yt('54 abonnés')), 54);
  assert.equal(sx.parseYouTubeSubscribers(yt('1,2 k abonnés')), 1200);
  assert.equal(sx.parseYouTubeSubscribers(yt('2,5 M d’abonnés')), 2500000);
  assert.equal(sx.parseYouTubeSubscribers('rien'), null);
  const mem = () => { const m = new Map(); return { getText: async (k) => m.get(k) ?? null, put: async (k, v) => void m.set(k, String(v)), getBytes: async () => null, delete: async () => {}, list: async () => [] }; };
  const fake = async (url) => {
    url = String(url);
    if (url.includes('discord.com')) return Response.json({ approximate_member_count: 30, approximate_presence_count: 9 });
    if (url.includes('groups.roblox.com')) return Response.json({ memberCount: 111 });
    if (url.includes('googleapis.com')) { assert.match(url, /forHandle=parisrp_Roblox/); return Response.json({ items: [{ statistics: { subscriberCount: '222' } }] }); }
    if (url.includes('tiktok.com')) return new Response('<script>{"followerCount":333}</script>');
    throw new Error('url inattendue ' + url);
  };
  const links = { discord: 'https://discord.gg/ZZZ', group: 'https://www.roblox.com/share/g/418023531', tiktok: 'https://www.tiktok.com/@parisrp_roblox', game: 'https://x.fr' };
  const all = await sx.siteStats({ links }, { YOUTUBE_API_KEY: 'cle', YOUTUBE_HANDLE: 'parisrp_Roblox' }, mem(), fake, 1e12);
  assert.deepEqual([all.discord.members, all.roblox.members, all.youtube.subscribers, all.tiktok.followers], [30, 111, 222, 333]);
  // Sans clé YouTube et avec TikTok en échec : ces deux compteurs sont masqués, les autres restent.
  const partial = await sx.siteStats({ links }, {}, mem(), async (u) => (String(u).includes('tiktok') ? new Response('', { status: 403 }) : fake(u)), 2e12);
  assert.equal(partial.youtube, undefined);
  const viaPage = await sx.siteStats({ links }, {}, mem(), async (u) => (String(u).includes('youtube.com/@') ? new Response(yt('7 abonnés')) : fake(u)), 3e12);
  assert.equal(viaPage.youtube.subscribers, 7);
  assert.equal(partial.tiktok, undefined);
  assert.equal(partial.roblox.members, 111);

  const stats = await call('/api/stats');
  assert.equal(stats.status, 200);
  assert.equal(typeof (await stats.json()), 'object');
  const page = await (await call('/statistiques')).text();
  assert.match(page, /Statistiques/);
});

test('Équipe : nouvelles fonctions de responsables, affichées dans leur groupe', async () => {
  const draft = await content();
  const roles = ['Responsable illégal', 'Responsable staff', 'Responsable sécurité', 'Responsable gestion'];
  draft.team.members.push(...roles.map((role, i) => ({ id: `resp-${i}`, name: `Resp${i}`, role, avatar: '', bio: '' })));
  const saved = await call('/api/admin/content', { method: 'PUT', body: draft });
  assert.equal(saved.status, 200);
  const page = await (await call('/equipe')).text();
  assert.match(page, />Responsables </);
  for (const role of roles) assert.ok(page.includes(role), role);
});
