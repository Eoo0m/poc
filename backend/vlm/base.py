from abc import ABC, abstractmethod
from backend.models import FieldSpec, ExtractionResult

class BaseVLMProvider(ABC):
    @abstractmethod
    async def extract(
        self,
        image_base64: str,
        image_mime: str,
        prompt: str,
        fields: list[FieldSpec],
    ) -> tuple[list[ExtractionResult], str]:
        """
        Extract fields from document image.
        Returns (results, raw_response_text)
        """
        ...
