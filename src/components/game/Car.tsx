import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';
import * as THREE from 'three';
import useChaseCamera from './ChaseCamera';
import { initAudio, updateEngineSound, playCollisionSound, playBoostSound, playBrakeSound, playConeHitSound, playLapSound } from '@/lib/AudioEngine';

// Pre-allocated vectors (NEVER create inside useFrame)
const _forward = new THREE.Vector3();
const _euler = new THREE.Euler();

// Track constants (shared with collision code)
const STRAIGHT_LEN = 300;
const TRACK_RADIUS = 100;
const HALF_WIDTH = 13;
const OUTER_R = TRACK_RADIUS + HALF_WIDTH;
const INNER_R = TRACK_RADIUS - HALF_WIDTH;

// Obstacle positions (pre-computed, matching Obstacles.tsx placement)
function getTrackPos(t: number): { x: number; z: number } {
  const sP = STRAIGHT_LEN * 2;
  const cP = 2 * Math.PI * TRACK_RADIUS;
  const total = sP + cP;
  const d = ((t % 1 + 1) % 1) * total;
  if (d < STRAIGHT_LEN) return { x: -STRAIGHT_LEN/2 + d, z: TRACK_RADIUS };
  if (d < STRAIGHT_LEN + cP/2) {
    const a = ((d - STRAIGHT_LEN) / (cP/2)) * Math.PI;
    return { x: STRAIGHT_LEN/2 + Math.sin(a) * TRACK_RADIUS, z: Math.cos(a) * TRACK_RADIUS };
  }
  if (d < STRAIGHT_LEN*2 + cP/2) {
    return { x: STRAIGHT_LEN/2 - (d - (STRAIGHT_LEN + cP/2)), z: -TRACK_RADIUS };
  }
  const a = Math.PI + ((d - (STRAIGHT_LEN*2 + cP/2)) / (cP/2)) * Math.PI;
  return { x: -STRAIGHT_LEN/2 + Math.sin(a) * TRACK_RADIUS, z: Math.cos(a) * TRACK_RADIUS };
}

