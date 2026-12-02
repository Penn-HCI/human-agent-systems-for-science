"""Helpers shared by the model clients."""

import os
from pathlib import Path


def load_dotenv(path=Path(__file__).parent.parent / ".env"):
    """Load KEY=VALUE lines from mini-bacon/.env into os.environ (real env vars win)."""
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip("'\""))


def text_of(data):
    return data["choices"][0]["message"].get("content") or ""
