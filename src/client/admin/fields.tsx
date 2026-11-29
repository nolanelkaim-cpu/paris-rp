/** Éditeur générique : chaque formulaire est décrit par une simple liste de champs. */
import { useState } from 'react';
import { uploadImage } from './api';

export type Field =
  | { key: string; label: string; type: 'text' | 'textarea' | 'date' | 'checkbox' | 'image' | 'lines' | 'list'; max?: number; hint?: string; rows?: number }
  | { key: string; label: string; type: 'select'; options: readonly (readonly [string, string])[]; hint?: string };

export type Item = Record<string, any>;

/** Erreurs de validation, indexées par chemin (ex. « news.items.0.summary »). */
export type Errors = Record<string, string>;

/** Première erreur du chemin donné ou de l'un de ses descendants. */
export function errorAt(errors: Errors, path: string): string | undefined {
  if (errors[path]) return errors[path];
  const prefix = `${path}.`;
  for (const key in errors) if (key.startsWith(prefix)) return errors[key];
  return undefined;
}

export function countErrors(errors: Errors, path: string) {
  const prefix = `${path}.`;
  return Object.keys(errors).filter((key) => key === path || key.startsWith(prefix)).length;
}

/** Compteur de caractères en temps réel. */
export function Counter({ id, length, max }: { id: string; length: number; max: number }) {
  const over = length > max;
  const near = length >= max * 0.9;
  return (
    <p id={id} className={`counter ${over ? 'counter-over' : near ? 'counter-near' : ''}`} aria-live={near ? 'polite' : 'off'}>
      {length} / {max} caractères{over ? ` (${length - max} en trop)` : ''}
    </p>
  );
}

function ImageInput({ id, value, onChange, invalid, describedBy }: { id: string; value: string; onChange: (v: string) => void; invalid: boolean; describedBy?: string }) {
  const [state, setState] = useState('');
  const [broken, setBroken] = useState(false);
  return (
    <div className="grid gap-2">
      {value && !broken && <img src={value} alt="Aperçu" className="h-32 w-full max-w-xs rounded-lg object-cover" onError={() => setBroken(true)} />}
      {value && broken && <p className="field-error">Impossible d’afficher cette image. Vérifiez l’adresse.</p>}
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => { setBroken(false); onChange(e.target.value); }}
        placeholder="/images/… ou https://…"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <div className="flex flex-wrap gap-2">
        <label className="btn btn-ghost btn-sm mt-0!">
          {state === 'envoi' ? 'Envoi en cours…' : value ? 'Remplacer l’image' : 'Choisir une image'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={state === 'envoi'}
            onChange={async (e) => {
              const input = e.currentTarget;
              const file = input.files?.[0];
              if (!file) return;
              setState('envoi');
              setBroken(false);
              try {
                onChange(await uploadImage(file));
                setState('Image envoyée. Pensez à enregistrer.');
              } catch (error) {
                setState((error as Error).message);
              }
              input.value = '';
            }}
          />
        </label>
        {value && <button type="button" className="btn btn-ghost btn-sm mt-0!" onClick={() => { setBroken(false); setState(''); onChange(''); }}>Retirer l’image</button>}
      </div>
      {state && state !== 'envoi' && <p className="text-sm text-mist" role="status">{state}</p>}
    </div>
  );
}

