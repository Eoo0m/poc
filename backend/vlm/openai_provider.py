import json
from openai import AsyncOpenAI
from backend.config import settings
from backend.models import FieldSpec, ExtractionResult
from backend.vlm.base import BaseVLMProvider

class OpenAIProvider(BaseVLMProvider):
    def __init__(self):
        self._client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def extract(
        self,
        image_base64: str,
        image_mime: str,
        prompt: str,
        fields: list[FieldSpec],
    ) -> tuple[list[ExtractionResult], str]:
        response = await self._client.chat.completions.create(
            model=settings.openai_model,
            response_format={"type": "json_object"},
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{image_mime};base64,{image_base64}",
                                "detail": "high",
                            },
                        },
                        {"type": "text", "text": prompt},
                    ],
                }
            ],
            max_tokens=2048,
        )
        raw_text = response.choices[0].message.content
        data = json.loads(raw_text)
        results = [ExtractionResult(**f) for f in data["fields"]]
        return results, raw_text
