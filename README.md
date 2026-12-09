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

Définissez `COLORIA_SITE_URL` à l’origine HTTPS du site au moment du build pour produire des URL Open Graph absolues.

## Configuration et contenu

- `src/data.ts` contient le bandeau, les coordonnées, les messages WhatsApp, les collections et le catalogue.
- `src/layout.tsx` contient l’en-tête, la recherche globale et le pied de page.
- `src/home.tsx` contient les sections éditoriales et la grille produit.
- `src/shop.tsx` contient les pages catalogue, catégorie, produit et les pages informatives.
- `src/routes.tsx` est partagé entre la navigation React Router et le prérendu.
- `src/prerender.tsx` et `scripts/prerender.mjs` produisent les pages statiques.
- `src/styles.css` contient le système visuel et les styles adaptatifs.
- `public/images/` contient le logo fourni et les visuels WebP générés pour la démonstration.

Avant une publication commerciale, vérifiez le numéro WhatsApp configuré et renseignez l’URL Instagram de la marque ainsi que ses coordonnées. Remplacez les références, tarifs et visuels de démonstration par le catalogue validé. Retirez les indications de démonstration des composants après validation du contenu, puis complétez les mentions légales et la politique de confidentialité dans `src/shop.tsx`.

Le catalogue est embarqué dans le site. Le panier conserve les références, variantes et quantités dans le navigateur. Les coordonnées de livraison saisies dans le formulaire sont ajoutées au message WhatsApp avec le récapitulatif. Le bouton Acheter ouvre le formulaire de paiement à la livraison depuis le catalogue. Sur la fiche du pack, le formulaire est directement intégré sous les détails. La commande directe conserve le panier en cours. « Confirmer la commande » affiche un récapitulatif des articles et des coordonnées, qui restent modifiables. « Confirmer sur WhatsApp » ouvre ensuite le message prérempli, que le client envoie depuis WhatsApp. Le site ne traite aucun paiement et ne maintient aucun stock.

## Technologies et dépôt

React, TypeScript, Vite, React Router, Lucide et CSS. Cormorant Garamond et DM Sans sont hébergées avec le site.

Dépôt GitHub : [fikraweb/coloria](https://github.com/fikraweb/coloria).
