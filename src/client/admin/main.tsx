import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { ZodIssue } from 'zod';
import { GALLERY_CATEGORIES, JOB_STATUSES, NEWS_CATEGORIES, RECRUITING_STATUSES, TEAM_ROLES, contentSchema, type Content } from '../../shared/schema';
import { api, ApiError, type Issue } from './api';
import { Fields, ListEditor, countErrors, type Errors, type Field, type Item } from './fields';
import { Overview } from './overview';
import { Applications, Media } from './panels';

const options = (values: readonly string[]) => values.map((v) => [v, v] as const);
const newId = (prefix: string) => `${prefix}-${crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36)}`;
const today = () => new Date().toLocaleDateString('sv-SE');

const title: Field = { key: 'title', label: 'Titre de la section', type: 'text', max: 80 };
const intro: Field = { key: 'intro', label: 'Introduction', type: 'textarea', max: 400 };
const image: Field = { key: 'image', label: 'Image', type: 'image' };

const GROUPS = [
  { label: 'Pilotage', tabs: ['Tableau de bord'] },
  { label: 'Contenus du site', tabs: ['Accueil', 'Textes', 'Actualités', 'Métiers', 'Galerie', 'Équipe', 'Recrutement', 'Règlement', 'FAQ'] },
  { label: 'Communauté', tabs: ['Candidatures', 'Liens et contact'] },
  { label: 'Outils', tabs: ['Images', 'Paramètres', 'Sauvegarde'] },
] as const;
type Tab = (typeof GROUPS)[number]['tabs'][number];

/** Rubrique du contenu → onglet qui permet de la modifier. */
const TAB_OF: Record<string, Tab> = {
  home: 'Accueil', about: 'Textes', community: 'Textes', news: 'Actualités', jobs: 'Métiers', gallery: 'Galerie', team: 'Équipe',
  recruitment: 'Recrutement', rules: 'Règlement', faq: 'FAQ', links: 'Liens et contact', contact: 'Liens et contact', site: 'Paramètres', legal: 'Paramètres',
};

const REQUIRED = 'Ce champ est obligatoire.';

function french(issue: ZodIssue): string {
  if (issue.code === 'too_big') return issue.type === 'string' ? `Trop long : ${issue.maximum} caractères au maximum.` : `Trop d’éléments : ${issue.maximum} au maximum.`;
  if (issue.code === 'too_small') return issue.type === 'string' && issue.message.startsWith('String must') ? REQUIRED : issue.type === 'array' ? `Ajoutez au moins ${issue.minimum} élément(s).` : issue.message;
  if (issue.code === 'invalid_enum_value') return 'Choisissez une valeur dans la liste.';
  if (issue.code === 'invalid_type') return 'Valeur invalide.';
  return issue.message;
}

/** Retire les lignes vides des champs saisis ligne par ligne avant l'envoi. */
const clean = <T,>(value: T): T => {
  if (Array.isArray(value)) return (value.every((x) => typeof x === 'string') ? value.map((x) => x.trim()).filter(Boolean) : value.map(clean)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)])) as T;
  return value;
};

