import shutil

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.workspace import build_tree, project_folder, safe_join, validate_name
from ..database.connection import get_db
from ..database.models import Activity, Project

router = APIRouter(prefix="/api/projects/{project_id}/files")

MAX_FILE_SIZE = 1_000_000


def require_project(project_id: int, db: Session = Depends(get_db)) -> Project:
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Projet introuvable")
    return project


def log_activity(db: Session, project_id: int, action: str, details: str) -> None:
    db.add(Activity(project_id=project_id, action=action, details=details))


class NodeCreate(BaseModel):
    name: str
    type: str
    parent: str = ""
    content: str = ""


class NodeRename(BaseModel):
    path: str
    new_name: str


class ContentWrite(BaseModel):
    path: str
    content: str


@router.get("/tree")
def get_tree(project_id: int, db: Session = Depends(get_db), project: Project = Depends(require_project)):
    root = project_folder(project_id)
    return build_tree(root, root)


@router.post("/nodes", status_code=201)
def create_node(
    data: NodeCreate,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    if data.type not in {"file", "folder"}:
        raise HTTPException(status_code=422, detail="Type invalide (file ou folder)")
    name = validate_name(data.name)
    root = project_folder(project_id)
    parent = safe_join(root, data.parent)
    if not parent.is_dir():
        raise HTTPException(status_code=404, detail="Dossier parent introuvable")
    target = parent / name
    if target.exists():
        raise HTTPException(status_code=409, detail="Un fichier ou dossier porte déjà ce nom")
    if data.type == "folder":
        target.mkdir()
    else:
        target.write_text(data.content, encoding="utf-8")
    rel = target.relative_to(root).as_posix()
    log_activity(db, project_id, f"{data.type}.created", rel)
    db.commit()
    node = {"name": name, "path": rel, "type": data.type}
    if data.type == "folder":
        node["children"] = []
    else:
        node["size"] = target.stat().st_size
    return node


@router.get("/content")
def read_content(
    path: str,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    root = project_folder(project_id)
    target = safe_join(root, path)
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Fichier introuvable")
    if target.stat().st_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="Fichier trop volumineux (limite 1 Mo)")
    try:
        content = target.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        raise HTTPException(status_code=400, detail="Fichier non textuel ou illisible")
    return {"path": path, "content": content}


@router.put("/content")
def write_content(
    data: ContentWrite,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    root = project_folder(project_id)
    target = safe_join(root, data.path)
    if not target.is_file():
        raise HTTPException(status_code=404, detail="Fichier introuvable")
    target.write_text(data.content, encoding="utf-8")
    log_activity(db, project_id, "file.updated", data.path)
    db.commit()
    return {"path": data.path, "size": target.stat().st_size}


@router.put("/node")
def rename_node(
    data: NodeRename,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    root = project_folder(project_id)
    source = safe_join(root, data.path)
    if not source.exists():
        raise HTTPException(status_code=404, detail="Élément introuvable")
    new_name = validate_name(data.new_name)
    target = source.parent / new_name
    if target.exists():
        raise HTTPException(status_code=409, detail="Un fichier ou dossier porte déjà ce nom")
    source.rename(target)
    new_rel = target.relative_to(root).as_posix()
    kind = "folder" if target.is_dir() else "file"
    log_activity(db, project_id, f"{kind}.renamed", f"{data.path} → {new_rel}")
    db.commit()
    return {"name": new_name, "path": new_rel, "type": kind}


@router.delete("/node", status_code=204)
def delete_node(
    path: str,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    root = project_folder(project_id)
    target = safe_join(root, path)
    if target == root:
        raise HTTPException(status_code=400, detail="Suppression de la racine du projet interdite")
    if not target.exists():
        raise HTTPException(status_code=404, detail="Élément introuvable")
    kind = "folder" if target.is_dir() else "file"
    if target.is_dir():
        shutil.rmtree(target)
    else:
        target.unlink()
    log_activity(db, project_id, f"{kind}.deleted", path)
    db.commit()
    return None
