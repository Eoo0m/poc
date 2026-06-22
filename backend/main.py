from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers.extract import router as extract_router

app = FastAPI(title="Doc Extractor POC", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(extract_router, prefix="/api")

@app.get("/health")
async def health():
    return {"status": "ok"}
