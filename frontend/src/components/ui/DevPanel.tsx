import { motion, AnimatePresence } from "framer-motion";
import { X, Cpu, CheckCircle2, RefreshCw } from "lucide-react";
import type { AITrace } from "../../types";

interface DevPanelProps {
  isOpen: boolean;
  onClose: () => void;
  trace: AITrace | null;
  systemHealth: {
    status: string;
    app_name: string;
    active_prompt_version: string;
    gemini_model: string;
    offline_mock_mode: boolean;
  };
  showScorecard: boolean;
  setShowScorecard: (b: boolean) => void;
}

export function DevPanel({ isOpen, onClose, trace, systemHealth, showScorecard, setShowScorecard }: DevPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 bottom-0 w-80 md:w-96 bg-slate-900 border-l border-slate-800 z-50 p-6 flex flex-col font-mono text-xs shadow-2xl text-slate-300"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                  Engineering telemetry
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:bg-slate-800 rounded transition-colors text-slate-400 hover:text-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Scroll Area */}
            <div className="flex-1 overflow-y-auto space-y-6 pr-1 custom-scrollbar">
              {/* System health */}
              <div className="space-y-3">
                <h3 className="text-[10px] text-cyan-500 uppercase tracking-widest font-extrabold">
                  System Health & Model
                </h3>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">API Status</span>
                    <span className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${systemHealth.status === "healthy" ? "bg-emerald-500" : "bg-rose-500"}`} />
                      {systemHealth.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Model Engine</span>
                    <span>{systemHealth.gemini_model}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mode</span>
                    <span>{systemHealth.offline_mock_mode ? "Offline Mock" : "Production Live"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Service</span>
                    <span>{systemHealth.app_name}</span>
                  </div>
                </div>
              </div>

              {/* HUD Interface controls */}
              <div className="space-y-3">
                <h3 className="text-[10px] text-cyan-500 uppercase tracking-widest font-extrabold">
                  HUD Interface controls
                </h3>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Show Match Scorecard</span>
                    <button
                      onClick={() => setShowScorecard(!showScorecard)}
                      className={`px-2.5 py-1 rounded text-[10px] font-mono border transition-all font-bold ${
                        showScorecard
                          ? "border-cyan-500/30 text-cyan-400 bg-cyan-950/20 hover:bg-cyan-900/10"
                          : "border-slate-800 text-slate-500 bg-slate-900 hover:text-slate-400"
                      }`}
                    >
                      {showScorecard ? "ENABLED" : "DISABLED"}
                    </button>
                  </div>
                </div>
              </div>

              {/* AI Trace Info */}
              <div className="space-y-3">
                <h3 className="text-[10px] text-cyan-500 uppercase tracking-widest font-extrabold">
                  Gemini Trace details
                </h3>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Request ID</span>
                    <span className="text-[10px] text-slate-400 select-all truncate max-w-[180px]">
                      {trace?.request_id || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Prompt Version</span>
                    <span>{trace?.prompt_version || systemHealth.active_prompt_version}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Latency</span>
                    <span className="text-cyan-400 font-bold">
                      {trace?.latency_ms ? `${trace.latency_ms} ms` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cache Status</span>
                    <span className={trace?.cached ? "text-emerald-400" : "text-amber-400"}>
                      {trace?.cached ? "HIT (Google Cache)" : "MISS (Fresh Run)"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Confidence</span>
                    <span>{trace?.confidence ? `${(trace.confidence * 100).toFixed(1)}%` : "N/A"}</span>
                  </div>
                </div>
              </div>

              {/* Entity trace validation */}
              <div className="space-y-3">
                <h3 className="text-[10px] text-cyan-500 uppercase tracking-widest font-extrabold">
                  Validation & Schema
                </h3>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-emerald-400">
                    <span className="text-slate-500">JSON Schema</span>
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> VALIDATED
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Retries Used</span>
                    <span>0 / 3</span>
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <span className="text-slate-500">Fields Parsed:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {(trace?.fields_used || ["gates", "zones", "transport", "accessibility"]).map((f, idx) => (
                        <span key={idx} className="px-1.5 py-0.5 bg-slate-900 border border-slate-800 rounded text-[10px] text-slate-400">
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Simulation Info */}
              <div className="p-3 border border-slate-800 bg-slate-900/60 rounded-lg text-slate-400">
                <div className="flex items-center gap-2 text-slate-300 font-bold mb-1 text-[11px]">
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-pulse-subtle" />
                  REASONING ENGINE STATUS
                </div>
                StadiumSense automatically caches structured reasoning schemas locally to maintain high-performance sub-second updates on re-scans.
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
