import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { StadiumMetadata } from "../../hooks/useMetadataLoader";
import type { StadiumState } from "../../types";

const IOT_NODES: [number, number, number][] = [
  [-45, 0.1, -35], [-25, 0.1, -45], [25, 0.1, -45], [45, 0.1, -35],
  [50, 0.1, -15], [40, 0.1, 15], [50, 0.1, 35], [25, 0.1, 45],
  [-25, 0.1, 45], [-50, 0.1, 35], [-40, 0.1, 15], [-50, 0.1, -15],
  [-18, 0.1, -25], [18, 0.1, -25], [28, 0.1, -12], [28, 0.1, 12],
  [18, 0.1, 25], [-18, 0.1, 25], [-28, 0.1, 12], [-28, 0.1, -12],
];

function IotBlinkers() {
  const material = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: "#0ea5e9", // Glowing cyan IoT sensor nodes
      transparent: true,
      opacity: 0.5
    });
  }, []);

  useFrame(({ clock }) => {
    // Synchronous low-opacity telemetry blinking frequency
    material.opacity = 0.35 + Math.sin(clock.getElapsedTime() * 3.5) * 0.2;
  });

  return (
    <group>
      {IOT_NODES.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.22, 6, 6]} />
          <primitive object={material} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

interface ProceduralStadeDeFranceProps {
  metadata: StadiumMetadata;
  stadiumState: StadiumState;
  hoveredEntity: string | null;
  focusedEntity: string | null;
  activeLayers: string[];
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function ProceduralStadeDeFrance({
  metadata,
  stadiumState,
  hoveredEntity,
  focusedEntity,
  activeLayers,
  onHoverEntity,
  onClickEntity,
}: ProceduralStadeDeFranceProps) {
  // Determine if there is any active focus or incident to trigger Incident Focus Dimming
  const activeIncident = stadiumState.incidents[0];
  const activeFocusId = focusedEntity || (activeIncident ? activeIncident.zone_or_gate : null);

  const standsConfig = useMemo(() => {
    return Object.keys(metadata.entities.zones).map((id) => {
      const zone = metadata.entities.zones[id];
      let startAngle = 0;
      let endAngle = 0;
      
      if (id === "Zone_East") {
        startAngle = -Math.PI / 4 + 0.05;
        endAngle = Math.PI / 4 - 0.05;
      } else if (id === "Zone_South") {
        startAngle = Math.PI / 4 + 0.05;
        endAngle = 3 * Math.PI / 4 - 0.05;
      } else if (id === "Zone_West") {
        startAngle = 3 * Math.PI / 4 + 0.05;
        endAngle = 5 * Math.PI / 4 - 0.05;
      } else if (id === "Zone_North") {
        startAngle = 5 * Math.PI / 4 + 0.05;
        endAngle = 7 * Math.PI / 4 - 0.05;
      }

      const segments = [];
      const segmentCount = 9;
      
      for (let i = 0; i < segmentCount; i++) {
        const t = startAngle + (i + 0.5) * (endAngle - startAngle) / segmentCount;
        const angle = -t + Math.PI / 2;
        
        // Lower tier coords
        const rxL = 22.5;
        const rzL = 16.5;
        const xl = rxL * Math.cos(t);
        const zl = rzL * Math.sin(t);
        
        // Upper tier coords
        const rxU = 28.5;
        const rzU = 21.5;
        const xu = rxU * Math.cos(t);
        const zu = rzU * Math.sin(t);

        segments.push({ xl, zl, xu, zu, angle });
      }

      return {
        id,
        name: zone.name,
        segments
      };
    });
  }, [metadata]);

  const MAST_COUNT = 18;
  const masts = useMemo(() => {
    const arr = [];
    for (let i = 0; i < MAST_COUNT; i++) {
      const theta = (i * 2 * Math.PI) / MAST_COUNT;
      const rx = 41;
      const rz = 32;
      const bx = rx * Math.cos(theta);
      const bz = rz * Math.sin(theta);
      
      const tx = bx * 1.08;
      const tz = bz * 1.08;
      const ty = 14;
      
      const rxRoof = 36.5 * 1.15;
      const rzRoof = 36.5 * 0.88;
      const ax = rxRoof * Math.cos(theta);
      const az = rzRoof * Math.sin(theta);
      const ay = 9.5;

      arr.push({ bx, bz, tx, tz, ty, ax, az, ay });
    }
    return arr;
  }, []);

  const cableGeometry = useMemo(() => {
    const points = [];
    for (const m of masts) {
      points.push(new THREE.Vector3(m.tx, m.ty, m.tz));
      points.push(new THREE.Vector3(m.ax, m.ay, m.az));
    }
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [masts]);

  const roofTrusses = useMemo(() => {
    const arr = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const theta = (i * 2 * Math.PI) / count;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      arr.push(new THREE.Vector3(25 * cos, 25 * sin, 0));
      arr.push(new THREE.Vector3(36.5 * cos, 36.5 * sin, 0));
    }
    return new THREE.BufferGeometry().setFromPoints(arr);
  }, []);

  const fieldLinesGeometry = useMemo(() => {
    const points = [];
    const w = 62;
    const h = 42;
    const hw = w / 2;
    const hh = h / 2;

    points.push(new THREE.Vector3(-hw, 0.015, -hh), new THREE.Vector3(hw, 0.015, -hh));
    points.push(new THREE.Vector3(hw, 0.015, -hh), new THREE.Vector3(hw, 0.015, hh));
    points.push(new THREE.Vector3(hw, 0.015, hh), new THREE.Vector3(-hw, 0.015, hh));
    points.push(new THREE.Vector3(-hw, 0.015, hh), new THREE.Vector3(-hw, 0.015, -hh));

    points.push(new THREE.Vector3(0, 0.015, -hh), new THREE.Vector3(0, 0.015, hh));

    points.push(new THREE.Vector3(-hw, 0.015, -11), new THREE.Vector3(-hw + 9, 0.015, -11));
    points.push(new THREE.Vector3(-hw + 9, 0.015, -11), new THREE.Vector3(-hw + 9, 0.015, 11));
    points.push(new THREE.Vector3(-hw + 9, 0.015, 11), new THREE.Vector3(-hw, 0.015, 11));

    points.push(new THREE.Vector3(hw, 0.015, -11), new THREE.Vector3(hw - 9, 0.015, -11));
    points.push(new THREE.Vector3(hw - 9, 0.015, -11), new THREE.Vector3(hw - 9, 0.015, 11));
    points.push(new THREE.Vector3(hw - 9, 0.015, 11), new THREE.Vector3(hw, 0.015, 11));

    const segments = 32;
    const r = 7.5;
    for (let i = 0; i < segments; i++) {
      const theta1 = (i * 2 * Math.PI) / segments;
      const theta2 = ((i + 1) * 2 * Math.PI) / segments;
      points.push(
        new THREE.Vector3(r * Math.cos(theta1), 0.015, r * Math.sin(theta1)),
        new THREE.Vector3(r * Math.cos(theta2), 0.015, r * Math.sin(theta2))
      );
    }

    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  // Helper to determine the material opacity/color based on focus dimming
  const getEntityStyles = (id: string, baseColor: string) => {
    const isFocused = activeFocusId === id;
    const isHovered = hoveredEntity === id;
    
    if (activeFocusId) {
      if (isFocused) {
        return {
          color: baseColor,
          opacity: 0.85,
          emissiveIntensity: 1.5,
          wireframe: false,
        };
      } else {
        return {
          color: "#1e293b",
          opacity: 0.15,
          emissiveIntensity: 0.0,
          wireframe: true,
        };
      }
    }

    return {
      color: isHovered ? "#0284c7" : baseColor,
      opacity: 0.55,
      emissiveIntensity: isHovered ? 0.8 : 0.2,
      wireframe: false,
    };
  };

  return (
    <group>
      {/* 1. Playfield Pitch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[75, 52]} />
        <meshStandardMaterial
          color="#01160d"
          roughness={0.95}
          metalness={0.05}
          emissive="#000000"
          emissiveIntensity={0.0}
        />
      </mesh>

      {/* Soccer Pitch Markings */}
      <lineSegments>
        <primitive object={fieldLinesGeometry} attach="geometry" />
        <lineBasicMaterial attach="material" color="#10b981" transparent opacity={0.35} />
      </lineSegments>

      {/* Faint Outer coordinate reference grid (User Refinement 1) */}
      <gridHelper args={[150, 15, "#1e293b", "#091024"]} position={[0, -0.09, 0]}>
        <lineBasicMaterial attach="material" transparent opacity={0.2} />
      </gridHelper>

      {/* Tiny blinking IoT sensor nodes (User Refinement 1) */}
      <IotBlinkers />

      {/* Low-opacity in-scene telemetry text labels (User Refinement 1) */}
      <Html position={[-65, 0.1, -55]} center pointerEvents="none">
        <div className="font-mono text-[8px] text-slate-500/40 select-none whitespace-nowrap tracking-wider">
          SYS STATUS: NOMINAL // GPS: CORRELATED
        </div>
      </Html>
      <Html position={[65, 0.1, -55]} center pointerEvents="none">
        <div className="font-mono text-[8px] text-slate-500/40 select-none whitespace-nowrap tracking-wider">
          TELEMETRY SCAN: ACTIVE // 50 Hz
        </div>
      </Html>
      <Html position={[-65, 0.1, 55]} center pointerEvents="none">
        <div className="font-mono text-[8px] text-slate-500/40 select-none whitespace-nowrap tracking-wider">
          GRID REF: SD_FR_02 // SYSTEM: v2.5
        </div>
      </Html>
      <Html position={[65, 0.1, 55]} center pointerEvents="none">
        <div className="font-mono text-[8px] text-slate-500/40 select-none whitespace-nowrap tracking-wider">
          AI ENGINE: GEMINI_2.5_FLASH // LIVE
        </div>
      </Html>

      {/* Outer Ground foundation */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
        <planeGeometry args={[130, 110]} />
        <meshStandardMaterial color="#020617" roughness={0.98} />
      </mesh>

      {/* 2. Seating Stand Tiers (North, East, South, West in elliptical arcs) */}
      {standsConfig.map((stand) => {
        const zoneState = stadiumState.zones.find((z) => z.id === stand.id);
        const density = zoneState ? zoneState.crowd_density_percent : 0;
        
        let baseColor = "#1e293b";
        if (activeLayers.includes("crowd")) {
          baseColor = density > 80 ? "#ef4444" : density > 55 ? "#f59e0b" : "#10b981";
        }

        const styles = getEntityStyles(stand.id, baseColor);

        return (
          <group key={stand.id}>
            {stand.segments.map((seg, idx) => (
              <group key={idx}>
                {/* Lower Tier */}
                <mesh
                  position={[seg.xl, 1.75, seg.zl]}
                  rotation={[0, seg.angle, 0]}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    onHoverEntity(stand.id);
                  }}
                  onPointerOut={() => onHoverEntity(null)}
                  onClick={() => onClickEntity(stand.id)}
                >
                  <boxGeometry args={[4.8, 3.5, 4.5]} />
                  <meshStandardMaterial
                    color={styles.color}
                    emissive={styles.color}
                    emissiveIntensity={styles.emissiveIntensity * 0.9}
                    transparent
                    opacity={styles.opacity}
                    wireframe={styles.wireframe}
                    roughness={0.65}
                  />
                </mesh>
                {/* Upper Tier */}
                <mesh
                  position={[seg.xu, 4.75, seg.zu]}
                  rotation={[0, seg.angle, 0]}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    onHoverEntity(stand.id);
                  }}
                  onPointerOut={() => onHoverEntity(null)}
                  onClick={() => onClickEntity(stand.id)}
                >
                  <boxGeometry args={[6.0, 5.5, 5.5]} />
                  <meshStandardMaterial
                    color={styles.color}
                    emissive={styles.color}
                    emissiveIntensity={styles.emissiveIntensity}
                    transparent
                    opacity={styles.opacity}
                    wireframe={styles.wireframe}
                    roughness={0.65}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* 3. Canopy Roof structure (Elliptical Stade de France floating canopy) */}
      <group position={[0, 9.5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.88, 1.0]}>
        {/* Roof glass canopy */}
        <mesh>
          <ringGeometry args={[25, 36.5, 64]} />
          <meshStandardMaterial
            color={activeFocusId ? "#0f172a" : "#1e293b"}
            transparent
            opacity={activeFocusId ? 0.05 : 0.4}
            roughness={0.15}
            metalness={0.85}
            side={2}
          />
        </mesh>
        {/* Roof outer steel rim */}
        <mesh position={[0, 0, 0.02]}>
          <ringGeometry args={[36.3, 36.5, 64]} />
          <meshBasicMaterial color="#475569" wireframe />
        </mesh>
        {/* Roof inner steel rim */}
        <mesh position={[0, 0, 0.02]}>
          <ringGeometry args={[25, 25.2, 64]} />
          <meshBasicMaterial color="#475569" wireframe />
        </mesh>
        {/* Radial structural trusses */}
        <lineSegments>
          <primitive object={roofTrusses} attach="geometry" />
          <lineBasicMaterial attach="material" color="#475569" transparent opacity={0.35} />
        </lineSegments>
      </group>

      {/* 4. External Suspension Masts & Tension Cables */}
      {masts.map((m, idx) => (
        <mesh key={idx} position={[m.tx, m.ty / 2, m.tz]}>
          <cylinderGeometry args={[0.18, 0.3, m.ty]} />
          <meshStandardMaterial
            color={activeFocusId ? "#1e293b" : "#475569"}
            transparent
            opacity={activeFocusId ? 0.2 : 0.9}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      ))}

      <lineSegments>
        <primitive object={cableGeometry} attach="geometry" />
        <lineBasicMaterial attach="material" color="#0ea5e9" transparent opacity={0.4} />
      </lineSegments>
    </group>
  );
}
