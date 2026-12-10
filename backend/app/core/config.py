from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolves .env in the current file's directory, parent (backend/), or project root (RepoFlag/)
_BASE_DIR = Path(__file__).resolve().parent
_ENV_CANDIDATES = [
    _BASE_DIR / ".env",
    _BASE_DIR.parent / ".env",
    _BASE_DIR.parent.parent / ".env",
]
_ENV_FILE = next((str(p) for p in _ENV_CANDIDATES if p.is_file()), ".env")


class Settings(BaseSettings):
    # App Settings
    PROJECT_NAME: str = "RepoFlag"

    # External APIs (loaded from .env)
    GOOGLE_API_KEY: str

    # Database
    DATABASE_URL: str = "sqlite:///repoflag.db"

    # Auth (loaded from .env)
    SECRET_KEY: str = "random key"
    ALGORITHM: str = "HS256"

    model_config = SettingsConfigDict(
        env_file=_ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )


# Create a global instance to import across the app
settings = Settings()
