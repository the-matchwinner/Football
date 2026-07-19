import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CameraControllerProps {
  focusTarget: [number, number, number] | null;
  reducedMotion?: boolean;
}

export function CameraController({ focusTarget, reducedMotion = false }: CameraControllerProps) {
  const { camera } = useThree();
  const currentTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const tempTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

  // Set initial camera position on mount
  useEffect(() => {
    camera.position.set(0, 48, 60);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  useFrame(() => {
    // Slower, smoother cinematic flight glide speed
    const lerpSpeed = reducedMotion ? 1.0 : 0.011; 

    if (focusTarget) {
      // Smoothly track current target coordinate
      tempTarget.current.set(focusTarget[0], focusTarget[1], focusTarget[2]);
      currentTarget.current.lerp(tempTarget.current, lerpSpeed);

      // Static surveillance focus position (no random rotation or height waving)
      const targetCamX = focusTarget[0] + 18;
      const targetCamY = focusTarget[1] + 15;
      const targetCamZ = focusTarget[2] + 20;

      const targetCamPos = new THREE.Vector3(targetCamX, targetCamY, targetCamZ);

      // Lerp camera position
      camera.position.lerp(targetCamPos, lerpSpeed);
      camera.lookAt(currentTarget.current);
    } else {
      // Return to overview mode
      tempTarget.current.set(0, 0, 0);
      currentTarget.current.lerp(tempTarget.current, lerpSpeed);

      // Static overview position (completely still, no auto-orbit)
      const targetCamPos = new THREE.Vector3(0, 48, 60);
      camera.position.lerp(targetCamPos, lerpSpeed);

      camera.lookAt(currentTarget.current);
    }
  });

  return null;
}
