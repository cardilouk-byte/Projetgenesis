import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from .api.agents import router as agents_router
from .api.ai import router as ai_router
from .api.database import router as database_router
from .api.files import router as files_router
from .api.terminal import router as terminal_router
from .api.routes import router as api_router
from .core.config import APP_VERSION, BACKEND_HOST, BACKEND_PORT
from .database.connection import init_db

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="PROJECT GENESIS Backend", version=APP_VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "tauri://localhost",
        "http://tauri.localhost",
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)
app.include_router(files_router)
app.include_router(ai_router)
app.include_router(database_router)
app.include_router(terminal_router)
app.include_router(agents_router)


@app.get("/")
def root():
    return {"name": "PROJECT GENESIS", "phase": 1, "version": APP_VERSION}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    await websocket.send_json({"type": "connected", "data": "genesis-ws"})
    try:
        while True:
            message = await websocket.receive_json()
            await websocket.send_json({"type": "echo", "data": message})
    except WebSocketDisconnect:
        pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("backend.main:app", host=BACKEND_HOST, port=BACKEND_PORT, reload=True)
