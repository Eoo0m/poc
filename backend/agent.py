"""
Prompt-generation agent.

Currently uses OpenAI (gpt-4o) to intelligently craft the extraction prompt.
To switch to Claude later, implement a new BasePromptAgent and set AGENT_PROVIDER=claude in .env.
"""
from abc import ABC, abstractmethod
from openai import AsyncOpenAI

from backend.models import FieldSpec
from backend.config import settings


# ── Abstract interface (swap OpenAI → Claude by implementing this) ──────────

class BasePromptAgent(ABC):
    @abstractmethod
    async def generate_prompt(self, image_base64: str, image_mime: str, fields: list[FieldSpec]) -> str:
        """Analyse the document image and return an optimised extraction prompt."""
        ...


# ── OpenAI implementation ────────────────────────────────────────────────────

_AGENT_SYSTEM = """\
You are an expert document-analysis assistant.
Your job is to produce an optimised extraction prompt that will be fed to a vision-language model.

Given:
- A document image
- A list of fields the user wants to extract, each with a bounding-box region (normalised 0-1 coordinates)

Your task:
1. Analyse the document image to understand its type (invoice, contract, ID card, form, etc.)
2. Look at each field's bounding-box region to understand what kind of content is there
3. Write a precise, targeted extraction prompt that instructs the VLM to extract every requested field

The prompt you write MUST:
- Describe the document type and layout in 1-2 sentences
- List every field with its exact name, region description, and what to look for
- Instruct the VLM to return ONLY valid JSON in this exact format:
  {"fields": [{"field_name": "<name>", "value": "<extracted text>"}, ...]}
- Include a rule: if a field is not found or illegible, use "N/A"
- Include a rule: field_name must exactly match the names given

Return ONLY the extraction prompt text. Do not add any commentary or explanation.
"""

def _describe_fields(fields: list[FieldSpec]) -> str:
    lines = []
    for i, f in enumerate(fields, 1):
        b = f.bbox
        cx, cy = b.x + b.w / 2, b.y + b.h / 2

        if cy < 0.33:      row = "top"
        elif cy < 0.67:    row = "middle"
        else:              row = "bottom"

        if cx < 0.33:      col = "left"
        elif cx < 0.67:    col = "center"
        else:              col = "right"

        area = b.w * b.h
        size = "large" if area > 0.15 else ("medium" if area > 0.05 else "small")

        lines.append(
            f'{i}. field_name="{f.field_name}" | '
            f'region={row}-{col} ({size}) | '
            f'bbox x={b.x:.3f} y={b.y:.3f} w={b.w:.3f} h={b.h:.3f}'
        )
    return "\n".join(lines)


class OpenAIPromptAgent(BasePromptAgent):
    def __init__(self):
        self._client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def generate_prompt(self, image_base64: str, image_mime: str, fields: list[FieldSpec]) -> str:
        field_desc = _describe_fields(fields)
        user_content = [
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:{image_mime};base64,{image_base64}",
                    "detail": "high",
                },
            },
            {
                "type": "text",
                "text": (
                    f"Please write an optimised extraction prompt for this document.\n\n"
                    f"Fields to extract:\n{field_desc}"
                ),
            },
        ]

        response = await self._client.chat.completions.create(
            model=settings.agent_model,
            messages=[
                {"role": "system", "content": _AGENT_SYSTEM},
                {"role": "user", "content": user_content},
            ],
            max_tokens=1024,
            temperature=0.2,
        )
        return response.choices[0].message.content.strip()


# ── Factory ──────────────────────────────────────────────────────────────────

def get_prompt_agent() -> BasePromptAgent:
    """Return the configured prompt-generation agent."""
    provider = settings.agent_provider.lower()
    if provider == "openai":
        return OpenAIPromptAgent()
    # Future: elif provider == "claude": return ClaudePromptAgent()
    raise ValueError(f"Unknown AGENT_PROVIDER: {provider!r}")
