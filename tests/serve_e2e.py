"""Disposable local API for browser tests. Never opens the developer database."""
import os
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
    Base.metadata.create_all(engine)
    uvicorn.run(app, host="127.0.0.1", port=8017, log_level="warning")
