# PARIS RP : site officiel

Portail du serveur RolePlay Paris RP sur Roblox : site public, formulaire de candidature et administration sécurisée.

**Technologies :** React 19, TypeScript, Tailwind CSS 4, validation Zod, construction avec esbuild.
Les pages sont générées côté serveur (rapides et référençables). Les animations sont en CSS, avec respect de l’option « réduire les animations ».
Le même code fonctionne avec Node.js et avec Cloudflare Workers.

---

## 1. Installation

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent.

Ouvrez un terminal dans le dossier `paris-rp`, puis :

```bash
npm install        # installe les dépendances
npm run setup      # crée .env et affiche votre mot de passe administrateur
```

## 2. Lancer le site

```bash
npm run dev        # construit puis démarre le site
```

- Site : <http://localhost:3000>
- Administration : <http://localhost:3000/admin>

Après une modification du code, arrêtez avec `Ctrl + C` et relancez la commande.

| Commande | Rôle |
|---|---|
| `npm run build` | construit le site dans `dist/` |
| `npm start` | démarre le site déjà construit |
| `npm test` | construit et lance les tests de bout en bout |
| `npm run typecheck` | vérifie les types TypeScript |
| `npm run illustrations` | régénère les illustrations SVG (écrase celles de `public/images/`) |
| `npm run deploy` | met en ligne sur Cloudflare |

## 3. Mettre en ligne gratuitement (Cloudflare Workers)

Cloudflare propose une offre gratuite avec stockage persistant : vos actualités, images et candidatures sont conservées.

1. Créez un compte sur <https://dash.cloudflare.com>.
2. Dans le dossier du projet :
   ```bash
   npx wrangler@4 login
   npm run deploy
   ```
   Le premier déploiement crée l’espace de stockage `DATA` et affiche l’adresse du site (`https://paris-rp.<votre-compte>.workers.dev`). Si Wrangler demande de choisir un sous-domaine, acceptez et choisissez-le.
