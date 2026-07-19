export interface GateState {
  id: string;
  name: string;
  capacity_percent: number;
  flow_rate_in_per_min: number;
  queue_length: number;
  status: string;
}

export interface ZoneState {
  id: string;
  name: string;
  crowd_density_percent: number;
  temperature_celsius: number;
  waste_fill_percent: number;
  status: string;
}

export interface TransportState {
  id: string;
  type: string;
  delay_minutes: number;
  occupancy_percent: number;
  status: string;
}

export interface AccessibilitySignal {
  id: string;
  location: string;
  status: string;
  incident_reported: boolean;
  details: string | null;
}

export interface IncidentState {
  id: string;
  zone_or_gate: string;
  type: string;
  severity: string;
  status: string;
  details: string;
}

export interface MatchContext {
  time_remaining_minutes: number;
  current_score: string;
  attendance_total: number;
  current_phase: string;
}

export interface StadiumState {
  gates: GateState[];
  zones: ZoneState[];
  transport: TransportState[];
  accessibility: AccessibilitySignal[];
  incidents: IncidentState[];
  match_context: MatchContext;
}

export interface ExpectedOutcome {
  direction: 'improves' | 'worsens' | 'no_change';
  estimate: string;
}

export interface ReasoningOutput {
  decision: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  reasons: string[];
  expected_outcome: ExpectedOutcome;
  monitor_next: string;
  escalate: boolean;
  no_alert: boolean;
}

export interface AITrace {
  request_id: string;
  fields_used: string[];
  confidence: number;
  prompt_version: string;
  timestamp: string;
  cached: boolean;
  latency_ms: number;
}

export interface FinalReasoningResponse {
  analysis: ReasoningOutput;
  trace: AITrace;
}

export interface ReasoningRequest {
  stadium_state: StadiumState;
  persona: 'fan' | 'volunteer' | 'organizer' | 'venue_staff' | string;
  mode: 'query' | 'scan';
  query?: string | null;
}