// Deterministic RNG matching Obstacles.tsx
function rng(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

export default function Car() {
  const carRef = useRef<THREE.Group>(null);
  const visualsRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Group>(null);
  const brakeLightLRef = useRef<THREE.Mesh>(null);
  const brakeLightRRef = useRef<THREE.Mesh>(null);
  const exhaustRef = useRef<THREE.Mesh>(null);
  const lastZ = useRef(0);
  const carSpeed = useRef(0);
  const audioStarted = useRef(false);
  const lastBrakeSound = useRef(0);
  const obstacleHitCooldown = useRef<Set<number>>(new Set());

  const maxSpeed = 25;
  const accelRate = 15;
  const brakeRate = 30;
  const drag = 5;
  const wheelRadius = 0.4;
  const trackHeight = -0.1 + wheelRadius;

  // Pre-compute obstacle collision positions once
  const obstaclePositions = useMemo(() => {
    const positions: { x: number; z: number; type: string; radius: number }[] = [];
    // Cones (15)
    for (let i = 0; i < 15; i++) {
      const { x, z } = getTrackPos(i / 15);
      const offset = (rng(i * 7) - 0.5) * HALF_WIDTH * 1.2;
      positions.push({ x: x + offset * 0.3, z: z + offset * 0.5, type: 'cone', radius: 1.5 });
    }
    // Tire stacks (6)
    for (let i = 0; i < 6; i++) {
      const { x, z } = getTrackPos(0.22 + (i / 6) * 0.56);
      const offset = (rng(i * 31 + 100) - 0.5) * HALF_WIDTH * 0.8;
      positions.push({ x: x + offset * 0.2, z: z + offset * 0.3, type: 'tire', radius: 2 });
    }
    // Barriers (4)
    for (let i = 0; i < 4; i++) {
      const { x, z } = getTrackPos(i / 4);
      const offset = (rng(i * 41 + 200) > 0.5 ? 1 : -1) * HALF_WIDTH * 0.6;
      positions.push({ x, z: z + offset, type: 'barrier', radius: 3 });
    }
    // Boost pads (6)
    for (let i = 0; i < 6; i++) {
      const { x, z } = getTrackPos((i / 6) + 0.08);
      positions.push({ x, z, type: 'boost', radius: 5 });
    }
    return positions;
  }, []);

  useChaseCamera(carRef);

  // Start audio on first interaction
  useEffect(() => {
    const start = () => { if (!audioStarted.current) { initAudio(); audioStarted.current = true; } };
    window.addEventListener('click', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => { window.removeEventListener('click', start); window.removeEventListener('keydown', start); };
  }, []);

  useFrame((_, delta) => {
    if (!carRef.current || !visualsRef.current || !wheelsRef.current) return;

    const state = useGameStore.getState();
    const { steering, acceleration, brake, handVisible, isBoosting, boostTimer } = state;
    const setGameInfo = state.setGameInfo;

    // Boost timer
    let boostMul = 1;
    if (isBoosting && boostTimer > 0) {
      boostMul = 1.8;
      const newTimer = boostTimer - delta;
      if (newTimer <= 0) setGameInfo({ isBoosting: false, boostTimer: 0 });
      else setGameInfo({ boostTimer: newTimer });
    }

    // ENGINE
    if (handVisible) {
      if (brake > 0.5) {
        carSpeed.current -= brakeRate * delta;
        // Brake sound
        if (carSpeed.current > 3 && performance.now() - lastBrakeSound.current > 500) {
          playBrakeSound();
          lastBrakeSound.current = performance.now();
        }
      } else {
        carSpeed.current += acceleration * accelRate * boostMul * delta;
      }
    }

    // Drag
    if (carSpeed.current > 0) {
      carSpeed.current -= drag * delta;
      if (carSpeed.current < 0) carSpeed.current = 0;
    } else if (carSpeed.current < 0) {
      carSpeed.current += drag * delta;
      if (carSpeed.current > 0) carSpeed.current = 0;
    }

    carSpeed.current = THREE.MathUtils.clamp(carSpeed.current, -maxSpeed / 3, maxSpeed * boostMul);
    const speed = Math.abs(carSpeed.current);
    setGameInfo({ speed: speed * 2 });

    // Audio update
    updateEngineSound(speed, acceleration, isBoosting);

    // STEERING
    if (speed > 1) {
      const speedRatio = speed / maxSpeed;
      const turnRate = 1.0 + (1 - speedRatio) * 1.5;
      const dir = carSpeed.current > 0 ? -1 : 1;
      carRef.current.rotation.y += steering * turnRate * delta * dir;
    }

    // MOVEMENT (reuse pre-allocated vectors)
    _euler.set(0, carRef.current.rotation.y, 0);
    _forward.set(0, 0, -1).applyEuler(_euler);
    carRef.current.position.addScaledVector(_forward, carSpeed.current * delta);
    carRef.current.position.y = trackHeight;

    // WALL COLLISION
    const pos = carRef.current.position;
    let hitWall = false;

    if (Math.abs(pos.x) <= STRAIGHT_LEN / 2) {
      if (pos.z > 0) {
        if (pos.z > OUTER_R) { pos.z = OUTER_R; hitWall = true; }
        if (pos.z < INNER_R) { pos.z = INNER_R; hitWall = true; }
      } else {
        if (pos.z < -OUTER_R) { pos.z = -OUTER_R; hitWall = true; }
        if (pos.z > -INNER_R) { pos.z = -INNER_R; hitWall = true; }
      }
    } else {
      const cx = pos.x > 0 ? STRAIGHT_LEN / 2 : -STRAIGHT_LEN / 2;
      const dx = pos.x - cx;
      const dz = pos.z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist > OUTER_R) {
        pos.x = cx + (dx / dist) * OUTER_R; pos.z = (dz / dist) * OUTER_R; hitWall = true;
      } else if (dist < INNER_R) {
        pos.x = cx + (dx / dist) * INNER_R; pos.z = (dz / dist) * INNER_R; hitWall = true;
      }
    }

    if (hitWall) {
      carSpeed.current *= 0.75;
      playCollisionSound();
    }
    setGameInfo({ hitWall });

    // OBSTACLE COLLISION
    const now = performance.now();
    for (let i = 0; i < obstaclePositions.length; i++) {
      const obs = obstaclePositions[i];
      const dx = pos.x - obs.x;
      const dz = pos.z - obs.z;
      const distSq = dx * dx + dz * dz;
      const rSq = obs.radius * obs.radius;

      if (distSq < rSq) {
        if (obs.type === 'boost') {
          if (!isBoosting) {
            setGameInfo({ isBoosting: true, boostTimer: 2.0 });
            playBoostSound();
          }
        } else if (!obstacleHitCooldown.current.has(i)) {
          // Obstacle hit
          obstacleHitCooldown.current.add(i);
          setTimeout(() => obstacleHitCooldown.current.delete(i), 2000);
          
          if (obs.type === 'cone') {
            carSpeed.current *= 0.92;
            playConeHitSound();
          } else if (obs.type === 'tire') {
            carSpeed.current *= 0.85;
            playCollisionSound();
          } else if (obs.type === 'barrier') {
            carSpeed.current *= 0.6;
            playCollisionSound();
          }
        }
      }
    }

    // VISUALS
    visualsRef.current.rotation.z = THREE.MathUtils.lerp(visualsRef.current.rotation.z, steering * 0.12, 0.08);
    const pitchTarget = brake > 0.5 ? 0.04 : -acceleration * 0.02;
    visualsRef.current.rotation.x = THREE.MathUtils.lerp(visualsRef.current.rotation.x, pitchTarget, 0.08);
    
    const suspY = hitWall ? 0.15 : 0;
    visualsRef.current.position.y = THREE.MathUtils.lerp(visualsRef.current.position.y, suspY, hitWall ? 0.5 : 0.15);

    // Wheel spin (direct index, no forEach)
    const wheels = wheelsRef.current.children;
    const spinRate = carSpeed.current * delta * 0.4;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].children[0].rotation.x -= spinRate;
    }
    wheels[0].rotation.y = -steering * 0.5;
    wheels[1].rotation.y = -steering * 0.5;

    // Brake lights
    if (brakeLightLRef.current && brakeLightRRef.current) {
      const mat = brakeLightLRef.current.material as THREE.MeshStandardMaterial;
      const mat2 = brakeLightRRef.current.material as THREE.MeshStandardMaterial;
      const intensity = brake > 0.5 ? 8 : 1.5;
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, intensity, 0.15);
      mat2.emissiveIntensity = mat.emissiveIntensity; // Same value, skip second lerp
    }

    // Exhaust
    if (exhaustRef.current) {
      const show = acceleration > 0.3 || isBoosting;
      const tgt = show ? (isBoosting ? 2.5 : 1.0) : 0.01;
      const s = exhaustRef.current.scale;
      s.z = THREE.MathUtils.lerp(s.z, tgt, 0.15);
      s.x = THREE.MathUtils.lerp(s.x, show ? 0.8 : 0.01, 0.15);
      s.y = s.x; // Symmetric
      if (show) { s.x *= 0.9 + Math.random() * 0.2; s.y = s.x; }
    }

    // LAP LOGIC
    if (pos.x < 0 && lastZ.current > 0 && pos.z <= 0) {
      const { lap, lapTime, bestLapTime } = useGameStore.getState();
      const newBest = lapTime > 0 && lapTime < bestLapTime ? lapTime : bestLapTime;
      setGameInfo({ lap: lap + 1, bestLapTime: newBest, lapTime: 0 });
      playLapSound();
    } else {
      setGameInfo({ lapTime: useGameStore.getState().lapTime + delta });
    }
    lastZ.current = pos.z;
  });

  return (
    <group ref={carRef} position={[0, 0.3, 100]} rotation={[0, -Math.PI / 2, 0]}>
      <group ref={visualsRef}>
        {/* Main Body */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[2.2, 0.8, 5]} />
          <meshStandardMaterial color="#dc2626" roughness={0.15} metalness={0.85} />
        </mesh>
        {/* Body stripe */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[2.22, 0.15, 5.02]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} roughness={0.3} />
        </mesh>
        {/* Cockpit */}
        <mesh position={[0, 1.1, -0.5]} castShadow>
          <boxGeometry args={[1.8, 0.5, 2.5]} />
          <meshStandardMaterial color="#020617" roughness={0.05} metalness={0.95} />
        </mesh>
        {/* Spoiler */}
        <mesh position={[0, 1.2, 2.2]} castShadow>
          <boxGeometry args={[2.4, 0.1, 0.6]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Spoiler Supports */}
        <mesh position={[0.9, 1.0, 2.2]}><boxGeometry args={[0.1, 0.3, 0.1]} /><meshStandardMaterial color="#334155" /></mesh>
        <mesh position={[-0.9, 1.0, 2.2]}><boxGeometry args={[0.1, 0.3, 0.1]} /><meshStandardMaterial color="#334155" /></mesh>
        {/* Front Bumper */}
        <mesh position={[0, 0.3, -2.6]}><boxGeometry args={[2.3, 0.3, 0.15]} /><meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} /></mesh>
        {/* Rear Diffuser */}
        <mesh position={[0, 0.2, 2.55]}><boxGeometry args={[2.0, 0.25, 0.15]} /><meshStandardMaterial color="#111827" metalness={0.6} roughness={0.4} /></mesh>

        {/* Headlights */}
        <mesh position={[0.8, 0.6, -2.55]}><boxGeometry args={[0.5, 0.2, 0.1]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={5} /></mesh>
        <mesh position={[-0.8, 0.6, -2.55]}><boxGeometry args={[0.5, 0.2, 0.1]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={5} /></mesh>
        {/* Single headlight beam instead of 2 point lights */}
        <spotLight position={[0, 0.6, -3]} target-position={[0, 0, -20]} color="#fffbe6" intensity={30} distance={40} angle={0.5} penumbra={0.8} />

        {/* Brake Lights */}
        <mesh ref={brakeLightLRef} position={[0.8, 0.6, 2.55]}><boxGeometry args={[0.5, 0.2, 0.1]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5} /></mesh>
        <mesh ref={brakeLightRRef} position={[-0.8, 0.6, 2.55]}><boxGeometry args={[0.5, 0.2, 0.1]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5} /></mesh>

        {/* Exhaust Flame */}
        <mesh ref={exhaustRef} position={[0.4, 0.25, 2.7]} scale={[0.01, 0.01, 0.01]}>
          <coneGeometry args={[0.3, 1.5, 6]} />
          <meshBasicMaterial color="#f97316" transparent opacity={0.8} />
        </mesh>
        
        {/* Wheels */}
        <group ref={wheelsRef}>
          <group position={[-1.2, 0.1, -1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.4, 0.4, 0.35, 12]} /><meshStandardMaterial color="#0f172a" roughness={0.95} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.19, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.02, 6]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.2} /></mesh>
          </group>
          <group position={[1.2, 0.1, -1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.4, 0.4, 0.35, 12]} /><meshStandardMaterial color="#0f172a" roughness={0.95} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[0.19, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.02, 6]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.2} /></mesh>
          </group>
          <group position={[-1.2, 0.1, 1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 0.45, 12]} /><meshStandardMaterial color="#0f172a" roughness={0.95} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[-0.24, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.02, 6]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.2} /></mesh>
          </group>
          <group position={[1.2, 0.1, 1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 0.45, 12]} /><meshStandardMaterial color="#0f172a" roughness={0.95} /></mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[0.24, 0, 0]}><cylinderGeometry args={[0.25, 0.25, 0.02, 6]} /><meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.2} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
