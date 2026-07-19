import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Volume2, VolumeX, Search, CornerDownRight, X
} from "lucide-react";
import { useStadiumState } from "../hooks/useStadiumState";
import { useAlertScanner } from "../hooks/useAlertScanner";
import { ApiService } from "../services/api";
import { useMetadataLoader } from "../hooks/useMetadataLoader";
import { CanvasContainer } from "../components/three/CanvasContainer";
import { Header } from "../components/ui/Header";
import { MissionBrief } from "../components/ui/MissionBrief";
import { LiveTimeline } from "../components/ui/LiveTimeline";
import { DevPanel } from "../components/ui/DevPanel";
import { PersonaSidebar } from "../components/ui/PersonaSidebar";
import { LayerToggles } from "../components/ui/LayerToggles";

export default function DashboardPage() {
  // 1. Core State Hooks
  const {
    stadiumState,
    uploadFile,
    loadPresetTemplate
  } = useStadiumState();

  const [persona, setPersona] = useState<"organizer" | "volunteer" | "fan" | "venue_staff">("organizer");
  const [mode, setMode] = useState<"scan" | "query">("scan");
  const [query, setQuery] = useState<string>("");
  const [activeQueryVal, setActiveQueryVal] = useState<string>("");
  const [developerMode, setDeveloperMode] = useState<boolean>(false);
  
  const [systemHealth, setSystemHealth] = useState({
    status: "connecting",
    app_name: "StadiumSense API",
    active_prompt_version: "v1",
    gemini_model: "gemini-2.5-flash",
    offline_mock_mode: true
  });

  // Dynamic Fixture Teams (User Refinement 1)
  const [homeTeam, setHomeTeam] = useState<string>("France");
  const [awayTeam, setAwayTeam] = useState<string>("Brazil");
  const [showScorecard, setShowScorecard] = useState<boolean>(true);

  // Visualization Layers List (User Refinement 2)
  const [activeLayers, setActiveLayers] = useState<string[]>([
    "crowd",
    "gate",
    "security",
    "ai"
  ]);

  // Audio ambience controller
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  // Synthesise NASA-style digital ping tone (User Refinement 8)
  const playOperationalPing = (freq = 880) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      if (!audioCtxRef.current) audioCtxRef.current = ctx;

      // Resume context if suspended by browser security policy
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch (e) {
      console.warn("Audio Context synthesise failed", e);
    }
  };

  // 3D Scene Focus and Hoover states
  const [hoveredEntity, setHoveredEntity] = useState<string | null>(null);
  const [focusedEntity, setFocusedEntity] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  // 2. Alert Scanner Hook (Event-Driven API calls to FastAPI reasoning)
  const {
    analysis,
    isAnalyzing
  } = useAlertScanner({
    stadiumState,
    persona,
    mode,
    query
  });

  // 3. Connect to API Health on mount
  useEffect(() => {
    ApiService.checkHealth()
      .then(setSystemHealth)
      .catch((err) => {
        console.error("Backend health check failed:", err);
        setSystemHealth((prev) => ({ ...prev, status: "offline" }));
      });
  }, []);

  // 4. Decoupled Semantic Metadata loader (User Refinement 3)
  const activeVenueName = "Stade de France"; // Hardcoded to Stade de France as primary Digital Twin MVP
  const {
    metadata: venueMetadata,
    getEntityCoordinates,
    getWhyExplanation
  } = useMetadataLoader(activeVenueName);

  // Calculate dynamic Why explanation sentence
  const whyExplanation = useMemo(() => {
    return getWhyExplanation(stadiumState);
  }, [stadiumState, getWhyExplanation]);

  // 5. Scene Director Autofocus Coordinator (User Refinement 8)
  useEffect(() => {
    // A. Check for security/safety incidents
    if (stadiumState.incidents.length > 0) {
      const activeInc = stadiumState.incidents[0];
      setFocusedEntity(activeInc.zone_or_gate);

      // Force security and medical layers ON to draw alert markers
      const layersToForce = ["security"];
      if (activeInc.type === "medical") layersToForce.push("medical");
      setActiveLayers((prev) => Array.from(new Set([...prev, ...layersToForce])));

      // Focus window duration (6 seconds) before returning to overview
      const timer = setTimeout(() => {
        setFocusedEntity(null);
      }, 6000);

      return () => clearTimeout(timer);
    }

    // B. Check for critical flow bottlenecks
    const criticalGate = stadiumState.gates.find((g) => g.capacity_percent > 80);
    if (criticalGate) {
      setFocusedEntity(criticalGate.id);

      // Force gate and AI path layers ON
      setActiveLayers((prev) => Array.from(new Set([...prev, "gate", "ai"])));

      const timer = setTimeout(() => {
        setFocusedEntity(null);
      }, 6000);

      return () => clearTimeout(timer);
    }
  }, [stadiumState.incidents, stadiumState.gates]);

  // 6. Camera coordinate targeting (Coordinated AI Focus)
  const focusedCoordinate = useMemo((): [number, number, number] | null => {
    if (focusedEntity) {
      return getEntityCoordinates(focusedEntity);
    }
    // Default autofocus: First prioritize active incidents
    if (stadiumState.incidents.length > 0) {
      const activeInc = stadiumState.incidents[0];
      return getEntityCoordinates(activeInc.zone_or_gate);
    }
    // Secondary autofocus: Congested gates (capacity > 75%)
    const congestedGate = stadiumState.gates.find(g => g.capacity_percent > 75);
    if (congestedGate) {
      return getEntityCoordinates(congestedGate.id);
    }
    return null;
  }, [focusedEntity, stadiumState.incidents, stadiumState.gates, getEntityCoordinates]);

  // Trigger telemetry chirp sound when focus changes
  useEffect(() => {
    if (focusedCoordinate) {
      // Play a high-tech double chirp for alert focus
      playOperationalPing(1100);
      const timer = setTimeout(() => playOperationalPing(1350), 90);
      return () => clearTimeout(timer);
    } else {
      // Gentle status ping for overview mode
      playOperationalPing(880);
    }
  }, [focusedCoordinate]);

  // Synthesise low rumble hum for command room atmosphere
  const toggleAudio = () => {
    if (audioEnabled) {
      if (noiseNodeRef.current) {
        noiseNodeRef.current.disconnect();
      }
      setAudioEnabled(false);
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;

      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.12;

      whiteNoise.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);

      whiteNoise.start();
      noiseNodeRef.current = whiteNoise;
      setAudioEnabled(true);
    } catch (e) {
      console.warn("Audio context synthesising failed.", e);
    }
  };

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQueryVal.trim()) return;
    setMode("query");
    setQuery(activeQueryVal);
  };

  const handleClearQuery = () => {
    setMode("scan");
    setQuery("");
    setActiveQueryVal("");
  };

  const handlePresetLoad = (preset: "default" | "congested" | "critical") => {
    setFocusedEntity(null);
    if (preset === "congested") {
      setHomeTeam("France");
      setAwayTeam("Brazil");
    } else if (preset === "critical") {
      setHomeTeam("England");
      setAwayTeam("Spain"); // Dynamic team names for critical preset
    } else {
      setHomeTeam("France");
      setAwayTeam("Brazil");
    }
    loadPresetTemplate(preset);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFocusedEntity(null);

      // Parse teams dynamically from uploaded file name (User Refinement 1)
      const match = file.name.match(/([a-zA-Z\s]+)_vs_([a-zA-Z\s]+)/i) || file.name.match(/([a-zA-Z\s]+)\svs\s([a-zA-Z\s]+)/i);
      if (match) {
        setHomeTeam(match[1].replace(/_|-/g, " ").trim());
        setAwayTeam(match[2].split(/[._-]/)[0].replace(/_|-/g, " ").trim());
      } else {
        setHomeTeam("France");
        setAwayTeam("Brazil");
      }

      await uploadFile(file);
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden select-none">
      
      {/* HUD Header */}
      <Header
        stadiumState={stadiumState}
        activeVenue={venueMetadata.name}
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        persona={persona}
        setPersona={setPersona}
        developerMode={developerMode}
        setDeveloperMode={setDeveloperMode}
        systemHealth={systemHealth}
        onPresetLoad={handlePresetLoad}
        onFileUpload={handleFileUpload}
        showScorecard={showScorecard}
        setShowScorecard={setShowScorecard}
        setHomeTeam={setHomeTeam}
        setAwayTeam={setAwayTeam}
      />

      {/* Primary Layout viewport */}
      <div className="flex-1 relative flex flex-col lg:flex-row overflow-hidden">
        
        {/* Left Side: Briefing & Query console */}
        <div className="w-full lg:w-96 shrink-0 border-r border-slate-900 bg-slate-950/70 backdrop-blur-md z-10 flex flex-col p-4 space-y-4 max-h-[50vh] lg:max-h-none overflow-y-auto custom-scrollbar">
          
          {/* Explainable Mission Brief */}
          <MissionBrief
            analysis={analysis}
            isAnalyzing={isAnalyzing}
            persona={persona}
            whyExplanation={whyExplanation}
          />

          {/* AI prompt Override */}
          <div className="border border-slate-800 bg-slate-900/60 rounded-xl p-4 backdrop-blur-md">
            <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest font-extrabold block mb-2">
              Command Override
            </span>
            <form onSubmit={handleQuerySubmit} className="relative">
              <input
                type="text"
                placeholder="Submit override instructions to Gemini..."
                value={activeQueryVal}
                onChange={(e) => setActiveQueryVal(e.target.value)}
                disabled={isAnalyzing}
                className="w-full pl-3 pr-10 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 focus:outline-none rounded-lg text-xs font-mono text-slate-200 placeholder:text-slate-600 disabled:opacity-50 transition-colors"
              />
              <button
                type="submit"
                disabled={isAnalyzing}
                className="absolute right-1.5 top-1.5 p-1 bg-cyan-900/50 hover:bg-cyan-700/80 text-cyan-400 rounded-md transition-all disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            {mode === "query" && (
              <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono bg-cyan-950/30 border border-cyan-900/40 p-2 rounded text-cyan-400">
                <div className="flex items-center gap-1.5 font-bold">
                  <CornerDownRight className="w-3 h-3 text-cyan-400" />
                  <span>Filtered query: "{query}"</span>
                </div>
                <button
                  type="button"
                  onClick={handleClearQuery}
                  className="p-0.5 hover:bg-cyan-900/55 rounded transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {/* Live Timeline */}
          <LiveTimeline stadiumState={stadiumState} />
        </div>

        {/* 3D Digital Twin Viewport (70% standard) */}
        <div className="flex-1 relative bg-slate-950">
          
          <CanvasContainer
            stadiumState={stadiumState}
            venueMetadata={venueMetadata}
            activeLayers={activeLayers}
            hoveredEntity={hoveredEntity}
            onHoverEntity={setHoveredEntity}
            focusedEntity={focusedEntity}
            onSelectEntity={setFocusedEntity}
            focusedCoordinate={focusedCoordinate}
            reducedMotion={reducedMotion}
            analysis={analysis}
            isAnalyzing={isAnalyzing}
          />

          {/* Viewport Control Panel */}
          <div className="absolute left-4 bottom-4 z-10 flex flex-col gap-2 font-mono text-[10px]">
            {focusedEntity && (
              <button
                onClick={() => setFocusedEntity(null)}
                className="px-3 py-1.5 border border-rose-500/30 hover:border-rose-455 bg-rose-950/90 text-rose-450 rounded-md shadow-lg backdrop-blur-md font-bold uppercase tracking-wider transition-all animate-pulse"
              >
                Reset Scene Target Focus 🔍
              </button>
            )}

            <div className="flex gap-2">
              <button
                onClick={toggleAudio}
                className={`flex items-center gap-1.5 px-3 py-1.5 border rounded-md shadow-lg backdrop-blur-md transition-all ${
                  audioEnabled
                    ? "border-cyan-500 text-cyan-400 bg-cyan-950/95"
                    : "border-slate-800 text-slate-500 hover:text-slate-350 bg-slate-950/95"
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3.5 h-3.5 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Operational Rumble</span>
              </button>

              <button
                onClick={() => setReducedMotion(!reducedMotion)}
                className={`px-3 py-1.5 border rounded-md shadow-lg backdrop-blur-md transition-all ${
                  reducedMotion
                    ? "border-amber-500 text-amber-400 bg-amber-950/95"
                    : "border-slate-800 text-slate-500 hover:text-slate-350 bg-slate-950/95"
                }`}
              >
                <span>{reducedMotion ? "Instant Zoom" : "Director Cam"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Layers & Persona deck */}
        <div className="w-full lg:w-80 shrink-0 border-l border-slate-900 bg-slate-950/70 backdrop-blur-md z-10 flex flex-col max-h-[50vh] lg:max-h-none overflow-y-auto custom-scrollbar p-4 space-y-4">
          {/* Layer toggles panel (User Refinement 2) */}
          <LayerToggles activeLayers={activeLayers} onChangeLayers={setActiveLayers} />
          
          {/* Persona checklist */}
          <PersonaSidebar
            persona={persona}
            stadiumState={stadiumState}
            onHoverEntity={setHoveredEntity}
            onClickEntity={setFocusedEntity}
          />
        </div>

      </div>

      {/* Developer slide-out Panel */}
      <DevPanel
        isOpen={developerMode}
        onClose={() => setDeveloperMode(false)}
        trace={analysis?.trace || null}
        systemHealth={systemHealth}
        showScorecard={showScorecard}
        setShowScorecard={setShowScorecard}
      />
    </div>
  );
}
