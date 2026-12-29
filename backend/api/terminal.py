import subprocess

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.workspace import project_folder
from ..database.connection import get_db
from ..database.models import Activity, Project
from .files import require_project

router = APIRouter(prefix="/api/projects/{project_id}/terminal")

BLOCKED_PATTERNS = [
    "rm -rf /",
    "rm -rf ~",
    "mkfs",
    "dd if=",
    "shutdown",
    "reboot",
    ":(){",
    "apt ",
    "apt-get",
    "yum ",
    "dnf ",
    "pacman",
    "sudo ",
    "winget",
    "choco ",
]
CONFIRM_PATTERNS = ["rm ", "del ", "drop table", "drop database", "truncate ", "rd "]
MAX_OUTPUT = 8000
TIMEOUT_SECONDS = 30


class ExecRequest(BaseModel):
    command: str
    confirmed: bool = False


@router.post("/exec")
def exec_command(
    data: ExecRequest,
    project_id: int,
    db: Session = Depends(get_db),
    project: Project = Depends(require_project),
):
    command = data.command.strip()
    if not command:
        raise HTTPException(status_code=422, detail="Commande vide")
    lowered = command.lower()
    if any(pattern in lowered for pattern in BLOCKED_PATTERNS):
        raise HTTPException(
            status_code=403, detail="Commande bloquée (installation système ou destruction)"
        )
    if any(pattern in lowered for pattern in CONFIRM_PATTERNS) and not data.confirmed:
        return {"need_confirmation": True, "command": command, "exit_code": None, "output": ""}

    folder = project_folder(project_id)
    try:
        result = subprocess.run(
            command,
            shell=True,
            cwd=folder,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
        exit_code = result.returncode
        output = (result.stdout or "") + (result.stderr or "")
    except subprocess.TimeoutExpired:
        exit_code = -1
        output = f"Timeout après {TIMEOUT_SECONDS}s"

    db.add(
        Activity(
            project_id=project_id,
            action="terminal.executed",
            details=f"{command} (exit {exit_code})",
        )
    )
    db.commit()
    return {
        "need_confirmation": False,
        "exit_code": exit_code,
        "output": output[-MAX_OUTPUT:],
    }
