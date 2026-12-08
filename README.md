# bgfe-sp01

POC en français du parcours de demande de garantie bancaire pour Fortis.

## Lancer la démo

Depuis le dossier `examples/bgfe-sp01-drafts`, avec Node.js 24.

```sh
npm ci
npm run mock:api
```

Dans un second terminal, depuis le même dossier.

```sh
npm run dev
```

Ouvrir l’adresse affichée par Vite, généralement [http://localhost:5173](http://localhost:5173). Une nouvelle ouverture dans un onglet indépendant démarre un nouveau brouillon.

## Parcours de présentation

1. Depuis le catalogue, choisir **Livraison de biens ou de services**, puis **Marchés publics**. Rafraîchir la page pour retrouver cette sous-liste.
2. Choisir **Marchés publics (Belgique)**. Depuis la présentation, **Retour** rouvre la liste du choix. Resélectionner la garantie puis continuer.
3. Envoyer un PDF, un JPEG ou un PNG de démonstration de 10 Mo maximum. Cette garantie exige un envoi accepté. Pour montrer le parcours facultatif, choisir **Garantie de bonne exécution**.
4. Choisir **Un tiers**, puis **Employé**. Saisir une partie des coordonnées et rafraîchir la page pour retrouver la saisie. Le choix **Mon entreprise** permet de terminer l’étape directement.

Les boutons **Précédent** et **Suivant** du navigateur parcourent les écrans déjà visités. Depuis la première entrée du POC dans l’historique, **Précédent** revient à la page d’origine.

## Structure

- [Application](src/app) pour le composant d’entrée, la navigation et la reprise du brouillon.
- [Registre du parcours](src/app/stepRegistry.ts) pour l’ordre des étapes et leurs dépendances. Les sous-routes des étapes 1 et 4 utilisent le même `MemoryRouter`.
- [Contrôle de session](src/session) avant le chargement du parcours et du brouillon. Mockoon fournit un utilisateur de démonstration par défaut.
- [Stockage du brouillon](src/app/draftStorage.ts) dans IndexedDB, avec un journal de session pour reprendre après un rafraîchissement immédiat.
- [Configuration Mockoon](stub-server/mockoon) avec des fichiers séparés pour les routes et les données. Mockoon conserve les références des documents en mémoire pour la durée de la session du serveur.

## Fermeture du brouillon

Le parcours conserve ses données dans IndexedDB et reprend le brouillon de l’onglet après un rafraîchissement. Lorsque le contrôle confirme une absence de session, les données locales du brouillon de l’onglet sont effacées.

Le futur bouton **Fermer** pourra appeler la fonction `closeDraft` exportée par [`src/app`](src/app/index.tsx). Attendre sa promesse avant de quitter le parcours pour laisser la suppression IndexedDB se terminer.

À la fermeture d’un onglet, le navigateur libère son verrou. Avec Web Locks, un autre onglet connecté ou la prochaine ouverture connectée efface les brouillons restés sans verrou après un délai de reprise. Si le dernier onglet ferme, la suppression IndexedDB se fait donc à la prochaine ouverture connectée.

## Intégration dans le projet Yeoman

Copier les dossiers `app`, `components`, `helpers`, `session`, `steps`, `styles` et `types` directement dans le `src` du projet Fortis. Ajouter les fichiers de `types` à ceux déjà présents. Les deux fichiers `src/index.tsx` et `src/index.html` du POC servent au lancement autonome. Utiliser les points d’entrée générés par Yeoman pour le projet Fortis.

Copier le [fichier `application.tsx` complet](integration/yeoman/application.tsx) dans le `src` du projet Fortis. Il exporte `Application`, charge les traductions depuis le dossier `src/labels` fourni par Yeoman, appelle `I18n.init({ translations })`, puis monte le parcours. Le montage React et la configuration du portail sont pris en charge par le `src/index.tsx` de Yeoman.

`apiPrefix` désigne la base qui précède `session`, `guarantee-types` et `guarantee-documents`. Le POC autonome utilise `/api`. Le portail peut fournir sa base via `data-api-prefix`. Si son contrat de session diffère, fournir la fonction `loadCurrentUser`, qui reçoit un `AbortSignal` et renvoie `{ id }` ou `null`.

Vérifier les versions des dépendances du module dans le [manifest du POC](package.json) avant leur ajout au projet Fortis. Pour la démo, les fragments Mockoon peuvent être ajoutés dans `stub-server/mockoon`. Le `stub-server` généré, la configuration Vite et le mécanisme de traduction du portail ont leurs propres contrats.

## Vérifications

```sh
npm run build
npm run mock:check
```

Pour simuler une indisponibilité du catalogue avec Mockoon en cours d’exécution.

```sh
curl -i -H 'X-Mock-Scenario: unavailable' http://127.0.0.1:3100/api/guarantee-types
```

Pour simuler une session sans utilisateur ou une session expirée.

```sh
curl -i -H 'X-Mock-Scenario: anonymous' http://127.0.0.1:3100/api/session
curl -i -H 'X-Mock-Scenario: unauthorized' http://127.0.0.1:3100/api/session
```
