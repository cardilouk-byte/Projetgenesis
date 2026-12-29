import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent.parent

DATABASE_URL = os.getenv("GENESIS_DATABASE_URL", f"sqlite:///{BASE_DIR / 'genesis.db'}")
WORKSPACE_DIR = Path(os.getenv("GENESIS_WORKSPACE_DIR", str(BASE_DIR / "workspace")))
BACKEND_HOST = os.getenv("GENESIS_BACKEND_HOST", "127.0.0.1")
BACKEND_PORT = int(os.getenv("GENESIS_BACKEND_PORT", "8000"))
APP_VERSION = "0.1.0-phase1"
