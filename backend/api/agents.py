import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..agents.definitions import AGENTS, AGENT_IDS, COORDINATOR_PLAN_PROMPT, agent_system_prompt
from ..ai.context import build_messages
from ..ai.providers import ProviderError, provider_from_settings
from ..ai.runner import chat_complete
from ..ai.settings import get_settings
from ..database.connection import get_db
from ..database.models import AgentTask, Project
from .ai import resolve_model
from .files import require_project

router = APIRouter(prefix="/api")


class RunRequest(BaseModel):
    goal: str
    max_tasks: int = 3


class TaskOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_role: str
    task: str
    status: str
    result: str
    created_at: datetime


def parse_plan(text: str, max_tasks: int) -> list[dict]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`").strip()
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()
    start = cleaned.find("[")
    end = cleaned.rfind("]")
    if start == -1 or end == -1:
        raise ValueError("Aucun tableau JSON dans la réponse du coordinateur")
    data = json.loads(cleaned[start : end + 1])
    if not isinstance(data, list):
        raise ValueError("Plan JSON invalide")
    plan = []
    for item in data:
        if not isinstance(item, dict):
            continue
        agent = item.get("agent")
        task = item.get("task")
        if agent in AGENT_IDS and isinstance(task, str) and task.strip():
            plan.append({"agent": agent, "task": task.strip()})
        if len(plan) >= max_tasks:
            break
    if not plan:
        raise ValueError("Aucune tâche valide dans le plan")
    return plan


@router.get("/agents")
def list_agents():
    return AGENTS


@router.post("/projects/{project_id}/agents/run")
async def run_agents(
    data: RunRequest,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    goal = data.goal.strip()
    if not goal:
        raise HTTPException(status_code=422, detail="Objectif vide")
    max_tasks = min(max(data.max_tasks, 1), 4)

    settings = get_settings(db)
    provider = provider_from_settings(settings)
    try:
        model = await resolve_model(provider, settings)
    except ProviderError as e:
        raise HTTPException(status_code=502, detail=str(e)) from e

    try:
        plan_text = await chat_complete(
            provider, build_messages(COORDINATOR_PLAN_PROMPT, [], goal), model
        )
        plan = parse_plan(plan_text, max_tasks)
    except ProviderError as e:
        raise HTTPException(status_code=502, detail=f"Provider injoignable : {e}") from e
    except ValueError as e:
        raise HTTPException(status_code=502, detail=f"Plan du coordinateur invalide : {e}") from e

    results = []
    for item in plan:
        task = AgentTask(
            project_id=project_id,
            agent_role=item["agent"],
            task=item["task"],
            status="running",
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        try:
            messages = build_messages(
                agent_system_prompt(item["agent"]),
                [],
                f"{item['task']}\n\nObjectif global : {goal}",
            )
            result = await chat_complete(provider, messages, model)
            task.status = "done"
            task.result = result
        except Exception as e:
            task.status = "error"
            task.result = str(e)
        db.commit()
        db.refresh(task)
        results.append(task)

    return {"plan": plan, "tasks": [TaskOut.model_validate(t) for t in results]}


@router.get("/projects/{project_id}/agents/tasks", response_model=list[TaskOut])
def list_tasks(
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    return db.scalars(
        select(AgentTask)
        .where(AgentTask.project_id == project_id)
        .order_by(AgentTask.created_at.desc())
        .limit(50)
    ).all()
