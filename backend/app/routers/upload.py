from fastapi import APIRouter, UploadFile, File, HTTPException
from app.services.normalizer import NormalizerService
from app.models.schemas import StadiumState

router = APIRouter(prefix="/api", tags=["upload"])

@router.post("/upload", response_model=StadiumState)
async def upload_file(file: UploadFile = File(...)):
    """
    Accepts CSV or JSON file uploads, parses the raw content, 
    normalizes the structure, and returns a validated StadiumState.
    """
    filename = file.filename.lower()
    
    if not (filename.endswith(".csv") or filename.endswith(".json")):
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Please upload a .csv or .json file."
        )

    try:
        content_bytes = await file.read()
        content_str = content_bytes.decode("utf-8")
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to read file encoding: {str(e)}"
        )

    try:
        if filename.endswith(".json"):
            return NormalizerService.normalize_json(content_str)
        else:
            return NormalizerService.normalize_csv(content_str)
    except ValueError as val_err:
        raise HTTPException(
            status_code=422,
            detail=str(val_err)
        )
    except Exception as err:
        raise HTTPException(
            status_code=500,
            detail=f"Internal normalizer error: {str(err)}"
        )
