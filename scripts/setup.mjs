/** Crée le fichier .env avec un mot de passe administrateur et une clé de session aléatoires. */
import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) {
  console.log('Le fichier .env existe déjà : rien n’a été modifié.');
} else {
  const password = randomBytes(15).toString('base64url');
  writeFileSync(file, `ADMIN_PASSWORD=${password}\nSESSION_SECRET=${randomBytes(48).toString('base64url')}\nPORT=3000\n`, { mode: 0o600 });
  console.log(`Fichier .env créé.\n\nMot de passe administrateur : ${password}\n\nNotez-le : il se trouve aussi dans .env (à ne jamais partager).`);
}