3. Définissez les deux secrets (saisis au clavier, jamais écrits dans le code) :
   ```bash
   npx wrangler@4 secret put ADMIN_PASSWORD     # 12 caractères minimum, long et unique
   npx wrangler@4 secret put SESSION_SECRET     # 32 caractères aléatoires minimum
   ```
   Pour générer une clé aléatoire : `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
4. Ouvrez `/admin` sur votre site et connectez-vous.

Facultatif : pour un nom de domaine personnel, ajoutez-le dans les réglages du Worker, puis définissez la variable `SITE_URL` (ajoutez `"vars": { "SITE_URL": "https://votre-domaine.fr" }` dans `wrangler.jsonc`).

Après chaque modification du code : `npm run deploy`.

**Limites de l’offre gratuite** (à vérifier, elles peuvent évoluer) : 100 000 requêtes et 10 ms de calcul par requête ([limites Workers](https://developers.cloudflare.com/workers/platform/limits/)) ; 100 000 lectures, 1 000 écritures par jour et 1 Go de stockage ([limites KV](https://developers.cloudflare.com/kv/platform/limits)).
Une modification peut mettre environ une minute à apparaître partout. Si Cloudflare signale des dépassements de temps de calcul, passez à l’offre payante ou utilisez Node.

### Autre solution : serveur Node (VPS, hébergeur Node)

```bash
npm install && npm run build && npm start
```

- Définissez `ADMIN_PASSWORD`, `SESSION_SECRET`, `SITE_URL`.
- Placez le site derrière un proxy HTTPS (Caddy, Nginx…) et mettez alors `TRUST_PROXY=1`. Sans HTTPS, le mot de passe circulerait en clair. Sans `TRUST_PROXY=1` derrière un proxy, tous les visiteurs partagent les mêmes limites d’envoi.
- `DATA_DIR` doit pointer vers un **disque persistant** et sauvegardé. Beaucoup d’offres gratuites effacent le disque à chaque redémarrage : vos contenus seraient perdus.
- Une seule instance du serveur par dossier de données.

Un hébergement purement statique (GitHub Pages, par exemple) ne convient pas : l’administration a besoin d’un serveur.

## 4. Modifier les contenus

### Depuis l’administration (recommandé)

Allez sur `/admin`, faites vos changements puis cliquez sur **Enregistrer**.

| Je veux… | Onglet |
|---|---|
| publier une actualité | Actualités : « Nouvelle actualité », remplir, cocher « Publié sur le site » |
| changer le slogan, la présentation, l’image d’accueil | Textes |
| modifier un métier et sa disponibilité | Métiers |
| ajouter des captures d’écran | Galerie : « Ajouter à la galerie », « Choisir une image » |
| renseigner l’équipe | Équipe |
| modifier la FAQ | FAQ |
| ouvrir ou fermer le recrutement | Recrutement |
| lire et traiter les candidatures | Candidatures |
| changer un lien officiel, remplir les mentions | Liens et mentions |
| sauvegarder ou restaurer les contenus | Sauvegarde |

Images : JPEG, PNG ou WebP. Elles sont redimensionnées et compressées automatiquement (les GIF animés ne sont pas gérés).

### Depuis les fichiers

- Textes de départ : `content/default.json` (puis reconstruire).
- Images : déposez-les dans `public/images/` et indiquez `/images/mon-image.jpg`.
- ⚠️ Dès le premier « Enregistrer » dans l’administration, le contenu enregistré remplace `default.json`. Continuez alors depuis l’administration.
- Image affichée lors d’un partage sur les réseaux : `public/images/partage.png` (1200 × 630).
- Couleurs et styles : `src/styles/main.css` (bloc `@theme`).

## 5. À faire avant l’ouverture

- [ ] Cliquer sur les quatre liens officiels. Vérifiez que l’invitation Discord n’expire pas.
- [ ] Indiquer la vraie disponibilité de chaque métier (par défaut : « à confirmer ») et masquer ceux qui ne sont pas prévus.
- [ ] Relire les textes et la FAQ.
- [ ] Remplacer les illustrations par des captures du jeu.
- [ ] Renseigner l’équipe.
- [ ] Remplir les mentions légales (responsable, contact, hébergeur) et relire la page Confidentialité. Beaucoup de joueurs sont mineurs : faites valider ces points par un adulte responsable.
- [ ] N’ouvrir le recrutement que lorsque quelqu’un traite les candidatures.

## 6. Sécurité

- Mot de passe et clé de session : secrets du serveur, absents du code envoyé au navigateur.
- Session de 8 heures dans un cookie signé, `HttpOnly`, `SameSite=Strict`, `Secure` en HTTPS.
- 5 tentatives de connexion par 15 minutes et par adresse IP (approximatif sur Cloudflare).
- Contrôle d’origine, validation de toutes les données, type des images vérifié, SVG refusé à l’envoi, en-têtes de sécurité.
- Candidatures : 3 envois par jour et par adresse, 500 au maximum, suppression automatique après 180 jours.

Limites connues : un seul compte administrateur partagé ; la déconnexion efface le cookie mais ne révoque pas une copie volée (changez `SESSION_SECRET` pour déconnecter tout le monde). Ne partagez le mot de passe qu’avec des personnes de confiance.

## 7. Architecture

```
content/default.json   contenus de départ
public/                images, polices, icônes
scripts/               construction, configuration, illustrations
src/shared/schema.ts   modèle et validation des contenus
src/components/        en-tête, pied de page, sections
src/pages/             pages et table des routes
src/client/            interactions du site et administration
src/server/            routes, authentification, stockage (fichiers ou KV)
tests/                 tests de bout en bout
```

### Ajouter plus tard

- **Page :** un composant dans `src/pages/`, un `case` dans `pages/index.tsx`, un lien dans `NAV`.
- **Connexion Roblox (OAuth 2.0) / espace joueur :** nouvelles routes dans `server/app.ts`, identifiants de l’application en secrets, sessions joueurs séparées de la session administrateur. Voir la documentation officielle Roblox pour les conditions d’accès.
- **Statistiques du jeu :** appel côté serveur à une source officielle, avec mise en cache. N’affichez rien si la donnée est indisponible.
- **Comptes staff multiples ou gros volume :** implémentez l’interface `Store` (`server/storage.ts`) sur une base de données.

## Crédits

Illustrations SVG originales générées par `scripts/illustrations.mjs`. Polices Italiana, Montserrat et Anton (licence SIL OFL, voir `public/fonts/`).

PARIS RP est un projet communautaire indépendant, non affilié officiellement à Roblox Corporation.
