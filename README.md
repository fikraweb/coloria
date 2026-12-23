# COLORIA

Vitrine francophone pour une boutique marocaine de matériel artistique. Le site présente huit collections, un catalogue avec recherche et filtres, et des fiches produit avec galerie et demande de renseignements via WhatsApp.

## Installation et commandes

Prérequis : Node.js 22.12 ou version ultérieure et npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Le build vérifie les types, compile les ressources et prégénère l’accueil, le catalogue, les collections, les fiches produit et les pages légales. Déployez le dossier `dist/` sur un hébergeur statique, avec prise en charge des fichiers `index.html` de chaque répertoire et de `404.html`. Sur Vercel, la configuration du dépôt sélectionne la commande de build et le dossier de sortie. Sur Netlify, utilisez `npm run build` et publiez `dist`.

### Cloudflare Workers

Pour le Worker `coloria` connecté à GitHub, utilisez la racine du dépôt, `npm run build` comme commande de compilation et `npx wrangler deploy` comme commande de déploiement. Le fichier `wrangler.jsonc` pointe vers `dist/`, préserve les URL sans barre oblique finale et sert `404.html` pour les routes inconnues.

```sh
npm run build
npx wrangler deploy --dry-run
```

Le Worker utilise la base D1 `coloria-store`, liée sous le nom `DB`. Wrangler peut créer la base au premier déploiement si le jeton de build dispose des permissions D1. Si la création automatique est indisponible, créez la base dans Cloudflare et associez son identifiant à la déclaration D1 de `wrangler.jsonc`. Le Worker initialise ses tables lors du premier appel.

### Administration

Dans Cloudflare, ouvrez **Workers & Pages → coloria → Settings → Variables and Secrets**, puis ajoutez `ADMIN_PASSWORD` en tant que **Secret** de production. Utilisez un mot de passe d’au moins 12 caractères. La page `/admin` permet ensuite de voir les commandes, changer leur statut, gérer les produits et modifier le bandeau et les coordonnées. Pour changer le mot de passe, remplacez le secret dans Cloudflare.

Pour tester la boutique et l’administration avec une base locale, utilisez `npm run build`, puis `npx wrangler dev`. Renseignez le secret de test dans un fichier local `.dev.vars`. Le mode de prévisualisation statique de Vite permet de relire les pages, tandis que l’administration et l’enregistrement des commandes passent par le Worker.

Les nouvelles demandes sont enregistrées dans D1 dès « Confirmer la commande », même si le client ne poursuit pas sur WhatsApp. La réception du message reste à vérifier avant de marquer la commande comme confirmée. Les anciennes conversations WhatsApp ne sont pas importées.

## Référencement

Le domaine canonique est `https://coloriastudio.ma` dans `src/seo.ts`. Le build produit les pages HTML, `robots.txt` et une copie statique de `sitemap.xml`. Le Worker actualise le sitemap à partir du catalogue D1 et génère les fiches modifiées depuis l’administration. Les produits de démonstration sont exclus du sitemap et portent la directive `noindex`.

Après un changement de domaine, vérifiez les URL canoniques, les images Open Graph et le sitemap puis soumettez `/sitemap.xml` dans Google Search Console.

## Configuration et contenu

- `src/data.ts` contient le bandeau, les coordonnées, les messages WhatsApp, les collections et le catalogue.
- `src/layout.tsx` contient l’en-tête, la recherche globale et le pied de page.
- `src/home.tsx` contient les sections éditoriales et la grille produit.
- `src/shop.tsx` contient les pages catalogue, catégorie, produit et les pages informatives.
- `src/routes.tsx` est partagé entre la navigation React Router et le prérendu.
- `src/prerender.tsx` et `scripts/prerender.mjs` produisent les pages statiques.
- `src/styles.css` contient le système visuel et les styles adaptatifs.
- `public/images/` contient le logo fourni et les visuels WebP générés pour la démonstration.

## Vérifications avant remise

- Les références cochées « Produit de démonstration » restent dans l’administration. Décochez la case uniquement après validation du prix, du stock et des visuels. Les collections sans référence publiée proposent un contact WhatsApp.
- Validez dans l’administration les coordonnées, le prix sur demande des estompes et les éditions de packs. Vérifiez le compte WhatsApp destinataire avec le propriétaire.
- Faites valider par le propriétaire les mentions légales et la confidentialité, notamment son identité juridique, son adresse, les identifiants applicables et la durée de conservation des données. Vérifiez aussi les conditions de livraison, de retour et de vente.
- Pour tester avec une base isolée, lancez `npm run build` puis `npx wrangler dev --local --port 8872 --persist-to /tmp/coloria-qa` avec un mot de passe local dans `.dev.vars`. Dans un second terminal, définissez `QA_PASSWORD` avec la même valeur locale puis lancez `node scripts/check-store.mjs`. Ce test crée une commande locale, la modifie, contrôle le montant et modifie son statut. Ne pas utiliser de secret de production.

Le panier conserve les références, variantes et quantités dans le navigateur. Les coordonnées de livraison saisies dans le formulaire sont ajoutées au message WhatsApp avec le récapitulatif. La fiche de chaque pack intègre le formulaire de paiement à la livraison. La commande directe conserve le panier en cours. « Confirmer la commande » enregistre la demande et affiche un récapitulatif. Tant que la demande est nouvelle, modifier les coordonnées puis confirmer met à jour la même commande. « Confirmer sur WhatsApp » ouvre ensuite le message prérempli, que le client envoie depuis WhatsApp. Le site ne traite aucun paiement et ne maintient aucun stock.

## Technologies et dépôt

React, TypeScript, Vite, React Router, Lucide et CSS. Cormorant Garamond et DM Sans sont hébergées avec le site.

Dépôt GitHub : [fikraweb/coloria](https://github.com/fikraweb/coloria).
