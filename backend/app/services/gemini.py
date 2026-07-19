import asyncio
import logging
import json
from typing import Optional
import google.generativeai as genai
from app.config import settings
from app.models.reasoning import ReasoningOutput

logger = logging.getLogger("stadium_sense.gemini")

class GeminiService:
    def __init__(self):
        self.api_key = settings.gemini_api_key
        self.model_name = settings.gemini_model
        
        if self.api_key:
            genai.configure(api_key=self.api_key)
            self.model = genai.GenerativeModel(self.model_name)
            logger.info(f"Gemini API configured successfully with model: {self.model_name}")
        else:
            self.model = None
            logger.warning("GEMINI_API_KEY not configured. Running in Mock Mode.")

    async def generate_reasoning(
        self, 
        prompt: str, 
        timeout_seconds: float = 12.0
    ) -> str:
        """
        Sends the compiled prompt to Gemini with a timeout.
        Returns the raw string output.
        """
        if not self.model:
            # Generate mock response if key is missing
            return self._generate_mock_response(prompt)

        try:
            # We call model.generate_content_async inside asyncio.wait_for to enforce timeout
            response_coro = self.model.generate_content_async(
                contents=prompt,
                generation_config=genai.types.GenerationConfig(
                    response_mime_type="application/json",
                    response_schema=ReasoningOutput,
                    temperature=0.1  # Keep it highly deterministic
                )
            )
            
            response = await asyncio.wait_for(response_coro, timeout=timeout_seconds)
            return response.text
        except asyncio.TimeoutError:
            logger.error(f"Gemini API call timed out after {timeout_seconds} seconds.")
            raise TimeoutError("The operational reasoning engine request timed out.")
        except Exception as e:
            logger.error(f"Error calling Gemini API: {str(e)}")
            raise e

    def _generate_mock_response(self, prompt: str) -> str:
        """Generates structured reasoning mock JSON when Gemini is unavailable."""
        logger.info("Generating mock Gemini response...")
        
        # Simple heuristic mapping depending on prompt contents
        prompt_lower = prompt.lower()
        
        # Detect persona
        persona = "organizer"
        if "fan" in prompt_lower:
            persona = "fan"
        elif "volunteer" in prompt_lower:
            persona = "volunteer"
        elif "venue staff" in prompt_lower or "venue_staff" in prompt_lower:
            persona = "venue_staff"

        # Check for incidents or bottlenecks
        if "congested" in prompt_lower or "critical" in prompt_lower or "delayed" in prompt_lower:
            # Issue scenario
            if persona == "fan":
                mock_out = {
                    "decision": "Hemos detectado retrasos en el transporte del metro y alta afluencia en la Puerta A. Te recomendamos usar la Puerta B, que se encuentra despejada y con accesos rápidos para entrar al estadio.",
                    "priority": "high",
                    "confidence": 95.0,
                    "reasons": [
                        "La estación de metro reporta demoras mayores a 15 minutos.",
                        "La fila en la Puerta A tiene un tiempo de espera prolongado debido a la alta concentración de personas."
                    ],
                    "expected_outcome": {
                        "direction": "improves",
                        "estimate": "El flujo de ingreso mejorará considerablemente al distribuir la entrada por la Puerta B."
                    },
                    "monitor_next": "Puerta B para asegurar que la afluencia se mantenga estable.",
                    "escalate": False,
                    "no_alert": False
                }
            elif persona == "volunteer":
                mock_out = {
                    "decision": "Redirect incoming spectators from Gate A to Gate B immediately. Assist families and seniors with directions.",
                    "priority": "high",
                    "confidence": 92.0,
                    "reasons": [
                        "Gate A queue length exceeds 110 people.",
                        "Gate B is currently underutilized at 30% capacity."
                    ],
                    "expected_outcome": {
                        "direction": "improves",
                        "estimate": "Redirecting flow will alleviate congestion at Gate A North within 10 minutes."
                    },
                    "monitor_next": "Gate B entrance flow",
                    "escalate": False,
                    "no_alert": False
                }
            elif persona == "venue_staff":
                mock_out = {
                    "decision": "Deploy facilities maintenance team to East Entrance Ramp. Blockage is affecting accessibility access.",
                    "priority": "critical",
                    "confidence": 98.0,
                    "reasons": [
                        "Ramp East is reported as blocked due to a broken handrail.",
                        "Incident INC_101 is active in Zone North and requires security responding status check."
                    ],
                    "expected_outcome": {
                        "direction": "improves",
                        "estimate": "Maintenance repair should restore full ramp access shortly."
                    },
                    "monitor_next": "Zone North stand density",
                    "escalate": True,
                    "no_alert": False
                }
            else:  # organizer
                mock_out = {
                    "decision": "Re-route inbound public transit arriving at main station to south bus links and open backup Gate B turnstiles.",
                    "priority": "high",
                    "confidence": 90.0,
                    "reasons": [
                        "Metro Station is overloaded with 90% occupancy and 15-minute delays.",
                        "Gate A is congested at 85% capacity with queue lengths exceeding 100 people."
                    ],
                    "expected_outcome": {
                        "direction": "improves",
                        "estimate": "Transit load will distribute across south corridor buses, lowering Gate A queue arrival rate."
                    },
                    "monitor_next": "Metro station exit gates",
                    "escalate": False,
                    "no_alert": False
                }
        else:
            # Safe scenario
            mock_out = {
                "decision": "No intervention required.",
                "priority": "low",
                "confidence": 100.0,
                "reasons": [
                    "All monitored stadium parameters are within safe operational thresholds."
                ],
                "expected_outcome": {
                    "direction": "no_change",
                    "estimate": "Operational efficiency will remain stable."
                },
                "monitor_next": "Main entrances",
                "escalate": False,
                "no_alert": True
            }

        return json.dumps(mock_out)
