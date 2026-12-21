# devis-rapide

Appli de devis pour artisan : on dicte ou tape les travaux, l'appli chiffre le devis à partir d'une grille de prix, ajoute les mentions obligatoires et produit un PDF. Fiches clients, historique des devis, réglages de l'entreprise (micro-entrepreneur, EI, SARL, SAS…, avec ou sans TVA).

L'appli est un site statique installable sur l'écran d'accueil (PWA). Elle fonctionne hors ligne et enregistre tout sur l'appareil, sans compte ni serveur.

## Contenu

| Dossier | Rôle |
|---|---|
| `docs/` | Le site prêt à héberger (ce que le téléphone charge) |
| `app/index.html` | La page source de l'appli |
| `src/local.js` | Stockage sur l'appareil, partage des fichiers, sauvegarde et restauration |
| `src/sw.js` | Fonctionnement hors ligne |
| `build.py` | Reconstruit `docs/` à partir de `app/` et `src/` |

Après une modification de `app/` ou `src/` :

```bash
python3 build.py
```

Puis augmenter le numéro de `CACHE` dans `src/sw.js` (par exemple `devis-v2`) pour que les téléphones prennent la nouvelle version.

## Mettre en ligne

Le site doit être servi en HTTPS. Deux façons simples :

- **GitHub Pages** : Settings → Pages → Source « Deploy from a branch », branche `main`, dossier `/docs`. Sur un compte GitHub gratuit, Pages exige que le dépôt soit public.
- **Netlify ou Cloudflare Pages** : connecter ce dépôt (il peut rester privé) et indiquer `docs` comme dossier à publier, sans commande de build.

## Installer sur un téléphone

- **iPhone** : ouvrir l'adresse dans Safari, bouton Partager, « Sur l'écran d'accueil ».
- **Samsung / Android** : ouvrir l'adresse dans Chrome, menu, « Installer l'application ».

## Données

Clients, devis, grille de prix et fiche entreprise restent sur l'appareil. Il n'y a pas de synchronisation entre appareils : utiliser « Exporter une sauvegarde » et « Restaurer une sauvegarde » dans l'onglet Mon entreprise.
