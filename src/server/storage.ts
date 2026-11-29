/**
 * Contrat de persistance. Deux implémentations : fichiers (Node) et Cloudflare KV.
 * Pour brancher une base de données, il suffit d'implémenter cette interface.
 */
export interface Store {
  getText(key: string): Promise<string | null>;
  getBytes(key: string): Promise<Uint8Array | null>;
  put(key: string, value: string | Uint8Array, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}
