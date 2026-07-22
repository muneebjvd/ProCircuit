import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const STRAIGHT_LEN = 300;
const TRACK_RADIUS = 100;
const HALF_WIDTH = 13;

function getTrackPos(t: number): { x: number; z: number } {
  const sP = STRAIGHT_LEN * 2, cP = 2 * Math.PI * TRACK_RADIUS, total = sP + cP;
  const d = ((t % 1 + 1) % 1) * total;
  if (d < STRAIGHT_LEN) return { x: -STRAIGHT_LEN/2 + d, z: TRACK_RADIUS };
  if (d < STRAIGHT_LEN + cP/2) { const a = ((d - STRAIGHT_LEN) / (cP/2)) * Math.PI; return { x: STRAIGHT_LEN/2 + Math.sin(a) * TRACK_RADIUS, z: Math.cos(a) * TRACK_RADIUS }; }
  if (d < STRAIGHT_LEN*2 + cP/2) return { x: STRAIGHT_LEN/2 - (d - (STRAIGHT_LEN + cP/2)), z: -TRACK_RADIUS };
  const a = Math.PI + ((d - (STRAIGHT_LEN*2 + cP/2)) / (cP/2)) * Math.PI;
  return { x: -STRAIGHT_LEN/2 + Math.sin(a) * TRACK_RADIUS, z: Math.cos(a) * TRACK_RADIUS };
}

function rng(seed: number) { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }

interface ObsData { type: 'cone' | 'tire' | 'barrier' | 'boost'; pos: [number, number, number]; rot: number; }

export default function Obstacles() {
  const boostRefs = useRef<THREE.Mesh[]>([]);
  const frameCount = useRef(0);

  const obstacles = useMemo<ObsData[]>(() => {
    const items: ObsData[] = [];
    // Cones (15, reduced from 20)
    for (let i = 0; i < 15; i++) {
      const { x, z } = getTrackPos(i / 15);
      const off = (rng(i * 7) - 0.5) * HALF_WIDTH * 1.2;
      items.push({ type: 'cone', pos: [x + off * 0.3, 0.5, z + off * 0.5], rot: rng(i * 13) * Math.PI * 2 });
    }
    // Tires (6, reduced from 8)
    for (let i = 0; i < 6; i++) {
      const { x, z } = getTrackPos(0.22 + (i / 6) * 0.56);
      const off = (rng(i * 31 + 100) - 0.5) * HALF_WIDTH * 0.8;
      items.push({ type: 'tire', pos: [x + off * 0.2, 0.6, z + off * 0.3], rot: rng(i * 17 + 50) * Math.PI * 2 });
    }
    // Barriers (4, reduced from 6)
    for (let i = 0; i < 4; i++) {
      const { x, z } = getTrackPos(i / 4);
      const off = (rng(i * 41 + 200) > 0.5 ? 1 : -1) * HALF_WIDTH * 0.6;
      items.push({ type: 'barrier', pos: [x, 0.75, z + off], rot: rng(i * 23 + 70) * Math.PI });
    }
    // Boost pads (6)
    for (let i = 0; i < 6; i++) {
      const { x, z } = getTrackPos((i / 6) + 0.08);
      items.push({ type: 'boost', pos: [x, 0.05, z], rot: 0 });
    }
    return items;
  }, []);

  // Animate boost pads: every 4th frame only
  useFrame((state) => {
    frameCount.current++;
    if (frameCount.current % 4 !== 0) return;
    const time = state.clock.elapsedTime;
    boostRefs.current.forEach((mesh, i) => {
      if (mesh) {
        const mat = mesh.material as THREE.MeshBasicMaterial;
        const alpha = 0.5 + Math.sin(time * 3 + i) * 0.3;
        mat.opacity = alpha;
      }
    });
  });

  let boostIdx = 0;

  return (
    <group>
      {obstacles.map((obs, i) => {
        if (obs.type === 'cone') {
          return (
            <group key={i} position={obs.pos} rotation={[0, obs.rot, 0]}>
              <mesh castShadow><coneGeometry args={[0.4, 1, 6]} /><meshStandardMaterial color="#f97316" /></mesh>
              <mesh position={[0, 0.15, 0]}><coneGeometry args={[0.42, 0.25, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
              <mesh position={[0, -0.45, 0]}><boxGeometry args={[0.6, 0.1, 0.6]} /><meshBasicMaterial color="#f97316" /></mesh>
            </group>
          );
        }
        if (obs.type === 'tire') {
          return (
            <group key={i} position={obs.pos} rotation={[0, obs.rot, 0]}>
              {[0, 0.6, 1.2].map((y, j) => (
                <mesh key={j} castShadow position={[0, y, 0]} rotation={[Math.PI/2, 0, 0]}>
                  <torusGeometry args={[0.5, 0.25, 6, 12]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.95} />
                </mesh>
              ))}
            </group>
          );
        }
        if (obs.type === 'barrier') {
          return (
            <group key={i} position={obs.pos} rotation={[0, obs.rot, 0]}>
              <mesh castShadow><boxGeometry args={[4, 1.5, 0.8]} /><meshStandardMaterial color="#6b7280" roughness={0.9} /></mesh>
              <mesh position={[0, 0, 0.41]}><planeGeometry args={[4, 0.4]} /><meshBasicMaterial color="#fbbf24" /></mesh>
            </group>
          );
        }
        if (obs.type === 'boost') {
          const idx = boostIdx++;
          return (
            <group key={i} position={obs.pos}>
              <mesh ref={(el: THREE.Mesh | null) => { if (el) boostRefs.current[idx] = el; }} rotation={[-Math.PI/2, 0, 0]}>
                <planeGeometry args={[6, 8]} />
                <meshBasicMaterial color="#0ea5e9" transparent opacity={0.7} />
              </mesh>
              {[0, 1, 2].map(j => (
                <mesh key={j} position={[0, 0.02, -2 + j * 2]} rotation={[-Math.PI/2, 0, 0]}>
                  <planeGeometry args={[3, 1]} />
                  <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} />
                </mesh>
              ))}
            </group>
          );
        }
        return null;
      })}
    </group>
  );
}
