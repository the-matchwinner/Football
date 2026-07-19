import { useEffect, useState, useMemo } from "react";
import type { StadiumState } from "../types";

export interface SemanticEntity {
  name: string;
  pos: [number, number, number];
  type: string;
  size?: [number, number, number];
  connections: string[];
}

export interface StadiumMetadata {
  stadiumId: string;
  name: string;
  dimensions: { length: number; width: number; height: number };
  lighting: {
    ambientColor: string;
    ambientIntensity: number;
    floodlightIntensity: number;
    skyColor: string;
  };
  entities: {
    gates: Record<string, SemanticEntity>;
    zones: Record<string, SemanticEntity>;
    transport: Record<string, SemanticEntity>;
    accessibility: Record<string, SemanticEntity>;
    medical: Record<string, SemanticEntity>;
    waste: Record<string, SemanticEntity>;
  };
  paths: {
    ambulance: [number, number, number][];
    accessible: [number, number, number][];
    cleaning: [number, number, number][];
    redirect: [number, number, number][];
  };
}

// Fallback hardcoded metadata in case network fetch fails
const FALLBACK_METADATA: StadiumMetadata = {
  stadiumId: "stade_de_france",
  name: "Stade de France",
  dimensions: { length: 110, width: 80, height: 28 },
  lighting: {
    ambientColor: "#1e293b",
    ambientIntensity: 0.7,
    floodlightIntensity: 1.5,
    skyColor: "#0f172a"
  },
  entities: {
    gates: {
      Gate_A: { name: "Gate A - North Entrance", pos: [0, 0.5, -30], type: "gate", connections: ["Zone_North", "Ramp_North_Gate", "Taxi_Stand_North"] },
      Gate_B: { name: "Gate B - East Entrance", pos: [30, 0.5, 0], type: "gate", connections: ["Zone_East", "Shuttle_Gate_B", "Lift_East_Stand"] },
      Gate_C: { name: "Gate C - South Entrance", pos: [0, 0.5, 30], type: "gate", connections: ["Zone_South", "Metro_Stadium_Station"] },
      Gate_D: { name: "Gate D - West Entrance", pos: [-30, 0.5, 0], type: "gate", connections: ["Zone_West"] }
    },
    zones: {
      Zone_North: { name: "North Stand", pos: [0, 3.5, -20], size: [45, 6, 8], type: "stand", connections: ["Gate_A"] },
      Zone_East: { name: "East Stand", pos: [20, 3.5, 0], size: [8, 6, 36], type: "stand", connections: ["Gate_B", "Lift_East_Stand"] },
      Zone_South: { name: "South Stand", pos: [0, 3.5, 20], size: [45, 6, 8], type: "stand", connections: ["Gate_C"] },
      Zone_West: { name: "West Stand", pos: [-20, 3.5, 0], size: [8, 6, 36], type: "stand", connections: ["Gate_D"] }
    },
    transport: {
      Metro_Stadium_Station: { name: "Metro Stadium Station", pos: [45, 0, 45], type: "train", connections: ["Gate_C"] },
      Shuttle_Gate_B: { name: "Shuttle Gate B", pos: [40, 0, 10], type: "bus", connections: ["Gate_B"] },
      Taxi_Stand_North: { name: "Taxi Stand North", pos: [-10, 0, -40], type: "taxi_stand", connections: ["Gate_A"] }
    },
    accessibility: {
      Lift_East_Stand: { name: "East Stand Elevator", pos: [18, 3, 2], type: "elevator", connections: ["Zone_East", "Gate_B"] },
      Ramp_North_Gate: { name: "North Entrance Ramp", pos: [2, 0.2, -28], type: "ramp", connections: ["Gate_A", "Zone_North"] }
    },
    medical: {
      Med_A: { name: "Medical Kiosk North", pos: [-22, 0.5, -22], type: "medical_room", connections: ["Zone_North"] },
      Med_B: { name: "First Aid Center South", pos: [22, 0.5, 22], type: "medical_room", connections: ["Zone_South"] }
    },
    waste: {
      Waste_North: { name: "North Waste Station", pos: [5, 0.5, -28], type: "waste_bin", connections: ["Zone_North"] },
      Waste_East: { name: "East Waste Station", pos: [28, 0.5, 5], type: "waste_bin", connections: ["Zone_East"] }
    }
  },
  paths: {
    ambulance: [[0, 0.1, 50], [0, 0.1, 35], [10, 0.1, 25], [22, 0.5, 22]],
    accessible: [[0, 0.2, -30], [2, 0.2, -28], [15, 0.5, -15], [18, 3, 2]],
    cleaning: [[-22, 0.5, -22], [-15, 1, -25], [5, 0.5, -28]],
    redirect: [[0, 0.1, -30], [15, 0.1, -25], [28, 0.5, -5], [20, 6, 0]]
  }
};