function Editor({ tab, content, update, errors, go }: { tab: Tab; content: Content; update: (c: Content) => void; errors: Errors; go: (tab: string) => void }) {
  /** Formulaire d'une rubrique du contenu. */
  const form = (key: keyof Content, fields: Field[], heading?: string) => (
    <div className="box">
      {heading && <h2 className="font-bold">{heading}</h2>}
      <Fields prefix={key} path={key} fields={fields} errors={errors} value={content[key] as Item} onChange={(v) => update({ ...content, [key]: v })} />
    </div>
  );
  /** Liste d'éléments d'une rubrique. */
  const list = (key: 'jobs' | 'gallery' | 'news' | 'team' | 'faq' | 'about' | 'rules', prop: string, props: Omit<Parameters<typeof ListEditor>[0], 'items' | 'onChange' | 'name' | 'path' | 'errors'>) => (
    <ListEditor {...props} name={`${key}-${prop}`} path={`${key}.${prop}`} errors={errors} items={(content[key] as Item)[prop]} onChange={(items) => update({ ...content, [key]: { ...content[key], [prop]: items } })} />
  );

  switch (tab) {
    case 'Tableau de bord':
      return <Overview content={content} go={go} errorCount={Object.keys(errors).length} />;
    case 'Accueil':
      return form('home', [
        { key: 'slogan', label: 'Slogan (une phrase par ligne sur le site)', type: 'text', max: 120 },
        { key: 'intro', label: 'Présentation courte', type: 'textarea', max: 500 },
        { ...image, label: 'Grande image d’accueil (photographie panoramique)' },
        { key: 'imageAlt', label: 'Description de l’image (accessibilité)', type: 'text', max: 200 },
      ], 'Bannière d’accueil');
    case 'Textes':
      return (
        <>
          {form('about', [{ ...title, key: 'title' }, { key: 'paragraphs', label: 'Paragraphes de présentation', hint: 'Séparez les paragraphes par une ligne vide. 800 caractères maximum chacun.', type: 'lines' }], 'Présentation du serveur')}
          <h2 className="font-bold">Points forts (cartes)</h2>
          {list('about', 'cards', { addLabel: 'Ajouter une carte', heading: (i) => i.title || 'Nouvelle carte', create: () => ({ id: newId('carte'), title: '', text: '', image: '' }), fields: [{ key: 'title', label: 'Titre', type: 'text', max: 80 }, { key: 'text', label: 'Texte', type: 'textarea', max: 300 }, image] })}
          {form('community', [title, { key: 'discord', label: 'Texte Discord', type: 'textarea', max: 300 }, { key: 'roblox', label: 'Texte Roblox', type: 'textarea', max: 300 }, { key: 'tiktok', label: 'Texte TikTok', type: 'textarea', max: 300 }], 'Communauté')}
        </>
      );
    case 'Actualités':
      return (
        <>
          {form('news', [title])}
          {list('news', 'items', {
            addLabel: 'Nouvelle actualité', addFirst: true,
            heading: (i) => `${i.featured ? '★ ' : ''}${i.published ? 'Publiée' : 'Brouillon'} : ${i.title || 'sans titre'}`,
            create: () => ({ id: newId('actu'), title: '', date: today(), category: NEWS_CATEGORIES[0], summary: '', body: '', image: '', published: false, featured: false }),
            fields: [
              { key: 'title', label: 'Titre', type: 'text', max: 120 }, { key: 'date', label: 'Date', type: 'date' },
              { key: 'category', label: 'Catégorie', type: 'select', options: options(NEWS_CATEGORIES) },
              { key: 'summary', label: 'Résumé (affiché sur les cartes)', type: 'textarea', max: 300, rows: 3 },
              { key: 'body', label: 'Article complet (facultatif)', hint: 'Laissez une ligne vide entre les paragraphes.', type: 'textarea', max: 6000, rows: 10 },
              image,
              { key: 'published', label: 'Publié sur le site', type: 'checkbox' },
              { key: 'featured', label: 'Mettre en avant (affichée en premier sur l’accueil)', type: 'checkbox' },
            ],
          })}
        </>
      );
    case 'Métiers':
      return (
        <>
          {form('jobs', [title, intro])}
          {list('jobs', 'items', {
            addLabel: 'Ajouter un métier', heading: (i) => `${i.title || 'Nouveau métier'}${i.visible ? '' : ' (masqué)'}`,
            create: () => ({ id: newId('metier'), title: '', description: '', image: '', status: 'a-confirmer', visible: true, missions: [], requirements: '', recruiting: 'a-confirmer', details: '' }),
            fields: [
              { key: 'title', label: 'Nom', type: 'text', max: 80 },
              { key: 'description', label: 'Présentation courte', type: 'textarea', max: 400, rows: 3 },
              image,
              { key: 'missions', label: 'Missions dans le jeu', hint: 'Une mission par ligne.', type: 'list' },
              { key: 'requirements', label: 'Conditions d’accès', type: 'textarea', max: 800, rows: 3 },
              { key: 'status', label: 'Disponibilité en jeu (ne choisissez « Disponible » que si c’est vrai)', type: 'select', options: Object.entries(JOB_STATUSES) },
              { key: 'recruiting', label: 'Statut de recrutement', type: 'select', options: Object.entries(RECRUITING_STATUSES) },
              { key: 'details', label: 'Fiche détaillée (facultatif)', hint: 'Laissez une ligne vide entre les paragraphes.', type: 'textarea', max: 4000, rows: 8 },
              { key: 'visible', label: 'Afficher sur le site', type: 'checkbox' },
            ],
          })}
        </>
      );
    case 'Galerie':
      return (
        <>
          {form('gallery', [title, intro])}
          {list('gallery', 'items', {
            addLabel: 'Ajouter à la galerie', addFirst: true, heading: (i) => i.caption || 'Nouvelle image',
            create: () => ({ id: newId('image'), caption: '', description: '', category: GALLERY_CATEGORIES[0], image: '' }),
            fields: [
              { key: 'caption', label: 'Titre', type: 'text', max: 120 },
              { key: 'description', label: 'Description (facultative)', type: 'textarea', max: 300, rows: 2 },
              { key: 'category', label: 'Catégorie', type: 'select', options: options(GALLERY_CATEGORIES) },
              { ...image, label: 'Image (utilisez de vraies captures du jeu)' },
            ],
          })}
        </>
      );
    case 'Équipe':
      return (
        <>
          {form('team', [title, intro])}
          {list('team', 'members', {
            addLabel: 'Ajouter un membre', heading: (i) => `${i.name || 'Emplacement libre'}, ${i.role}`,
            create: () => ({ id: newId('membre'), name: '', role: 'Modérateur', avatar: '', bio: '' }),
            fields: [
              { key: 'name', label: 'Pseudonyme', type: 'text', max: 60 },
              { key: 'role', label: 'Fonction', type: 'select', options: options(TEAM_ROLES) },
              { key: 'bio', label: 'Courte présentation (facultative, publique)', type: 'textarea', max: 200, rows: 2 },
              { key: 'avatar', label: 'Photo ou avatar', type: 'image' },
            ],
          })}
        </>
      );
    case 'Règlement':
      return (
        <>
          {form('rules', [title, { key: 'intro', label: 'Introduction', type: 'textarea', max: 600, rows: 3 }])}
          {list('rules', 'categories', {
            addLabel: 'Ajouter une catégorie', heading: (i) => i.title || 'Nouvelle catégorie',
            create: () => ({ id: newId('regle'), title: '', items: [] }),
            fields: [{ key: 'title', label: 'Nom de la catégorie', type: 'text', max: 80 }, { key: 'items', label: 'Règles', hint: 'Une règle par ligne, 500 caractères maximum chacune.', type: 'list', rows: 8 }],
          })}
        </>
      );
    case 'FAQ':
      return (
        <>
          {form('faq', [title])}
          {list('faq', 'items', { addLabel: 'Ajouter une question', heading: (i) => i.question || 'Nouvelle question', create: () => ({ id: newId('faq'), question: '', answer: '', category: 'Général' }), fields: [{ key: 'category', label: 'Catégorie (Démarrer, Communauté, Recrutement…)', type: 'text', max: 40 }, { key: 'question', label: 'Question', type: 'text', max: 200 }, { key: 'answer', label: 'Réponse', type: 'textarea', max: 1500 }] })}
        </>
      );
    case 'Recrutement':
      return (
        <>
          {form('recruitment', [
            { key: 'open', label: 'Recrutement ouvert (affiche le formulaire de candidature)', type: 'checkbox' },
            { key: 'intro', label: 'Texte d’introduction', type: 'textarea', max: 800, rows: 4 },
            { key: 'positions', label: 'Postes ouverts', hint: 'Séparez les postes par une ligne vide.', type: 'lines', rows: 5 },
          ], 'Recrutement du staff')}
          <p className="text-sm text-mist">Le formulaire ne demande que le strict nécessaire : pseudo Roblox, pseudo Discord, poste, disponibilités et motivation.</p>
        </>
      );
    case 'Liens et contact':
      return (
        <>
          {form('links', [
            { key: 'game', label: 'Jeu Roblox', type: 'text', max: 500 },
            { key: 'group', label: 'Communauté Roblox', type: 'text', max: 500 },
            { key: 'discord', label: 'Discord', type: 'text', max: 500 },
            { key: 'tiktok', label: 'TikTok', type: 'text', max: 500 },
          ], 'Liens officiels (utilisés partout sur le site)')}
          {form('contact', [title, { key: 'intro', label: 'Introduction', type: 'textarea', max: 600, rows: 3 }, { key: 'info', label: 'Informations utiles', hint: 'Une information par ligne.', type: 'list' }], 'Page contact')}
        </>
      );
    case 'Paramètres':
      return (
        <>
          {form('site', [{ key: 'name', label: 'Nom du serveur', type: 'text', max: 40 }, { key: 'version', label: 'Version affichée sur la bannière (laisser vide pour masquer)', type: 'text', max: 20 }], 'Site')}
          {form('legal', [{ key: 'publisher', label: 'Responsable du site', type: 'text', max: 200 }, { key: 'contact', label: 'Contact', type: 'text', max: 200 }, { key: 'host', label: 'Hébergeur (nom et adresse)', type: 'text', max: 300 }], 'Mentions légales')}
        </>
      );
    case 'Candidatures':
      return <Applications />;
    case 'Images':
      return <Media content={content} />;
    case 'Sauvegarde':
      return (
        <div className="box grid justify-items-start gap-4">
          <p>Exportez les textes et listes du site dans un fichier JSON, ou réimportez une sauvegarde. Les images envoyées et les candidatures ne sont pas incluses. Faites une sauvegarde avant toute grosse modification.</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' }));
            link.download = `paris-rp-contenu-${today()}.json`;
            link.click();
            URL.revokeObjectURL(link.href);
          }}>Exporter le contenu</button>
          <label className="btn btn-ghost btn-sm">
            Importer une sauvegarde
            <input type="file" accept="application/json" className="sr-only" onChange={async (e) => {
              const input = e.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              try {
                const imported = contentSchema.parse(JSON.parse(await file.text()));
                update({ ...imported, revision: content.revision });
                alert('Sauvegarde chargée. Cliquez sur « Enregistrer » pour la publier.');
              } catch {
                alert('Fichier refusé : ce n’est pas une sauvegarde valide.');
              }
              input.value = '';
            }} />
          </label>
        </div>
      );
  }
}

