import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { StadiumState } from "../../types";
import type { VenueMetadata } from "../../utils/venueRegistry";

interface GroundOverlaysProps {
  stadiumState: StadiumState;
  metadata: VenueMetadata;
  hoveredEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function GroundOverlays({
  stadiumState,
  metadata,
  hoveredEntity,
  onHoverEntity,
  onClickEntity,
}: GroundOverlaysProps) {
  const beaconMatRef = useRef<THREE.MeshBasicMaterial>(null);

  // Animate expanding concentric warning beacons
  useFrame(({ clock }) => {
    if (beaconMatRef.current) {
      const elapsed = clock.getElapsedTime();
      const scale = (elapsed * 2) % 2.5; // Expand from 0 to 2.5
      beaconMatRef.current.opacity = Math.max(0, 1 - scale / 2.5) * 0.8;
    }
  });

  const getCapacityColor = (percent: number) => {
    if (percent > 80) return "border-rose-500 text-rose-400 bg-rose-950/80";
    if (percent > 55) return "border-amber-500 text-amber-400 bg-amber-950/80";
    return "border-emerald-500 text-emerald-400 bg-emerald-950/80";
  };

  const getTransportStatusColor = (status: string) => {
    if (status === "suspended" || status === "overloaded") return "border-rose-500 text-rose-400 bg-rose-950/80";
    if (status === "delayed") return "border-amber-500 text-amber-400 bg-amber-950/80";
    return "border-cyan-500 text-cyan-400 bg-cyan-950/80";
  };

  return (
    <group>
      {/* 1. Gate Overlays */}
      {stadiumState.gates.map((gate) => {
        const coord = metadata.coordinates.gates[gate.id];
        if (!coord) return null;

        const isHovered = hoveredEntity === gate.id;
        const colorClass = getCapacityColor(gate.capacity_percent);

        return (
          <group key={gate.id} position={coord}>
            {/* 3D Gate Box Mesh */}
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverEntity(gate.id);
              }}
              onPointerOut={() => onHoverEntity(null)}
              onClick={() => onClickEntity(gate.id)}
            >
              <boxGeometry args={[2, 1, 2]} />
              <meshStandardMaterial
                color={gate.capacity_percent > 80 ? "#f43f5e" : gate.capacity_percent > 55 ? "#f59e0b" : "#10b981"}
                emissive={gate.capacity_percent > 80 ? "#f43f5e" : gate.capacity_percent > 55 ? "#f59e0b" : "#10b981"}
                emissiveIntensity={isHovered ? 1.5 : 0.4}
              />
            </mesh>

            {/* Glowing Capacity Beacon Ring if crowded */}
            {gate.capacity_percent > 55 && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
                <ringGeometry args={[1.5, 3.5, 32]} />
                <meshBasicMaterial
                  ref={beaconMatRef}
                  color={gate.capacity_percent > 80 ? "#f43f5e" : "#f59e0b"}
                  transparent
                  depthWrite={false}
                />
              </mesh>
            )}

            {/* Floating Telemetry Billboard */}
            <Html distanceFactor={45} position={[0, 3, 0]} center>
              <div
                className={`px-3 py-1.5 border rounded-md text-xs font-mono whitespace-nowrap shadow-lg backdrop-blur-md transition-all cursor-pointer select-none ${colorClass} ${
                  isHovered ? "scale-110 ring-2 ring-white/20" : ""
                }`}
                onMouseEnter={() => onHoverEntity(gate.id)}
                onMouseLeave={() => onHoverEntity(null)}
                onClick={() => onClickEntity(gate.id)}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${gate.capacity_percent > 80 ? "bg-rose-500 animate-ping" : gate.capacity_percent > 55 ? "bg-amber-500" : "bg-emerald-500"}`} />
                  {gate.name.split(" - ")[0]}
                </div>
                <div className="text-[10px] opacity-80 mt-0.5">
                  Flow: {gate.flow_rate_in_per_min}/m | Cap: {gate.capacity_percent}%
                </div>
              </div>
            </Html>
          </group>
        );
      })}

      {/* 2. Incident Warning Beacons (Rendered directly at the location of active incidents) */}
      {stadiumState.incidents.map((incident) => {
        // Resolve incident location coordinates
        let coord: [number, number, number] | undefined =
          metadata.coordinates.zones[incident.zone_or_gate] || metadata.coordinates.gates[incident.zone_or_gate];

        if (!coord) return null;

        const isCritical = incident.severity === "critical" || incident.severity === "high";

        return (
          <group key={incident.id} position={[coord[0], coord[1] + 1.5, coord[2]]}>
            {/* Warning Light Mesh */}
            <mesh>
              <sphereGeometry args={[1, 16, 16]} />
              <meshStandardMaterial
                color={isCritical ? "#f43f5e" : "#f59e0b"}
                emissive={isCritical ? "#f43f5e" : "#f59e0b"}
                emissiveIntensity={3.0}
              />
            </mesh>

            {/* Glowing Evacuation Beacon Ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.0, 0]}>
              <ringGeometry args={[2, 6, 32]} />
              <meshBasicMaterial
                color={isCritical ? "#f43f5e" : "#f59e0b"}
                transparent
                opacity={0.7}
              />
            </mesh>

            {/* Warning HTML Overlay */}
            <Html distanceFactor={40} position={[0, 2.5, 0]} center>
              <div className="px-3 py-2 border border-rose-500/50 bg-rose-950/90 rounded-md text-xs font-mono whitespace-nowrap shadow-xl animate-bounce backdrop-blur-md">
                <div className="font-extrabold text-rose-400 flex items-center gap-1">
                  ⚠️ {incident.type.toUpperCase()} INCIDENT
                </div>
                <div className="text-[10px] text-white opacity-90 mt-0.5 max-w-[180px] overflow-hidden text-ellipsis">
                  {incident.details}
                </div>
              </div>
            </Html>
          </group>
        );
      })}

      {/* 3. Transport Stations */}
      {stadiumState.transport.map((station) => {
        const coord = metadata.coordinates.transport[station.id];
        if (!coord) return null;

        const isHovered = hoveredEntity === station.id;
        const colorClass = getTransportStatusColor(station.status);

        return (
          <group key={station.id} position={coord}>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverEntity(station.id);
              }}
              onPointerOut={() => onHoverEntity(null)}
              onClick={() => onClickEntity(station.id)}
            >
              <cylinderGeometry args={[2.5, 2.5, 0.8, 16]} />
              <meshStandardMaterial
                color={station.status === "suspended" ? "#f43f5e" : station.status === "delayed" ? "#f59e0b" : "#06b6d4"}
                emissive={station.status === "suspended" ? "#f43f5e" : station.status === "delayed" ? "#f59e0b" : "#06b6d4"}
                emissiveIntensity={isHovered ? 1.5 : 0.3}
              />
            </mesh>

            <Html distanceFactor={45} position={[0, 2.5, 0]} center>
              <div
                className={`px-3 py-1.5 border rounded-md text-xs font-mono whitespace-nowrap shadow-lg backdrop-blur-md transition-all cursor-pointer ${colorClass} ${
                  isHovered ? "scale-110 ring-2 ring-white/20" : ""
                }`}
                onMouseEnter={() => onHoverEntity(station.id)}
                onMouseLeave={() => onHoverEntity(null)}
                onClick={() => onClickEntity(station.id)}
              >
                <div className="font-bold">🚇 {station.id.replace(/_/g, " ")}</div>
                <div className="text-[10px] opacity-80 mt-0.5">
                  Delay: {station.delay_minutes}m | Occ: {station.occupancy_percent}%
                </div>
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}
