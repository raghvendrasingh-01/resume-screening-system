"""Application configuration.

Centralises tunable settings (CORS origins, model name, file limits, …) so
nothing is hard-coded across the codebase. Values are read from the environment
(and an optional ``backend/.env`` file) via :mod:`pydantic-settings`, which
keeps local dev and deployment flexible while giving us typed validation and
OpenAPI-friendly defaults.
"""

from __future__ import annotations

from functools import lru_cache
import json
from pathlib import Path
from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# backend/.env — loaded automatically by pydantic-settings when present.
_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """Container for runtime configuration.

    Fields are populated from environment variables (case-insensitive, matching
    the field name) or ``backend/.env``. Override any of them by exporting the
    matching environment variable before launch. Unknown environment variables
    are ignored so the process never fails to boot on an unrelated variable.
    """

    model_config = SettingsConfigDict(
        env_file=_ENV_FILE,
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Service metadata ---
    APP_NAME: str = "AI Resume Screening System"
    VERSION: str = "0.1.0"

    # --- CORS ---
    # Origins allowed to call the API from a browser. Defaults cover the Vite
    # dev server on both localhost and 127.0.0.1.
    #
    # In production, set CORS_ORIGINS (comma-separated) to your deployed
    # frontend origin(s), e.g.:
    #   CORS_ORIGINS=https://your-portfolio.vercel.app
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(
        default=["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    # Optional regex matching additional allowed origins. Useful for Vercel
    # preview deployments, which get a fresh hashed subdomain on every push,
    # e.g. CORS_ORIGIN_REGEX=https://.*\.vercel\.app
    # Empty (default) disables regex matching. Applied in addition to
    # CORS_ORIGINS, never instead of it.
    CORS_ORIGIN_REGEX: str = ""

    # --- NLP model ---
    # Lightweight, fast sentence-embedding model with strong general-purpose
    # semantic similarity performance.
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"

    # --- Upload limits ---
    # Maximum accepted résumé upload size, in bytes (default 5 MB).
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024

    # Maximum characters of text (résumé or JD) fed to the NLP layer. Caps CPU
    # work and memory for pathological inputs; well above any real résumé/JD and
    # far beyond the embedding model's effective token window.
    MAX_TEXT_CHARS: int = 50_000

    # --- Rate limiting ---
    # Per-client (IP) limits applied to the expensive endpoints. Expressed in
    # slowapi's "<count>/<window>" syntax. Set RATE_LIMIT_ENABLED=false to
    # disable limiting entirely (e.g. for load tests).
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_ANALYZE: str = "20/minute"
    RATE_LIMIT_SUGGEST: str = "10/minute"
    RATE_LIMIT_CHAT: str = "30/minute"

    # --- AI suggestions (OpenRouter) ---
    # The API key is read from the environment / backend/.env and never exposed
    # to the browser — all LLM calls happen server-side.
    OPENROUTER_API_KEY: str = ""
    # Fast, strong default; if it is unavailable the service automatically
    # fails over to a free auto-routed model.
    OPENROUTER_MODEL: str = "openai/gpt-4o-mini"
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    # Seconds to wait for a single LLM completion before trying another model.
    LLM_TIMEOUT_SECONDS: float = 30.0
    # Hard cap across the whole call (primary + fallback race) so requests
    # never hang for minutes when a provider stalls.
    LLM_TOTAL_TIMEOUT_SECONDS: float = 40.0
    # Keep connection setup snappy; fallbacks can race once connected.
    LLM_CONNECT_TIMEOUT_SECONDS: float = 5.0
    # Characters of résumé/JD sent to the LLM (keeps token cost and latency low).
    LLM_MAX_INPUT_CHARS: int = 6_000
    # Response caps keep generations concise and return noticeably faster.
    LLM_MAX_TOKENS_SUGGEST: int = 1_800
    LLM_MAX_TOKENS_CHAT: int = 900
    # When true, /analyze augments the regex skill bank with an LLM extraction
    # pass (best-effort). Disabled by default because two extra LLM round-trips
    # dominate /analyze latency; the curated regex bank is instant and deterministic.
    LLM_SKILL_EXTRACTION: bool = False
    # In-memory TTL cache for identical /suggest payloads (seconds).
    SUGGESTION_CACHE_TTL_SECONDS: int = 600

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        """Accept a comma-separated string for CORS_ORIGINS (legacy env format).

        pydantic-settings would otherwise try to JSON-decode a bare string for a
        ``list`` field. We keep the original ``a,b,c`` convention working by
        splitting on commas; a real list/JSON array passes through untouched.
        """
        if isinstance(value, str):
            stripped = value.strip()
            if stripped.startswith("["):
                try:
                    parsed = json.loads(stripped)
                    if isinstance(parsed, list):
                        return [str(item).strip() for item in parsed if str(item).strip()]
                except json.JSONDecodeError:
                    pass
            return [item.strip() for item in stripped.split(",") if item.strip()]
        return value

    @property
    def ai_enabled(self) -> bool:
        """True when an OpenRouter key is configured."""
        return bool(self.OPENROUTER_API_KEY)


@lru_cache
def get_settings() -> Settings:
    """Return a cached singleton ``Settings`` instance."""
    return Settings()
