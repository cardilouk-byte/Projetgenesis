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
| IA (phase 3) | Provider-agnostic : Ollama local + APIs externes |

## Structure

```text
PROJECT-GENESIS/
├── src-tauri/          # Desktop Tauri (Rust)
├── frontend/           # React + TypeScript + Vite + Tailwind
├── backend/            # FastAPI + SQLite
│   ├── api/            # Routes REST
│   ├── core/           # Configuration
│   └── database/       # Modèles SQLAlchemy (Project, ProjectFile, Activity)
├── workspace/          # Projets utilisateurs (données locales, non versionnées)
├── tests/
├── package.json        # Scripts racine + CLI Tauri
├── .env.example
└── README.md
```

## Plan de développement (phases)

| Phase | Contenu | État |
|-------|---------|------|
| 1 | Fondations : layout 24 onglets, thème, backend, CRUD projets | **En cours** |
| 2 | Gestion de projets réelle : explorer de fichiers, historique | **Livrée** |
| 3 | Moteur IA local (Ollama) : architect, requirements, chat streaming | À venir |
| 4 | Code Studio (Monaco), terminal sandboxé, Database Studio, agents | À venir |
| 5 | Tests, debug, deployment (build Windows) | À venir |
| 6 | Workflows visuels, UI/UX designer, API center, sécurité, intégrations | À venir |

## État réel — Phase 1

Fonctionnel et vérifié :

- Layout complet : barre supérieure, sidebar 24 onglets navigables, panneau Genesis AI, barre de statut.
- Thème sombre/clair persisté (localStorage), sidebar repliable.
- Backend FastAPI : `GET /api/health`, CRUD `/api/projects`, WebSocket `/ws`, CORS local.
- SQLite : tables `projects`, `project_files`, `activities` créées au démarrage.
- Dashboard / New Project / My Projects branchés sur l'API **réelle** (états chargement, erreur, vide inclus).
- À la création d'un projet : ligne en base + dossier `workspace/project-<id>/` créé sur disque.

Non implémenté (pages placeholder assumées, aucune simulation) : IA, éditeur de code, terminal, base studio, tests, deployment.

### État réel — Phase 2

- **File Explorer réel** : arborescence du workspace projet, création de fichiers/dossiers,
  lecture et édition de contenu (sauvegarde explicite), renommage, suppression avec confirmation.
- **Sécurité** : chemins bloqués hors du workspace projet (`..`, absolu, liens symboliques),
  suppression de la racine interdite, fichiers binaires > 1 Mo refusés à la lecture.
- **Project History réel** : journal des activités par projet (créations, ouvertures,
  modifications, renommages, suppressions) + flux global sur le Dashboard.
- Ouverture d'un projet journalisée (`project.opened`) ; la barre de statut affiche le
  nombre réel de fichiers du projet ouvert.
- Le disque est la source de vérité pour les fichiers (modèle `ProjectFile` retiré).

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

Phase 1 : application locale, CORS restreint à localhost/tauri. Les phases 4+ ajouteront sandbox d'exécution, validation des commandes et gestion des secrets (jamais en clair).
