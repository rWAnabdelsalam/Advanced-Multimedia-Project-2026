"""Load secret keys from python/.env (never committed) into environment variables.
Each line looks like  NAME=value . Keys stay on this computer and are never sent to the browser."""
import os
from pathlib import Path


def load_env():
    """Input: none. Output: none; copies every NAME=value line of .env into os.environ (if not already set)."""
    path = Path(__file__).resolve().parent.parent / ".env"
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        name, sep, value = line.partition("=")
        if sep and not name.strip().startswith("#"):
            os.environ.setdefault(name.strip(), value.strip().strip('"'))
