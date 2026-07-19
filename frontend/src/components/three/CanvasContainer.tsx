import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { CameraController } from "./CameraController";
import { VenueModel } from "./VenueModel";
import { LayerRenderer } from "./LayerRenderer";
import type { StadiumState } from "../../types";
import type { StadiumMetadata } from "../../hooks/useMetadataLoader";

function PulsingSpotlight({ target }: { target: [number, number, number] }) {
  const spotLightRef = useRef<THREE.SpotLight>(null);
  
  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    if (spotLightRef.current) {
      // Pulse intensity between 20.0 and 45.0 for high visual contrast
      spotLightRef.current.intensity = 30.0 + Math.sin(elapsed * 5.0) * 12.0;
    }
  });

  return (
    <group>
      {/* Dynamic spot light focused on coordinates */}
      <spotLight
        ref={spotLightRef}
        position={[target[0], target[1] + 28, target[2]]}
        angle={0.25}
        penumbra={0.7}
        color="#f43f5e" // Dramatic warning red spotlight
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />
      {/* Glowing alarm warning ring at ground level */}
      <gridHelper args={[6, 3, "#f43f5e", "#ef4444"]} position={[target[0], 0.05, target[2]]} />
    </group>
  );
}

interface CanvasContainerProps {
  stadiumState: StadiumState;
  venueMetadata: StadiumMetadata;
  activeLayers: string[];
  hoveredEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  focusedEntity: string | null;
  onSelectEntity: (id: string) => void;
  focusedCoordinate: [number, number, number] | null;
  reducedMotion?: boolean;
  analysis: any;
  isAnalyzing: boolean;
}

export function CanvasContainer({
  stadiumState,
  venueMetadata,
  activeLayers,
  hoveredEntity,
  onHoverEntity,
  focusedEntity,
  onSelectEntity,
  focusedCoordinate,
  reducedMotion = false,
  analysis,
  isAnalyzing,
}: CanvasContainerProps) {
  const { lighting } = venueMetadata;

  return (
    <div className="w-full h-full relative overflow-hidden bg-slate-950">
      <Canvas
        shadows
        gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
        camera={{ position: [0, 45, 55], fov: 45 }}
      >
        {/* Sky box clear color */}
        <color attach="background" args={[lighting.skyColor]} />

        {/* Ambient surrounding light */}
        <ambientLight
          args={[
            lighting.ambientColor,
            focusedCoordinate ? 0.08 : lighting.ambientIntensity
          ]}
        />

        {/* Dynamic Stadium Floodlights */}
        <directionalLight
          position={[50, 45, 50]}
          intensity={focusedCoordinate ? 0.15 : lighting.floodlightIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          color="#fef08a" // warm golden floodlight
        />

        <directionalLight
          position={[-50, 45, -50]}
          intensity={focusedCoordinate ? 0.05 : lighting.floodlightIntensity * 0.6}
          color="#93c5fd" // cool blue filling light
        />

        {/* High-Contrast Alert Spotlight (User Refinement 4) */}
        {focusedCoordinate && (
          <PulsingSpotlight target={focusedCoordinate} />
        )}

        {/* Generic scalable geometry model with procedural fallback */}
        <VenueModel
          metadata={venueMetadata}
          stadiumState={stadiumState}
          hoveredEntity={hoveredEntity}
          focusedEntity={focusedEntity}
          activeLayers={activeLayers}
          onHoverEntity={onHoverEntity}
          onClickEntity={onSelectEntity}
        />

        {/* Unified Semantic Overlays Coordinator */}
        <LayerRenderer
          stadiumState={stadiumState}
          metadata={venueMetadata}
          activeLayers={activeLayers}
          hoveredEntity={hoveredEntity}
          focusedEntity={focusedEntity}
          onHoverEntity={onHoverEntity}
          onClickEntity={onSelectEntity}
          analysis={analysis}
          isAnalyzing={isAnalyzing}
        />

        {/* Camera Flight manager */}
        <CameraController focusTarget={focusedCoordinate} reducedMotion={reducedMotion} />

        {/* Navigation Orbit Controls */}
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          maxPolarAngle={Math.PI / 2 - 0.05}
          minDistance={10}
          maxDistance={120}
          makeDefault
        />
      </Canvas>
    </div>
  );
}
