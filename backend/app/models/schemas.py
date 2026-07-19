from pydantic import BaseModel, Field
from typing import List, Optional

class GateState(BaseModel):
    id: str = Field(..., description="Unique identifier for the gate (e.g., Gate_A, Gate_B)")
    name: str = Field(..., description="Human readable name of the gate (e.g., Gate A - North Entrance)")
    capacity_percent: float = Field(..., description="Current gate utilization percentage (0 to 100)")
    flow_rate_in_per_min: float = Field(..., description="Flow rate of people entering per minute")
    queue_length: int = Field(..., description="Approximate number of people currently waiting in queue")
    status: str = Field(..., description="Current gate status: 'open', 'closed', 'congested', 'restricted'")

class ZoneState(BaseModel):
    id: str = Field(..., description="Unique zone identifier (e.g., Zone_East, Zone_West)")
    name: str = Field(..., description="Human readable name of the zone (e.g., East Stand, Food Court)")
    crowd_density_percent: float = Field(..., description="Zone crowd capacity utilization percentage (0 to 100)")
    temperature_celsius: float = Field(..., description="Current temperature in Celsius")
    waste_fill_percent: float = Field(..., description="Trash container capacity fill percentage (0 to 100)")
    status: str = Field(..., description="Current zone safety status: 'normal', 'crowded', 'high_temperature', 'critical'")

class TransportState(BaseModel):
    id: str = Field(..., description="Unique transportation route/stop identifier (e.g., Train_Station_Main, Shuttle_Gate_A)")
    type: str = Field(..., description="Type of transport: 'bus', 'train', 'shuttle', 'taxi_stand'")
    delay_minutes: int = Field(..., description="Delay in minutes (0 if on-time)")
    occupancy_percent: float = Field(..., description="Current passenger load or occupancy percentage")
    status: str = Field(..., description="Status: 'on_time', 'delayed', 'suspended', 'overloaded'")

class AccessibilitySignal(BaseModel):
    id: str = Field(..., description="Unique identifier for accessibility infrastructure (e.g., Lift_North, Ramp_West)")
    location: str = Field(..., description="Specific location details")
    status: str = Field(..., description="Status of the resource: 'clear', 'blocked', 'maintenance'")
    incident_reported: bool = Field(..., description="Whether an incident has been reported for this specific ramp/lift")
    details: Optional[str] = Field(None, description="Optional details about blockages or maintenance work")

class IncidentState(BaseModel):
    id: str = Field(..., description="Unique incident identifier (e.g., INC_9012)")
    zone_or_gate: str = Field(..., description="Location of the incident (matches gate or zone name/ID)")
    type: str = Field(..., description="Type of incident: 'medical', 'altercation', 'lost_child', 'fire_hazard'")
    severity: str = Field(..., description="Severity level: 'low', 'medium', 'high', 'critical'")
    status: str = Field(..., description="Current response status: 'reported', 'responding', 'resolved'")
    details: str = Field(..., description="Grounded details of the incident")

class MatchContext(BaseModel):
    time_remaining_minutes: int = Field(..., description="Minutes remaining in the match or event")
    current_score: str = Field(..., description="Current score details (e.g., '2 - 1')")
    attendance_total: int = Field(..., description="Total actual attendees inside the stadium")
    current_phase: str = Field(..., description="Phase: 'pre_match', 'first_half', 'half_time', 'second_half', 'post_match'")

class StadiumState(BaseModel):
    gates: List[GateState] = Field(default_factory=list, description="List of stadium gate entry points status")
    zones: List[ZoneState] = Field(default_factory=list, description="List of stadium zones or stands status")
    transport: List[TransportState] = Field(default_factory=list, description="List of surrounding transit systems status")
    accessibility: List[AccessibilitySignal] = Field(default_factory=list, description="List of accessibility points status")
    incidents: List[IncidentState] = Field(default_factory=list, description="Active emergency or security incidents list")
    match_context: MatchContext = Field(..., description="Context of the match currently taking place")
