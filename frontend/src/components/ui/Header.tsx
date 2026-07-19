import React, { useRef, useState, useEffect } from "react";
import { Shield, Sparkles, Upload, ShieldAlert, Users, Calendar, Clock, Eye, EyeOff } from "lucide-react";
import type { StadiumState } from "../../types";

const getTeamEmoji = (teamName: string) => {
  const name = teamName.toLowerCase().trim();
  if (name.includes("france")) return "🇫🇷";
  if (name.includes("brazil")) return "🇧🇷";
  if (name.includes("england")) return "🏴󠁧󠁢󠁥󠁮󠁧󠁿";
  if (name.includes("spain")) return "🇪🇸";
  if (name.includes("germany")) return "🇩🇪";
  if (name.includes("italy")) return "🇮🇹";
  if (name.includes("argentina")) return "🇦🇷";
  if (name.includes("japan")) return "🇯🇵";
  if (name.includes("usa") || name.includes("america") || name.includes("united states")) return "🇺🇸";
  if (name.includes("portugal")) return "🇵🇹";
  if (name.includes("mexico")) return "🇲🇽";
  if (name.includes("canada")) return "🇨🇦";
  return "⚽";
};

interface HeaderProps {
  stadiumState: StadiumState;
  activeVenue: string;
  homeTeam: string;
  awayTeam: string;
  persona: string;
  setPersona: (p: any) => void;
  developerMode: boolean;
  setDeveloperMode: (b: boolean) => void;
  systemHealth: {
    status: string;
    app_name: string;
    gemini_model: string;
    offline_mock_mode: boolean;
  };
  onPresetLoad: (preset: "default" | "congested" | "critical") => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  showScorecard: boolean;
  setShowScorecard: (b: boolean) => void;
  setHomeTeam: (name: string) => void;
  setAwayTeam: (name: string) => void;
}