/** Aperçu des modifications non enregistrées, rendu par le serveur avec le vrai design du site. */
function Preview({ content, onClose }: { content: Content; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [path, setPath] = useState('/');
  const pages: (readonly [string, string])[] = [
    ['/', 'Accueil'], ['/metiers', 'Métiers'], ['/actualites', 'Actualités'], ['/galerie', 'Galerie'], ['/equipe', 'Équipe'],
    ['/reglement', 'Règlement'], ['/contact', 'Contact'], ['/candidature', 'Recrutement'], ['/faq', 'FAQ'],
    ...content.jobs.items.filter((j) => j.visible && j.id).map((j) => [`/metiers/${j.id}`, `Métier : ${j.title || j.id}`] as const),
    ...content.news.items.filter((n) => n.published && n.id).map((n) => [`/actualites/${n.id}`, `Actualité : ${n.title || n.id}`] as const),
  ];
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => { form.current?.submit(); }, [path]);
  return (
    <dialog ref={dialog} className="preview" aria-label="Aperçu avant publication" onClose={onClose}>
      <div className="preview-bar">
        <label htmlFor="preview-page" className="sr-only">Page à prévisualiser</label>
        <select id="preview-page" value={path} onChange={(e) => setPath(e.target.value)}>
          {pages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <p className="text-sm text-mist">Aperçu des modifications non enregistrées. Les liens internes affichent la version publiée.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => dialog.current?.close()}>Fermer</button>
      </div>
      <form ref={form} method="post" action={`/api/admin/preview?path=${encodeURIComponent(path)}`} target="preview-frame" hidden>
        <input type="hidden" name="content" value={JSON.stringify(clean(content))} />
      </form>
      <iframe name="preview-frame" title="Aperçu du site" className="preview-frame" />
    </dialog>
  );
}

