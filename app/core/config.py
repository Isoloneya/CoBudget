from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration, loaded from environment variables / .env file."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    ENVIRONMENT: str = "development"

    DATABASE_URL: str

    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    INVITE_TOKEN_EXPIRE_DAYS: int = 7

    @model_validator(mode="after")
    def _check_production_secret(self):
        if self.ENVIRONMENT == "production" and (
            len(self.SECRET_KEY) < 32 or self.SECRET_KEY.startswith("change-me")
        ):
            raise ValueError("SECRET_KEY у production має бути випадковим рядком від 32 символів")
        return self


settings = Settings()
