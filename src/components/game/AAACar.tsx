import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import { useGameStore } from '@/store/gameStore';
import * as THREE from 'three';

export default function AAACar() {
  const rbRef = useRef<RapierRigidBody>(null);
  const visualsRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!rbRef.current || !visualsRef.current || !wheelsRef.current) return;

    const { steering, acceleration, brake, handVisible } = useGameStore.getState();
    const setGameInfo = useGameStore.getState().setGameInfo;

    // AAA Treadmill Mechanics: The car stays near Z=0, but moves left/right.
    // Acceleration increases the global 'topSpeed' which moves the world.
    
    let speed = useGameStore.getState().topSpeed;
    const isBraking = brake < 0.5;
    
    // Auto-brake if no hand
    if (!handVisible) {
      speed -= 50 * delta;
    } else {
      if (isBraking) {
        speed -= 80 * delta;
      } else {
        speed += acceleration * 40 * delta;
      }
    }

    // Clamp speed
    speed = THREE.MathUtils.clamp(speed, 0, 150);
    setGameInfo({ topSpeed: speed, distance: useGameStore.getState().distance + speed * delta });

    // Steering (Left/Right movement)
    // Since car is physical, we apply impulses or velocities to move it left/right
    const currentVel = rbRef.current.linvel();
    const targetXVel = -steering * speed * 0.4;
    rbRef.current.setLinvel({ x: targetXVel, y: currentVel.y, z: 0 }, true);

    // Visual Roll (Body roll during turns)
    visualsRef.current.rotation.z = THREE.MathUtils.lerp(visualsRef.current.rotation.z, steering * 0.15, 0.1);
    
    // Wheel Spin & Steer
    wheelsRef.current.children.forEach(wheelGroup => {
      wheelGroup.children[0].rotation.x -= speed * delta * 0.5; // Spin
    });
    // Front wheels steer
    wheelsRef.current.children[0].rotation.y = -steering * 0.5;
    wheelsRef.current.children[1].rotation.y = -steering * 0.5;
  });

  return (
    <RigidBody ref={rbRef} colliders="cuboid" mass={1500} position={[0, 1, 0]} lockRotations>
      <group ref={visualsRef}>
        {/* AAA Sports Car Body */}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[2.2, 0.8, 5]} />
          <meshStandardMaterial color="#0ea5e9" roughness={0.2} metalness={0.8} />
        </mesh>
        {/* Cockpit */}
        <mesh position={[0, 1.1, -0.5]} castShadow>
          <boxGeometry args={[1.8, 0.5, 2.5]} />
          <meshStandardMaterial color="#111827" roughness={0.1} metalness={0.9} />
        </mesh>
        {/* Spoiler */}
        <mesh position={[0, 1.2, 2.2]} castShadow>
          <boxGeometry args={[2.4, 0.1, 0.6]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        
        {/* Wheels */}
        <group ref={wheelsRef}>
          {/* Front Left */}
          <group position={[-1.2, 0.3, -1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.4, 0.4, 0.4, 32]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>
          </group>
          {/* Front Right */}
          <group position={[1.2, 0.3, -1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.4, 0.4, 0.4, 32]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>
          </group>
          {/* Rear Left */}
          <group position={[-1.2, 0.3, 1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.45, 0.45, 0.5, 32]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>
          </group>
          {/* Rear Right */}
          <group position={[1.2, 0.3, 1.8]}>
            <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.45, 0.45, 0.5, 32]} />
              <meshStandardMaterial color="#0f172a" roughness={0.9} />
            </mesh>
          </group>
        </group>
      </group>
    </RigidBody>
  );
}
