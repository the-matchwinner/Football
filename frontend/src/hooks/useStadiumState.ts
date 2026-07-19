import { useState, useCallback } from "react";
import type { StadiumState } from "../types";
import { MOCK_DEFAULT_STADIUM_STATE, MOCK_CONGESTED_CSV_TEMPLATE, MOCK_CRITICAL_INCIDENT_JSON } from "../utils/mockData";
import { ApiService } from "../services/api";

export function useStadiumState() {
  const [stadiumState, setStadiumState] = useState<StadiumState>(MOCK_DEFAULT_STADIUM_STATE);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const normalizedState = await ApiService.uploadFile(file);
      setStadiumState(normalizedState);
      return normalizedState;
    } catch (err: any) {
      setError(err.message || "Failed to process the uploaded file.");
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPresetTemplate = useCallback((preset: "default" | "congested" | "critical") => {
    setError(null);
    if (preset === "default") {
      setStadiumState(MOCK_DEFAULT_STADIUM_STATE);
    } else if (preset === "congested") {
      // We parse the template or load a pre-normalized variant
      // To make it instant on the client, we can parse the CSV text or load preset dicts.
      // Since normalizer is on backend, let's call the backend upload with a mock File!
      // This validates the actual pipeline!
      setIsLoading(true);
      const csvBlob = new Blob([MOCK_CONGESTED_CSV_TEMPLATE], { type: "text/csv" });
      const file = new File([csvBlob], "congested_state_preset.csv");
      ApiService.uploadFile(file)
        .then((state) => {
          setStadiumState(state);
        })
        .catch((err) => {
          setError(`Preset load failed: ${err.message}`);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else if (preset === "critical") {
      setIsLoading(true);
      const jsonBlob = new Blob([JSON.stringify(MOCK_CRITICAL_INCIDENT_JSON)], { type: "application/json" });
      const file = new File([jsonBlob], "critical_incident_preset.json");
      ApiService.uploadFile(file)
        .then((state) => {
          setStadiumState(state);
        })
        .catch((err) => {
          setError(`Preset load failed: ${err.message}`);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, []);

  const updateGateState = useCallback((gateId: string, updates: Partial<typeof stadiumState.gates[0]>) => {
    setStadiumState((prev) => ({
      ...prev,
      gates: prev.gates.map((g) => (g.id === gateId ? { ...g, ...updates } : g)),
    }));
  }, []);

  const updateZoneState = useCallback((zoneId: string, updates: Partial<typeof stadiumState.zones[0]>) => {
    setStadiumState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => (z.id === zoneId ? { ...z, ...updates } : z)),
    }));
  }, []);

  const resetState = useCallback(() => {
    setStadiumState(MOCK_DEFAULT_STADIUM_STATE);
    setError(null);
  }, []);

  return {
    stadiumState,
    setStadiumState,
    uploadFile,
    loadPresetTemplate,
    updateGateState,
    updateZoneState,
    resetState,
    isLoading,
    error,
    setError
  };
}
