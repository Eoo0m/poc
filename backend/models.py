from pydantic import BaseModel
from typing import Optional

class BBox(BaseModel):
    x: float  # normalized 0-1
    y: float
    w: float
    h: float

class FieldSpec(BaseModel):
    field_name: str
    bbox: BBox

class ExtractionResult(BaseModel):
    field_name: str
    value: str

class ExtractionResponse(BaseModel):
    results: list[ExtractionResult]
    raw_response: Optional[str] = None
    prompt_used: Optional[str] = None
