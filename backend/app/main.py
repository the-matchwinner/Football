import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import upload, analyze

# Setup structured application logging
logging.basicConfig(
    level=logging.INFO if not settings.debug else logging.DEBUG,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("stadium_sense")

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Operational Decision and Reasoning Engine for Smart Stadiums & Tournaments"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Wire routes
app.include_router(upload.router)
app.include_router(analyze.router)

@app.get("/")
@app.get("/health")
async def health_check():
    """Returns the operational health and configuration state of the AI engine."""
    return {
        "status": "healthy",
        "app_name": settings.app_name,
        "active_prompt_version": settings.active_prompt_version,
        "gemini_model": settings.gemini_model,
        "offline_mock_mode": not bool(settings.gemini_api_key)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main import app", host="0.0.0.0", port=8000, reload=True)
