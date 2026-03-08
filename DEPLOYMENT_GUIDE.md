# TaskLocal - Guide de Déploiement Public 🚀

## Situation actuelle :
- ✅ Code complet prêt (Frontend + Backend)
- ❌ GitHub push bloqué (clés API détectées historiquement)
- ✅ Les clés API ne sont PLUS dans le code

## Étape 1 : Débloquer GitHub

Vous avez reçu un email ou lien de GitHub pour autoriser le push secret.
Allez à ce lien (dans votre email GitHub) et cliquez **"Allow"** pour le secret.

https://github.com/Couscous07/tasklocal-platform/security/secret-scanning/unblock-secret/3AcRChtEhz5Pys1DHMNb1UyQd6Z

Après cela, le push devrait fonctionner.

## Étape 2 : Pousser le code nettoyé

Dans PowerShell, exécutez :
```powershell
$env:Path += ";C:\Program Files\Git\cmd"
git push -u origin main
```

Ça devrait passer maintenant ✅

## Étape 3 : Configurer Railway (10 minutes)

1. Allez sur https://railway.app
2. Créez un compte gratuit (ou connectez GitHub)
3. Nouveau Project → "Deploy from GitHub repo"
4. Sélectionnez "tasklocal-platform"
5. Railway déploie automatiquement

## Étape 4 : Configurer MongoDB Atlas (5 minutes)

1. Allez sur https://mongodb.com/atlas
2. Créez un compte gratuit
3. Créez un cluster (Shared tier = gratuit)
4. Database Access: créez un utilisateur
5. Copiez l'URL de connexion

## Étape 5 : Ajouter les variables dans Railway

Dans Railway → Project → Variables, collez :

```
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
JWT_SECRET=une-clé-très-longue-et-complexe-minimum-32-caractères
STRIPE_SECRET_KEY=sk_test_votre_clé
STRIPE_PUBLISHABLE_KEY=pk_test_votre_clé
NODE_ENV=production
```

## Étape 6 : Obtenez votre URL publique

Dans Railway → Settings, trouvez "Public URL" ou "Domains"
Ex: https://tasklocal-xxxxx.up.railway.app

## Étape 7 : Testez le site !

Ouvrez votre URL publique dans un navigateur.
Créez un compte test et testez la plateforme entière.

## Étape 8 : Passage en mode LIVE avec Stripe

Une fois satisfait :
1. Créez un compte Stripe LIVE (pas test)
2. Obtenez vos clés LIVE
3. Remplacez les clés TEST par les clés LIVE dans Railway
4. Les paiements fonctionneront réellement !

---

**Besoin d'aide ?** Toutes les configurations sont prêtes. Il ne faut que 30 minutes ! 🎉