export function Header({
  stadiumState,
  activeVenue,
  homeTeam,
  awayTeam,
  persona,
  setPersona,
  developerMode,
  setDeveloperMode,
  systemHealth,
  onPresetLoad,
  onFileUpload,
  showScorecard,
  setShowScorecard,
  setHomeTeam,
  setAwayTeam,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditingFixture, setIsEditingFixture] = useState(false);
  const [tempHomeTeam, setTempHomeTeam] = useState(homeTeam);
  const [tempAwayTeam, setTempAwayTeam] = useState(awayTeam);

  useEffect(() => {
    setTempHomeTeam(homeTeam);
    setTempAwayTeam(awayTeam);
  }, [homeTeam, awayTeam]);

  const handleSaveFixture = () => {
    setHomeTeam(tempHomeTeam || "Home");
    setAwayTeam(tempAwayTeam || "Away");
    setIsEditingFixture(false);
  };

  const personas = [
    { id: "organizer", label: "Organizer", icon: Shield, desc: "Global Operations Control" },
    { id: "volunteer", label: "Volunteer", icon: Sparkles, desc: "Task Assignment Interface" },
    { id: "fan", label: "Fan Link", icon: Users, desc: "Navigation Assistant" },
    { id: "venue_staff", label: "Venue Staff", icon: ShieldAlert, desc: "Incident Response" },
  ];

  const getPersonaBadgeColor = (pId: string) => {
    switch (pId) {
      case "organizer": return "border-blue-500 text-blue-400 bg-blue-500/10";
      case "volunteer": return "border-amber-500 text-amber-400 bg-amber-500/10";
      case "fan": return "border-purple-500 text-purple-400 bg-purple-500/10";
      case "venue_staff": return "border-rose-500 text-rose-400 bg-rose-500/10";
      default: return "border-slate-500 text-slate-400 bg-slate-500/10";
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex flex-col xl:flex-row gap-4 items-center justify-between">
      {/* Brand & Active Venue */}
      <div className="flex items-center gap-3.5 shrink-0">
        <div className="p-2.5 bg-gradient-to-tr from-cyan-600 to-blue-500 rounded-lg shadow-lg shadow-cyan-500/10">
          <Shield className="w-7 h-7 text-white" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black tracking-wider bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent m-0 font-mono">
              STADIUMSENSE
            </h1>
            <span className="px-1.5 py-0.5 rounded border border-slate-700 bg-slate-900 text-[9px] font-mono text-slate-400">
              ENG v1.2
            </span>
            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono ${
              systemHealth.status === "healthy" || systemHealth.status === "connecting"
                ? "border-emerald-500/30 text-emerald-400 bg-emerald-950/20"
                : "border-rose-500/30 text-rose-400 bg-rose-950/20"
            }`}>
              API: {systemHealth.status.toUpperCase()}
            </span>
          </div>
          <div className="text-xs text-cyan-400 font-mono font-bold mt-0.5 uppercase tracking-wide">
            📍 Digital Twin: {activeVenue}
          </div>
        </div>
      </div>

      {/* Match Context Status HUD */}
      {showScorecard ? (
        <div className="flex flex-wrap items-center gap-4 bg-slate-900/60 border border-slate-800/80 px-4 py-2 rounded-xl text-xs font-mono relative group/hud">
          {isEditingFixture ? (
            <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
              <div>
                <div className="text-slate-500 text-[9px] uppercase flex justify-between items-center w-full">
                  <span>Fixture</span>
                  <button 
                    onClick={handleSaveFixture}
                    className="text-cyan-400 hover:text-cyan-300 font-bold ml-1 font-mono transition-colors text-[9px]"
                  >
                    [SAVE]
                  </button>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <input
                    type="text"
                    value={tempHomeTeam}
                    onChange={(e) => setTempHomeTeam(e.target.value)}
                    className="w-14 bg-slate-950 border border-slate-850 px-1 py-0.5 rounded text-[10px] text-slate-200 focus:outline-none focus:border-cyan-500"
                    placeholder="Home"
                    autoFocus
                    onKeyDown={(e) => e.key === "Enter" && handleSaveFixture()}
                  />
                  <span className="text-slate-500 text-[9px] font-bold">vs</span>
                  <input
                    type="text"
                    value={tempAwayTeam}
                    onChange={(e) => setTempAwayTeam(e.target.value)}
                    className="w-14 bg-slate-950 border border-slate-850 px-1 py-0.5 rounded text-[10px] text-slate-200 focus:outline-none focus:border-cyan-500"
                    placeholder="Away"
                    onKeyDown={(e) => e.key === "Enter" && handleSaveFixture()}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div 
              onClick={() => setIsEditingFixture(true)}
              className="flex items-center gap-2 pr-3 border-r border-slate-800 group/fixture cursor-pointer hover:border-slate-700 transition-colors"
              title="Click to edit fixture teams"
            >
              <div>
                <div className="text-slate-500 text-[10px] uppercase flex items-center justify-between">
                  <span>Fixture</span>
                  <span className="opacity-0 group-hover/fixture:opacity-100 text-cyan-400 hover:text-cyan-300 transition-opacity ml-1.5 text-[9px]">✏️</span>
                </div>
                <div className="text-slate-200 font-bold flex items-center gap-1 mt-0.5 hover:text-cyan-400 transition-colors truncate max-w-[185px]">
                  <span>{getTeamEmoji(homeTeam)}</span>
                  <span className="truncate">{homeTeam}</span>
                  <span className="text-slate-400 font-normal text-[10px] mx-0.5">vs</span>
                  <span>{getTeamEmoji(awayTeam)}</span>
                  <span className="truncate">{awayTeam}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
            <Calendar className="w-4 h-4 text-slate-500" />
            <div>
              <div className="text-slate-500 text-[10px] uppercase">Match Phase</div>
              <div className="text-slate-200 font-bold uppercase">{stadiumState.match_context.current_phase.replace(/_/g, " ")}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
            <Clock className="w-4 h-4 text-slate-500" />
            <div>
              <div className="text-slate-500 text-[10px] uppercase">Remaining</div>
              <div className="text-slate-200 font-bold">{stadiumState.match_context.time_remaining_minutes} Mins</div>
            </div>
          </div>

          <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
            <Users className="w-4 h-4 text-slate-500" />
            <div>
              <div className="text-slate-500 text-[10px] uppercase">Attendance</div>
              <div className="text-slate-200 font-bold">{stadiumState.match_context.attendance_total.toLocaleString()}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded font-black text-cyan-400 text-sm">
              {stadiumState.match_context.current_score}
            </div>
          </div>

          {/* Dismiss button */}
          <button
            onClick={() => setShowScorecard(false)}
            className="absolute -top-1.5 -right-1.5 hidden group-hover/hud:flex items-center justify-center w-4 h-4 bg-slate-850 hover:bg-slate-750 border border-slate-750 text-slate-400 hover:text-slate-200 rounded-full text-[9px] shadow-lg transition-all"
            title="Hide match scorecard"
          >
            ✕
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowScorecard(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/60 hover:bg-slate-800/80 border border-slate-850 hover:border-slate-700 text-slate-400 hover:text-slate-250 rounded-xl text-xs font-mono transition-all hover:scale-[1.02] active:scale-[0.98]"
          title="Restore scorecard HUD"
        >
          <span>📊</span>
          <span>Show Fixture HUD</span>
        </button>
      )}

      {/* Persona Selector */}
      <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
        {personas.map((p) => {
          const Icon = p.icon;
          const isActive = persona === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setPersona(p.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition-all duration-300 ${
                isActive
                  ? getPersonaBadgeColor(p.id) + " font-extrabold border"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent"
              }`}
              title={p.desc}
            >
              <Icon className="w-4 h-4" />
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Dataset & Tech Controls */}
      <div className="flex items-center gap-3">
        {/* Unified Dataset Control Center */}
        <div className="flex items-center gap-1.5 bg-slate-900/40 border border-slate-850 px-2 py-1.5 rounded-xl">
          <button
            onClick={() => onPresetLoad("default")}
            className="px-2.5 py-1 text-xs font-mono border border-slate-800 hover:border-slate-700 bg-slate-900/60 rounded-lg text-slate-300 hover:text-white transition-all flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98]"
            title="Load Normal Default Baseline preset"
          >
            <span>🟢</span>
            <span className="hidden sm:inline">Normal Match</span>
            <span className="sm:hidden">Normal</span>
          </button>
          <button
            onClick={() => onPresetLoad("congested")}
            className="px-2.5 py-1 text-xs font-mono border border-amber-900/30 hover:border-amber-700/60 bg-amber-950/10 rounded-lg text-amber-400 hover:text-amber-350 transition-all flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98]"
            title="Load Congested state preset"
          >
            <span>🟠</span>
            <span className="hidden sm:inline">High Crowd</span>
            <span className="sm:hidden">High Crowd</span>
          </button>
          <button
            onClick={() => onPresetLoad("critical")}
            className="px-2.5 py-1 text-xs font-mono border border-rose-900/30 hover:border-rose-700/60 bg-rose-950/10 rounded-lg text-rose-400 hover:text-rose-350 transition-all flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98]"
            title="Load Critical Incident Emergency preset"
          >
            <span>🔴</span>
            <span className="hidden sm:inline">Emergency</span>
            <span className="sm:hidden">Emergency</span>
          </button>
          
          <div className="w-[1px] h-5 bg-slate-800 mx-1" />

          <input
            type="file"
            ref={fileInputRef}
            onChange={onFileUpload}
            accept=".csv,.json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 text-xs font-mono border border-cyan-900/35 hover:border-cyan-700 bg-cyan-950/20 rounded-lg text-cyan-400 hover:text-cyan-300 transition-all flex items-center gap-1 hover:scale-[1.02] active:scale-[0.98]"
            title="Upload your own custom JSON/CSV dataset"
          >
            <span>📂</span>
            <span className="hidden sm:inline">Upload Your Own</span>
            <span className="sm:hidden">Upload</span>
          </button>
        </div>

        {/* Developer Mode */}
        <button
          onClick={() => setDeveloperMode(!developerMode)}
          className={`p-2 border rounded-lg transition-all hover:scale-[1.02] active:scale-[0.98] ${
            developerMode
              ? "border-cyan-500 text-cyan-400 bg-cyan-950/40 shadow-lg shadow-cyan-500/10"
              : "border-slate-850 text-slate-500 bg-slate-900/40 hover:text-slate-350 hover:border-slate-750"
          }`}
          title="Toggle Engineering Telemetry Panel"
        >
          {developerMode ? <Eye className="w-4.5 h-4.5" /> : <EyeOff className="w-4.5 h-4.5" />}
        </button>
      </div>
    </header>
  );
}
