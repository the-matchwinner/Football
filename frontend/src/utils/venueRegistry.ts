export interface VenueMetadata {
  id: string;
  name: string;
  modelPath: string;
  lighting: {
    ambientColor: string;
    ambientIntensity: number;
    floodlightIntensity: number;
    skyColor: string;
  };
  coordinates: {
    gates: Record<string, [number, number, number]>;
    zones: Record<string, [number, number, number]>;
    transport: Record<string, [number, number, number]>;
    accessibility: Record<string, [number, number, number]>;
    medical: Record<string, [number, number, number]>;
    foodCourts: Record<string, [number, number, number]>;
    wasteBins: Record<string, [number, number, number]>;
  };
  routes: {
    ambulance: [number, number, number][];
    accessible: [number, number, number][];
    cleaning: [number, number, number][];
  };
}

// Coordinate mapping standard: Center of stadium is [0, 0, 0]
// Pitch is along X-Z plane, Y is height
const generateStandardCoordinates = (scale: number = 1.0) => ({
  gates: {
    Gate_A: [0, 0.5, -30 * scale] as [number, number, number],   // North
    Gate_B: [30 * scale, 0.5, 0] as [number, number, number],    // East
    Gate_C: [0, 0.5, 30 * scale] as [number, number, number],    // South
    Gate_D: [-30 * scale, 0.5, 0] as [number, number, number],   // West
  },
  zones: {
    Zone_North: [0, 6, -20 * scale] as [number, number, number],
    Zone_East: [20 * scale, 6, 0] as [number, number, number],
    Zone_South: [0, 6, 20 * scale] as [number, number, number],
    Zone_West: [-20 * scale, 6, 0] as [number, number, number],
  },
  transport: {
    Metro_Stadium_Station: [45 * scale, 0, 45 * scale] as [number, number, number],
    Shuttle_Gate_B: [40 * scale, 0, 10 * scale] as [number, number, number],
    Taxi_Stand_North: [-10 * scale, 0, -40 * scale] as [number, number, number],
  },
  accessibility: {
    Lift_East_Stand: [18 * scale, 3, 2 * scale] as [number, number, number],
    Ramp_North_Gate: [2 * scale, 0.2, -28 * scale] as [number, number, number],
  },
  medical: {
    Med_A: [-22 * scale, 0.5, -22 * scale] as [number, number, number],
    Med_B: [22 * scale, 0.5, 22 * scale] as [number, number, number],
  },
  foodCourts: {
    Food_North: [-15 * scale, 1, -25 * scale] as [number, number, number],
    Food_East: [25 * scale, 1, -15 * scale] as [number, number, number],
    Food_South: [15 * scale, 1, 25 * scale] as [number, number, number],
    Food_West: [-25 * scale, 1, 15 * scale] as [number, number, number],
  },
  wasteBins: {
    Waste_North: [5 * scale, 0.5, -28 * scale] as [number, number, number],
    Waste_East: [28 * scale, 0.5, 5 * scale] as [number, number, number],
    Waste_South: [-5 * scale, 0.5, 28 * scale] as [number, number, number],
    Waste_West: [-28 * scale, 0.5, -5 * scale] as [number, number, number],
  }
});

const generateStandardRoutes = (scale: number = 1.0) => ({
  ambulance: [
    [0, 0.1, 50 * scale],
    [0, 0.1, 35 * scale],
    [10 * scale, 0.1, 25 * scale],
    [22 * scale, 0.5, 22 * scale] // Target Med_B
  ] as [number, number, number][],
  accessible: [
    [0, 0.2, -30 * scale], // Gate A
    [2 * scale, 0.2, -28 * scale], // Ramp
    [15 * scale, 0.5, -15 * scale],
    [18 * scale, 3, 2 * scale] // Lift_East_Stand
  ] as [number, number, number][],
  cleaning: [
    [-22 * scale, 0.5, -22 * scale], // Med_A
    [-15 * scale, 1, -25 * scale], // Food_North
    [5 * scale, 0.5, -28 * scale], // Waste_North
  ] as [number, number, number][]
});

