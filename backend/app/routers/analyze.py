from fastapi import APIRouter, HTTPException, Depends
from app.models.reasoning import ReasoningRequest, FinalReasoningResponse
from app.services.reasoning import ReasoningService

router = APIRouter(prefix="/api", tags=["analyze"])

# We instantiate the service once and share it
reasoning_service = ReasoningService()

@router.post("/analyze", response_model=FinalReasoningResponse)
async def analyze_stadium_state(request: ReasoningRequest):
    """
    Submits a normalized StadiumState, active persona, operational mode, 
    and optional user query to the Gemini 2.5 Flash reasoning service.
    """
    # Quick validations
    if request.mode == "query" and not request.query:
        raise HTTPException(
            status_code=400,
            detail="A custom 'query' is required when operating in Query Mode."
        )

    try:
        response = await reasoning_service.analyze(request)
        return response
    except TimeoutError as t_err:
        raise HTTPException(
            status_code=504,
            detail=str(t_err)
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Operational reasoning engine failed: {str(e)}"
        )
