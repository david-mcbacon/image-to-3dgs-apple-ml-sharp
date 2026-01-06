import { Canvas, useThree } from "@react-three/fiber";
import { SplatMesh } from "./splat-mesh";
import { SparkRenderer } from "./spark-renderer";
import { SparkControls } from "./spark-controls";
import { useMemo, useRef } from "react";
import { useRevealAnimation } from "../hooks/use-reveal-animation";

/**
 * Separate `Scene` component to be used in the React Three Fiber `Canvas` component so that we can use React Three Fiber hooks like `useThree`
 */
function Scene() {
  const renderer = useThree((state) => state.gl);
  const meshRef = useRef(null);

  // Use the shared reveal animation
  useRevealAnimation(meshRef);

  // Memoize the elements inside the `<SparkRenderer />` `args` prop so that we don't re-create the `<SparkRenderer />` on every render
  const sparkRendererArgs = useMemo(() => {
    return { renderer };
  }, [renderer]);

  // Memoize the `SplatMesh` `args` prop so that we don't re-create the `SplatMesh` on every render
  const splatMeshArgs = useMemo(
    () => ({
      url: "/ff-water-tunnel.splat",
    }),
    []
  );

  return (
    <>
      <SparkControls />
      <SparkRenderer args={[sparkRendererArgs]}>
        {/* This particular splat mesh is upside down */}
        <group rotation={[Math.PI, 0, 0]}>
          <SplatMesh scale={1} ref={meshRef} args={[splatMeshArgs]} />
        </group>
      </SparkRenderer>
    </>
  );
}

export default function SparkR3F() {
  return (
    <Canvas
      gl={{ antialias: false }}
      camera={{ position: [0, 0, 0], fov: 50 }}
      style={{ width: "100%", height: "100vh" }}
    >
      <Scene />
    </Canvas>
  );
}
