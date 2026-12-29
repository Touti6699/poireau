# Poireau

Les repas de la semaine et leur liste de courses, partagés à deux grâce à un Google Sheet.

## 1. Le Google Sheet (sur ordinateur, une seule fois)

1. Crée un Google Sheet vide dans ton Drive.
2. Menu **Extensions > Apps Script**. Efface ce qui s'affiche, colle tout le contenu de `Code.gs`, enregistre.
3. En haut, choisis la fonction **installer** et clique sur **Exécuter**. Google demande une autorisation : comme le script est le tien, il affiche « Google n'a pas validé cette application ». Clique sur **Paramètres avancés**, puis **Accéder à…**. Les onglets Repas, Catégories, Semaine, Courses et Légumes apparaissent dans le Sheet.
4. **Déployer > Nouveau déploiement**, type **Application Web** :
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
5. Copie l'URL qui finit par `/exec`. C'est le lien de connexion.

## 2. L'application (GitHub Pages)

1. Crée un dépôt et envoie ces fichiers à la racine, sans sous-dossier :
   `index.html`, `sw.js`, `manifest.webmanifest`, `icone-180.png`, `icone-192.png`, `icone-512.png`, `icone-masque-512.png`.
2. **Settings > Pages > Deploy from a branch**, branche `main`, dossier `/ (root)`.
3. Ouvre l'adresse `https://ton-compte.github.io/ton-depot/` sur ton téléphone. Dans Chrome : menu ⋮ > **Ajouter à l'écran d'accueil** > **Installer**.

## 3. Se connecter à deux

1. Dans l'application, touche ton initiale en haut à droite, colle le lien `/exec`, puis **Connecter**. L'application propose de copier les repas du téléphone dans le Sheet.
2. Touche **Inviter quelqu'un** et envoie le lien. La personne l'ouvre, tape son prénom, et c'est tout.
   Sur iPhone, l'application installée ne partage pas toujours ses données avec Safari : si elle redemande une connexion, il suffit d'y coller le lien d'invitation.

## À savoir

- **Le lien `/exec` sert de clé** : toute personne qui l'a peut lire et modifier les repas et les courses. Ne le mets pas dans GitHub. Pour le changer : Déployer > Gérer les déploiements > archiver, puis nouveau déploiement.
- **Tu peux remplir le Sheet à la main.** Dans Repas, il suffit du nom, des catégories et des ingrédients séparés par des virgules : `Poireaux (3), Crème (20 cl), Riz`. Laisse la colonne `id` vide, le script la remplit.
- **Les légumes sont reconnus d'après le nom de l'ingrédient.** Les corrections faites avec la feuille verte sont dans l'onglet Légumes et valent pour toutes les recettes.
- **Si tu modifies `Code.gs`** : Déployer > Gérer les déploiements > crayon > Version : Nouvelle version. Un « Nouveau déploiement » donnerait une autre URL.
- **Si tu modifies `index.html`** : envoie-le sur GitHub, l'application se met à jour à l'ouverture suivante.
- La partie « Logique » est identique dans `index.html` et `Code.gs`. Toute modification doit être faite des deux côtés.
