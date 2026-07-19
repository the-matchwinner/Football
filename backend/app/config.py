import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # App Settings
    app_name: str = "StadiumSense API"
    debug: bool = True
    
    # API settings
    cors_origins: list[str] = ["*"]
    
    # Gemini Configuration
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_seconds: float = 12.0
    
    # Reasoning Caching & Prompt Options
    active_prompt_version: str = "v1"
    cache_ttl_seconds: int = 300  # 5 minutes
    max_retry_attempts: int = 2
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
