# Poireau

Les repas de la semaine et leur liste de courses, partagés à deux grâce à un Google Sheet.

## Utiliser l'application

Ouvre la page dans Chrome, puis menu ⋮ > **Ajouter à l'écran d'accueil** > **Installer**. Sans rien faire d'autre, les repas restent sur le téléphone.

## Créer sa propre base partagée

Dans l'application : **Réglages > Créer ma base**. Les étapes sont guidées et le script se copie avec un bouton. En résumé :

1. Colle `Code.gs` dans un nouveau projet Apps Script (https://script.new) et enregistre.
2. **Déployer > Nouveau déploiement > Application Web**, exécuter en tant que **Moi**, accès **Tout le monde**. Accepte l'autorisation : Google affiche un avertissement car c'est un script personnel, passe par **Paramètres avancés**.
3. Colle l'URL qui finit par `/exec` dans l'application. Le Google Sheet « Poireau - Repas et courses » est créé dans ton Drive à ce moment-là.
4. **Inviter quelqu'un** envoie un lien. La personne l'ouvre, tape son prénom, et c'est tout.
   Sur iPhone, l'application installée ne partage pas toujours ses données avec Safari : si elle redemande une connexion, colle-y le lien d'invitation.

Chaque base est indépendante : le script et le Sheet appartiennent au compte Google qui les a créés.

## Héberger sa propre copie de l'application (facultatif)

Copie ce dépôt, puis **Settings > Pages > Deploy from a branch**, branche `main`, dossier `/ (root)`. Le dépôt doit être public avec un compte GitHub gratuit.

## À savoir

- **Le lien `/exec` sert de clé** : toute personne qui l'a peut lire et modifier les repas et les courses. Ne le mets pas dans GitHub. Pour le changer : Déployer > Gérer les déploiements > archiver, puis nouveau déploiement.
- **Tu peux remplir le Sheet à la main.** Dans Repas, il suffit du nom, des catégories et des ingrédients séparés par des virgules : `Poireaux (3), Crème (20 cl), Riz`. Laisse la colonne `id` vide, le script la remplit.
- **Les légumes sont reconnus d'après le nom de l'ingrédient.** Les corrections faites avec la feuille verte sont dans l'onglet Légumes et valent pour toutes les recettes.
- **Si tu modifies `Code.gs`** : Déployer > Gérer les déploiements > crayon > Version : Nouvelle version. Un « Nouveau déploiement » donnerait une autre URL.
- **Si tu modifies `index.html`** : envoie-le sur GitHub, l'application se met à jour à l'ouverture suivante.
- La partie « Logique » est identique dans `index.html` et `Code.gs`. Toute modification doit être faite des deux côtés.
