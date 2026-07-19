import json
import csv
import io
from typing import Dict, Any, List
from app.models.schemas import (
    StadiumState, GateState, ZoneState, TransportState, 
    AccessibilitySignal, IncidentState, MatchContext
)

DEFAULT_MATCH_CONTEXT = {
    "time_remaining_minutes": 90,
    "current_score": "0 - 0",
    "attendance_total": 45000,
    "current_phase": "pre_match"
}

DEFAULT_STADIUM_STATE = {
    "gates": [
        {"id": "Gate_A", "name": "Gate A - North Entrance", "capacity_percent": 15.0, "flow_rate_in_per_min": 6.0, "queue_length": 10, "status": "open"},
        {"id": "Gate_B", "name": "Gate B - East Entrance", "capacity_percent": 25.0, "flow_rate_in_per_min": 10.0, "queue_length": 25, "status": "open"},
        {"id": "Gate_C", "name": "Gate C - South Entrance", "capacity_percent": 8.0, "flow_rate_in_per_min": 4.0, "queue_length": 4, "status": "open"},
        {"id": "Gate_D", "name": "Gate D - West Entrance", "capacity_percent": 30.0, "flow_rate_in_per_min": 12.0, "queue_length": 35, "status": "open"}
    ],
    "zones": [
        {"id": "Zone_North", "name": "North Stand", "crowd_density_percent": 35.0, "temperature_celsius": 21.5, "waste_fill_percent": 12.0, "status": "normal"},
        {"id": "Zone_East", "name": "East Stand", "crowd_density_percent": 45.0, "temperature_celsius": 22.0, "waste_fill_percent": 28.0, "status": "normal"},
        {"id": "Zone_South", "name": "South Stand", "crowd_density_percent": 20.0, "temperature_celsius": 20.5, "waste_fill_percent": 15.0, "status": "normal"},
        {"id": "Zone_West", "name": "West Stand", "crowd_density_percent": 55.0, "temperature_celsius": 23.0, "waste_fill_percent": 42.0, "status": "normal"}
    ],
    "transport": [
        {"id": "Metro_Stadium_Station", "type": "train", "delay_minutes": 0, "occupancy_percent": 50.0, "status": "on_time"},
        {"id": "Shuttle_Gate_B", "type": "shuttle", "delay_minutes": 0, "occupancy_percent": 30.0, "status": "on_time"},
        {"id": "Taxi_Stand_North", "type": "taxi_stand", "delay_minutes": 0, "occupancy_percent": 15.0, "status": "on_time"}
    ],
    "accessibility": [
        {"id": "Lift_East_Stand", "location": "East Stand Section 3", "status": "clear", "incident_reported": False, "details": "Operating normally"},
        {"id": "Ramp_North_Gate", "location": "North Entrance Ramp", "status": "clear", "incident_reported": False, "details": "Operating normally"}
    ],
    "incidents": [],
    "match_context": DEFAULT_MATCH_CONTEXT
}