export function useMetadataLoader(venueName: string) {
  const [metadata, setMetadata] = useState<StadiumMetadata>(FALLBACK_METADATA);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    // Dynamic fetch of metadata depending on resolved venue
    const filename = venueName.toLowerCase().replace(/\s+/g, "_");
    fetch(`/stadiums/${filename}.json`)
      .then((res) => {
        if (!res.ok) throw new Error("Metadata file not found");
        return res.json();
      })
      .then((data) => {
        setMetadata({
          ...FALLBACK_METADATA,
          ...data,
          lighting: {
            ...FALLBACK_METADATA.lighting,
            ...(data.lighting || {})
          },
          entities: {
            ...FALLBACK_METADATA.entities,
            ...(data.entities || {})
          },
          paths: {
            ...FALLBACK_METADATA.paths,
            ...(data.paths || {})
          }
        });
      })
      .catch((err) => {
        console.warn(`Could not fetch metadata for ${venueName}, using procedural default:`, err);
        setMetadata(FALLBACK_METADATA);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [venueName]);

  // Flattened lookup index for fast retrieval of entities
  const entityIndex = useMemo(() => {
    const map: Record<string, SemanticEntity & { id: string }> = {};
    const categories = metadata.entities;

    Object.keys(categories).forEach((category) => {
      const records = categories[category as keyof typeof categories];
      Object.keys(records).forEach((id) => {
        map[id] = { ...records[id], id };
      });
    });

    return map;
  }, [metadata]);

  const getEntity = (id: string) => entityIndex[id] || null;

  const getEntityCoordinates = (id: string): [number, number, number] | null => {
    const ent = getEntity(id);
    return ent ? ent.pos : null;
  };

  // Helper to dynamically buildexplainable "Why" statements based on the current operational state
  const getWhyExplanation = (stadiumState: StadiumState): string => {
    const congestedGate = stadiumState.gates.find((g) => g.capacity_percent > 75);
    const delayedTransit = stadiumState.transport.find((t) => t.delay_minutes > 15 || t.status === "delayed" || t.status === "suspended");
    const medicalInc = stadiumState.incidents.find((i) => i.type === "medical" || i.id === "INC_911");
    const blockedAcc = stadiumState.accessibility.find((a) => a.incident_reported);
    
    // Check for underutilized gates to complete the formula
    const underutilizedGate = stadiumState.gates.find((g) => g.capacity_percent < 40);

    const conditions: string[] = [];
    if (congestedGate) {
      conditions.push(`${congestedGate.name.split(" - ")[0]} exceeded threshold (${congestedGate.capacity_percent}% occupancy)`);
    }
    if (delayedTransit) {
      conditions.push(`${delayedTransit.id.replace(/_/g, " ")} delayed`);
    }
    if (medicalInc) {
      conditions.push(`Active Incident (${medicalInc.id}) in ${medicalInc.zone_or_gate.replace(/_/g, " ")}`);
    }
    if (blockedAcc) {
      conditions.push(`${blockedAcc.location || "Ramp"} blocked`);
    }
    if (underutilizedGate) {
      conditions.push(`${underutilizedGate.name.split(" - ")[0]} underutilized (${underutilizedGate.capacity_percent}% occupancy)`);
    }

    if (conditions.length > 0) {
      return `Because ${conditions.join(" AND ")}`;
    }

    return "All security checkpoints and transit stations are operating within normal parameters.";
  };

  return {
    metadata,
    loading,
    getEntity,
    getEntityCoordinates,
    entityIndex,
    getWhyExplanation
  };
}
