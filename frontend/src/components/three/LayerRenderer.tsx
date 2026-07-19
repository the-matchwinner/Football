import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { StadiumState } from "../../types";
import type { StadiumMetadata } from "../../hooks/useMetadataLoader";

interface PulsingBeaconProps {
  color: string;
  opacity: number;
  args?: [number, number, number];
  positionY?: number;
}

function PulsingBeacon({ color, opacity, args = [1.5, 4.0, 32], positionY = -0.3 }: PulsingBeaconProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const cycle = (elapsed * 2.0) % 1.0;
    if (meshRef.current) {
      const scale = 1.0 + cycle * 2.5;
      meshRef.current.scale.set(scale, scale, 1);
    }
    if (matRef.current) {
      matRef.current.opacity = Math.max(0, 1.0 - cycle) * 0.8 * opacity;
    }
  });

  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, positionY, 0]}>
      <ringGeometry args={args} />
      <meshBasicMaterial
        ref={matRef}
        color={color}
        transparent
        depthWrite={false}
        opacity={opacity}
      />
    </mesh>
  );
}

interface LayerRendererProps {
  stadiumState: StadiumState;
  metadata: StadiumMetadata;
  activeLayers: string[];
  hoveredEntity: string | null;
  focusedEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
  analysis: any;
  isAnalyzing: boolean;
}

