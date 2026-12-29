import sqlite3
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.workspace import project_folder, safe_join, validate_name
from ..database.connection import get_db
from ..database.models import Activity, Project
from .files import require_project

router = APIRouter(prefix="/api/projects/{project_id}/database")
MAX_ROWS = 200


class QueryRequest(BaseModel):
    database: str = "app.db"
    query: str


def db_path(project_id: int, database: str) -> Path:
    name = validate_name(database)
    if not name.endswith(".db"):
        raise HTTPException(status_code=422, detail="Le fichier de base doit se terminer par .db")
    return safe_join(project_folder(project_id), name)


@router.get("/tables")
def list_tables(
    project_id: int,
    database: str = "app.db",
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    path = db_path(project_id, database)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Base introuvable")
    conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        rows = conn.execute(
            "SELECT name, sql FROM sqlite_master WHERE type='table' ORDER BY name"
        ).fetchall()
    finally:
        conn.close()
    return {"tables": [{"name": name, "sql": sql} for name, sql in rows]}


@router.post("/query")
def run_query(
    data: QueryRequest,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    query = data.query.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Requête vide")
    if ";" in query.rstrip(";"):
        raise HTTPException(status_code=422, detail="Une seule requête à la fois")

    path = db_path(project_id, data.database)
    conn = sqlite3.connect(path)
    try:
        cursor = conn.execute(query)
        if cursor.description:
            columns = [col[0] for col in cursor.description]
            rows = cursor.fetchmany(MAX_ROWS)
            result = {
                "columns": columns,
                "rows": [list(row) for row in rows],
                "rowcount": len(rows),
            }
        else:
            conn.commit()
            result = {"columns": [], "rows": [], "rowcount": cursor.rowcount}
    except sqlite3.Error as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=f"Erreur SQL : {e}") from e
    finally:
        conn.close()

    db.add(
        Activity(
            project_id=project_id,
            action="database.queried",
            details=f"{data.database} : {query[:120]}",
        )
    )
    db.commit()
    return result
