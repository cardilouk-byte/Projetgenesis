from pathlib import Path

from fastapi import HTTPException

from .config import WORKSPACE_DIR


def project_folder(project_id: int) -> Path:
    folder = (WORKSPACE_DIR / f"project-{project_id}").resolve()
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def safe_join(folder: Path, rel: str) -> Path:
    if not rel:
        return folder
    if rel.startswith(("/", "\\")) or ".." in Path(rel).parts:
        raise HTTPException(status_code=400, detail="Chemin invalide")
    target = (folder / rel).resolve()
    if target != folder and folder not in target.parents:
        raise HTTPException(status_code=403, detail="Chemin hors du workspace du projet")
    return target


def validate_name(name: str) -> str:
    name = name.strip()
    if not name or name in {".", ".."} or "/" in name or "\\" in name:
        raise HTTPException(status_code=422, detail="Nom invalide")
    return name


def build_tree(folder: Path, root: Path) -> list[dict]:
    nodes = []
    entries = sorted(folder.iterdir(), key=lambda e: (not e.is_dir(), e.name.lower()))
    for entry in entries:
        rel = entry.relative_to(root).as_posix()
        if entry.is_dir():
            nodes.append(
                {
                    "name": entry.name,
                    "path": rel,
                    "type": "folder",
                    "children": build_tree(entry, root),
                }
            )
        else:
            nodes.append(
                {"name": entry.name, "path": rel, "type": "file", "size": entry.stat().st_size}
            )
    return nodes
