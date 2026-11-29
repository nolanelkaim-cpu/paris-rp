export type Issue = { path: string; message: string };
export class ApiError extends Error {
  constructor(public status: number, message: string, public issues: Issue[] = []) {
    super(message);
  }
}

export async function api<T>(route: string, method = 'GET', body?: unknown): Promise<T> {
  const isFile = body instanceof Blob;
  const response = await fetch(`/api/admin/${route}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': isFile ? body.type : 'application/json' },
    body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(0, 'Serveur injoignable. Vérifiez votre connexion.');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(response.status, data?.error ?? `Erreur ${response.status}.`, data?.issues);
  return data as T;
}

/** Réduit et compresse l'image dans le navigateur avant l'envoi. */
export async function uploadImage(file: File, maxSide = 1920) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ApiError(415, 'Fichier image illisible.');
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const encode = (type: string) => new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), type, 0.84));
  let blob = await encode('image/webp');
  if (blob.type !== 'image/webp') blob = await encode('image/jpeg');
  return (await api<{ url: string }>('media', 'POST', blob)).url;
}
