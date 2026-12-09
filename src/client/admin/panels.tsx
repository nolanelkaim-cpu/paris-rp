import { useEffect, useState } from 'react';
import { APPLICATION_STATUSES, type Application, type Content } from '../../shared/schema';
import { api, uploadImage } from './api';

const STATUS_LABELS = { nouvelle: 'Nouvelle', 'en-cours': 'En cours d’étude', acceptee: 'Acceptée', refusee: 'Refusée' } as const;

function ApplicationCard({ item, onChange, onDelete }: { item: Application; onChange: (a: Application) => void; onDelete: () => void }) {
  const [draft, setDraft] = useState({ status: item.status, note: item.note });
  const [message, setMessage] = useState('');
  const run = async (action: () => Promise<void>) => {
    setMessage('');
    try { await action(); } catch (error) { setMessage((error as Error).message); }
  };
  return (
    <details className="box">
      <summary>{item.roblox}, {item.position} ({STATUS_LABELS[item.status]}, {new Date(item.createdAt).toLocaleDateString('fr-FR')}) · réf. {item.id.replace(/-/g, '').slice(0, 8).toUpperCase()}</summary>
      <dl className="mt-4 grid gap-3 [overflow-wrap:anywhere]">
        {([['Discord', item.discord], ['Disponibilités', item.availability], ['Motivation', item.motivation]] as const).map(([k, v]) => (
          <div key={k}><dt className="font-semibold">{k}</dt><dd className="whitespace-pre-line text-mist">{v}</dd></div>
        ))}
      </dl>
      <div className="form mt-2">
        <label htmlFor={`s-${item.id}`}>Statut</label>
        <select id={`s-${item.id}`} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Application['status'] })}>
          {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <label htmlFor={`n-${item.id}`}>Note interne</label>
        <textarea id={`n-${item.id}`} rows={2} maxLength={1000} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => run(async () => { onChange(await api<Application>(`applications/${item.id}`, 'PATCH', draft)); setMessage('Candidature mise à jour.'); })}>Mettre à jour</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => confirm('Supprimer définitivement cette candidature ?') && run(async () => { await api(`applications/${item.id}`, 'DELETE'); onDelete(); })}>Supprimer</button>
        <p role="status" className="text-sm text-mist">{message}</p>
      </div>
    </details>
  );
}

export function Applications() {
  const [items, setItems] = useState<Application[] | null>(null);
  const [error, setError] = useState('');
  const [test, setTest] = useState<{ ok: boolean; message: string } | null>(null);
  const load = () => api<Application[]>('applications').then((v) => { setItems(v); setError(''); }, (e: Error) => setError(e.message));
  const [last, setLast] = useState<{ ok: boolean; message: string; at: string } | null>(null);
  useEffect(() => { void load(); api<{ ok: boolean; message: string; at: string } | null>('webhook-status').then(setLast, () => undefined); }, []);
  if (error) return <p className="notice notice-error">{error}</p>;
  if (!items) return <p>Chargement des candidatures…</p>;
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-ghost btn-sm" onClick={load}>Actualiser</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => api<{ ok: boolean; message: string }>('webhook-test', 'POST', {}).then((r) => setTest(r), (e: Error) => setTest({ ok: false, message: e.message }))}>Tester le webhook Discord</button>
      </div>
      {last && <p className={`notice ${last.ok ? 'notice-ok' : 'notice-error'}`}>Dernier envoi Discord ({new Date(last.at).toLocaleString('fr-FR')}) : {last.message}</p>}
      {test && <p className={`notice ${test.ok ? 'notice-ok' : 'notice-error'}`}>{test.message}</p>}
      {items.map((item) => (
        <ApplicationCard key={item.id} item={item} onChange={(a) => setItems(items.map((x) => (x.id === a.id ? a : x)))} onDelete={() => setItems((list) => list!.filter((x) => x.id !== item.id))} />
      ))}
      {!items.length && <p className="empty">Aucune candidature reçue. Le formulaire s’ouvre dans l’onglet Recrutement.</p>}
    </div>
  );
}

export function Media({ content }: { content: Content }) {
  const [items, setItems] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const run = async (action: () => Promise<void>) => {
    try { await action(); } catch (error) { setMessage((error as Error).message); }
  };
  const load = () => run(async () => setItems(await api<string[]>('media')));
  useEffect(() => { void load(); }, []);
  // Une image est « utilisée » si le contenu en cours d'édition y fait référence.
  const serialized = JSON.stringify(content);
  const isUsed = (url: string) => serialized.includes(url);
  const unused = items.filter((url) => !isUsed(url));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn btn-primary btn-sm">
          Ajouter des images
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => {
            const input: HTMLInputElement = e.currentTarget;
            void run(async () => {
              setMessage('Envoi en cours…');
              for (const file of Array.from(input.files ?? [])) await uploadImage(file);
              input.value = '';
              setMessage('Images envoyées. Copiez leur adresse ou choisissez-les dans un formulaire.');
              await load();
            });
          }} />
        </label>
        {unused.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => confirm(`Supprimer définitivement les ${unused.length} image(s) inutilisée(s) ?`) && run(async () => {
            let removed = 0;
            for (const url of unused) {
              await api(`media/${url.split('/').pop()}`, 'DELETE');
              removed++;
            }
            setMessage(`${removed} image(s) supprimée(s).`);
            await load();
          })}>Supprimer les {unused.length} image(s) inutilisée(s)</button>
        )}
      </div>
      <p role="status" className="text-sm text-mist">{message || `${items.length} image(s) envoyée(s), dont ${unused.length} inutilisée(s).`}</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((url) => {
          const used = isUsed(url);
          return (
            <li key={url} className="box grid gap-2 p-3!">
              <img src={url} alt="" className="aspect-video w-full rounded object-cover" loading="lazy" />
              <p><span className={`badge ${used ? 'badge-ok' : 'badge-warn'}`}>{used ? 'Utilisée' : 'Inutilisée'}</span></p>
              <input readOnly value={url} aria-label="Adresse de l’image" className="w-full rounded bg-night p-2 text-xs" onFocus={(e) => e.target.select()} />
              <button type="button" className="chip" disabled={used} title={used ? 'Retirez d’abord l’image du site pour pouvoir la supprimer.' : undefined} onClick={() => confirm('Supprimer cette image ?') && run(async () => { await api(`media/${url.split('/').pop()}`, 'DELETE'); setMessage('Image supprimée.'); await load(); })}>Supprimer</button>
            </li>
          );
        })}
      </ul>
      {!items.length && <p className="empty">Aucune image envoyée pour le moment.</p>}
    </div>
  );
}