// Registry of supported venues
export const VENUE_REGISTRY: Record<string, VenueMetadata> = {
  "Stade de France": {
    id: "stade_de_france",
    name: "Stade de France",
    modelPath: "/assets/stadiums/stade_de_france.glb",
    lighting: {
      ambientColor: "#1e293b",
      ambientIntensity: 0.7,
      floodlightIntensity: 1.5,
      skyColor: "#0f172a"
    },
    coordinates: generateStandardCoordinates(1.0),
    routes: generateStandardRoutes(1.0)
  },
  "Wembley Stadium": {
    id: "wembley",
    name: "Wembley Stadium",
    modelPath: "/assets/stadiums/wembley.glb",
    lighting: {
      ambientColor: "#0f172a",
      ambientIntensity: 0.6,
      floodlightIntensity: 2.0,
      skyColor: "#020617"
    },
    coordinates: generateStandardCoordinates(1.1),
    routes: generateStandardRoutes(1.1)
  },
  "Camp Nou": {
    id: "camp_nou",
    name: "Camp Nou",
    modelPath: "/assets/stadiums/camp_nou.glb",
    lighting: {
      ambientColor: "#172554",
      ambientIntensity: 0.8,
      floodlightIntensity: 1.8,
      skyColor: "#082f49"
    },
    coordinates: generateStandardCoordinates(1.2),
    routes: generateStandardRoutes(1.2)
  },
  "Santiago Bernabéu": {
    id: "santiago_bernabeu",
    name: "Santiago Bernabéu",
    modelPath: "/assets/stadiums/santiago_bernabeu.glb",
    lighting: {
      ambientColor: "#334155",
      ambientIntensity: 0.6,
      floodlightIntensity: 2.2,
      skyColor: "#0f172a"
    },
    coordinates: generateStandardCoordinates(1.05),
    routes: generateStandardRoutes(1.05)
  },
  "Lusail Stadium": {
    id: "lusail",
    name: "Lusail Stadium",
    modelPath: "/assets/stadiums/lusail.glb",
    lighting: {
      ambientColor: "#451a03",
      ambientIntensity: 0.9,
      floodlightIntensity: 2.5,
      skyColor: "#1c1917"
    },
    coordinates: generateStandardCoordinates(1.15),
    routes: generateStandardRoutes(1.15)
  },
  "Narendra Modi Stadium": {
    id: "narendra_modi",
    name: "Narendra Modi Stadium",
    modelPath: "/assets/stadiums/narendra_modi.glb",
    lighting: {
      ambientColor: "#27272a",
      ambientIntensity: 0.8,
      floodlightIntensity: 2.8,
      skyColor: "#09090b"
    },
    coordinates: generateStandardCoordinates(1.3),
    routes: generateStandardRoutes(1.3)
  },
  "Melbourne Cricket Ground": {
    id: "melbourne_cg",
    name: "Melbourne Cricket Ground",
    modelPath: "/assets/stadiums/melbourne_cg.glb",
    lighting: {
      ambientColor: "#064e3b",
      ambientIntensity: 0.7,
      floodlightIntensity: 2.0,
      skyColor: "#022c22"
    },
    coordinates: generateStandardCoordinates(1.25),
    routes: generateStandardRoutes(1.25)
  },
  "Eden Gardens": {
    id: "eden_gardens",
    name: "Eden Gardens",
    modelPath: "/assets/stadiums/eden_gardens.glb",
    lighting: {
      ambientColor: "#1e1b4b",
      ambientIntensity: 0.75,
      floodlightIntensity: 2.2,
      skyColor: "#090514"
    },
    coordinates: generateStandardCoordinates(1.12),
    routes: generateStandardRoutes(1.12)
  },
  "Lord's Cricket Ground": {
    id: "lords",
    name: "Lord's Cricket Ground",
    modelPath: "/assets/stadiums/lords.glb",
    lighting: {
      ambientColor: "#14532d",
      ambientIntensity: 0.65,
      floodlightIntensity: 1.6,
      skyColor: "#052e16"
    },
    coordinates: generateStandardCoordinates(0.95),
    routes: generateStandardRoutes(0.95)
  }
};

// Adapter function to search and resolve a venue name or get a default
export function resolveVenue(venueName: string | null | undefined): VenueMetadata {
  if (!venueName) {
    return VENUE_REGISTRY["Stade de France"]; // Default fallback
  }

  // Exact match
  if (VENUE_REGISTRY[venueName]) {
    return VENUE_REGISTRY[venueName];
  }

  // Fuzzy match (case-insensitive substring)
  const normalizedQuery = venueName.toLowerCase();
  for (const name of Object.keys(VENUE_REGISTRY)) {
    if (name.toLowerCase().includes(normalizedQuery) || normalizedQuery.includes(name.toLowerCase())) {
      return VENUE_REGISTRY[name];
    }
  }

  // Default fallback but customize the display name
  return {
    ...VENUE_REGISTRY["Stade de France"],
    id: "procedural_custom",
    name: venueName,
  };
}