export function Fields({ prefix, path, fields, value, onChange, errors }: { prefix: string; path: string; fields: Field[]; value: Item; onChange: (v: Item) => void; errors: Errors }) {
  return (
    <div className="form">
      {fields.map((field) => {
        const id = `${prefix}-${field.key}`;
        const current = value[field.key];
        const set = (v: unknown) => onChange({ ...value, [field.key]: v });
        const error = errorAt(errors, `${path}.${field.key}`);
        const errorId = `${id}-erreur`;
        const counterId = `${id}-compteur`;
        const describedBy = [error ? errorId : '', 'max' in field && field.max ? counterId : ''].filter(Boolean).join(' ') || undefined;
        const invalid = !!error;
        const message = error && <p id={errorId} className="field-error">{error}</p>;
        const hint = field.hint && <p className="text-sm text-mist">{field.hint}</p>;

        if (field.type === 'checkbox') {
          return (
            <div key={id}>
              <label className="check">
                <input type="checkbox" checked={!!current} onChange={(e) => set(e.target.checked)} />
                <span>{field.label}</span>
              </label>
              {hint}
            </div>
          );
        }

        const length = typeof current === 'string' ? current.length : 0;
        const max = 'max' in field ? field.max : undefined;
        return (
          <div key={id} className="grid gap-1">
            <label htmlFor={id}>{field.label}</label>
            {hint}
            {field.type === 'image' ? (
              <ImageInput id={id} value={current ?? ''} onChange={set} invalid={invalid} describedBy={describedBy} />
            ) : field.type === 'textarea' ? (
              <textarea id={id} rows={field.rows ?? 4} value={current ?? ''} onChange={(e) => set(e.target.value)} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
            ) : field.type === 'lines' ? (
              <textarea id={id} rows={field.rows ?? 6} value={((current ?? []) as string[]).join('\n\n')} onChange={(e) => set(e.target.value.split('\n\n'))} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
            ) : field.type === 'list' ? (
              <textarea id={id} rows={field.rows ?? 5} value={((current ?? []) as string[]).join('\n')} onChange={(e) => set(e.target.value.split('\n'))} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
            ) : field.type === 'select' ? (
              <select id={id} value={current} onChange={(e) => set(e.target.value)} aria-invalid={invalid || undefined} aria-describedby={describedBy}>
                {field.options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
              </select>
            ) : (
              <input id={id} type={field.type} value={current ?? ''} onChange={(e) => set(e.target.value)} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
            )}
            {max !== undefined && (field.type === 'text' || field.type === 'textarea') && <Counter id={counterId} length={length} max={max} />}
            {message}
          </div>
        );
      })}
    </div>
  );
}

export function ListEditor({ name, path, fields, items, onChange, create, heading, addLabel, addFirst = false, errors }: {
  name: string; path: string; fields: Field[]; items: Item[]; onChange: (items: Item[]) => void;
  create: () => Item; heading: (item: Item) => string; addLabel: string; addFirst?: boolean; errors: Errors;
}) {
  const [openId, setOpenId] = useState('');
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <div className="grid gap-3">
      <button
        type="button"
        className="btn btn-ghost btn-sm justify-self-start"
        onClick={() => {
          const item = create();
          setOpenId(item.id);
          onChange(addFirst ? [item, ...items] : [...items, item]);
        }}
      >
        {addLabel}
      </button>
      {items.map((item, i) => {
        const problems = countErrors(errors, `${path}.${i}`);
        return (
          <details key={item.id} className="box" open={openId === item.id} onToggle={(e) => { if (e.currentTarget.open) setOpenId(item.id); else setOpenId((v) => (v === item.id ? '' : v)); }}>
            <summary>
              {heading(item)}
              {problems > 0 && <span className="badge badge-error">{problems} à corriger</span>}
            </summary>
            {openId === item.id && (
              <>
                <Fields prefix={`${name}-${item.id}`} path={`${path}.${i}`} fields={fields} value={item} onChange={(v) => onChange(items.map((x) => (x.id === item.id ? v : x)))} errors={errors} />
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" className="chip" disabled={i === 0} onClick={() => move(i, i - 1)}>Monter</button>
                  <button type="button" className="chip" disabled={i === items.length - 1} onClick={() => move(i, i + 1)}>Descendre</button>
                  <button type="button" className="chip" onClick={() => { if (confirm(`Supprimer « ${heading(item)} » ? Cette action sera définitive après l’enregistrement.`)) onChange(items.filter((x) => x.id !== item.id)); }}>Supprimer</button>
                </div>
              </>
            )}
          </details>
        );
      })}
      {!items.length && <p className="empty">Aucun élément.</p>}
    </div>
  );
}
