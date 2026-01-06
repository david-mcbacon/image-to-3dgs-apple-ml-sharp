import { useEffect, useRef } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { SparkControls as SparkSparkControls } from "@sparkjsdev/spark";
/**
 * React Three Fiber component wrapper for SparkControls
 * This component handles FPS movement and pointer controls for navigating 3D space
 */
export function SparkControls() {
  const { gl, camera } = useThree();
  const controlsRef = useRef(null);

  // Initialize SparkControls with the canvas element
  useEffect(() => {
    const canvas = gl.domElement;
    if (canvas && !controlsRef.current) {
      controlsRef.current = new SparkSparkControls({ canvas });
    }

    return () => {
      // Cleanup if needed
      controlsRef.current = null;
    };
  }, [gl]);

  // Update controls in the animation loop
  useFrame(() => {
    if (controlsRef.current) {
      controlsRef.current.update(camera);
    }
  });

  return null; // This component doesn't render anything
}
