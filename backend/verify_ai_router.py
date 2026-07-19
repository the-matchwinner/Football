import sys
import os
import asyncio
import time

# Add app directory to Python path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.models.schemas import StadiumState
from app.models.reasoning import ReasoningRequest, FinalReasoningResponse
from app.services.normalizer import NormalizerService
from app.services.reasoning import ReasoningService

async def run_ai_tests():
    print("Executing StadiumSense backend AI & Router validation...")
    
    # Initialize service (which operates in Mock Mode if GEMINI_API_KEY is unset)
    reasoning_service = ReasoningService()
    
    # Get standard state
    state = NormalizerService.get_default_state()
    # Modify gate to trigger simulated bottleneck
    state.gates[0].capacity_percent = 88.0
    state.gates[0].queue_length = 150
    state.gates[0].status = "congested"

    # Test 1: Query Mode - Fan Persona (Spanish query to test language detection mock)
    request_fan = ReasoningRequest(
        stadium_state=state,
        persona="fan",
        mode="query",
        query="¿Cómo puedo llegar rápido a mi puerta?"
    )
    
    response_fan = await reasoning_service.analyze(request_fan)
    assert isinstance(response_fan, FinalReasoningResponse), "Expected FinalReasoningResponse"
    assert response_fan.trace.request_id != "", "Request ID must be set"
    assert response_fan.trace.cached is False, "First request must not be cached"
    
    # Check deterministic trace entity extraction
    print(f"Fan Response Decision: {response_fan.analysis.decision}")
    print(f"Fan Response Reasons: {response_fan.analysis.reasons}")
    print(f"Trace Fields Used: {response_fan.trace.fields_used}")
    
    # Check that "Gate A" or "Gate B" is matching
    assert any("Gate" in f for f in response_fan.trace.fields_used), "Trace should programmatically match Gate A or B"
    print("✅ Test 1: Fan Persona & Deterministic Trace Extraction successful")

    # Test 2: Cache Layer
    # Re-run same query
    response_cached = await reasoning_service.analyze(request_fan)
    assert response_cached.trace.cached is True, "Second query must return cached result"
    assert response_cached.trace.latency_ms == 0.0, "Cached queries must report 0 latency"
    assert response_cached.trace.request_id == response_fan.trace.request_id, "Cached trace must preserve request_id"
    print("✅ Test 2: Cache Layer hits and latencies validated")

    # Test 3: Scan Mode - Organizer Persona
    request_org = ReasoningRequest(
        stadium_state=state,
        persona="organizer",
        mode="scan"
    )
    response_org = await reasoning_service.analyze(request_org)
    assert response_org.analysis.priority in ["critical", "high", "medium", "low"], "Priority value is invalid"
    assert response_org.trace.cached is False, "Organizer request must not hit Fan cache"
    print(f"Organizer Decision: {response_org.analysis.decision}")
    print(f"Organizer Fields Used: {response_org.trace.fields_used}")
    print("✅ Test 3: Proactive Scan Mode & Persona segregation successful")

    # Test 4: Cache TTL Expiration Simulation
    # Let's temporarily override TTL to 0.1s to test cache eviction
    import app.services.reasoning as rs_module
    from app.config import settings
    
    old_ttl = settings.cache_ttl_seconds
    settings.cache_ttl_seconds = 0.1  # Set extremely low TTL
    
    # Re-cache a request
    test_req = ReasoningRequest(stadium_state=state, persona="volunteer", mode="scan")
    res1 = await reasoning_service.analyze(test_req)
    assert res1.trace.cached is False
    
    # Wait for TTL expiry
    await asyncio.sleep(0.2)
    
    res2 = await reasoning_service.analyze(test_req)
    assert res2.trace.cached is False, "Cache should have expired and evicted the entry"
    
    # Restore TTL
    settings.cache_ttl_seconds = old_ttl
    print("✅ Test 4: Cache TTL eviction verified")

    print("\n🎉 ALL AI & ROUTER LAYER TESTS PASSED SUCCESSFULLY! Phase 1B complete.")

if __name__ == "__main__":
    asyncio.run(run_ai_tests())
