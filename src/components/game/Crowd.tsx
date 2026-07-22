import * as THREE from 'three';
import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';

// Pre-allocated
const _dummy = new THREE.Object3D();

export default function Crowd() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = 1200; // Reduced from 2000 for perf
  const baseY = useRef<Float32Array>(new Float32Array(count));
  const frameCounter = useRef(0);

  useEffect(() => {
    if (!meshRef.current) return;
    const sL = 300, cR = 145;
    const sP = sL * 2, cP = 2 * Math.PI * cR, total = sP + cP;

    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const d = (i / count) * total;
      let x = 0, z = 0, angle = 0;

      if (d < sL) { z = cR; x = -sL/2 + d; angle = 0; }
      else if (d < sL + cP/2) { const a = ((d - sL) / (cP/2)) * Math.PI; x = sL/2 + Math.sin(a) * cR; z = Math.cos(a) * cR; angle = -a; }
      else if (d < sL*2 + cP/2) { z = -cR; x = sL/2 - (d - (sL + cP/2)); angle = Math.PI; }
      else { const a = Math.PI + ((d - (sL*2 + cP/2)) / (cP/2)) * Math.PI; x = -sL/2 + Math.sin(a) * cR; z = Math.cos(a) * cR; angle = -a; }

      const tier = Math.floor(Math.random() * 6); // 6 tiers instead of 8
      const push = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0,1,0), angle);
      x += push.x * (tier * 2 + 6);
      z += push.z * (tier * 2 + 6);
      const y = tier * 2.5 + 3;
      baseY.current[i] = y;

      _dummy.position.set(x, y, z);
      _dummy.rotation.y = angle + Math.PI;
      const s = 0.7 + Math.random() * 0.3;
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, _dummy.matrix);

      color.setHSL(Math.random(), 0.7, 0.55);
      meshRef.current.setColorAt(i, color);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, []);

  // Wave: only update every 10th frame, every 8th member
  useFrame((state) => {
    frameCounter.current++;
    if (frameCounter.current % 10 !== 0 || !meshRef.current) return;
    const time = state.clock.elapsedTime;
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    for (let i = 0; i < count; i += 8) {
      meshRef.current.getMatrixAt(i, mat);
      mat.decompose(pos, quat, scale);
      const wave = Math.sin(time * 2 + i * 0.04) * 0.6;
      pos.y = baseY.current[i] + Math.max(0, wave);
      mat.compose(pos, quat, scale);
      meshRef.current.setMatrixAt(i, mat);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.5, 1.5, 0.5]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}
