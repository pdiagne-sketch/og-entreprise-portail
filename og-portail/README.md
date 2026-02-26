# OG Entreprise — Guide de Déploiement

## Prérequis ✅
- [x] Compte Supabase créé (tables SQL exécutées)
- [x] Compte GitHub créé (pdiagne-sketch)
- [x] Compte Vercel créé

---

## ÉTAPE 1 — Créer le dépôt GitHub (5 min)

1. Va sur **github.com** et connecte-toi
2. Clique le bouton vert **"New"** (ou va sur github.com/new)
3. Remplis :
   - Repository name : **og-entreprise-portail**
   - Description : Portail de gestion OG Entreprise
   - Sélectionne **Public**
   - Ne coche RIEN d'autre (pas de README, pas de .gitignore)
4. Clique **"Create repository"**
5. Tu verras une page avec des instructions — garde-la ouverte

---

## ÉTAPE 2 — Envoyer le code sur GitHub (5 min)

### Option A : Depuis ton ordinateur (recommandé)

1. Installe Git si ce n'est pas fait : https://git-scm.com/downloads
2. Télécharge et décompresse le dossier du projet que Claude t'a préparé
3. Ouvre un terminal dans le dossier du projet et tape ces commandes :

```bash
git init
git add .
git commit -m "Premier déploiement du portail OG Entreprise"
git branch -M main
git remote add origin https://github.com/pdiagne-sketch/og-entreprise-portail.git
git push -u origin main
```

### Option B : Directement sur github.com (plus simple)

1. Sur la page du repo, clique **"uploading an existing file"**
2. Glisse-dépose tous les fichiers du projet
3. Clique **"Commit changes"**

**IMPORTANT** : N'oublie pas de créer manuellement le fichier `.env` (il ne sera pas dans le repo pour des raisons de sécurité)

---

## ÉTAPE 3 — Déployer sur Vercel (5 min)

1. Va sur **vercel.com** et connecte-toi
2. Clique **"Add New" → "Project"**
3. Tu verras ton repo GitHub **og-entreprise-portail** → clique **"Import"**
4. Dans les paramètres :
   - **Framework Preset** : Vite
   - **Root Directory** : laisse vide
   - Ouvre **"Environment Variables"** et ajoute :
     - Name: `VITE_SUPABASE_URL`
     - Value: `https://bbvucoqdkbrjrcfnddpr.supabase.co`
     - Clique "Add"
     - Name: `VITE_SUPABASE_ANON_KEY`
     - Value: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJidnVjb3Fka2JyanJjZm5kZHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxMjQyMjYsImV4cCI6MjA4NzcwMDIyNn0.tqajKr0K2OoHYYz5lx-Xq1YH01TIc_qzfHByhXmYDgE`
     - Clique "Add"
5. Clique **"Deploy"**
6. Attends 1-2 minutes... 🚀
7. Vercel te donne un lien du type : **og-entreprise-portail.vercel.app**

---

## ÉTAPE 4 — Configurer Supabase pour accepter ton domaine (2 min)

1. Va dans ton projet Supabase
2. **Authentication → URL Configuration**
3. Dans **Site URL**, mets ton URL Vercel (ex: `https://og-entreprise-portail.vercel.app`)
4. Dans **Redirect URLs**, ajoute aussi cette URL
5. Sauvegarde

---

## ÉTAPE 5 — Tester ! 🎉

1. Ouvre ton lien Vercel
2. Crée ton compte admin avec ton email
3. Connecte-toi
4. Ajoute tes employés, projets, et transactions

---

## Problèmes fréquents

**"Invalid API key"** → Vérifie que les variables d'environnement sont bien configurées dans Vercel

**Email de confirmation pas reçu** → Regarde dans tes spams, ou va dans Supabase → Authentication → Users → Add user pour créer le compte manuellement

**Erreur 403 sur les données** → Les politiques RLS (Row Level Security) bloquent. Va dans Supabase → SQL Editor et exécute :
```sql
-- Temporairement, pour tester :
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE absences DISABLE ROW LEVEL SECURITY;
ALTER TABLE projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
```
(On remettra la sécurité une fois que tout fonctionne bien)

---

*Guide préparé pour OG Entreprise — Février 2026*
