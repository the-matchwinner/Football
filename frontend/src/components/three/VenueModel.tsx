import { Component, Suspense } from "react";
import type { ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import { ProceduralStadeDeFrance } from "./ProceduralStadeDeFrance";
import type { StadiumMetadata } from "../../hooks/useMetadataLoader";
import type { StadiumState } from "../../types";

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class GLTFErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.warn("GLTF model failed to load, falling back to procedural Stade de France:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function GLTFModelLoader({ modelPath }: { modelPath: string }) {
  const { scene } = useGLTF(modelPath);
  return <primitive object={scene} scale={[10, 10, 10]} position={[0, 0, 0]} castShadow receiveShadow />;
}

interface VenueModelProps {
  metadata: StadiumMetadata;
  stadiumState: StadiumState;
  hoveredEntity: string | null;
  focusedEntity: string | null;
  activeLayers: string[];
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function VenueModel({
  metadata,
  stadiumState,
  hoveredEntity,
  focusedEntity,
  activeLayers,
  onHoverEntity,
  onClickEntity,
}: VenueModelProps) {
  // Path to GLB file
  const modelPath = `/assets/stadiums/${metadata.stadiumId}.glb`;

  const proceduralFallback = (
    <ProceduralStadeDeFrance
      metadata={metadata}
      stadiumState={stadiumState}
      hoveredEntity={hoveredEntity}
      focusedEntity={focusedEntity}
      activeLayers={activeLayers}
      onHoverEntity={onHoverEntity}
      onClickEntity={onClickEntity}
    />
  );

  return (
    <GLTFErrorBoundary fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <group>
          {/* Load external GLB geometry if present */}
          <GLTFModelLoader modelPath={modelPath} />
          
          {/* Still overlay procedural stands for raycasting interactive geometry and conformed heatmaps */}
          <ProceduralStadeDeFrance
            metadata={metadata}
            stadiumState={stadiumState}
            hoveredEntity={hoveredEntity}
            focusedEntity={focusedEntity}
            activeLayers={activeLayers}
            onHoverEntity={onHoverEntity}
            onClickEntity={onClickEntity}
          />
        </group>
      </Suspense>
    </GLTFErrorBoundary>
  );
}
