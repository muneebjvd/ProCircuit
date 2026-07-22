import { useFrame } from '@react-three/fiber';
import { useGameStore } from '@/store/gameStore';
import * as THREE from 'three';

export default function CameraRig() {
  const vec = new THREE.Vector3();
  const lookAtVec = new THREE.Vector3();

  useFrame((state) => {
    const { topSpeed, steering } = useGameStore.getState();
    
    // Dynamic FOV based on speed
    const targetFov = 60 + (topSpeed / 150) * 30; // FOV widens to 90 at max speed
    state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, targetFov, 0.1);
    state.camera.updateProjectionMatrix();

    // Camera trails behind car, slightly offsets based on steering
    // Car is always near [0, 0, 0] since the world moves
    const targetX = steering * 2;
    const targetY = 3 - (topSpeed / 150) * 0.5; // Lower slightly at high speed
    const targetZ = 8 + (topSpeed / 150) * 2;   // Pull back at high speed

    vec.set(targetX, targetY, targetZ);
    state.camera.position.lerp(vec, 0.1);

    // Look slightly ahead
    lookAtVec.set(steering * 5, 1, -10);
    state.camera.lookAt(lookAtVec);
  });

  return null;
}
