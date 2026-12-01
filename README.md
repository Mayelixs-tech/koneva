# Koneva — Application Mobile Tout-en-Un (React Native / Expo + Supabase)

**Connecté. Organisé. Vivant.**

Koneva réunit la messagerie temps réel, les notes vocales, les appels audio/vidéo, les statuts éphémères 24h, l'agenda (rendez-vous + tâches) et les réels dans une interface moderne aux couleurs **Bleu Royal (`#2355BE`)** en mode sombre et mode clair.

## 1. Démarrage local rapide

```bash
cd koneva-app
npm install
cp .env.example .env
npx expo start
```

Scannez le QR code avec **Expo Go** (Android ou iOS). Sans clés dans `.env`, l'application démarre automatiquement en **mode démonstration complet** avec des données interactives.

## 2. Configurer le backend gratuit (Supabase)

1. Créez un projet gratuit sur Supabase.
2. Ouvrez **SQL Editor** et exécutez le fichier `supabase/schema.sql`.
3. Copiez votre `Project URL` et votre `anon public key` dans `.env`.
4. (Optionnel) Ajoutez votre domaine public Cloudflare R2 et votre `AGORA_APP_ID` pour les médias et appels vidéo en production.

## 3. Envoyer le projet sur GitHub

```bash
cd koneva-app
git init
git add .
git commit -m "Initial commit: Koneva MVP (Expo + Supabase + Bleu Royal)"
git branch -M main
git remote add origin https://github.com/VOTRE-UTILISATEUR/koneva-app.git
git push -u origin main
```
