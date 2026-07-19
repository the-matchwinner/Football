import type { StadiumState, FinalReasoningResponse, ReasoningRequest } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export class ApiService {
  /**
   * Uploads a CSV or JSON file and returns the normalized StadiumState.
   */
  static async uploadFile(file: File): Promise<StadiumState> {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_BASE_URL}/api/upload`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `Failed to upload dataset: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Submits the stadium state, persona, mode, and query to the reasoning engine.
   */
  static async analyze(request: ReasoningRequest): Promise<FinalReasoningResponse> {
    const response = await fetch(`${API_BASE_URL}/api/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `Analysis engine error: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Checks the health and configuration of the backend server.
   */
  static async checkHealth(): Promise<{
    status: string;
    app_name: string;
    active_prompt_version: string;
    gemini_model: string;
    offline_mock_mode: boolean;
  }> {
    const response = await fetch(`${API_BASE_URL}/health`);
    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`);
    }
    return response.json();
  }
}
