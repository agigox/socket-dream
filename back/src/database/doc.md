Parcours authentification :

1. Inscription (sans mot de passe)

L’utilisateur s’inscrit via un formulaire avec les champs suivants :

- Prénom - firstname
- Nom - lastname
- Adresse email - email

Côté serveur :

Le système vérifie si un utilisateur avec cet email existe déjà :

    - Si aucun compte n’existe : un nouvel utilisateur est créé en base de données.

    - Si un compte existe mais n’est pas encore activé (isActive = 0) : l’utilisateur reçoit à nouveau un mail d’activation, comme s’il recommençait l’inscription.

- Le champ password est vide ou NULL.

- Le champ isActive est initialisé à 0.

- Un token unique d’activation est généré, avec une date d’expiration.

Ce token est enregistré en base (table password_resets).

Un email d’activation (init) est envoyé à l’adresse de l’utilisateur, avec un lien contenant le token : https://localhost:3000/reset-password?token=XYZ

2. Validation du compte (création du mot de passe)

L’utilisateur clique sur le lien reçu dans l’email.

    - Le token d’activation est extrait de l’URL (token=XYZ) puis envoyé au backend.

L'utilisateur accède à un formulaire pour :

Créer un mot de passe (première fois).

Côté serveur :

Vérifie que le token est valide et non expiré.

    Si c’est OK :

        - Le mot de passe est haché avec bcrypt.
        - Il est enregistré en base de données.

- Le champ isActive passe à 1 (compte activé).
- Le token est supprimé.
- Si ce n’est pas OK : une erreur est renvoyée et l’utilisateur ne peut pas activer son compte.

3. Connexion

L’utilisateur tente de se connecter avec :

- Son email
- Son mot de passe

Côté serveur :

- Vérifie que l’utilisateur existe.
- Vérifie que le mot de passe correspond.
- Vérifie que isActive === 1 :

- Si tout est bon → l’utilisateur est connecté.
- Si isActive === 0 → un message d’erreur s’affiche : « Votre compte n’est pas encore activé. »

4. Demande de réinitialisation de mot de passe

L’utilisateur clique sur « Mot de passe oublié » et entre son adresse email.

Côté serveur :

- Vérifie que l’email correspond à un utilisateur.

  Deux cas : - Compte activé (isActive = 1) : - Génère un token de réinitialisation. - Envoie un email de réinitialisation avec un lien contenant le token : https://localhost:3000/reset-password?token=XYZ

- Fonction utilisée : sendPasswordReset.
- Compte inactif (isActive = 0) :
- Génère un token d’activation.
- Envoie un email d’activation (comme à l’inscription).
- Fonction utilisée : sendPasswordInit.

5. Réinitialisation du mot de passe

L’utilisateur clique sur le lien reçu (réinitialisation ou activation).

- Le token est extrait de l’URL et transmis au backend.
- L’utilisateur accède à un formulaire pour :
  - Définir un nouveau mot de passe.

Côté serveur :

- Vérifie le token.
- Si valide :
  - Hache et met à jour le mot de passe.
  - Active le compte si besoin (isActive = 1).
  - Supprime le token utilisé.

Sinon : renvoie une erreur.
