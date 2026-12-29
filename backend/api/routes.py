import shutil
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from ..ai.settings import get_settings
from ..core.config import APP_VERSION, WORKSPACE_DIR
from ..database.connection import get_db
from ..database.models import Activity, Project

router = APIRouter(prefix="/api")


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = ""


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    status: str
    created_at: datetime
    updated_at: datetime


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    project_id: int | None
    action: str
    details: str
    created_at: datetime


class ActivityGlobalOut(ActivityOut):
    project_name: str | None


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    settings = get_settings(db)
    return {
        "status": "ok",
        "version": APP_VERSION,
        "database": "sqlite",
        "workspace": str(WORKSPACE_DIR),
        "ai": settings.provider,
        "ai_model": settings.model or None,
    }


@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)):
    return db.scalars(select(Project).order_by(Project.updated_at.desc())).all()


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Le nom du projet est obligatoire")
    project = Project(name=name, description=data.description.strip())
    db.add(project)
    db.flush()
    folder = WORKSPACE_DIR / f"project-{project.id}"
    folder.mkdir(parents=True, exist_ok=True)
    db.add(
        Activity(
            project_id=project.id,
            action="project.created",
            details=f"Dossier workspace créé : {folder}",
        )
    )
    db.commit()
    db.refresh(project)
    return project


@router.get("/projects/{project_id}", response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable")
    return project


@router.post("/projects/{project_id}/open", response_model=ProjectOut)
def open_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable")
    db.add(
        Activity(
            project_id=project.id,
            action="project.opened",
            details=f"Projet « {project.name} » ouvert",
        )
    )
    db.commit()
    db.refresh(project)
    return project


@router.delete("/projects/{project_id}", status_code=204)
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable")
    folder = WORKSPACE_DIR / f"project-{project_id}"
    db.delete(project)
    db.commit()
    if folder.is_dir():
        shutil.rmtree(folder)
    return None


@router.get("/projects/{project_id}/activities", response_model=list[ActivityOut])
def project_activities(project_id: int, db: Session = Depends(get_db)):
    if db.get(Project, project_id) is None:
        raise HTTPException(status_code=404, detail="Projet introuvable")
    return db.scalars(
        select(Activity)
        .where(Activity.project_id == project_id)
        .order_by(Activity.created_at.desc())
        .limit(200)
    ).all()


@router.get("/activities", response_model=list[ActivityGlobalOut])
def global_activities(limit: int = 50, db: Session = Depends(get_db)):
    limit = min(max(limit, 1), 200)
    rows = db.execute(
        select(Activity, Project.name)
        .outerjoin(Project, Activity.project_id == Project.id)
        .order_by(Activity.created_at.desc())
        .limit(limit)
    ).all()
    return [
        ActivityGlobalOut(
            id=activity.id,
            project_id=activity.project_id,
            action=activity.action,
            details=activity.details,
            created_at=activity.created_at,
            project_name=project_name,
        )
        for activity, project_name in rows
    ]
