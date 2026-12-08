Je te propose une **démo de 10 minutes** autour d’une demande de garantie pour un **marché public belge**. Ce scénario montre les sous-listes du catalogue, le dépôt obligatoire et le formulaire conditionnel. Le point à faire ressortir est la reprise du parcours après un rafraîchissement, jusqu’aux champs saisis avant validation.

## Préparer la démo

Lance `npm run mock:api` et `npm run dev` dans deux terminaux depuis le dossier du POC. Ouvre l’application dans un nouvel onglet pour partir d’un brouillon vide. Prépare un petit PDF de démonstration et ouvre l’onglet **Réseau** du navigateur. [Commandes de démarrage](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/README.md)

## Déroulé à l’écran

| Temps | Ce que tu montres | Ce que tu expliques |
|---|---|---|
| 0–1 min | Ouvre l’application et repère `GET /api/session` dans Réseau. | Le front vérifie la présence d’un utilisateur avant d’ouvrir le brouillon. Une session absente affiche **Connexion requise**. |
| 1–2 min | **Livraison de biens ou de services → Marchés publics**. Rafraîchis la page. | Le catalogue vient de l’API. Une entrée avec des `children` ouvre une sous-liste, à n’importe quelle profondeur. Le rafraîchissement rouvre la liste en cours. |
| 2–3 min | Sélectionne **Marchés publics (Belgique)**. Depuis la présentation, clique sur **Retour**, puis resélectionne la garantie. | Une entrée terminale ouvre la Step 2. Le retour depuis cette page retrouve précisément la liste où le choix a été fait. |
| 3–5 min | Dans **Documents justificatifs**, clique sur **Suivant** avant le dépôt. Ajoute le PDF, attends qu’il apparaisse dans **Documents envoyés**, puis continue. | La règle vient du type de garantie. Le marché public exige un envoi accepté. Pour montrer le cas facultatif, **Garantie de bonne exécution** permet de continuer sans pièce. |
| 5–7 min | Choisis **Un tiers → Employé**. Saisis seulement le prénom, puis rafraîchis. Termine le formulaire et valide. | La relation détermine le sous-parcours. La reprise fonctionne sur les données partielles. **Mon entreprise** termine directement la Step 4. |
| 7–8 min | Utilise **Précédent** et **Suivant** du navigateur sur deux écrans déjà visités. | L’historique suit les étapes et sous-étapes tout en gardant l’adresse du portail. |

## Les choix techniques à expliquer

| Choix | Pourquoi dans ce POC |
|---|---|
| **Étapes indépendantes et registre du parcours** | Le registre donne l’ordre des écrans et leurs dépendances. Les règles propres à une étape restent dans son module. La Step 3 lit par exemple la garantie sélectionnée pour appliquer la règle de dépôt. [Registre des étapes](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/src/app/stepRegistry.ts) |
| **`MemoryRouter` et routes imbriquées** | Le portail garde la maîtrise de son URL. Les listes de la Step 1 et les branches de la Step 4 ont des routes internes distinctes. La synchronisation avec l’historique du navigateur permet d’utiliser ses boutons natifs. [Synchronisation de l’historique](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/src/app/BrowserHistory.tsx) |
| **Redux Toolkit, React Hook Form et Zod** | Redux Toolkit organise l’état des étapes qui en ont besoin. React Hook Form gère la saisie du formulaire employé. Zod valide les formulaires et les données lues depuis l’API ou le brouillon. [Gestion de l’état d’une étape](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/src/steps/stepState.tsx) |
| **IndexedDB et journal de session** | IndexedDB conserve le brouillon par étape. Le journal en `sessionStorage` garde temporairement les écritures en attente, ce qui permet de récupérer une saisie même si le rafraîchissement arrive juste après la modification. [Stockage du brouillon](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/src/app/draftStorage.ts) |
| **Mockoon et un préfixe API configurable** | Le navigateur effectue les appels HTTP, y compris le dépôt multipart. Mockoon permet de montrer un succès, un refus ou une indisponibilité, puis un réessai. En intégration, les appels utilisent le préfixe fourni par le portail. [Configuration Mockoon](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/stub-server/mockoon) |
| **Composants réutilisables et montage Yeoman** | Les champs, boutons et choix radio sont regroupés pour préparer leur raccordement à la bibliothèque Fortis. Le fichier `application.tsx` initialise Marvin et les traductions Yeoman avant de monter le parcours. [Montage Yeoman](/Users/wonder-dev/Dev/fortis/examples/bgfe-sp01-drafts/integration/yeoman/application.tsx) |

## Les points à préciser en conclusion

- **Périmètre.** Le POC va jusqu’à la validation locale de la Step 4. Pour un tiers, la branche **Employé** est celle qui dispose d’un formulaire complet. Mockoon conserve les références des pièces en mémoire pour la durée de sa session.
- **Nettoyage.** Une absence de session confirmée supprime le brouillon de l’onglet. La fonction `closeDraft()` est prête pour le futur bouton **Fermer**. Après la fermeture du dernier onglet, la purge IndexedDB se fait lors d’une prochaine ouverture connectée, avec un délai pour permettre la reprise après rafraîchissement.
- **Intégration Fortis.** Le montage a été testé dans une maquette Yeoman avec Marvin simulé. Les contrats de session, de catalogue et de dépôt, ainsi que l’intégration des composants Fortis, sont à valider sur le projet cible.

S’il ne te reste qu’une minute, montre **la saisie partielle dans la Step 4, puis le rafraîchissement**. C’est la manipulation qui rend le plus concret le travail sur la navigation et la sauvegarde du brouillon.