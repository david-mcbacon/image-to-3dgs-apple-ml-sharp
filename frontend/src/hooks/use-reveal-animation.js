import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useEffect, useState } from "react";
import { dyno } from "@sparkjsdev/spark";

export function useRevealAnimation(meshRef, speed = 4, manualT = undefined) {
  const [splatLoaded, setSplatLoaded] = useState(false);
  const animateT = useMemo(() => dyno.dynoFloat(0), []);
  const baseTimeRef = useRef(0);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const setupModifier = async () => {
      await mesh.loaded;
      setSplatLoaded(true);

      mesh.objectModifier = dyno.dynoBlock(
        { gsplat: dyno.Gsplat },
        { gsplat: dyno.Gsplat },
        ({ gsplat }) => {
          const d = new dyno.Dyno({
            inTypes: { gsplat: dyno.Gsplat, t: "float" },
            outTypes: { gsplat: dyno.Gsplat },
            statements: ({ inputs, outputs }) =>
              dyno.unindentLines(`
              ${outputs.gsplat} = ${inputs.gsplat};
              float t = ${inputs.t};
              vec3 scales = ${inputs.gsplat}.scales;
              vec3 localPos = ${inputs.gsplat}.center;
              float l = length(localPos.xz);
              
              // Spread Effect: Gentle radial emergence with scaling
              float tt = t*t*.4+.5;
              localPos.xz *= min(1.,.3+max(0.,tt*.4));
              ${outputs.gsplat}.center = localPos;
              ${outputs.gsplat}.scales = max(mix(vec3(0.0),scales,min(tt-7.-l*2.5,1.)),mix(vec3(0.0),scales*.2,min(tt-1.-l*2.,1.)));
              ${outputs.gsplat}.rgba = mix(vec4(.3),${inputs.gsplat}.rgba,clamp(tt-l*2.5-3.,0.,1.));
            `),
          });

          gsplat = d.apply({
            gsplat,
            t: animateT,
          }).gsplat;

          return { gsplat };
        }
      );

      mesh.updateGenerator();
    };

    setupModifier();
  }, [meshRef, animateT]);

  useFrame((_state, delta) => {
    if (splatLoaded && meshRef.current) {
      if (manualT === undefined) {
        baseTimeRef.current += delta * speed;
        animateT.value = baseTimeRef.current;
      }
      meshRef.current.updateVersion();
    }
  });

  return { splatLoaded, animateT };
}
