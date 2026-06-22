import base64
import json
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from PIL import Image
import fitz  # PyMuPDF
import io

from backend.models import FieldSpec, ExtractionResponse
from backend.agent import get_prompt_agent
from backend.vlm.openai_provider import OpenAIProvider

router = APIRouter()

def preprocess_document(raw_bytes: bytes, content_type: str, filename: str) -> tuple[bytes, str]:
    """Convert document to image bytes. Returns (image_bytes, mime_type)."""
    fname = (filename or "").lower()
    is_pdf = fname.endswith(".pdf") or "pdf" in (content_type or "")

    if is_pdf:
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
        page = doc[0]
        mat = fitz.Matrix(2.0, 2.0)  # 2x zoom for better quality
        pix = page.get_pixmap(matrix=mat)
        img_bytes = pix.tobytes("png")
        doc.close()
        return img_bytes, "image/png"
    else:
        img = Image.open(io.BytesIO(raw_bytes))
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        # Resize if too large
        max_size = 2048
        w, h = img.size
        if max(w, h) > max_size:
            scale = max_size / max(w, h)
            img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
        buf = io.BytesIO()
        img_format = "PNG" if fname.endswith(".png") else "JPEG"
        mime = "image/png" if img_format == "PNG" else "image/jpeg"
        img.save(buf, format=img_format)
        return buf.getvalue(), mime


@router.post("/extract", response_model=ExtractionResponse)
async def extract_fields(
    file: UploadFile = File(...),
    fields: str = Form(...),
):
    try:
        field_dicts = json.loads(fields)
        field_specs = [FieldSpec(**f) for f in field_dicts]
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"Invalid fields format: {e}")

    if not field_specs:
        raise HTTPException(status_code=422, detail="At least one field is required")

    raw_bytes = await file.read()

    try:
        image_bytes, mime_type = preprocess_document(raw_bytes, file.content_type or "", file.filename or "")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to process document: {e}")

    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

    # Step 1: Agent analyses the document and generates an optimised prompt
    agent = get_prompt_agent()
    try:
        prompt = await agent.generate_prompt(image_b64, mime_type, field_specs)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent prompt generation failed: {e}")

    # Step 2: VLM extracts field values using the generated prompt
    provider = OpenAIProvider()
    try:
        results, raw_response = await provider.extract(image_b64, mime_type, prompt, field_specs)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"VLM extraction failed: {e}")

    return ExtractionResponse(
        results=results,
        raw_response=raw_response,
        prompt_used=prompt,
    )
