import time
import uuid
import hashlib
import json
import logging
import re
import os
from typing import Dict, Tuple, List, Optional
from datetime import datetime

from pydantic import ValidationError

from app.config import settings
from app.models.schemas import StadiumState
from app.models.reasoning import (
    ReasoningRequest, ReasoningOutput, FinalReasoningResponse, AITrace, ExpectedOutcome
)
from app.services.gemini import GeminiService

logger = logging.getLogger("stadium_sense.reasoning")

class ReasoningService:
    def __init__(self):
        self.gemini_service = GeminiService()
        # Cache layout: { hash_key: (FinalReasoningResponse, timestamp) }
        self.cache: Dict[str, Tuple[FinalReasoningResponse, float]] = {}

    def _get_prompt_path(self, version: str, filename: str) -> str:
        """Returns the absolute path to a prompt markdown file."""
        base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        return os.path.join(base_dir, "prompts", version, filename)

    def _load_prompt_file(self, filename: str) -> str:
        """Loads prompt markdown content from the configured version folder."""
        version = settings.active_prompt_version
        # Dynamically search path relative to this file
        try:
            import os
            path = self._get_prompt_path(version, filename)
            if not os.path.exists(path):
                # Fallback to local files if path resolution is off
                logger.warning(f"Prompt file not found at {path}. Attempting local search.")
                path = os.path.join("app", "prompts", version, filename)
            
            with open(path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception as e:
            logger.error(f"Failed to load prompt file {filename}: {str(e)}")
            return ""

    def _compile_system_instruction(self, persona: str) -> str:
        """Assembles the master instructions and the persona-specific instructions."""
        master_prompt = self._load_prompt_file("master.md")
        
        # Load lens specific prompt
        persona_filename = f"{persona.lower()}.md"
        persona_prompt = self._load_prompt_file(persona_filename)
        
        compiled = f"{master_prompt}\n\n=== {persona.upper()} LENS SPECIAL INSTRUCTIONS ===\n{persona_prompt}"
        return compiled

    def _derive_request_hash(self, request: ReasoningRequest) -> str:
        """Generates a unique SHA-256 hash of the inputs to key the cache."""
        # Normalize request to stable dict/json
        state_json = request.stadium_state.model_dump_json(by_alias=True)
        raw_key = f"{state_json}_{request.persona}_{request.mode}_{request.query or ''}"
        return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()

    def _check_cache(self, hash_key: str) -> Optional[FinalReasoningResponse]:
        """Returns cached reasoning if hit and within TTL limit."""
        if hash_key in self.cache:
            response, cached_time = self.cache[hash_key]
            age = time.time() - cached_time
            if age <= settings.cache_ttl_seconds:
                logger.info(f"Cache hit for request hash: {hash_key[:12]}... (age: {int(age)}s)")
                # Return a copy with cache=True and fresh latency
                updated_response = response.model_copy(deep=True)
                updated_response.trace.cached = True
                updated_response.trace.latency_ms = 0.0
                return updated_response
            else:
                logger.info(f"Cache expired for request hash: {hash_key[:12]}")
                del self.cache[hash_key]
        return None

    def _save_to_cache(self, hash_key: str, response: FinalReasoningResponse):
        """Saves reasoning output into the in-memory cache."""
        self.cache[hash_key] = (response, time.time())
        logger.info(f"Reasoning response cached under key: {hash_key[:12]}...")

    def _extract_fields_used(self, output: ReasoningOutput, state: StadiumState) -> List[str]:
        """
        Scans all output fields programmatically for names or IDs of 
        gates, zones, transport, accessibility, and incidents present in StadiumState.
        """
        fields = set()
        targets = []
        
        def add_target(key: str, label: str):
            if not key:
                return
            key_lower = key.lower()
            targets.append((key_lower, label))
            # Also support underscore to space replacement
            if "_" in key_lower:
                targets.append((key_lower.replace("_", " "), label))
            # Also support Spanish translations for "gate" -> "puerta"
            if key_lower.startswith("gate "):
                suffix = key_lower[5:]
                targets.append((f"puerta {suffix}", label))
            # Support Spanish translations for "zone" -> "zona"
            if key_lower.startswith("zone "):
                suffix = key_lower[5:]
                targets.append((f"zona {suffix}", label))
                targets.append((f"sector {suffix}", label))

        for gate in state.gates:
            label = f"Gate: {gate.name}"
            add_target(gate.id, label)
            add_target(gate.name, label)
            # If name has " - ", add the part before
            if " - " in gate.name:
                add_target(gate.name.split(" - ")[0], label)

        for zone in state.zones:
            label = f"Zone: {zone.name}"
            add_target(zone.id, label)
            add_target(zone.name, label)
            if " - " in zone.name:
                add_target(zone.name.split(" - ")[0], label)

        for t in state.transport:
            label = f"Transport: {t.id} ({t.type})"
            add_target(t.id, label)
            add_target(t.type, label)

        for acc in state.accessibility:
            label = f"Accessibility: {acc.id}"
            add_target(acc.id, label)
            add_target(acc.location, label)

        for inc in state.incidents:
            label = f"Incident: {inc.id}"
            add_target(inc.id, label)
            add_target(inc.type, label)

        # Search in decision, reasons and monitor_next
        search_corpus = f"{output.decision} {' '.join(output.reasons)} {output.monitor_next}".lower()

        # Find occurrences
        for keyword_lower, label in targets:
            # Avoid matching single characters or generic terms unless they are specific
            if len(keyword_lower) < 3:
                continue
            # Regex to match word boundaries around the keyword
            pattern = r'\b' + re.escape(keyword_lower) + r'\b'
            if re.search(pattern, search_corpus):
                fields.add(label)

        return sorted(list(fields))

    def _log_transaction(
        self,
        request_id: str,
        persona: str,
        mode: str,
        dataset_hash: str,
        latency_ms: float,
        confidence: float,
        retry_count: int,
        status: str
    ):
        """Structured logging for telemetry and audits."""
        log_payload = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "request_id": request_id,
            "persona": persona,
            "mode": mode,
            "dataset_hash": dataset_hash[:12],
            "prompt_version": settings.active_prompt_version,
            "latency_ms": latency_ms,
            "confidence": confidence,
            "retry_count": retry_count,
            "status": status
        }
        logger.info(f"TRANSACTION_LOG: {json.dumps(log_payload)}")

    async def analyze(self, request: ReasoningRequest) -> FinalReasoningResponse:
        """
        Orchestrates prompt assembly, validation, retry loops, 
        caching, deterministic trace compilation, and telemetry logging.
        """
        start_time = time.time()
        request_id = str(uuid.uuid4())
        
        # Check Cache first
        req_hash = self._derive_request_hash(request)
        cached_res = self._check_cache(req_hash)
        if cached_res:
            self._log_transaction(
                request_id=request_id,
                persona=request.persona,
                mode=request.mode,
                dataset_hash=req_hash,
                latency_ms=0.0,
                confidence=cached_res.analysis.confidence,
                retry_count=0,
                status="cache_hit"
            )
            return cached_res

        # Compile instruction
        system_instruction = self._compile_system_instruction(request.persona)
        
        # Build user prompt combining StadiumState and query
        state_dict = request.stadium_state.model_dump()
        prompt = (
            f"SYSTEM INSTRUCTION SUMMARY:\n{system_instruction}\n\n"
            f"STADIUM STATE DATA:\n{json.dumps(state_dict, indent=2)}\n\n"
            f"MODE: {request.mode}\n"
        )
        if request.mode == "query" and request.query:
            prompt += f"USER QUERY: {request.query}\n"
        else:
            prompt += "USER QUERY: Perform proactive Scan Mode anomaly checks.\n"

        prompt += "\nFormat your response strictly adhering to the JSON schema specified."

        # Model Call & Validation Loop
        raw_output = ""
        analysis = None
        retry_count = 0
        status = "success"

        while retry_count <= settings.max_retry_attempts:
            try:
                raw_output = await self.gemini_service.generate_reasoning(
                    prompt=prompt,
                    timeout_seconds=settings.gemini_timeout_seconds
                )
                
                # Parse output
                json_data = json.loads(raw_output)
                analysis = ReasoningOutput(**json_data)
                
                # Check for empty decision validation
                if not analysis.decision or analysis.decision.strip() == "":
                    raise ValueError("Field 'decision' is empty or invalid.")
                
                break  # Validation passed successfully!
                
            except (json.JSONDecodeError, ValidationError, ValueError, TimeoutError) as e:
                retry_count += 1
                logger.warning(
                    f"Attempt {retry_count} failed reasoning validation: {str(e)}. "
                    f"Retrying..."
                )
                if retry_count > settings.max_retry_attempts:
                    status = "failed"
                    break
                # Append correction instruction to prompt for feedback loop
                prompt += f"\n\nERROR CORRECTION: Your previous output failed with error: {str(e)}. Please correct this and return valid JSON output."

        latency_ms = (time.time() - start_time) * 1000.0

        if not analysis:
            # Fallback output in case of total failure
            analysis = ReasoningOutput(
                decision="I don't have enough data to perform analysis due to engine formatting errors.",
                priority="high",
                confidence=0.0,
                reasons=["System reasoning engine was unable to validate outputs after multiple attempts."],
                expected_outcome=ExpectedOutcome(direction="no_change", estimate="System operations remain status quo."),
                monitor_next="Main control interfaces",
                escalate=True,
                no_alert=False
            )

        # Deterministic extraction of fields
        fields_used = self._extract_fields_used(analysis, request.stadium_state)

        # Build Trace metadata
        trace = AITrace(
            request_id=request_id,
            fields_used=fields_used,
            confidence=analysis.confidence,
            prompt_version=settings.active_prompt_version,
            timestamp=datetime.utcnow().isoformat() + "Z",
            cached=False,
            latency_ms=latency_ms
        )

        response = FinalReasoningResponse(analysis=analysis, trace=trace)

        # Cache response if successful
        if status == "success":
            self._save_to_cache(req_hash, response)

        # Transaction Logging
        self._log_transaction(
            request_id=request_id,
            persona=request.persona,
            mode=request.mode,
            dataset_hash=req_hash,
            latency_ms=latency_ms,
            confidence=analysis.confidence,
            retry_count=retry_count,
            status=status
        )

        return response
