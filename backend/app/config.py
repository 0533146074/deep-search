from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://deep_search:deep_search_local@localhost:5432/deep_search"

    model_config = {"env_prefix": "DEEP_SEARCH_"}


settings = Settings()
