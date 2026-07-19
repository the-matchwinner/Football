import {
  ShieldAlert, Activity, CheckSquare, Compass, Bus, Train,
  Users, Thermometer, Trash2
} from "lucide-react";
import type { StadiumState } from "../../types";

interface PersonaSidebarProps {
  persona: string;
  stadiumState: StadiumState;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function PersonaSidebar({
  persona,
  stadiumState,
  onHoverEntity,
  onClickEntity,
}: PersonaSidebarProps) {

  const renderOrganizerView = () => {
    return (
      <div className="space-y-4 font-mono text-xs">
        {/* Gate Capacities */}
        <div className="border border-slate-800 bg-slate-900/40 p-3 rounded-lg">
          <div className="flex items-center gap-1.5 mb-2 pb-1 border-b border-slate-800 text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5" />
            Gate Flow Telemetry
          </div>
          <div className="space-y-2">
            {stadiumState.gates.map((g) => (
              <div
                key={g.id}
                onMouseEnter={() => onHoverEntity(g.id)}
                onMouseLeave={() => onHoverEntity(null)}
                onClick={() => onClickEntity(g.id)}
                className="group cursor-pointer hover:bg-slate-850 p-1.5 rounded transition-all"
              >
                <div className="flex justify-between text-slate-200">
                  <span className="group-hover:text-cyan-400">{g.name.split(" - ")[0]}</span>
                  <span className={g.capacity_percent > 80 ? "text-rose-400 font-bold" : g.capacity_percent > 55 ? "text-amber-400" : "text-emerald-400"}>
                    {g.capacity_percent}%
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-1 rounded-full mt-1 overflow-hidden">
                  <div
                    className={`h-full ${
                      g.capacity_percent > 80 ? "bg-rose-500" : g.capacity_percent > 55 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${g.capacity_percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Stand Densities */}
        <div className="border border-slate-800 bg-slate-900/40 p-3 rounded-lg">
          <div className="flex items-center gap-1.5 mb-2 pb-1 border-b border-slate-800 text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
            <Users className="w-3.5 h-3.5" />
            Zone Densities & Heat
          </div>
          <div className="space-y-2">
            {stadiumState.zones.map((z) => (
              <div
                key={z.id}
                onMouseEnter={() => onHoverEntity(z.id)}
                onMouseLeave={() => onHoverEntity(null)}
                onClick={() => onClickEntity(z.id)}
                className="group cursor-pointer hover:bg-slate-850 p-1.5 rounded transition-all"
              >
                <div className="flex justify-between text-slate-200">
                  <span className="group-hover:text-cyan-400">{z.name}</span>
                  <span className="text-slate-400">{z.crowd_density_percent}%</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-0.5">
                  <span className="flex items-center gap-0.5">
                    <Thermometer className="w-3 h-3" /> {z.temperature_celsius}°C
                  </span>
                  <span className="flex items-center gap-0.5">
                    <Trash2 className="w-3 h-3" /> {z.waste_fill_percent}% waste
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderVolunteerView = () => {
    // Generate tasks dynamically based on critical issues
    const tasks = [];
    stadiumState.gates.forEach((g) => {
      if (g.capacity_percent > 80) {
        tasks.push({
          id: `TASK_REDIRECT_${g.id}`,
          title: `Redirect crowd from ${g.name}`,
          desc: "Guide incoming spectators towards Gate B/C.",
          status: "pending",
          priority: "high"
        });
      }
    });

    stadiumState.incidents.forEach((i) => {
      tasks.push({
        id: `TASK_RESPOND_${i.id}`,
        title: `Support response for ${i.type}`,
        desc: i.details,
        status: i.status === "responding" ? "in_progress" : "pending",
        priority: i.severity
      });
    });

    stadiumState.accessibility.forEach((a) => {
      if (a.incident_reported) {
        tasks.push({
          id: `TASK_ACCESS_${a.id}`,
          title: `Clear barrier at ${a.location}`,
          desc: a.details || "Assist wheelchair movement.",
          status: "pending",
          priority: "medium"
        });
      }
    });

    // Defaults if everything is quiet
    if (tasks.length === 0) {
      tasks.push({
        id: "TASK_SWEEP",
        title: "Standard Stand Patrolling",
        desc: "Monitor seating rows for waste or minor safety blocks.",
        status: "in_progress",
        priority: "low"
      });
      tasks.push({
        id: "TASK_INFO",
        title: "Gate Info Assistance",
        desc: "Stand at Gate C south exit to guide departing fans.",
        status: "pending",
        priority: "low"
      });
    }

    return (
      <div className="space-y-3 font-mono text-xs">
        <div className="flex items-center gap-1.5 mb-2 pb-1 border-b border-slate-800 text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
          <CheckSquare className="w-3.5 h-3.5" />
          Active Volunteer Tasks
        </div>
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`p-3 rounded-lg border text-xs space-y-1.5 ${
              task.priority === "critical" || task.priority === "high"
                ? "border-rose-500/30 bg-rose-500/5"
                : "border-slate-800 bg-slate-900/40"
            }`}
          >
            <div className="flex justify-between items-start">
              <span className="font-bold text-slate-200">{task.title}</span>
              <span className={`px-1.5 py-0.5 rounded text-[8px] uppercase font-extrabold ${
                task.status === "in_progress" ? "bg-cyan-950 text-cyan-400 border border-cyan-850" : "bg-slate-950 text-slate-400 border border-slate-850"
              }`}>
                {task.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-slate-400 text-[10px] font-sans leading-snug">{task.desc}</p>
            <div className="pt-1 flex items-center justify-between">
              <span className={`text-[9px] uppercase font-bold ${
                task.priority === "critical" || task.priority === "high" ? "text-rose-400" : "text-slate-500"
              }`}>
                {task.priority} Severity
              </span>
              <button className="px-2 py-0.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-750 text-[10px] rounded transition-colors text-cyan-400">
                Acknowledge
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderFanView = () => {
    // Collect wait times
    const waitTimes = stadiumState.gates.map((g) => {
      const wait = Math.round(g.queue_length * 0.35); // Approx wait
      return { name: g.name.split(" - ")[0], wait, id: g.id };
    });

    return (
      <div className="space-y-4 font-mono text-xs">
        {/* Navigation tips */}
        <div className="border border-slate-800 bg-slate-900/40 p-3 rounded-lg space-y-2">
          <div className="flex items-center gap-1.5 mb-1 pb-1 border-b border-slate-800 text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            Transit & Navigation Guidance
          </div>
          <div className="p-2 bg-slate-950/80 border border-slate-800 rounded text-slate-300 font-sans text-xs">
            {stadiumState.gates.some((g) => g.capacity_percent > 80) ? (
              <span className="text-rose-400 font-bold">
                ⚠️ North Entrance Gate A is heavily congested. Avoid North routes. We advise entering via Gate B or Gate C.
              </span>
            ) : (
              <span>All gates operating normally. Standard exit routing in place.</span>
            )}
          </div>
        </div>

        {/* Gate waits */}
        <div className="border border-slate-800 bg-slate-900/40 p-3 rounded-lg">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Expected Gate Wait Times</span>
          <div className="space-y-1.5 mt-2">
            {waitTimes.map((w) => (
              <div
                key={w.id}
                onMouseEnter={() => onHoverEntity(w.id)}
                onMouseLeave={() => onHoverEntity(null)}
                className="flex justify-between items-center text-slate-300 py-0.5 border-b border-slate-900"
              >
                <span>{w.name}</span>
                <span className={w.wait > 20 ? "text-rose-400 font-bold" : w.wait > 10 ? "text-amber-400" : "text-emerald-400"}>
                  ~{w.wait} mins wait
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Transit status */}
        <div className="border border-slate-800 bg-slate-900/40 p-3 rounded-lg">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Subway & Shuttle Telemetry</span>
          <div className="space-y-2 mt-2">
            {stadiumState.transport.map((t) => (
              <div key={t.id} className="flex justify-between items-start">
                <span className="flex items-center gap-1">
                  {t.type === "train" ? <Train className="w-3.5 h-3.5 text-cyan-400" /> : <Bus className="w-3.5 h-3.5 text-cyan-400" />}
                  {t.id.replace(/_Stadium_Station|_Gate_B|_North/g, "")}
                </span>
                <div className="text-right">
                  <div className={t.status === "suspended" || t.status === "overloaded" ? "text-rose-400 font-bold" : "text-slate-200"}>
                    {t.status.toUpperCase()}
                  </div>
                  {t.delay_minutes > 0 && (
                    <div className="text-[10px] text-amber-500 font-bold">+{t.delay_minutes}m delay</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderVenueStaffView = () => {
    return (
      <div className="space-y-4 font-mono text-xs">
        {/* Safety & Evacuation Checklist */}
        <div className="border border-rose-950/40 bg-rose-950/10 p-3 rounded-lg border-l-4 border-l-rose-500">
          <div className="flex items-center gap-1.5 mb-2 pb-1 border-b border-rose-900/40 text-[10px] text-rose-400 font-bold uppercase tracking-wider">
            <ShieldAlert className="w-3.5 h-3.5" />
            Safety Dispatch checklist
          </div>
          <div className="space-y-2 font-sans text-slate-200">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" className="mt-0.5 rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0" />
              <div className="text-xs">Establish emergency buffer corridors at Gate A</div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" className="mt-0.5 rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0" />
              <div className="text-xs">Dispatch ambulance responders to East Stand kiosk</div>
            </label>
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input type="checkbox" className="mt-0.5 rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0" />
              <div className="text-xs">Deploy mobile backup signage at Ramp North exit</div>
            </label>
          </div>
        </div>

        {/* Detailed Incidents List */}
        <div className="space-y-2">
          <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wide">Active Security Incidents</span>
          {stadiumState.incidents.length === 0 ? (
            <div className="p-3 text-center border border-slate-800 bg-slate-900/20 text-slate-500 rounded-lg">
              No active security incidents reported.
            </div>
          ) : (
            stadiumState.incidents.map((incident) => (
              <div key={incident.id} className="p-3 border border-slate-850 bg-slate-900/60 rounded-lg space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-rose-400 font-bold uppercase">🚨 {incident.type}</span>
                  <span className="text-[9px] bg-slate-950 px-1 border border-slate-800 rounded font-bold uppercase">
                    {incident.severity}
                  </span>
                </div>
                <div className="text-slate-300 text-xs font-sans mt-1">{incident.details}</div>
                <div className="flex justify-between text-[10px] text-slate-500 pt-1">
                  <span>Location: {incident.zone_or_gate.replace(/_/g, " ")}</span>
                  <span className="text-cyan-400">Status: {incident.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-slate-800 bg-slate-900/40">
        <h2 className="text-xs font-bold font-mono tracking-widest text-slate-400 uppercase">
          {persona.replace(/_/g, " ")} Lens Center
        </h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {persona === "organizer" && renderOrganizerView()}
        {persona === "volunteer" && renderVolunteerView()}
        {persona === "fan" && renderFanView()}
        {persona === "venue_staff" && renderVenueStaffView()}
      </div>
    </div>
  );
}
