import type { StadiumState } from "../types";

export const MOCK_DEFAULT_STADIUM_STATE: StadiumState = {
  gates: [
    { id: "Gate_A", name: "Gate A - North Entrance", capacity_percent: 15.0, flow_rate_in_per_min: 6.0, queue_length: 10, status: "open" },
    { id: "Gate_B", name: "Gate B - East Entrance", capacity_percent: 25.0, flow_rate_in_per_min: 10.0, queue_length: 25, status: "open" },
    { id: "Gate_C", name: "Gate C - South Entrance", capacity_percent: 8.0, flow_rate_in_per_min: 4.0, queue_length: 4, status: "open" },
    { id: "Gate_D", name: "Gate D - West Entrance", capacity_percent: 30.0, flow_rate_in_per_min: 12.0, queue_length: 35, status: "open" }
  ],
  zones: [
    { id: "Zone_North", name: "North Stand", crowd_density_percent: 35.0, temperature_celsius: 21.5, waste_fill_percent: 12.0, status: "normal" },
    { id: "Zone_East", name: "East Stand", crowd_density_percent: 45.0, temperature_celsius: 22.0, waste_fill_percent: 28.0, status: "normal" },
    { id: "Zone_South", name: "South Stand", crowd_density_percent: 20.0, temperature_celsius: 20.5, waste_fill_percent: 15.0, status: "normal" },
    { id: "Zone_West", name: "West Stand", crowd_density_percent: 55.0, temperature_celsius: 23.0, waste_fill_percent: 42.0, status: "normal" }
  ],
  transport: [
    { id: "Metro_Stadium_Station", type: "train", delay_minutes: 0, occupancy_percent: 50.0, status: "on_time" },
    { id: "Shuttle_Gate_B", type: "shuttle", delay_minutes: 0, occupancy_percent: 30.0, status: "on_time" },
    { id: "Taxi_Stand_North", type: "taxi_stand", delay_minutes: 0, occupancy_percent: 15.0, status: "on_time" }
  ],
  accessibility: [
    { id: "Lift_East_Stand", location: "East Stand Section 3", status: "clear", incident_reported: false, details: "Operating normally" },
    { id: "Ramp_North_Gate", location: "North Entrance Ramp", status: "clear", incident_reported: false, details: "Operating normally" }
  ],
  incidents: [],
  match_context: {
    time_remaining_minutes: 90,
    current_score: "0 - 0",
    attendance_total: 45000,
    current_phase: "pre_match"
  }
};

export const MOCK_CONGESTED_CSV_TEMPLATE = `[GATES]
id,name,capacity_percent,flow_rate_in_per_min,queue_length,status
Gate_A,Gate A - North Entrance,85,12.0,110,congested
Gate_B,Gate B - East Entrance,30,5.0,20,open
Gate_C,Gate C - South Entrance,8,4.0,4,open
Gate_D,Gate D - West Entrance,75,10.0,90,congested

[ZONES]
id,name,crowd_density_percent,temperature_celsius,waste_fill_percent,status
Zone_North,North Stand,88,23.5,92,critical
Zone_East,East Stand,40,21.0,30,normal
Zone_South,South Stand,25,20.0,15,normal
Zone_West,West Stand,82,24.0,85,crowded

[TRANSPORT]
id,type,delay_minutes,occupancy_percent,status
Metro_Stadium_Station,train,15,90,overloaded
Shuttle_Gate_B,shuttle,0,40,on_time
Taxi_Stand_North,taxi_stand,5,30,on_time

[ACCESSIBILITY]
id,location,status,incident_reported,details
Lift_East_Stand,East Stand Section 3,clear,false,Operating normally
Ramp_North_Gate,North Entrance Ramp,blocked,true,Broken handrail blocking elevator path

[INCIDENTS]
id,zone_or_gate,type,severity,status,details
INC_101,Zone_North,medical,high,responding,Spectator collapsed in row 12 due to heat exhaustion
INC_102,Gate_A,altercation,medium,reported,Minor dispute in tickets queue line

[CONTEXT]
time_remaining_minutes,current_score,attendance_total,current_phase
75,1 - 1,48000,second_half`;

export const MOCK_CRITICAL_INCIDENT_JSON = {
  gates: [
    { id: "Gate_A", name: "Gate A - North Entrance", capacity_percent: 20.0, flow_rate_in_per_min: 5.0, queue_length: 12, status: "open" },
    { id: "Gate_B", name: "Gate B - East Entrance", capacity_percent: 30.0, flow_rate_in_per_min: 8.0, queue_length: 20, status: "open" },
    { id: "Gate_C", name: "Gate C - South Entrance", capacity_percent: 15.0, flow_rate_in_per_min: 6.0, queue_length: 8, status: "open" },
    { id: "Gate_D", name: "Gate D - West Entrance", capacity_percent: 25.0, flow_rate_in_per_min: 9.0, queue_length: 15, status: "open" }
  ],
  zones: [
    { id: "Zone_North", name: "North Stand", crowd_density_percent: 40.0, temperature_celsius: 22.0, waste_fill_percent: 15.0, status: "normal" },
    { id: "Zone_East", name: "East Stand", crowd_density_percent: 85.0, temperature_celsius: 23.5, waste_fill_percent: 94.0, status: "critical" },
    { id: "Zone_South", name: "South Stand", crowd_density_percent: 30.0, temperature_celsius: 21.0, waste_fill_percent: 20.0, status: "normal" },
    { id: "Zone_West", name: "West Stand", crowd_density_percent: 35.0, temperature_celsius: 21.5, waste_fill_percent: 25.0, status: "normal" }
  ],
  transport: [
    { id: "Metro_Stadium_Station", type: "train", delay_minutes: 40, occupancy_percent: 98.0, status: "suspended" },
    { id: "Shuttle_Gate_B", type: "shuttle", delay_minutes: 0, occupancy_percent: 30.0, status: "on_time" },
    { id: "Taxi_Stand_North", type: "taxi_stand", delay_minutes: 0, occupancy_percent: 15.0, status: "on_time" }
  ],
  accessibility: [
    { id: "Lift_East_Stand", location: "East Stand Section 3", status: "clear", incident_reported: false, details: "Operating normally" },
    { id: "Ramp_North_Gate", location: "North Entrance Ramp", status: "clear", incident_reported: false, details: "Operating normally" }
  ],
  incidents: [
    { id: "INC_911", zone_or_gate: "Zone_East", type: "fire_hazard", severity: "critical", status: "reported", details: "Electrical spark and smoke detected in East stand food kiosk" }
  ],
  match_context: {
    time_remaining_minutes: 10,
    current_score: "2 - 3",
    attendance_total: 47500,
    current_phase: "second_half"
  }
};
