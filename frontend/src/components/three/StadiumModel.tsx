import { Component, Suspense } from "react";
import type { ReactNode } from "react";
import { useGLTF } from "@react-three/drei";
import { ProceduralStadium } from "./ProceduralStadium";
import type { VenueMetadata } from "../../utils/venueRegistry";

// Error Boundary to handle GLB load failures and fallback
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
    console.warn("GLTF model failed to load, falling back to procedural wireframe stadium:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Inner component that loads GLTF model
function GLTFModelLoader({
  modelPath,
  scale = 1.0,
}: {
  modelPath: string;
  scale?: number;
}) {
  // Pre-fetch/suspend load GLTF asset
  const { scene } = useGLTF(modelPath);

  return (
    <primitive
      object={scene}
      scale={[scale * 10, scale * 10, scale * 10]}
      position={[0, 0, 0]}
      castShadow
      receiveShadow
    />
  );
}

interface StadiumModelProps {
  metadata: VenueMetadata;
  hoveredEntity: string | null;
  onHoverEntity: (id: string | null) => void;
  onClickEntity: (id: string) => void;
}

export function StadiumModel({
  metadata,
  hoveredEntity,
  onHoverEntity,
  onClickEntity,
}: StadiumModelProps) {
  const scale = metadata.id === "wembley" ? 1.1 : metadata.id === "camp_nou" ? 1.2 : 1.0;

  const proceduralFallback = (
    <ProceduralStadium
      metadata={metadata}
      hoveredEntity={hoveredEntity}
      onHoverEntity={onHoverEntity}
      onClickEntity={onClickEntity}
    />
  );

  return (
    <GLTFErrorBoundary fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <group>
          {/* Attempt to load real GLB model */}
          <GLTFModelLoader modelPath={metadata.modelPath} scale={scale} />
          
          {/* Wireframe interactive stand geometry matching positions */}
          <ProceduralStadium
            metadata={metadata}
            hoveredEntity={hoveredEntity}
            onHoverEntity={onHoverEntity}
            onClickEntity={onClickEntity}
          />
        </group>
      </Suspense>
    </GLTFErrorBoundary>
  );
}
