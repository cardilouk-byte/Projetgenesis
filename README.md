# PROJECT GENESIS

**Autonomous AI Software Factory** — transformer une description en application complète, de la première idée jusqu'à la livraison.

Plateforme desktop **Windows 10/11** (Tauri v2), local-first, sans abonnement cloud obligatoire. Langues visées : français, anglais, créole haïtien.

## Stack technique

| Couche | Technologie |
|--------|-------------|
| Desktop | Tauri v2 (Rust) |
| Frontend | React 18 + TypeScript + Vite + TailwindCSS + Zustand |
| Backend | Python 3.12 + FastAPI + WebSocket |
| Base de données | SQLite + SQLAlchemy |
| IA (phase 3) | Provider-agnostic : Ollama local + APIs compatibles OpenAI |

## Structure

```text
PROJECT-GENESIS/
├── src-tauri/          # Desktop Tauri (Rust)
├── frontend/           # React + TypeScript + Vite + Tailwind
├── backend/            # FastAPI + SQLite
│   ├── api/            # Routes REST (projets, fichiers, IA)
│   ├── ai/             # Providers, prompts, contexte, settings
│   ├── core/           # Configuration, sécurité workspace
│   └── database/       # Modèles SQLAlchemy (Project, Activity, AISettings)
├── workspace/          # Projets utilisateurs (données locales, non versionnées)
├── tests/
├── package.json        # Scripts racine + CLI Tauri
├── .env.example
└── README.md
```

## Plan de développement (phases)

| Phase | Contenu | État |
|-------|---------|------|
| 1 | Fondations : layout 24 onglets, thème, backend, CRUD projets | **Livrée** |
| 2 | Gestion de projets réelle : explorer de fichiers, historique | **Livrée** |
| 3 | Moteur IA local (Ollama) : architect, requirements, chat streaming | **Livrée** |
| 4 | Code Studio (Monaco), terminal sécurisé, Database Studio, agents (orchestration) | **Livrée** |
| 5 | Tests, debug, deployment (build Windows) | À venir |
| 6 | Workflows visuels, UI/UX designer, API center, sécurité, intégrations | À venir |

## État réel — Phase 1

Fonctionnel et vérifié :

- Layout complet : barre supérieure, sidebar 24 onglets navigables, panneau Genesis AI, barre de statut.
- Thème sombre/clair persisté (localStorage), sidebar repliable.
- Backend FastAPI : `GET /api/health`, CRUD `/api/projects`, WebSocket `/ws`, CORS local.
- SQLite : tables créées au démarrage (`projects`, `activities`, `ai_settings`).
- Dashboard / New Project / My Projects branchés sur l'API **réelle** (états chargement, erreur, vide inclus).
- À la création d'un projet : ligne en base + dossier `workspace/project-<id>/` créé sur disque.

## État réel — Phase 2

- **File Explorer réel** : arborescence du workspace projet, création de fichiers/dossiers,
  lecture et édition de contenu (sauvegarde explicite), renommage, suppression avec confirmation.
- **Sécurité** : chemins bloqués hors du workspace projet (`..`, absolu, liens symboliques),
  suppression de la racine interdite, fichiers binaires > 1 Mo refusés à la lecture.
- **Project History réel** : journal des activités par projet (créations, ouvertures,
  modifications, renommages, suppressions) + flux global sur le Dashboard.
- Ouverture d'un projet journalisée (`project.opened`) ; la barre de statut affiche le
  nombre réel de fichiers du projet ouvert.
- Le disque est la source de vérité pour les fichiers (modèle `ProjectFile` retiré).

## État réel — Phase 3

- **AI Provider Manager** : provider Ollama local (détection via `/api/tags`) et provider
  compatible OpenAI (URL + clé API configurables). Configuration persistée en SQLite
  (`ai_settings`) ; la clé API est write-only : jamais renvoyée par l'API ni loggée.
- **Chat Genesis AI en streaming** : réponses token par token via `StreamingResponse`,
  arrêt possible en cours de génération, historique de session envoyé au modèle
  (contexte borné : 10 messages / 8000 caractères).
- **AI Architect** : analyse d'une idée en 9 sections techniques, générée en Markdown.
- **Requirements** : génération d'un cahier des charges en 15 sections + export `.md`.
- Si aucun modèle n'est choisi, le premier modèle disponible du provider est utilisé
  automatiquement. Erreurs provider affichées honnêtement dans l'interface.
- Vérification effectuée avec un **serveur Ollama factice** (stub local reproduisant
  `/api/tags` et `/api/chat` en NDJSON) : le client provider et le streaming sont testés
  de bout en bout. **À valider avec une vraie instance Ollama** sur votre machine
  (Settings → Tester la connexion).

## État réel — Phase 4

- **Code Studio réel** : éditeur **Monaco Editor** (moteur local, pas de CDN), coloration
  syntaxique par extension, multi-onglets avec indicateurs de modification non enregistrée,
  sauvegarde explicite via l'API fichiers.
- **Terminal réel** : exécution de commandes dans le dossier workspace du projet
  (timeout 30s, sortie bornée). Commandes système/destructives bloquées (`rm -rf /`,
  installations paquets, `sudo`…) ou soumis à confirmation explicite (`rm`, `drop`…).
  Chaque exécution est journalisée. **Filtre best-effort, pas un sandbox de sécurité complet**
  (durcissement prévu phase 6).
- **Database Studio réel** : bases SQLite dans le workspace projet, liste des tables et
  schéma, exécution d'une requête à la fois (200 lignes max), base créée si absente.
## État réel — Phase 4b (agents IA)

- **12 rôles d'agents** définis (Project Manager, Architect, Frontend, Backend, Database, API,
  UI/UX, Security, Testing, Debug, Documentation, DevOps).
- **Coordinateur réel** : génère un plan JSON (2 à 4 tâches) à partir de l'objectif, puis exécute
  les tâches **séquentiellement** via le moteur IA configuré (un seul moteur, les rôles sont des
  prompts — aucune simulation de modèles multiples).
- **Résultats persistés** en SQLite (`agent_tasks`) avec statut réel `done`/`error` ; historique
  visible dans la page AI Agents. Erreurs provider remontées honnêtement (502).

Non implémenté (pages placeholder assumées, aucune simulation) : tests, debug, deployment, workflows, UI/UX designer, API center, sécurité avancée.

## Prérequis

- Node.js 20+
- Python 3.12+
- Rust 1.77+ (uniquement pour le desktop Tauri)

## Installation et lancement

Toutes les commandes se lancent **depuis la racine du dépôt**.

### 1. Backend (terminal 1)

```bash
python -m venv .venv
. .venv/bin/activate          # Windows : .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```

Test : `curl http://127.0.0.1:8000/api/health`

### 2. Frontend web (terminal 2)

```bash
npm install
npm --prefix frontend install
npm run dev                   # http://localhost:5173
```

### 3. Application desktop (Tauri)

```bash
npm run tauri dev             # lance Vite puis la fenêtre Tauri
npm run tauri build           # build de production (binaires dans src-tauri/target)
```

> Le build Tauri n'a pas été exécuté dans l'environnement de développement initial ; il reste à valider sur une machine avec la chaîne Rust/Tauri complète (dépendances système Windows incluses).

## Configuration

Copier `.env.example` vers `.env` pour adapter la base de données, le workspace ou les ports. Le frontend lit `VITE_API_URL` (défaut `http://127.0.0.1:8000`).

## Sécurité

Application locale, CORS restreint à localhost/tauri. Les phases 4+ ajouteront sandbox d'exécution, validation des commandes et gestion des secrets (jamais en clair).
