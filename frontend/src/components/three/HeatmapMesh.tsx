import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ZoneState } from "../../types";

interface HeatmapMeshProps {
  zones: ZoneState[];
  hoveredEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
  scale?: number;
}

export function HeatmapMesh({
  zones,
  hoveredEntity,
  onHoverEntity,
  onClickEntity,
  scale = 1.0,
}: HeatmapMeshProps) {
  const materialsRef = useRef<Record<string, THREE.MeshStandardMaterial>>({});

  // Pulse animation factor
  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    const pulseFactor = Math.sin(elapsed * 5) * 0.2 + 0.8; // Oscillation between 0.6 and 1.0

    zones.forEach((zone) => {
      const mat = materialsRef.current[zone.id];
      if (mat) {
        if (zone.crowd_density_percent > 80) {
          // Critical: pulse red
          mat.emissiveIntensity = pulseFactor * 0.8;
          mat.opacity = 0.5 + Math.sin(elapsed * 4) * 0.15;
        } else if (zone.crowd_density_percent > 55) {
          // Crowded: static warm glow
          mat.emissiveIntensity = 0.4;
          mat.opacity = 0.4;
        } else {
          // Normal: subtle green tint
          mat.emissiveIntensity = 0.15;
          mat.opacity = 0.25;
        }
      }
    });
  });

  const getHeatmapColor = (density: number) => {
    if (density > 80) return "#ef4444"; // Red
    if (density > 55) return "#f59e0b"; // Orange
    return "#10b981"; // Green
  };

  // Dimensions of stands matching ProceduralStadium
  const standsConfig = [
    { id: "Zone_North", position: [0, 3.1, -22 * scale], size: [45.2 * scale, 6.1, 8.1] },
    { id: "Zone_South", position: [0, 3.1, 22 * scale], size: [45.2 * scale, 6.1, 8.1] },
    { id: "Zone_East", position: [22 * scale, 3.1, 0], size: [8.1, 6.1, 36.2 * scale] },
    { id: "Zone_West", position: [-22 * scale, 3.1, 0], size: [8.1, 6.1, 36.2 * scale] },
  ];

  return (
    <group>
      {standsConfig.map((stand) => {
        const zoneData = zones.find((z) => z.id === stand.id);
        if (!zoneData) return null;

        const baseColor = getHeatmapColor(zoneData.crowd_density_percent);
        const isHovered = hoveredEntity === stand.id;

        return (
          <mesh
            key={stand.id}
            position={stand.position as [number, number, number]}
            onPointerOver={(e) => {
              e.stopPropagation();
              onHoverEntity(stand.id);
            }}
            onPointerOut={() => onHoverEntity(null)}
            onClick={() => onClickEntity(stand.id)}
          >
            <boxGeometry args={stand.size as [number, number, number]} />
            <meshStandardMaterial
              ref={(el) => {
                if (el) materialsRef.current[stand.id] = el;
              }}
              color={baseColor}
              emissive={baseColor}
              emissiveIntensity={0.2}
              transparent
              opacity={isHovered ? 0.6 : 0.3}
              roughness={0.5}
              metalness={0.1}
            />
          </mesh>
        );
      })}
    </group>
  );
}