export function LayerRenderer({
  stadiumState,
  metadata,
  activeLayers,
  hoveredEntity,
  focusedEntity,
  onHoverEntity,
  onClickEntity,
  analysis,
  isAnalyzing,
}: LayerRendererProps) {

  // Flat lookup of all coordinates from metadata
  const getCoordinates = (id: string): [number, number, number] | null => {
    const categories = metadata.entities;
    for (const cat of Object.keys(categories)) {
      const records = categories[cat as keyof typeof categories];
      if (records[id]) return records[id].pos;
    }
    return null;
  };

  // Determine if incident focus dimming is active
  const activeIncident = stadiumState.incidents[0];
  const activeFocusId = focusedEntity || (activeIncident ? activeIncident.zone_or_gate : null);

  const getOpacityFactor = (id: string) => {
    if (!activeFocusId) return 1.0;
    return activeFocusId === id ? 1.0 : 0.15;
  };



  const getTransportColor = (status: string) => {
    if (status === "suspended" || status === "overloaded") return "border-rose-500 text-rose-400 bg-rose-950/90";
    if (status === "delayed") return "border-amber-500 text-amber-400 bg-amber-950/90";
    return "border-cyan-500 text-cyan-400 bg-cyan-950/90";
  };

  // Compile active routes dynamically from connection graph
  const connectionTrails = useMemo(() => {
    const pathsList: { points: [number, number, number][]; color: string; speed: number; isRedirect?: boolean }[] = [];

    // Setup Gate A redirect if gate A is congested and AI layer is enabled
    const gateA = stadiumState.gates.find(g => g.id === "Gate_A");
    if (gateA && gateA.capacity_percent > 55 && activeLayers.includes("ai")) {
      pathsList.push({
        points: metadata.paths.redirect,
        color: "#10b981",
        speed: 0.3,
        isRedirect: true
      });
    }

    // Setup ambulance path if medical layer is active and medical incident is present
    const hasMed = stadiumState.incidents.some(i => i.type === "medical");
    if (hasMed && activeLayers.includes("medical")) {
      pathsList.push({
        points: metadata.paths.ambulance,
        color: "#ef4444",
        speed: 0.5
      });
    }

    // Setup accessible path if accessibility layer is active
    if (activeLayers.includes("accessibility")) {
      pathsList.push({
        points: metadata.paths.accessible,
        color: "#06b6d4",
        speed: 0.15
      });
    }

    // Setup cleaning path if waste layer is active
    if (activeLayers.includes("waste")) {
      pathsList.push({
        points: metadata.paths.cleaning,
        color: "#f59e0b",
        speed: 0.25
      });
    }

    return pathsList;
  }, [stadiumState, metadata, activeLayers]);

  return (
    <group>
      {/* ==================== 1. GATE LAYER ==================== */}
      {activeLayers.includes("gate") &&
        stadiumState.gates.map((gate) => {
          const coord = getCoordinates(gate.id);
          if (!coord) return null;

          const isHovered = hoveredEntity === gate.id;
          const opacity = getOpacityFactor(gate.id);
          const color = gate.capacity_percent > 80 ? "#f43f5e" : gate.capacity_percent > 55 ? "#f59e0b" : "#10b981";

          return (
            <group key={gate.id} position={coord}>
              {/* Gate box geometry */}
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverEntity(gate.id);
                }}
                onPointerOut={() => onHoverEntity(null)}
                onClick={() => onClickEntity(gate.id)}
              >
                <boxGeometry args={[2.5, 0.8, 2.5]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={isHovered ? 2.0 : 0.4}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              {/* Glowing halo warning beacon */}
              {gate.capacity_percent > 55 && (
                <PulsingBeacon color={color} opacity={opacity} />
              )}

              {/* HTML pin */}
              <Html distanceFactor={45} position={[0, 2.5, 0]} center>
                <div
                  className={`border rounded-lg text-xs font-mono shadow-2xl backdrop-blur-md transition-all duration-200 cursor-pointer flex flex-col ${
                    isHovered 
                      ? "p-3 gap-1.5 min-w-[185px] scale-105 border-sky-400 bg-slate-900/95 ring-2 ring-white/10" 
                      : "p-1.5 gap-0.5 min-w-[90px] border-slate-800 bg-slate-950/80 hover:border-slate-700"
                  }`}
                  style={{ opacity }}
                  onMouseEnter={() => onHoverEntity(gate.id)}
                  onMouseLeave={() => onHoverEntity(null)}
                  onClick={() => onClickEntity(gate.id)}
                >
                  {isHovered ? (
                    <>
                      <div className="font-extrabold pb-1.5 border-b border-white/10 flex items-center justify-between gap-2">
                        <span>🚪 {gate.name.split(" - ")[0]}</span>
                        <span className={`text-[8px] px-1.5 py-0.5 rounded border uppercase font-bold ${
                          gate.capacity_percent > 75 ? "bg-rose-950/80 border-rose-500 text-rose-400" : "bg-emerald-950/80 border-emerald-500 text-emerald-400"
                        }`}>
                          {gate.capacity_percent > 75 ? "CONGESTED" : "CLEAR"}
                        </span>
                      </div>
                      
                      <div className="flex justify-between text-[10px]">
                        <span className="opacity-60">Occupancy:</span>
                        <span className="font-bold">{gate.capacity_percent}%</span>
                      </div>
                      
                      <div className="flex justify-between text-[10px]">
                        <span className="opacity-60">Queue:</span>
                        <span className="font-bold">{gate.queue_length} pax</span>
                      </div>

                      <div className="flex justify-between text-[10px] pt-1 border-t border-white/5">
                        <span className="opacity-60">AI Recommendation:</span>
                        <span className={`font-bold ${gate.capacity_percent > 75 ? "text-amber-400" : "text-slate-400"}`}>
                          {gate.capacity_percent > 75 
                            ? (gate.id === "Gate_A" ? "Redirect Gate B" : "Redirect Gate C") 
                            : "Normal Flow"}
                        </span>
                      </div>

                      <div className="flex justify-between text-[9px] opacity-70">
                        <span className="opacity-60">Confidence:</span>
                        <span className="font-bold">{gate.capacity_percent > 75 ? "94%" : "99%"}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-[10px]">🚪 {gate.name.split(" - ")[0].replace("Gate ", "")}</span>
                      <span className={`text-[9px] font-extrabold px-1 rounded ${
                        gate.capacity_percent > 75 ? "text-rose-400" : "text-emerald-400"
                      }`}>
                        {gate.capacity_percent}%
                      </span>
                    </div>
                  )}
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 2. ACCESSIBILITY LAYER ==================== */}
      {activeLayers.includes("accessibility") &&
        stadiumState.accessibility.map((acc) => {
          const coord = getCoordinates(acc.id);
          if (!coord) return null;

          const isHovered = hoveredEntity === acc.id;
          const opacity = getOpacityFactor(acc.id);
          const hasIncident = acc.incident_reported;
          const color = hasIncident ? "#f43f5e" : "#06b6d4";

          return (
            <group key={acc.id} position={coord}>
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverEntity(acc.id);
                }}
                onPointerOut={() => onHoverEntity(null)}
                onClick={() => onClickEntity(acc.id)}
              >
                <boxGeometry args={[1.8, 1.8, 1.8]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={isHovered ? 2.0 : 0.4}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              <Html distanceFactor={40} position={[0, 2.2, 0]} center>
                <div
                  className={`px-2.5 py-1 border rounded text-[10px] font-mono shadow-md backdrop-blur-md cursor-pointer transition-all ${
                    hasIncident ? "border-rose-500 text-rose-400 bg-rose-950/80" : "border-cyan-500 text-cyan-400 bg-cyan-950/80"
                  } ${isHovered ? "scale-105" : ""}`}
                  style={{ opacity }}
                  onMouseEnter={() => onHoverEntity(acc.id)}
                  onMouseLeave={() => onHoverEntity(null)}
                  onClick={() => onClickEntity(acc.id)}
                >
                  ♿ {acc.location.split(" Section")[0]} ({acc.status})
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 3. MEDICAL LAYER ==================== */}
      {activeLayers.includes("medical") &&
        Object.keys(metadata.entities.medical).map((medId) => {
          const med = metadata.entities.medical[medId];
          const coord = med.pos;
          const isHovered = hoveredEntity === medId;
          const opacity = getOpacityFactor(medId);

          // Check if there is an active medical incident in this zone
          const matchingInc = stadiumState.incidents.find(i => i.type === "medical");
          const isEmergency = matchingInc !== undefined;

          return (
            <group key={medId} position={coord}>
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverEntity(medId);
                }}
                onPointerOut={() => onHoverEntity(null)}
                onClick={() => onClickEntity(medId)}
              >
                <sphereGeometry args={[1.2, 16, 16]} />
                <meshStandardMaterial
                  color={isEmergency ? "#ef4444" : "#10b981"}
                  emissive={isEmergency ? "#ef4444" : "#10b981"}
                  emissiveIntensity={isEmergency ? 3.0 : isHovered ? 1.5 : 0.5}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              {isEmergency && (
                <PulsingBeacon color="#ef4444" opacity={opacity} args={[1.5, 4.5, 32]} positionY={-0.4} />
              )}

              <Html distanceFactor={45} position={[0, 2.2, 0]} center>
                <div
                  className={`px-2.5 py-1 border rounded text-[10px] font-mono shadow-md backdrop-blur-md cursor-pointer transition-all ${
                    isEmergency ? "border-rose-500 text-rose-400 bg-rose-950/80 animate-pulse" : "border-emerald-500 text-emerald-400 bg-emerald-950/80"
                  }`}
                  style={{ opacity }}
                  onClick={() => onClickEntity(medId)}
                >
                  🏥 {med.name}
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 4. TRANSPORT LAYER ==================== */}
      {activeLayers.includes("transport") &&
        stadiumState.transport.map((trans) => {
          const coord = getCoordinates(trans.id);
          if (!coord) return null;

          const isHovered = hoveredEntity === trans.id;
          const opacity = getOpacityFactor(trans.id);
          const color = trans.status === "suspended" ? "#f43f5e" : trans.status === "delayed" ? "#f59e0b" : "#06b6d4";

          return (
            <group key={trans.id} position={coord}>
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverEntity(trans.id);
                }}
                onPointerOut={() => onHoverEntity(null)}
                onClick={() => onClickEntity(trans.id)}
              >
                <cylinderGeometry args={[2.5, 2.5, 0.8, 16]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={isHovered ? 2.0 : 0.3}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              <Html distanceFactor={45} position={[0, 2.5, 0]} center>
                <div
                  className={`p-3 border rounded-lg text-xs font-mono shadow-2xl backdrop-blur-md transition-all cursor-pointer flex flex-col gap-1 min-w-[155px] ${getTransportColor(
                    trans.status
                  )} ${isHovered ? "scale-105" : ""}`}
                  style={{ opacity }}
                  onMouseEnter={() => onHoverEntity(trans.id)}
                  onMouseLeave={() => onHoverEntity(null)}
                  onClick={() => onClickEntity(trans.id)}
                >
                  <div className="font-extrabold pb-1 border-b border-white/10 flex items-center justify-between">
                    <span>🚇 {trans.id.replace(/_/g, " ").replace("Stadium Station", "Station")}</span>
                    <span className="text-[9px] px-1 bg-slate-950/80 rounded border border-white/5 uppercase">
                      {trans.type}
                    </span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="opacity-70">Status:</span>
                    <span className="font-bold uppercase">{trans.status.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="opacity-70">Occupancy:</span>
                    <span className="font-bold">{trans.occupancy_percent}%</span>
                  </div>
                  {trans.delay_minutes > 0 && (
                    <div className="text-[9px] text-amber-400 font-bold mt-1">
                      ⚠️ Delay: +{trans.delay_minutes}m
                    </div>
                  )}
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 5. WASTE LAYER ==================== */}
      {activeLayers.includes("waste") &&
        Object.keys(metadata.entities.waste).map((wasteId) => {
          const waste = metadata.entities.waste[wasteId];
          const coord = waste.pos;
          const isHovered = hoveredEntity === wasteId;
          const opacity = getOpacityFactor(wasteId);

          // Find zone matching this waste location to read waste level
          const matchingZone = stadiumState.zones.find(z => z.id.toLowerCase().includes("north") && wasteId.toLowerCase().includes("north") || z.id.toLowerCase().includes("east") && wasteId.toLowerCase().includes("east"));
          const fill = matchingZone ? matchingZone.waste_fill_percent : 20;
          const color = fill > 80 ? "#ef4444" : fill > 55 ? "#f59e0b" : "#10b981";

          return (
            <group key={wasteId} position={coord}>
              <mesh
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverEntity(wasteId);
                }}
                onPointerOut={() => onHoverEntity(null)}
                onClick={() => onClickEntity(wasteId)}
              >
                <cylinderGeometry args={[0.8, 0.8, 1.8, 8]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={isHovered ? 1.5 : 0.3}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              <Html distanceFactor={35} position={[0, 2.0, 0]} center>
                <div
                  className={`px-2 py-0.5 border rounded text-[9px] font-mono shadow-md backdrop-blur-md cursor-pointer transition-all ${
                    fill > 80 ? "border-rose-500 text-rose-400 bg-rose-950/80 animate-pulse" : "border-slate-700 text-slate-400 bg-slate-900/80"
                  }`}
                  style={{ opacity }}
                  onClick={() => onClickEntity(wasteId)}
                >
                  🗑️ Trash ({fill}%)
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 6. SECURITY LAYER & INCIDENTS ==================== */}
      {activeLayers.includes("security") &&
        stadiumState.incidents.map((incident) => {
          const coord = getCoordinates(incident.zone_or_gate);
          if (!coord) return null;

          const isCritical = incident.severity === "critical" || incident.severity === "high";
          const color = isCritical ? "#f43f5e" : "#f59e0b";
          const opacity = getOpacityFactor(incident.zone_or_gate);

          return (
            <group key={incident.id} position={[coord[0], coord[1] + 1.0, coord[2]]}>
              {/* Warning Beacon sphere */}
              <mesh>
                <sphereGeometry args={[1.5, 16, 16]} />
                <meshStandardMaterial
                  color={color}
                  emissive={color}
                  emissiveIntensity={4.0}
                  transparent
                  opacity={opacity}
                />
              </mesh>

              {/* Dynamic blinking concentric alert ring */}
              <PulsingBeacon color={color} opacity={opacity} args={[2, 6, 32]} positionY={-0.8} />

              <Html distanceFactor={35} position={[0, 2.8, 0]} center>
                <div
                  className="px-3 py-2 border border-rose-500/50 bg-rose-950/95 text-rose-400 rounded text-xs font-mono whitespace-nowrap shadow-2xl animate-bounce backdrop-blur-md"
                  style={{ opacity }}
                >
                  <div className="font-extrabold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                    ⚠️ {incident.type.toUpperCase()} INCIDENT
                  </div>
                  <div className="text-[10px] text-white opacity-90 mt-0.5 max-w-[190px] overflow-hidden text-ellipsis font-sans">
                    {incident.details}
                  </div>
                </div>
              </Html>
            </group>
          );
        })}

      {/* ==================== 7. DYNAMIC ROUTES & CONNECTION TRAILS ==================== */}
      {connectionTrails.map((trail, idx) => {
        const curve = new THREE.CatmullRomCurve3(trail.points.map(p => new THREE.Vector3(p[0], p[1], p[2])));
        
        return (
          <group key={idx}>
            {/* Draw standard tube or AI-orchestrated redirect tube */}
            {trail.isRedirect ? (
              <RedirectTube
                curve={curve}
                color={trail.color}
                activeFocusId={activeFocusId}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
              />
            ) : (
              <mesh>
                <tubeGeometry args={[curve, 64, 0.15, 8, false]} />
                <meshBasicMaterial
                  color={trail.color}
                  transparent
                  opacity={activeFocusId ? 0.08 : 0.25}
                  depthWrite={false}
                />
              </mesh>
            )}
            
            {/* Draw multiple moving particle dots along path staggered by offset */}
            {Array.from({ length: 8 }).map((_, pIdx) => (
              <TrailParticle
                key={pIdx}
                curve={curve}
                color={trail.color}
                speed={trail.speed}
                offset={pIdx / 8}
                opacity={activeFocusId ? 0.35 : 1.0}
                isRedirect={trail.isRedirect}
                analysis={analysis}
                isAnalyzing={isAnalyzing}
              />
            ))}
          </group>
        );
      })}
    </group>
  );
}

// Inner helper component to animate AI-orchestrated detour lines (User Refinement 2)
interface RedirectTubeProps {
  curve: THREE.CatmullRomCurve3;
  color: string;
  activeFocusId: string | null;
  analysis: any;
  isAnalyzing: boolean;
}

function RedirectTube({ curve, color, activeFocusId, analysis, isAnalyzing }: RedirectTubeProps) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const activationRef = useRef<number>(0.0);

  useFrame(() => {
    const target = (analysis && !isAnalyzing) ? 1.0 : 0.0;
    // Detour path fades in and grows over 1.5s
    activationRef.current = THREE.MathUtils.lerp(activationRef.current, target, 0.03);
    
    if (matRef.current) {
      const baseOpacity = activeFocusId ? 0.08 : 0.25;
      matRef.current.opacity = baseOpacity * activationRef.current;
    }
  });

  return (
    <mesh>
      <tubeGeometry args={[curve, 64, 0.18, 8, false]} />
      <meshBasicMaterial
        ref={matRef}
        color={color}
        transparent
        opacity={0}
        depthWrite={false}
      />
    </mesh>
  );
}

// Inner helper component to animate a single particle dot along a Three Curve (User Refinement 2)
function TrailParticle({
  curve,
  color,
  speed,
  offset,
  opacity,
  isRedirect = false,
  analysis,
  isAnalyzing,
}: {
  curve: THREE.CatmullRomCurve3;
  color: string;
  speed: number;
  offset: number;
  opacity: number;
  isRedirect?: boolean;
  analysis?: any;
  isAnalyzing?: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const activationRef = useRef<number>(isRedirect ? 0.0 : 1.0);

  useFrame(({ clock }) => {
    if (isRedirect) {
      const target = (analysis && !isAnalyzing) ? 1.0 : 0.0;
      activationRef.current = THREE.MathUtils.lerp(activationRef.current, target, 0.03);
    }
    const intensity = activationRef.current;

    if (meshRef.current) {
      const elapsed = clock.getElapsedTime();
      // Flow particles move only as fast as the AI activation intensity
      const t = (elapsed * speed * intensity + offset) % 1.0;
      const pos = curve.getPointAt(t);
      meshRef.current.position.copy(pos);
      // Scale down particle size if detour is not active
      meshRef.current.scale.setScalar(isRedirect ? intensity : 1.0);
    }

    if (matRef.current) {
      matRef.current.opacity = opacity * intensity;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.3, 8, 8]} />
      <meshBasicMaterial
        ref={matRef}
        color={color}
        transparent
        depthWrite={false}
        opacity={isRedirect ? 0 : opacity}
      />
    </mesh>
  );
}
