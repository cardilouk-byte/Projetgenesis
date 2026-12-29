AGENTS = [
    {"id": "project_manager", "name": "Project Manager Agent", "role": "Organise les tâches et suit la progression"},
    {"id": "architect", "name": "Architect Agent", "role": "Conçoit l'architecture"},
    {"id": "frontend", "name": "Frontend Agent", "role": "Développe les interfaces"},
    {"id": "backend", "name": "Backend Agent", "role": "Développe la logique serveur"},
    {"id": "database", "name": "Database Agent", "role": "Gère les bases de données"},
    {"id": "api", "name": "API Agent", "role": "Développe les API"},
    {"id": "ui_ux", "name": "UI/UX Agent", "role": "Conçoit les interfaces"},
    {"id": "security", "name": "Security Agent", "role": "Analyse la sécurité"},
    {"id": "testing", "name": "Testing Agent", "role": "Teste les fonctionnalités"},
    {"id": "debug", "name": "Debug Agent", "role": "Corrige les problèmes"},
    {"id": "documentation", "name": "Documentation Agent", "role": "Génère la documentation"},
    {"id": "devops", "name": "DevOps Agent", "role": "Prépare la construction et le déploiement"},
]

AGENT_IDS = {a["id"] for a in AGENTS}

COORDINATOR_PLAN_PROMPT = """Tu es le coordinateur de PROJECT GENESIS. À partir de l'objectif de l'utilisateur,
produis un plan d'action court (2 à 4 tâches) sous forme de tableau JSON uniquement, sans aucun texte autour.
Format : [{"agent": <role>, "task": <description de la tâche>}]
Roles disponibles : project_manager, architect, frontend, backend, database, api, ui_ux, security, testing, debug, documentation, devops.
Exemple : [{"agent":"architect","task":"Définir l'architecture"},{"agent":"frontend","task":"Créer la page d'accueil"}]"""


def agent_system_prompt(agent_id: str) -> str:
    agent = next(a for a in AGENTS if a["id"] == agent_id)
    return (
        f"Tu es {agent['name']} dans PROJECT GENESIS. Mission : {agent['role']}.\n"
        "Exécute la tâche demandée de façon concrète et structurée en Markdown. Réponds en français."
    )
