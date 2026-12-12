"""Disposable local API for browser tests. Never opens the developer database."""
import os
import json
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory(prefix="cobudget-e2e-") as directory:
    os.environ["DATABASE_URL"] = "sqlite:///" + str(Path(directory) / "test.db").replace("\\", "/")
    os.environ["SECRET_KEY"] = "local-disposable-browser-test-key"
    from app.main import app
    from app.db.base import Base
    from app.db.session import engine
    import uvicorn
    security_headers = json.loads(Path("vercel.json").read_text(encoding="utf-8"))["routes"][0]["headers"]

    @app.middleware("http")
    async def vercel_headers(request, call_next):
        response = await call_next(request)
        response.headers.update(security_headers)
        return response

    Base.metadata.create_all(engine)
    uvicorn.run(app, host="127.0.0.1", port=8017, log_level="warning")
