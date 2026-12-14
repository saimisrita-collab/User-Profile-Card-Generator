from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = "sqlite:///./profileforge.db"
    frontend_url: str = "http://localhost:5173"
    public_base_url: str = "http://localhost:5173"
    openai_api_key: str = ""
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
