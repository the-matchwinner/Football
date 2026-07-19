from pydantic import BaseModel, Field
from typing import List, Optional
from app.models.schemas import StadiumState

class ExpectedOutcome(BaseModel):
    direction: str = Field(
        ..., 
        description="Expected trajectory if recommendation is followed: 'improves', 'worsens', or 'no_change'"
    )
    estimate: str = Field(
        ..., 
        description="Qualitative forecast. Must NOT contain precise future numbers or statistics. E.g., 'Crowd pressures at Gate B should ease within a few minutes.'"
    )

class ReasoningOutput(BaseModel):
    decision: str = Field(
        ..., 
        description="Core operational recommendation. Must explain WHY by referencing uploaded data points. Strictly avoid generic conversational fillers."
    )
    priority: str = Field(
        ..., 
        description="The priority classification of the decision: 'critical', 'high', 'medium', or 'low'"
    )
    confidence: float = Field(
        ..., 
        description="Confidence score from 0 to 100 based on availability and clarity of the input data"
    )
    reasons: List[str] = Field(
        ..., 
        description="Array of grounded, facts-based explanations. Every entry MUST reference exact data points from StadiumState."
    )
    expected_outcome: ExpectedOutcome = Field(
        ..., 
        description="Expected outcome of the proposed decision."
    )
    monitor_next: str = Field(
        ..., 
        description="Specific zone, gate, transport link, or accessibility point to watch next for potential changes."
    )
    escalate: bool = Field(
        ..., 
        description="Set to true if this situation demands immediate human command center intervention or dispatching emergency responders."
    )
    no_alert: bool = Field(
        ..., 
        description="Set to true if all parts of the stadium are operating normally and no action is required."
    )

class ReasoningRequest(BaseModel):
    stadium_state: StadiumState = Field(..., description="The fully normalized state of the stadium.")
    persona: str = Field(
        ..., 
        description="The target operations persona: 'fan', 'volunteer', 'organizer', or 'venue_staff'"
    )
    mode: str = Field(
        ..., 
        description="The reasoning mode: 'query' (responding to user's question) or 'scan' (proactive security and logistics scanning)"
    )
    query: Optional[str] = Field(
        None, 
        description="The custom user question. Required in 'query' mode; ignored in 'scan' mode."
    )

class AITrace(BaseModel):
    request_id: str = Field(..., description="Unique UUID for this analysis session.")
    fields_used: List[str] = Field(
        default_factory=list, 
        description="Deterministic list of stadium entities (e.g. 'Gate A', 'Zone 4') extracted by parsing output text."
    )
    confidence: float = Field(..., description="Copy of reasoning confidence score.")
    prompt_version: str = Field(..., description="Version identifier of prompt used.")
    timestamp: str = Field(..., description="ISO timestamp when reasoning completed.")
    cached: bool = Field(default=False, description="True if response was retrieved from the caching layer.")
    latency_ms: float = Field(..., description="Total execution time for the query in milliseconds.")

class FinalReasoningResponse(BaseModel):
    analysis: ReasoningOutput = Field(..., description="The structured reasoning output from the AI engine.")
    trace: AITrace = Field(..., description="Metadata trace containing request identifiers, matched fields, caching information, and latency metrics.")
