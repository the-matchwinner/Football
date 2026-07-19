import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StadiumState } from "../../types";

interface FlowParticlesProps {
  stadiumState: StadiumState;
  routes: {
    ambulance: [number, number, number][];
    accessible: [number, number, number][];
    cleaning: [number, number, number][];
  };
}

// Helper to create a smooth curve
const createCurve = (pts: [number, number, number][]) => {
  const vectors = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  return new THREE.CatmullRomCurve3(vectors);
};

export function FlowParticles({ stadiumState, routes }: FlowParticlesProps) {
  const particleCount = 200; // Increased count for "living stadium" feel

  // Define structured curves for the entire stadium
  const curves = useMemo(() => {
    return {
      // 1. Core Service paths
      ambulance: createCurve(routes.ambulance),
      accessible: createCurve(routes.accessible),
      cleaning: createCurve(routes.cleaning),

      // 2. Regular entrance flows (Transit -> Gate -> Stand)
      flowA: createCurve([
        [-10, 0, -40], // Taxi stand
        [0, 0.2, -30],  // Gate A
        [0, 3.5, -20]   // North Stand
      ]),
      flowB: createCurve([
        [40, 0, 10],   // Shuttle
        [30, 0.2, 0],   // Gate B
        [20, 3.5, 0]    // East Stand
      ]),
      flowC: createCurve([
        [45, 0, 45],   // Metro Station
        [0, 0.2, 30],   // Gate C
        [0, 3.5, 20]    // South Stand
      ]),
      flowD: createCurve([
        [-45, 0, 0],   // West bus/walkway
        [-30, 0.2, 0],  // Gate D
        [-20, 3.5, 0]   // West Stand
      ]),

      // 3. AI Coordinated Redirection Detours
      detourAtoB: createCurve([
        [0, 0.2, -30],  // Gate A
        [15, 0.3, -22], // Intermediate bypass path
        [30, 0.2, 0]    // Gate B
      ]),
      detourDtoC: createCurve([
        [-30, 0.2, 0],  // Gate D
        [-20, 0.3, 22], // Intermediate bypass path
        [0, 0.2, 30]    // Gate C
      ])
    };
  }, [routes]);

  // Instanced Meshes for high performance
  const crowdRef = useRef<THREE.InstancedMesh>(null);
  const detourRef = useRef<THREE.InstancedMesh>(null);
  const ambulanceRef = useRef<THREE.InstancedMesh>(null);
  const accessibleRef = useRef<THREE.InstancedMesh>(null);
  const cleaningRef = useRef<THREE.InstancedMesh>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Determine active conditions
  const hasMedicalIncident = stadiumState.incidents.some((i) => i.type === "medical");
  const hasAccessibilityIncident = stadiumState.accessibility.some((a) => a.incident_reported);
  const hasWasteIncident = stadiumState.zones.some((z) => z.waste_fill_percent > 80);

  // Check gate congestions to trigger detour flows
  const gateACongested = stadiumState.gates.some((g) => g.id === "Gate_A" && g.capacity_percent > 75);
  const gateDCongested = stadiumState.gates.some((g) => g.id === "Gate_D" && g.capacity_percent > 75);

  // Pre-generate particle characteristics to prevent allocations in frame loop
  const particles = useMemo(() => {
    const arr = [];
    for (let i = 0; i < particleCount; i++) {
      arr.push({
        route: i % 4, // assign to one of the four main entry routes
        speed: 0.08 + Math.random() * 0.06,
        offset: Math.random(),
        wobbleSpeed: 5 + Math.random() * 8,
        wobbleAmp: 0.2 + Math.random() * 0.3,
        size: 0.2 + Math.random() * 0.15
      });
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();

    // 1. Update regular crowd flow particles (200 particles)
    if (crowdRef.current) {
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        
        // Calculate interpolation factor along the path
        let t = ((elapsed * p.speed + p.offset) % 1.0);
        let curveToUse = curves.flowA;
        if (p.route === 0) {
          curveToUse = curves.flowA;
          // If Gate A is congested, particles slow down near Gate A (t = 0.5) to build queue lines
          if (gateACongested && t > 0.4 && t < 0.6) {
            t = 0.4 + (t - 0.4) * 0.2; // Group up in queue
          }
        } else if (p.route === 1) {
          curveToUse = curves.flowB;
        } else if (p.route === 2) {
          curveToUse = curves.flowC;
        } else {
          curveToUse = curves.flowD;
          if (gateDCongested && t > 0.4 && t < 0.6) {
            t = 0.4 + (t - 0.4) * 0.2;
          }
        }

        const point = curveToUse.getPointAt(t);
        dummy.position.copy(point);

        // Add slight organic dispersion/wobble
        dummy.position.x += Math.sin(elapsed * p.wobbleSpeed + i) * p.wobbleAmp;
        dummy.position.z += Math.cos(elapsed * p.wobbleSpeed + i) * p.wobbleAmp;
        dummy.scale.setScalar(p.size);
        dummy.updateMatrix();

        crowdRef.current.setMatrixAt(i, dummy.matrix);
      }
      crowdRef.current.instanceMatrix.needsUpdate = true;
    }

    // 2. Update AI Detour Redirect Particles (50 particles)
    if (detourRef.current) {
      const showDetours = gateACongested || gateDCongested;
      const count = 50;

      for (let i = 0; i < count; i++) {
        if (!showDetours) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          detourRef.current.setMatrixAt(i, dummy.matrix);
          continue;
        }

        // Alternate particles between detour A->B and D->C
        const useAtoB = gateACongested && (i % 2 === 0 || !gateDCongested);
        const curve = useAtoB ? curves.detourAtoB : curves.detourDtoC;

        const t = ((elapsed * 0.2 + i / count) % 1.0);
        const point = curve.getPointAt(t);

        dummy.position.copy(point);
        // Neon pulse size
        dummy.scale.setScalar(0.35 + Math.sin(elapsed * 10 + i) * 0.08);
        dummy.updateMatrix();
        detourRef.current.setMatrixAt(i, dummy.matrix);
      }
      detourRef.current.instanceMatrix.needsUpdate = true;
    }

    // 3. Update Ambulance particles
    if (ambulanceRef.current) {
      const count = 8;
      for (let i = 0; i < count; i++) {
        const t = hasMedicalIncident ? ((elapsed * 0.4 + i / count) % 1.0) : 0;
        const point = curves.ambulance.getPointAt(t);

        dummy.position.copy(point);
        dummy.scale.setScalar(hasMedicalIncident ? 0.5 : 0);
        dummy.updateMatrix();
        ambulanceRef.current.setMatrixAt(i, dummy.matrix);
      }
      ambulanceRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. Update Accessibility particles
    if (accessibleRef.current) {
      const count = 12;
      for (let i = 0; i < count; i++) {
        const t = ((elapsed * 0.2 + i / count) % 1.0);
        const point = curves.accessible.getPointAt(t);

        dummy.position.copy(point);
        dummy.scale.setScalar(hasAccessibilityIncident ? 0.45 : 0.25);
        dummy.updateMatrix();
        accessibleRef.current.setMatrixAt(i, dummy.matrix);
      }
      accessibleRef.current.instanceMatrix.needsUpdate = true;
    }

    // 5. Update Cleaning particles
    if (cleaningRef.current) {
      const count = 6;
      for (let i = 0; i < count; i++) {
        const t = hasWasteIncident ? ((elapsed * 0.25 + i / count) % 1.0) : 0;
        const point = curves.cleaning.getPointAt(t);

        dummy.position.copy(point);
        dummy.scale.setScalar(hasWasteIncident ? 0.4 : 0);
        dummy.updateMatrix();
        cleaningRef.current.setMatrixAt(i, dummy.matrix);
      }
      cleaningRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* 1. Main Crowd Flow - Slate/Blue translucent particles */}
      <instancedMesh ref={crowdRef} args={[undefined, undefined, particleCount]}>
        <sphereGeometry args={[0.8, 6, 6]} />
        <meshBasicMaterial
          color="#94a3b8" // Slate blue to not distract from warnings
          transparent
          opacity={0.45}
        />
      </instancedMesh>

      {/* 2. Coordinated Detour Flow - Neon Amber/Cyan blinking detour indicators */}
      <instancedMesh ref={detourRef} args={[undefined, undefined, 50]}>
        <sphereGeometry args={[0.8, 8, 8]} />
        <meshStandardMaterial
          color="#f59e0b" // Glowing amber detour
          emissive="#d97706"
          emissiveIntensity={2.5}
          transparent
          opacity={0.9}
        />
      </instancedMesh>

      {/* 3. Emergency Ambulance - Pulsing red blocks */}
      <instancedMesh ref={ambulanceRef} args={[undefined, undefined, 8]}>
        <boxGeometry args={[1.2, 0.8, 1.2]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={3.0}
          transparent
          opacity={hasMedicalIncident ? 0.95 : 0}
        />
      </instancedMesh>

      {/* 4. Accessibility Path - Neon Cyan spheres */}
      <instancedMesh ref={accessibleRef} args={[undefined, undefined, 12]}>
        <sphereGeometry args={[0.7, 6, 6]} />
        <meshStandardMaterial
          color={hasAccessibilityIncident ? "#f43f5e" : "#06b6d4"}
          emissive={hasAccessibilityIncident ? "#f43f5e" : "#0891b2"}
          emissiveIntensity={2.0}
          transparent
          opacity={0.8}
        />
      </instancedMesh>

      {/* 5. Waste/Cleaning route - Orange spheres */}
      <instancedMesh ref={cleaningRef} args={[undefined, undefined, 6]}>
        <sphereGeometry args={[0.6, 6, 6]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#d97706"
          emissiveIntensity={1.5}
          transparent
          opacity={hasWasteIncident ? 0.85 : 0}
        />
      </instancedMesh>

      {/* Render AI Redirection Path lines in the scene to guide the eye */}
      {(gateACongested || gateDCongested) && (
        <group>
          {gateACongested && (
            <group>
              {/* Core detour dashed route */}
              <gridHelper args={[16, 8, "#d97706", "#f59e0b"]} position={[15, 0.1, -15]} rotation={[0, 0, 0]} />
            </group>
          )}
        </group>
      )}
    </group>
  );
}
