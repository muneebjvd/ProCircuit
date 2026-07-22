import * as THREE from 'three';
import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';

// Pre-allocated for animation
const _color = new THREE.Color();

export default function Stadium() {
  const wallRef = useRef<THREE.InstancedMesh>(null);
  const ledRef = useRef<THREE.InstancedMesh>(null);
  const wallCount = 120; // Reduced from 150
  const ledCount = 24; // Reduced from 40
  const frameCounter = useRef(0);

  function getOvalPos(t: number, r: number, sL: number) {
    const sP = sL * 2, cP = 2 * Math.PI * r, total = sP + cP;
    const d = t * total;
    if (d < sL) return { x: -sL/2 + d, z: r, angle: 0 };
    if (d < sL + cP/2) { const a = ((d - sL) / (cP/2)) * Math.PI; return { x: sL/2 + Math.sin(a) * r, z: Math.cos(a) * r, angle: -a }; }
    if (d < sL*2 + cP/2) return { x: sL/2 - (d - (sL + cP/2)), z: -r, angle: Math.PI };
    const a = Math.PI + ((d - (sL*2 + cP/2)) / (cP/2)) * Math.PI;
    return { x: -sL/2 + Math.sin(a) * r, z: Math.cos(a) * r, angle: -a };
  }

  useEffect(() => {
    if (!wallRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < wallCount; i++) {
      const { x, z, angle } = getOvalPos(i / wallCount, 160, 300);
      dummy.position.set(x, 25, z);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      wallRef.current.setMatrixAt(i, dummy.matrix);
    }
    wallRef.current.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    if (!ledRef.current) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ledCount; i++) {
      const { x, z, angle } = getOvalPos(i / ledCount, 155, 300);
      dummy.position.set(x, 30, z);
      dummy.rotation.y = angle + Math.PI;
      dummy.updateMatrix();
      ledRef.current.setMatrixAt(i, dummy.matrix);
      _color.setHSL((i / ledCount + 0.5) % 1, 1, 0.5);
      ledRef.current.setColorAt(i, _color);
    }
    ledRef.current.instanceMatrix.needsUpdate = true;
    if (ledRef.current.instanceColor) ledRef.current.instanceColor.needsUpdate = true;
  }, []);

  // LED animation: only update every 6th frame
  useFrame((state) => {
    frameCounter.current++;
    if (frameCounter.current % 6 !== 0 || !ledRef.current) return;
    const time = state.clock.elapsedTime;
    for (let i = 0; i < ledCount; i++) {
      _color.setHSL(((i / ledCount) + time * 0.05) % 1, 0.9, 0.55);
      ledRef.current.setColorAt(i, _color);
    }
    if (ledRef.current.instanceColor) ledRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={wallRef} args={[undefined, undefined, wallCount]} castShadow={false} receiveShadow frustumCulled={false}>
        <boxGeometry args={[18, 50, 20]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.1} />
      </instancedMesh>

      <instancedMesh ref={ledRef} args={[undefined, undefined, ledCount]} frustumCulled={false}>
        <planeGeometry args={[14, 8]} />
        <meshBasicMaterial side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Only 2 floodlight towers instead of 4 (performance) */}
      {[0, 0.5].map((t, i) => {
        const { x, z } = getOvalPos(t, 170, 300);
        return (
          <group key={`flood-${i}`} position={[x, 0, z]}>
            <mesh>
              <boxGeometry args={[2, 80, 2]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 42, 0]}>
              <boxGeometry args={[6, 3, 4]} />
              <meshBasicMaterial color="#fef3c7" />
            </mesh>
            <pointLight position={[0, 42, 0]} color="#fef3c7" intensity={600} distance={500} decay={1} />
          </group>
        );
      })}

      {/* Banners - no lights, just emissive */}
      {[0.25, 0.75].map((t, i) => {
        const { x, z, angle } = getOvalPos(t, 155, 300);
        const colors = ['#dc2626', '#2563eb'];
        return (
          <mesh key={`banner-${i}`} position={[x, 45, z]} rotation={[0, angle + Math.PI, 0]} frustumCulled={false}>
            <planeGeometry args={[20, 6]} />
            <meshBasicMaterial color={colors[i]} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}
