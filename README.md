# Mimshach Isoko — code autonome (Render gratuit + Neon gratuit)

Marketplace généraliste pour tout le Burundi. Reconstruction de l'application
Mimshach Isoko comme code autonome, pour pouvoir la mettre en ligne avec une
adresse publique.

**Modèle (décidé par Gautier) :** pas de commission. Le vendeur paie
10 000 FBu par annonce (30 jours). L'acheteur ne paie rien et n'a pas besoin
de compte. Description, adresse, contact et prix visibles par tous.
Paiement manuel Lumicash/EcoCash, vérifié par l'admin avant publication.

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `package.json` | Dépendances : `express`, `pg`, `bcryptjs`. Démarrage : `npm start` (`node server.js`). |
| `server.js` | Toute l'API (comptes, annonces, paiement déclaré, vérification admin, réglages, réinitialisation) + fichiers statiques. |
| `schema.sql` | Création des 6 tables Postgres + réglages par défaut (10 000 FBu, 30 jours, 67 304 753). |
| `public/index.html`, `public/style.css`, `public/app.js` | Le frontend : accueil publique, détail, Vendre, Mes annonces, Compte, Admin. Français simple, bleu profond du logo. |
| `public/logo.jpg` | Le logo fourni par Gautier lui-même (utilisé tel quel, jamais remplacé). |
| `render.yaml` | Déploiement Render en un clic (service web `mimshach-isoko`). |
| `.env.example` | Variables d'environnement à définir. |
| `package-lock.json` | Versions exactes des dépendances (installées et testées). |

## Ce qui a été testé (le 06/12/2026, en local)

- `node --check` sur `server.js` et `public/app.js` : OK.
- **Test de bout en bout contre un vrai Postgres 16 local : 25 vérifications, 25 OK, 0 erreur serveur.**
  Parcours complet : santé, réglages par défaut, premier compte = admin,
  normalisation du numéro (`+257 67 304 753` = `67304753` = même compte),
  doublon → 409 avec le message exact, erreurs de connexion exactes en
  français, création d'annonce avec photo (code `MB-XXXXXX`), invisibilité
  avant paiement, déclaration avec référence + capture, l'admin voit la
  référence et la capture, vérification → annonce publique avec photo,
  demande de réinitialisation → approbation → temporaire `Isoko-XXXXXX` →
  login temporaire → changement de mot de passe imposé → nouveau mot de passe.
- Sans base de données : le serveur démarre quand même, sert la page
  d'accueil (200), et chaque `/api/*` répond
  « Base de données non configurée. Définissez DATABASE_URL. »

**Reste à tester après le déploiement :** le même parcours complet sur
l'adresse publique Render (avec la base Neon).

## Déploiement — étapes

### Étape 1 — Créer la base Neon (gratuit, 0 FBu)

1. Créer un compte sur https://neon.tech (gratuit, sans carte).
2. Créer un projet (par exemple `mimshach-isoko`), base `mimshach`.
3. Copier la **chaîne de connexion** (elle ressemble à
   `postgresql://...@...neon.tech/mimshach?sslmode=require`).
4. Appliquer le schéma, une seule fois, par exemple depuis un terminal :
   `psql "VOTRE_CHAINE_NEON" -f schema.sql`
   (ou coller le contenu de `schema.sql` dans l'éditeur SQL du tableau de
   bord Neon et l'exécuter).

### Étape 2 — Mettre le code sur GitHub (gratuit)

1. Créer un compte GitHub (gratuit) si besoin, puis un dépôt
   (par exemple `mimshach-isoko`).
2. Dans ce dossier :
   ```
   git init
   git add .
   git commit -m "Mimshach Isoko v1"
   git remote add origin https://github.com/VOTRE_NOM/mimshach-isoko.git
   git push -u origin main
   ```
   (Ne jamais envoyer le fichier `.env` : il n'existe pas ici, et
   `.gitignore` l'exclut.)

### Étape 3 — Créer le service sur Render (gratuit, 0 FBu, sans carte)

1. Créer un compte sur https://render.com (gratuit, sans carte).
2. **New → Web Service** → choisir le dépôt GitHub `mimshach-isoko`.
   Ou utiliser `render.yaml` (Blueprint) : **New → Blueprint**, le fichier
   est déjà dans le dépôt.
3. Vérifier : Build Command `npm install`, Start Command `node server.js`.
4. Variables d'environnement :
   - `DATABASE_URL` = la chaîne de connexion Neon (copiée à l'étape 1).
   - `SESSION_SECRET` = une longue chaîne secrète au hasard (Render peut
     la générer avec « Generate »).
   - `NODE_ENV` = `production`.
5. **Create Web Service.** Render donne une adresse gratuite, par exemple
   `https://mimshach-isoko.onrender.com`. C'est l'adresse publique à partager.

### Étape 4 — Premier usage (données à recréer)

L'application démarre **vide** : les données actuelles (1 compte, 1 annonce)
ne sont pas transférées automatiquement.

1. Ouvrir l'adresse Render et **créer le compte admin en premier**
   (nom : Niyonizigiye Gautier, téléphone : 67 304 753) — le premier compte
   créé devient admin.
2. Vérifier dans **Admin → Réglages** : 10 000 FBu, 30 jours,
   numéro de plateforme 67 304 753.
3. Recréer l'annonce voiture (photos à renvoyer : elles sont dans
   l'ancienne application et ne peuvent pas être récupérées).
4. Tester le parcours complet : annonce → paiement déclaré → vérification
   admin → annonce publique.

## Limites connues du gratuit (à connaître)

- **Render gratuit s'endort après 15 minutes sans visiteur.** Quand
  quelqu'un ouvre le lien, l'application se réveille toute seule ; le
  visiteur attend environ 30 secondes la première fois. Personne n'a besoin
  d'intervenir.
- **Astuce gratuite pour la garder réveillée :** UptimeRobot gratuit
  (50 surveillances, vérification toutes les 5 minutes, sans carte) qui
  vérifie l'adresse régulièrement — chaque visite la garde réveillée.
- Quand l'argent rentre (2 annonces par mois ≈ 15 000 FBu), passer à
  l'hébergement payant (Railway ~5 $/mois ou Render payant) : l'application
  ne dort plus.
- **Nom de domaine et e-mails (Resend) : pas nécessaires pour l'instant.**
  Render donne déjà une adresse gratuite, et l'application n'envoie aucun
  e-mail (la réinitialisation du mot de passe se fait manuellement par
  l'admin, qui communique le temporaire par téléphone). Les deux pourront
  s'ajouter plus tard.

## Détails techniques

- Photos des annonces et capture de paiement : stockées en base64 dans
  Postgres, jamais sur disque (le disque de Render gratuit est effacé à
  chaque redéploiement).
- Mots de passe hachés avec `bcryptjs` (jamais lisibles, même par
  l'admin). Requêtes SQL paramétrées uniquement.
- SSL Postgres : activé quand l'URL le demande (`sslmode=require`, comme
  Neon) ou quand l'hôte n'est pas local ; désactivé en local
  (`localhost` / `127.0.0.1`) pour permettre les tests.
- Numéros : normalisés (espaces et `+257` ignorés) ; après normalisation,
  8 chiffres. Affichage : `67 304 753`.
- Le mot de passe temporaire après approbation admin invalide les sessions
  existantes de l'utilisateur (il doit se reconnecter avec le temporaire).
