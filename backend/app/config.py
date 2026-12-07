from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "TableFlow API"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    
    # Database (Default to SQLite for local development, PostgreSQL in Docker/Prod)
    DATABASE_URL: str = "sqlite+aiosqlite:///./tableflow.db"
    DB_ECHO: bool = False
    
    # Security & Tokens
    SECRET_KEY: str = "dev-secret-key-change-in-production-tableflow-saas-2026"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Cookie names & security
    ACCESS_COOKIE_NAME: str = "tf_access_token"
    REFRESH_COOKIE_NAME: str = "tf_refresh_token"
    CSRF_COOKIE_NAME: str = "tf_csrf_token"
    CSRF_HEADER_NAME: str = "X-CSRF-Token"
    COOKIE_SECURE: bool = False  # Set to True in production (HTTPS)
    COOKIE_SAMESITE: str = "lax"
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Rate Limiting
    RATE_LIMIT_LOGIN: str = "10/minute"
    RATE_LIMIT_SYNC: str = "60/minute"

    # Gemini Vision LLM for Menu Import
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()
