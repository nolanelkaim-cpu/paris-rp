import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Store } from './storage';

export function fileStore(directory: string): Store {
  const file = (key: string) => join(directory, encodeURIComponent(key));
  const ignoreMissing = (error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  };

  const remove = async (key: string) => {
    await rm(file(key), { force: true });
    await rm(`${file(key)}.exp`, { force: true });
  };
  const expired = async (key: string) => {
    const exp = await readFile(`${file(key)}.exp`, 'utf8').catch(ignoreMissing);
    if (!exp || Number(exp) > Date.now()) return false;
    await remove(key);
    return true;
  };
  const read = async (key: string) => ((await expired(key)) ? null : readFile(file(key)).catch(ignoreMissing));

  /** Écriture atomique : un fichier n'est jamais lu à moitié écrit. */
  const write = async (path: string, value: string | Uint8Array) => {
    const temp = `${path}.${randomUUID()}.tmp`;
    await writeFile(temp, value, { mode: 0o600 });
    await rename(temp, path);
  };

  return {
    getText: async (key) => (await read(key))?.toString('utf8') ?? null,
    getBytes: async (key) => {
      const data = await read(key);
      return data ? new Uint8Array(data) : null;
    },
    async put(key, value, ttlSeconds) {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      if (ttlSeconds) await write(`${file(key)}.exp`, String(Date.now() + ttlSeconds * 1000));
      else await rm(`${file(key)}.exp`, { force: true });
      await write(file(key), value);
    },
    delete: remove,
    async list(prefix) {
      const names = (await readdir(directory).catch(ignoreMissing)) ?? [];
      const keys = names.filter((n) => !n.endsWith('.exp') && !n.endsWith('.tmp')).map(decodeURIComponent).filter((k) => k.startsWith(prefix));
      const alive = await Promise.all(keys.map(async (k) => ((await expired(k)) ? null : k)));
      return alive.filter((k): k is string => k !== null).sort();
    },
  };
}
