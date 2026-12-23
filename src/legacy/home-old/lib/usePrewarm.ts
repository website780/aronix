"use client";

import { useEffect } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

/**
 * Call inside a drei <View>'s scene. A view only draws once its section is on
 * screen, so its first frame would compile every shader and upload every
 * texture mid-scroll (a visible hitch). This does that work ahead, while the
 * page is idle: shaders compile in the background (KHR_parallel_shader_compile
 * where the GPU has it) and textures go up to the GPU.
 */
export function usePrewarm(delay = 600) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  useEffect(() => {
    let cancelled = false;
    const idle =
      window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1) as unknown as number);
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    let handle = 0;
    const timer = window.setTimeout(() => {
      handle = idle(
        () => {
          if (cancelled) return;
          gl.compileAsync(scene, camera)
            .then(() => {
              if (cancelled) return;
              scene.traverse((o) => {
                const mats = (o as THREE.Mesh).material;
                if (!mats) return;
                for (const m of Array.isArray(mats) ? mats : [mats]) {
                  for (const v of Object.values(m)) if (v instanceof THREE.Texture) gl.initTexture(v);
                }
              });
            })
            .catch(() => {
              /* the first frame compiles instead */
            });
        },
        { timeout: 3000 },
      );
    }, delay);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (handle) cancelIdle(handle);
    };
  }, [gl, scene, camera, delay]);
}