class NormalizerService:
    @staticmethod
    def get_default_state() -> StadiumState:
        """Returns a copy of the default stadium state."""
        return StadiumState(**DEFAULT_STADIUM_STATE)

    @classmethod
    def normalize_json(cls, raw_content: str) -> StadiumState:
        """Parses and normalizes JSON content into a valid StadiumState."""
        try:
            data = json.loads(raw_content)
        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON format: {str(e)}")

        # Build state using defaults for any missing major sections
        state_dict = DEFAULT_STADIUM_STATE.copy()
        
        for key in ["gates", "zones", "transport", "accessibility", "incidents", "match_context"]:
            if key in data and data[key] is not None:
                state_dict[key] = data[key]
                
        # Validate through Pydantic
        try:
            return StadiumState(**state_dict)
        except Exception as e:
            raise ValueError(f"JSON validation failed: {str(e)}")

    @classmethod
    def normalize_csv(cls, raw_content: str) -> StadiumState:
        """
        Parses CSV inputs. Supports two layouts:
        1. Multi-section CSV separated by section headers (e.g. [GATES], [ZONES])
        2. Single table CSV. We dynamically identify the section based on column headers 
           and merge it with the default StadiumState.
        """
        lines = [line.strip() for line in raw_content.splitlines()]
        
        # Check if it is a multi-section CSV
        is_multi_section = any(line.startswith("[") and line.endswith("]") for line in lines if line)
        
        if is_multi_section:
            return cls._parse_multi_section_csv(lines)
        else:
            return cls._parse_single_table_csv(lines)

    @classmethod
    def _parse_multi_section_csv(cls, lines: List[str]) -> StadiumState:
        sections: Dict[str, List[Dict[str, str]]] = {
            "gates": [], "zones": [], "transport": [], 
            "accessibility": [], "incidents": [], "match_context": []
        }
        current_section = None
        current_headers = []

        for line in lines:
            if not line:
                continue
            if line.startswith("[") and line.endswith("]"):
                current_section = line[1:-1].lower()
                # Normalize typical names
                if current_section == "context":
                    current_section = "match_context"
                current_headers = []
                continue

            if current_section not in sections:
                continue

            # Read columns
            reader = csv.reader([line])
            row = next(reader)
            if not row:
                continue

            if not current_headers:
                current_headers = [h.strip() for h in row]
            else:
                row_dict = {current_headers[i]: row[i].strip() for i in range(min(len(current_headers), len(row)))}
                sections[current_section].append(row_dict)

        # Merge with default state
        state_dict = DEFAULT_STADIUM_STATE.copy()

        # Parse Gates
        if sections["gates"]:
            state_dict["gates"] = [
                GateState(
                    id=row.get("id", f"Gate_{i}"),
                    name=row.get("name", f"Gate {row.get('id', i)}"),
                    capacity_percent=cls._safe_float(row.get("capacity_percent")),
                    flow_rate_in_per_min=cls._safe_float(row.get("flow_rate_in_per_min")),
                    queue_length=cls._safe_int(row.get("queue_length")),
                    status=row.get("status", "open")
                )
                for i, row in enumerate(sections["gates"])
            ]

        # Parse Zones
        if sections["zones"]:
            state_dict["zones"] = [
                ZoneState(
                    id=row.get("id", f"Zone_{i}"),
                    name=row.get("name", f"Zone {row.get('id', i)}"),
                    crowd_density_percent=cls._safe_float(row.get("crowd_density_percent")),
                    temperature_celsius=cls._safe_float(row.get("temperature_celsius"), 22.0),
                    waste_fill_percent=cls._safe_float(row.get("waste_fill_percent")),
                    status=row.get("status", "normal")
                )
                for i, row in enumerate(sections["zones"])
            ]

        # Parse Transport
        if sections["transport"]:
            state_dict["transport"] = [
                TransportState(
                    id=row.get("id", f"Transit_{i}"),
                    type=row.get("type", "shuttle"),
                    delay_minutes=cls._safe_int(row.get("delay_minutes")),
                    occupancy_percent=cls._safe_float(row.get("occupancy_percent")),
                    status=row.get("status", "on_time")
                )
                for i, row in enumerate(sections["transport"])
            ]

        # Parse Accessibility
        if sections["accessibility"]:
            state_dict["accessibility"] = [
                AccessibilitySignal(
                    id=row.get("id", f"Acc_{i}"),
                    location=row.get("location", "Unknown Location"),
                    status=row.get("status", "clear"),
                    incident_reported=row.get("incident_reported", "").lower() == "true",
                    details=row.get("details")
                )
                for i, row in enumerate(sections["accessibility"])
            ]

        # Parse Incidents
        if sections["incidents"]:
            state_dict["incidents"] = [
                IncidentState(
                    id=row.get("id", f"INC_{i}"),
                    zone_or_gate=row.get("zone_or_gate", "Unknown"),
                    type=row.get("type", "medical"),
                    severity=row.get("severity", "low"),
                    status=row.get("status", "reported"),
                    details=row.get("details", "")
                )
                for i, row in enumerate(sections["incidents"])
            ]

        # Parse Match Context (take first row if present)
        if sections["match_context"]:
            row = sections["match_context"][0]
            state_dict["match_context"] = MatchContext(
                time_remaining_minutes=cls._safe_int(row.get("time_remaining_minutes"), 90),
                current_score=row.get("current_score", "0 - 0"),
                attendance_total=cls._safe_int(row.get("attendance_total"), 50000),
                current_phase=row.get("current_phase", "pre_match")
            )

        return StadiumState(**state_dict)

    @classmethod
    def _parse_single_table_csv(cls, lines: List[str]) -> StadiumState:
        """Parses a single table CSV and merges it into the default StadiumState."""
        reader = csv.reader(lines)
        try:
            headers = [h.strip() for h in next(reader)]
        except StopIteration:
            raise ValueError("CSV file is empty")

        rows = []
        for row in reader:
            if not row:
                continue
            rows.append({headers[i]: row[i].strip() for i in range(min(len(headers), len(row)))})

        # Classify the CSV table by inspection of header keys
        state_dict = DEFAULT_STADIUM_STATE.copy()

        # Gate check
        if any(key in headers for key in ["capacity_percent", "queue_length", "flow_rate_in_per_min"]):
            state_dict["gates"] = [
                GateState(
                    id=row.get("id", f"Gate_{i}"),
                    name=row.get("name", f"Gate {row.get('id', i)}"),
                    capacity_percent=cls._safe_float(row.get("capacity_percent")),
                    flow_rate_in_per_min=cls._safe_float(row.get("flow_rate_in_per_min")),
                    queue_length=cls._safe_int(row.get("queue_length")),
                    status=row.get("status", "open")
                )
                for i, row in enumerate(rows)
            ]
        # Zone check
        elif any(key in headers for key in ["crowd_density_percent", "waste_fill_percent"]):
            state_dict["zones"] = [
                ZoneState(
                    id=row.get("id", f"Zone_{i}"),
                    name=row.get("name", f"Zone {row.get('id', i)}"),
                    crowd_density_percent=cls._safe_float(row.get("crowd_density_percent")),
                    temperature_celsius=cls._safe_float(row.get("temperature_celsius"), 22.0),
                    waste_fill_percent=cls._safe_float(row.get("waste_fill_percent")),
                    status=row.get("status", "normal")
                )
                for i, row in enumerate(rows)
            ]
        # Transport check
        elif any(key in headers for key in ["delay_minutes", "occupancy_percent"]):
            state_dict["transport"] = [
                TransportState(
                    id=row.get("id", f"Transit_{i}"),
                    type=row.get("type", "shuttle"),
                    delay_minutes=cls._safe_int(row.get("delay_minutes")),
                    occupancy_percent=cls._safe_float(row.get("occupancy_percent")),
                    status=row.get("status", "on_time")
                )
                for i, row in enumerate(rows)
            ]
        # Incidents check
        elif any(key in headers for key in ["severity", "details"]) and "incident_reported" not in headers:
            state_dict["incidents"] = [
                IncidentState(
                    id=row.get("id", f"INC_{i}"),
                    zone_or_gate=row.get("zone_or_gate", "Unknown"),
                    type=row.get("type", "medical"),
                    severity=row.get("severity", "low"),
                    status=row.get("status", "reported"),
                    details=row.get("details", "")
                )
                for i, row in enumerate(rows)
            ]
        # Accessibility check
        elif any(key in headers for key in ["incident_reported", "location"]):
            state_dict["accessibility"] = [
                AccessibilitySignal(
                    id=row.get("id", f"Acc_{i}"),
                    location=row.get("location", "Unknown Location"),
                    status=row.get("status", "clear"),
                    incident_reported=row.get("incident_reported", "").lower() == "true",
                    details=row.get("details")
                )
                for i, row in enumerate(rows)
            ]
        else:
            raise ValueError(
                "Could not identify the CSV data type. Ensure the headers match "
                "one of the expected formats (e.g. gates, zones, transport, incidents, or accessibility)."
            )

        return StadiumState(**state_dict)

    @staticmethod
    def _safe_float(val: Any, default: float = 0.0) -> float:
        if val is None or val == "":
            return default
        try:
            return float(val)
        except ValueError:
            return default

    @staticmethod
    def _safe_int(val: Any, default: int = 0) -> int:
        if val is None or val == "":
            return default
        try:
            # Handle float strings as ints (e.g. "12.0")
            return int(float(val))
        except ValueError:
            return default

    @staticmethod
    def generate_csv_template(section: str) -> str:
        """Generates standard CSV content templates for testing."""
        if section == "gates":
            return "id,name,capacity_percent,flow_rate_in_per_min,queue_length,status\nGate_A,Gate A - North,85,12.5,120,congested\nGate_B,Gate B - East,45,6.0,40,open\n"
        elif section == "zones":
            return "id,name,crowd_density_percent,temperature_celsius,waste_fill_percent,status\nZone_North,North Stand,90,24,95,critical\nZone_East,East Stand,45,21.5,40,normal\n"
        elif section == "transport":
            return "id,type,delay_minutes,occupancy_percent,status\nTrain_Line_1,train,20,95,overloaded\nShuttle_A,shuttle,0,40,on_time\n"
        elif section == "accessibility":
            return "id,location,status,incident_reported,details\nRamp_West,West Stand Gate 4,blocked,true,Construction debris blocking path\n"
        elif section == "incidents":
            return "id,zone_or_gate,type,severity,status,details\nINC_882,Zone_North,medical,high,reported,Heat stroke reported at Sector B\n"
        else:
            # Return multi-section template
            return (
                "[GATES]\n"
                "id,name,capacity_percent,flow_rate_in_per_min,queue_length,status\n"
                "Gate_A,Gate A - North Entrance,85,12.0,110,congested\n"
                "Gate_B,Gate B - East Entrance,30,5.0,20,open\n\n"
                "[ZONES]\n"
                "id,name,crowd_density_percent,temperature_celsius,waste_fill_percent,status\n"
                "Zone_North,North Stand,88,23.5,92,critical\n"
                "Zone_East,East Stand,40,21.0,30,normal\n\n"
                "[TRANSPORT]\n"
                "id,type,delay_minutes,occupancy_percent,status\n"
                "Metro_Station,train,15,90,overloaded\n\n"
                "[ACCESSIBILITY]\n"
                "id,location,status,incident_reported,details\n"
                "Ramp_East,East Entrance,blocked,true,Broken handrail\n\n"
                "[INCIDENTS]\n"
                "id,zone_or_gate,type,severity,status,details\n"
                "INC_101,Zone_North,medical,high,responding,Spectator collapsed in row 12\n\n"
                "[CONTEXT]\n"
                "time_remaining_minutes,current_score,attendance_total,current_phase\n"
                "75,1 - 1,48000,second_half\n"
            )
