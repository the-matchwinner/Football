import { Layers, CheckSquare, Square } from "lucide-react";

interface LayerTogglesProps {
  activeLayers: string[];
  onChangeLayers: (layers: string[]) => void;
}

export function LayerToggles({ activeLayers, onChangeLayers }: LayerTogglesProps) {
  const layersDef = [
    { 
      id: "crowd", 
      label: "Crowd Density", 
      color: "bg-emerald-500", 
      desc: "Stand heatmaps",
      whyEnable: "Displays live crowd density inside seating stands. Enables operators to detect localized overcrowding early and coordinate volunteer re-routing."
    },
    { 
      id: "gate", 
      label: "Gate Flow", 
      color: "bg-cyan-500", 
      desc: "Queue telemetry",
      whyEnable: "Monitors entrance queue lengths and inflow rates. Crucial for identifying gate bottlenecks and opening backup turnstiles."
    },
    { 
      id: "accessibility", 
      label: "Accessibility", 
      color: "bg-teal-500", 
      desc: "Lifts & ramp signals",
      whyEnable: "Tracks real-time status of wheelchair ramps and stand elevators. Alerts immediately if an access pathway becomes blocked."
    },
    { 
      id: "medical", 
      label: "Medical Aid", 
      color: "bg-rose-500", 
      desc: "Response units",
      whyEnable: "Displays first-aid stations and active medical responder locations. Helps plot the fastest dispatch paths during emergencies."
    },
    { 
      id: "transport", 
      label: "Transit Lines", 
      color: "bg-blue-500", 
      desc: "Subway delay metrics",
      whyEnable: "Shows delay times and station crowding at nearby transit terminals. Helps anticipate incoming crowd surges or exit backlogs."
    },
    { 
      id: "security", 
      label: "Security Sweeps", 
      color: "bg-amber-500", 
      desc: "Warning logs",
      whyEnable: "Monitors active security sweep progress and warning logs. Assists in dispatching response teams to stand incidents."
    },
    { 
      id: "waste", 
      label: "Waste Management", 
      color: "bg-orange-500", 
      desc: "Bin fill statuses",
      whyEnable: "Displays real-time fill percentages of waste bins around stands. Used to schedule custodial sweeps to maintain sanitation."
    },
    { 
      id: "ai", 
      label: "AI Recommendations", 
      color: "bg-fuchsia-500", 
      desc: "Spectator re-routing",
      whyEnable: "Projects Gemini-optimized crowd re-routing corridors onto the 3D model. Provides clear visual guidance for tasking volunteer staff."
    },
  ];

  const handleToggle = (id: string) => {
    if (activeLayers.includes(id)) {
      onChangeLayers(activeLayers.filter((l) => l !== id));
    } else {
      onChangeLayers([...activeLayers, id]);
    }
  };

  const handleToggleAll = (enable: boolean) => {
    if (enable) {
      onChangeLayers(layersDef.map((l) => l.id));
    } else {
      onChangeLayers([]);
    }
  };

  const allActive = activeLayers.length === layersDef.length;

  return (
    <div className="border border-slate-800 bg-slate-900/60 p-4 rounded-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-mono font-bold tracking-wider text-slate-300 uppercase">
            Visualization Layers
          </h3>
        </div>
        <button
          onClick={() => handleToggleAll(!allActive)}
          className="text-[9px] font-mono text-cyan-400 hover:text-cyan-300 hover:underline"
        >
          {allActive ? "De-select All" : "Select All"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
        {layersDef.map((layer) => {
          const isActive = activeLayers.includes(layer.id);
          return (
            <div
              key={layer.id}
              onClick={() => handleToggle(layer.id)}
              className={`relative group p-2 border rounded-lg cursor-pointer transition-all flex items-start gap-2 select-none ${
                isActive
                  ? "border-cyan-500/40 bg-cyan-950/20 text-slate-200 animate-pulse-subtle"
                  : "border-slate-850 hover:border-slate-800 bg-slate-950/30 text-slate-500"
              }`}
            >
              {/* Floating Operative Tooltip */}
              <div className="invisible group-hover:visible absolute z-50 bottom-full left-1/2 transform -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-950/95 border border-slate-800 rounded-lg shadow-2xl text-[9px] text-slate-300 leading-normal font-sans pointer-events-none transition-all duration-200">
                <div className="font-mono font-bold text-cyan-400 mb-1 flex items-center gap-1.5 uppercase tracking-wider">
                  <span className={`w-1.5 h-1.5 rounded-full ${layer.color}`} />
                  {layer.label}
                </div>
                <p className="normal-case text-slate-300 font-medium text-[8.5px] leading-relaxed">{layer.whyEnable}</p>
              </div>

              <div className="mt-0.5 shrink-0">
                {isActive ? (
                  <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-700" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-bold flex items-center gap-1.5 truncate">
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${layer.color}`} />
                  {layer.label}
                </div>
                <div className="text-[8px] text-slate-500 truncate">{layer.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
