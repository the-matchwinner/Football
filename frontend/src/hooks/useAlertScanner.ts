import { useState, useEffect, useCallback, useRef } from "react";
import type { StadiumState, FinalReasoningResponse, ReasoningRequest } from "../types";
import { ApiService } from "../services/api";

interface UseAlertScannerProps {
  stadiumState: StadiumState;
  persona: string;
  mode: "query" | "scan";
  query: string;
}

export function useAlertScanner({ stadiumState, persona, mode, query }: UseAlertScannerProps) {
  const [analysis, setAnalysis] = useState<FinalReasoningResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  // Track previous inputs to avoid redundant scans during state initialization
  const prevInputRef = useRef<string>("");

  const runAnalysis = useCallback(async (customQueryOverride?: string) => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const activeQuery = customQueryOverride !== undefined ? customQueryOverride : query;
      
      const payload: ReasoningRequest = {
        stadium_state: stadiumState,
        persona,
        mode,
        query: mode === "query" ? activeQuery : undefined,
      };

      const result = await ApiService.analyze(payload);
      setAnalysis(result);
      return result;
    } catch (err: any) {
      setError(err.message || "An error occurred during AI analysis.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [stadiumState, persona, mode, query]);

  // Event-Driven Scanning: Automatically trigger analysis when critical parameters change
  useEffect(() => {
    const inputHash = JSON.stringify({
      state: stadiumState,
      persona,
      mode,
      query: mode === "query" ? query : ""
    });

    // Skip if inputs haven't changed to avoid loops
    if (inputHash === prevInputRef.current) return;
    prevInputRef.current = inputHash;

    // Trigger analysis
    const timer = setTimeout(() => {
      runAnalysis();
    }, 400); // Debounce to allow multiple quick updates to settle

    return () => clearTimeout(timer);
  }, [stadiumState, persona, mode, query, runAnalysis]);

  return {
    analysis,
    isAnalyzing,
    error,
    runAnalysis,
    setAnalysis
  };
}
