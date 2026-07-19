import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, CheckCircle2, ShieldAlert, Cpu } from "lucide-react";
import type { FinalReasoningResponse } from "../../types";

interface MissionBriefProps {
  analysis: FinalReasoningResponse | null;
  isAnalyzing: boolean;
  persona: string;
  whyExplanation: string;
}

export function MissionBrief({ analysis, isAnalyzing, persona, whyExplanation }: MissionBriefProps) {
  const [visibleSteps, setVisibleSteps] = useState<number>(0);
  const [thinkingPhase, setThinkingPhase] = useState<string>("Analyzing Operational State...");

  // AI Thinking animation - quickly cycle through professional phases
  useEffect(() => {
    if (isAnalyzing) {
      const phases = [
        "Analyzing Operational State...",
        "Evaluating crowd flow & paths...",
        "Generating explainable recommendation..."
      ];
      let idx = 0;
      setThinkingPhase(phases[0]);
      
      const interval = setInterval(() => {
        idx = (idx + 1) % phases.length;
        setThinkingPhase(phases[idx]);
      }, 250); // fast transition (250ms) for high-speed calculation feeling

      return () => clearInterval(interval);
    }
  }, [isAnalyzing]);

  useEffect(() => {
    if (analysis) {
      setVisibleSteps(0);
      const timer = setInterval(() => {
        setVisibleSteps((prev) => {
          if (prev >= 6) {
            clearInterval(timer);
            return 6;
          }
          return prev + 1;
        });
      }, 400); // progressive animation spacing

      return () => clearInterval(timer);
    } else {
      setVisibleSteps(0);
    }
  }, [analysis]);

  if (isAnalyzing) {
    return (
      <div className="p-6 border border-cyan-500/20 bg-slate-900/60 rounded-xl backdrop-blur-md relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-transparent animate-pulse" />
        <div className="flex items-center gap-3 mb-4">
          <Cpu className="w-5 h-5 text-cyan-400 animate-spin" />
          <h3 className="font-mono text-sm tracking-wider text-cyan-400 uppercase">
            AI Operational Engine
          </h3>
        </div>
        <div className="space-y-4">
          {/* Animated Status Step */}
          <div className="text-xs font-mono text-cyan-300 animate-pulse font-bold">
            ⚡ {thinkingPhase}
          </div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-800 rounded-md w-3/4 animate-pulse" />
            <div className="h-3 bg-slate-800 rounded-md w-full animate-pulse" />
            <div className="h-3 bg-slate-800 rounded-md w-5/6 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="p-6 border border-slate-800 bg-slate-900/40 rounded-xl text-center">
        <Cpu className="w-8 h-8 text-slate-500 mx-auto mb-2" />
        <p className="text-slate-400 text-xs font-mono">
          Awaiting telemetry dataset upload...
        </p>
      </div>
    );
  }

  const { decision, priority, confidence, reasons, expected_outcome, monitor_next } = analysis.analysis;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    show: { opacity: 1, x: 0 }
  };

  const getPriorityStyle = () => {
    switch (priority) {
      case "critical":
        return "border-rose-500/30 bg-rose-500/5 text-rose-400";
      case "high":
        return "border-amber-500/30 bg-amber-500/5 text-amber-400";
      default:
        return "border-cyan-500/30 bg-cyan-500/5 text-cyan-400";
    }
  };

  return (
    <div className={`border rounded-xl p-5 backdrop-blur-md relative overflow-hidden transition-all duration-300 ${getPriorityStyle()}`}>
      {/* Top laser highlight line */}
      <div className={`absolute top-0 left-0 right-0 h-[2px] ${
        priority === "critical" ? "bg-rose-500" : priority === "high" ? "bg-amber-500" : "bg-cyan-500"
      }`} />

      {/* Header telemetry details */}
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5 font-mono text-xs gap-4 flex-wrap">
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          AI Briefing: {persona.replace(/_/g, " ")}
        </span>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-0.5 rounded border text-[9px] uppercase font-extrabold tracking-wider ${
            priority === "critical" ? "bg-rose-950/80 border-rose-500 text-rose-400" : priority === "high" ? "bg-amber-950/80 border-amber-500 text-amber-400" : "bg-cyan-950/80 border-cyan-500 text-cyan-400"
          }`}>
            {priority} Priority
          </span>
          {confidence && (
            <span className={`px-2 py-0.5 rounded border text-[9px] uppercase font-extrabold tracking-wider flex items-center gap-1 ${
              confidence > 0.8 ? "bg-emerald-950/80 border-emerald-500 text-emerald-400" : "bg-amber-950/80 border-amber-500 text-amber-400"
            }`}>
              Decision Confidence: <span className="font-black">{(confidence * 100).toFixed(0)}%</span> 
              <span className="opacity-75 font-semibold">({confidence > 0.8 ? "HIGH" : "MEDIUM"})</span>
            </span>
          )}
        </div>
      </div>

      <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-4 font-mono text-xs">
        
        {/* Situation */}
        {visibleSteps >= 0 && (
          <motion.div variants={itemVariants} className="space-y-1">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">01 // Situation</span>
            <div className="text-slate-200 text-xs leading-relaxed font-sans">{decision}</div>
          </motion.div>
        )}

        {/* Why This Recommendation? (User Refinement 5) */}
        {visibleSteps >= 1 && whyExplanation && (
          <motion.div variants={itemVariants} className="space-y-1 pt-2 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">02 // Why This Recommendation?</span>
            <div className="text-cyan-400 font-mono text-[11px] leading-relaxed">
              <span className="font-bold text-slate-400">Because:</span>
              <ul className="pl-4 mt-1 space-y-1 list-disc text-cyan-300">
                {whyExplanation.replace(/^Because\s+/i, "").split(/\s+AND\s+/).map((cond, idx) => (
                  <li key={idx} className="font-sans">
                    {cond}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}

        {/* Assessment Details */}
        {visibleSteps >= 2 && (
          <motion.div variants={itemVariants} className="space-y-1.5 pt-2 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">03 // Grounded Reasons</span>
            <ul className="space-y-1 font-sans text-slate-300">
              {reasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs">
                  <ShieldAlert className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                    priority === "critical" ? "text-rose-400" : "text-cyan-400"
                  }`} />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Expected Impact */}
        {visibleSteps >= 3 && expected_outcome && (
          <motion.div variants={itemVariants} className="space-y-1 pt-2 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">04 // Expected Impact</span>
            <div className="flex items-center gap-2 font-sans">
              <CheckCircle2 className={`w-4 h-4 ${
                expected_outcome.direction === "improves" ? "text-emerald-400" : "text-amber-400"
              }`} />
              <span className="text-xs text-slate-200 font-bold">
                {expected_outcome.estimate} ({expected_outcome.direction.replace(/_/g, " ")})
              </span>
            </div>
          </motion.div>
        )}

        {/* Monitor Next Checkpoint */}
        {visibleSteps >= 4 && monitor_next && (
          <motion.div variants={itemVariants} className="space-y-1 pt-2 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">05 // Monitor Next Checkpoint</span>
            <div className="text-slate-300 font-sans text-xs italic">
              📌 {monitor_next}
            </div>
          </motion.div>
        )}

        {/* Confidence rating */}
        {visibleSteps >= 5 && (
          <motion.div variants={itemVariants} className="pt-3 flex items-center justify-between border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-extrabold">06 // Reasoning Confidence</span>
            <div className="flex items-center gap-2">
              <div className="w-20 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${confidence * 100}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className={`h-full ${
                    confidence > 0.8 ? "bg-emerald-500" : confidence > 0.5 ? "bg-amber-500" : "bg-rose-500"
                  }`}
                />
              </div>
              <span className="text-slate-200 font-extrabold">{(confidence * 100).toFixed(0)}%</span>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
