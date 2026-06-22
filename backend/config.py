import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    openai_api_key: str = os.environ.get("OPENAI_API_KEY", "")
    openai_model: str = os.environ.get("OPENAI_MODEL", "gpt-4o")
    max_image_size: int = int(os.environ.get("MAX_IMAGE_SIZE", 2048))
    vlm_provider: str = os.environ.get("VLM_PROVIDER", "openai")
    # Prompt-generation agent (swap to "claude" when ready)
    agent_provider: str = os.environ.get("AGENT_PROVIDER", "openai")
    agent_model: str = os.environ.get("AGENT_MODEL", "gpt-4o")

settings = Settings()