function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [content, setContent] = useState<Content | null>(null);
  const [saved, setSaved] = useState<Content | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Errors>({});
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState(false);
  const [tab, setTab] = useState<Tab>('Tableau de bord');
  const [message, setMessage] = useState<{ ok: boolean; text: string; issues?: Issue[] } | null>(null);

  const fail = (error: unknown) => {
    const e = error as ApiError;
    setMessage({ ok: false, text: e.status === 401 ? 'Session expirée. Exportez vos changements (onglet Sauvegarde) puis reconnectez-vous.' : e.message, issues: e.issues });
  };
  useEffect(() => { api<Content>('content').then((c) => { setContent(c); setSaved(c); }, fail); }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  // Validation en direct, avec le même schéma que le serveur.
  const allErrors = useMemo<Errors>(() => {
    if (!content) return {};
    const result = contentSchema.safeParse(clean(content));
    const out: Errors = {};
    if (!result.success) for (const issue of result.error.issues) out[issue.path.join('.')] ??= french(issue);
    return { ...serverErrors, ...out };
  }, [content, serverErrors]);
  // Tant que la personne n'a pas essayé d'enregistrer, on ne signale pas les champs simplement vides.
  const errors = useMemo<Errors>(() => (attempted ? allErrors : Object.fromEntries(Object.entries(allErrors).filter(([, m]) => m !== REQUIRED && !m.startsWith('Ajoutez au moins')))), [allErrors, attempted]);
  const errorTotal = Object.keys(errors).length;

  const go = (next: string) => { if (next) { setTab(next as Tab); setMenu(false); window.scrollTo({ top: 0 }); } };

  const save = async () => {
    if (!content) return;
    setAttempted(true);
    const keys = Object.keys(allErrors);
    if (keys.length) {
      const target = TAB_OF[keys[0]!.split('.')[0]!];
      if (target) setTab(target);
      setMessage({ ok: false, text: `${keys.length} champ(s) à corriger avant d’enregistrer. Les erreurs sont indiquées sous les champs concernés.` });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const next = await api<Content>('content', 'PUT', clean(content));
      setContent(next);
      setSaved(next);
      setDirty(false);
      setAttempted(false);
      setServerErrors({});
      setMessage({ ok: true, text: 'Modifications enregistrées et publiées.' });
    } catch (error) {
      const e = error as ApiError;
      if (e.issues?.length) setServerErrors(Object.fromEntries(e.issues.map((i) => [i.path.replaceAll(' › ', '.'), i.message])));
      fail(error);
    }
    setSaving(false);
  };

  const discard = () => {
    if (!saved || !confirm('Annuler toutes les modifications non enregistrées ?')) return;
    setContent(saved);
    setDirty(false);
    setAttempted(false);
    setServerErrors({});
    setMessage(null);
  };

  const openPreview = () => {
    if (Object.keys(allErrors).length) {
      setAttempted(true);
      setMessage({ ok: false, text: 'Corrigez les champs invalides avant de lancer l’aperçu.' });
      return;
    }
    setPreview(true);
  };

  const badge = (t: Tab) => {
    const keys = Object.entries(TAB_OF).filter(([, v]) => v === t).map(([k]) => k);
    return keys.reduce((n, k) => n + countErrors(errors, k), 0);
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-side ${menu ? 'open' : ''}`} aria-label="Navigation de l’administration">
        <p className="admin-brand">Paris RP <span>Administration</span></p>
        <nav>
          {GROUPS.map((group) => (
            <div key={group.label}>
              <p className="admin-group">{group.label}</p>
              <ul>
                {group.tabs.map((t) => (
                  <li key={t}>
                    <button type="button" className="admin-link" aria-current={t === tab ? 'page' : undefined} onClick={() => go(t)}>
                      {t}
                      {badge(t) > 0 && <span className="badge badge-error" aria-label={`${badge(t)} erreur(s)`}>{badge(t)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="admin-side-foot">
          <a href="/" target="_blank" rel="noopener" className="btn btn-ghost btn-sm">Voir le site</a>
          <button type="button" className="btn btn-ghost btn-sm" onClick={async () => {
            if (dirty && !confirm('Des modifications ne sont pas enregistrées. Se déconnecter ?')) return;
            try { await api('logout', 'POST', {}); } catch (error) { if ((error as ApiError).status !== 401) return fail(error); }
            onLogout();
          }}>Se déconnecter</button>
        </div>
      </aside>
      {menu && <button type="button" className="admin-scrim" aria-label="Fermer le menu" onClick={() => setMenu(false)} />}

      <div className="admin-main">
        <header className="admin-top">
          <button type="button" className="btn btn-ghost btn-sm admin-burger" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>Menu</button>
          <h1 className="subtitle">{tab}</h1>
          <div className="admin-actions">
            {dirty && <span className="badge badge-warn" role="status">Non enregistré</span>}
            <button type="button" className="btn btn-ghost btn-sm" disabled={!content} onClick={openPreview}>Aperçu</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={!dirty || saving} onClick={discard}>Annuler</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!dirty || saving} onClick={save}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </header>
        <main className="admin-content">
          {message && (
            <div className={`notice ${message.ok ? 'notice-ok' : 'notice-error'}`} role="alert">
              <p>{message.text}</p>
              {!!message.issues?.length && <ul className="mt-2 text-sm">{message.issues.map((i, n) => <li key={n}>{i.path} : {i.message}</li>)}</ul>}
            </div>
          )}
          {content ? <Editor key={tab} tab={tab} content={content} errors={errors} go={go} update={(c) => { setContent(c); setDirty(true); setMessage(null); setServerErrors({}); }} /> : !message && <p>Chargement…</p>}
        </main>
      </div>
      {preview && content && <Preview content={content} onClose={() => setPreview(false)} />}
    </div>
  );
}

function App() {
  const [state, setState] = useState<'loading' | 'disabled' | 'login' | 'ready' | 'offline'>('loading');
  const [error, setError] = useState('');
  useEffect(() => {
    api<{ configured: boolean; authenticated: boolean }>('session').then(
      (s) => setState(!s.configured ? 'disabled' : s.authenticated ? 'ready' : 'login'),
      (e: Error) => { setError(e.message); setState('offline'); },
    );
  }, []);

  if (state === 'ready') return <Dashboard onLogout={() => setState('login')} />;

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    try {
      await api('login', 'POST', { password: new FormData(event.currentTarget).get('password') });
      setState('ready');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <main className="wrap section max-w-md!">
      <h1 className="title">Administration</h1>
      {state === 'loading' && <p className="mt-6">Chargement…</p>}
      {state === 'disabled' && <p className="notice notice-error mt-6">L’administration est désactivée. Définissez les secrets ADMIN_PASSWORD et SESSION_SECRET (voir le guide d’installation).</p>}
      {state === 'login' && (
        <form className="form mt-6" onSubmit={login}>
          <label htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus />
          <button type="submit" className="btn btn-primary mt-3">Se connecter</button>
        </form>
      )}
      {error && <p className="notice notice-error mt-4" role="alert">{error}</p>}
      <p className="mt-8"><a className="link" href="/">Retour au site</a></p>
    </main>
  );
}

createRoot(document.getElementById('admin')!).render(<App />);
