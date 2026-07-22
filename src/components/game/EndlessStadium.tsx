import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RigidBody } from '@react-three/rapier';
import { useGameStore } from '@/store/gameStore';

export default function EndlessStadium() {
  const CHUNK_LENGTH = 200;
  const CHUNK_COUNT = 5;
  const { topSpeed } = useGameStore();
  const chunksRef = useRef<THREE.Group>(null);
  const obstaclesRef = useRef<any[]>([]);

  // Simple procedural generation
  const initialChunks = useMemo(() => {
    return Array.from({ length: CHUNK_COUNT }).map((_, i) => ({
      id: i,
      zOffset: -i * CHUNK_LENGTH,
      obstacles: Array.from({ length: 3 }).map(() => ({
        x: (Math.random() - 0.5) * 30,
        z: -Math.random() * CHUNK_LENGTH
      }))
    }));
  }, []);

  useFrame((state, delta) => {
    if (!chunksRef.current) return;
    
    // Move chunks towards the camera (Treadmill effect)
    const speed = useGameStore.getState().topSpeed;
    if (speed <= 0) return;

    chunksRef.current.children.forEach((chunk) => {
      chunk.position.z += speed * delta;
      
      // Recycle chunk when it passes the camera
      if (chunk.position.z > CHUNK_LENGTH) {
        chunk.position.z -= CHUNK_LENGTH * CHUNK_COUNT;
        // In a full implementation, we'd randomize obstacles here
      }
    });
  });

  return (
    <group>
      {/* Invisible Physics Floor (Static) */}
      <RigidBody type="fixed" position={[0, -1, 0]} friction={0.1}>
        <mesh visible={false}>
          <boxGeometry args={[100, 2, 1000]} />
        </mesh>
      </RigidBody>

      {/* Moving Visual Chunks */}
      <group ref={chunksRef}>
        {initialChunks.map((chunk, i) => (
          <group key={chunk.id} position={[0, 0, chunk.zOffset]}>
            {/* Track Asphalt */}
            <mesh position={[0, -0.9, -CHUNK_LENGTH / 2]} receiveShadow>
              <boxGeometry args={[40, 0.1, CHUNK_LENGTH]} />
              <meshStandardMaterial color="#222" roughness={0.8} />
            </mesh>

            {/* Stadium Grandstands (Left) */}
            <mesh position={[-40, 5, -CHUNK_LENGTH / 2]} rotation={[0, 0, Math.PI / 6]} receiveShadow>
              <boxGeometry args={[20, 20, CHUNK_LENGTH]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>

            {/* Stadium Grandstands (Right) */}
            <mesh position={[40, 5, -CHUNK_LENGTH / 2]} rotation={[0, 0, -Math.PI / 6]} receiveShadow>
              <boxGeometry args={[20, 20, CHUNK_LENGTH]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>

            {/* LED Strips */}
            <mesh position={[-28, 2, -CHUNK_LENGTH / 2]}>
              <boxGeometry args={[1, 1, CHUNK_LENGTH]} />
              <meshBasicMaterial color="#3b82f6" />
            </mesh>
            <mesh position={[28, 2, -CHUNK_LENGTH / 2]}>
              <boxGeometry args={[1, 1, CHUNK_LENGTH]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>

            {/* Moving Obstacles (Visual only for now, physics will be added in integration) */}
            {chunk.obstacles.map((obs, j) => (
              <mesh key={j} position={[obs.x, 0, obs.z]} castShadow receiveShadow>
                <boxGeometry args={[3, 2, 3]} />
                <meshStandardMaterial color="#f59e0b" roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}
