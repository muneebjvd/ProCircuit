import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/store/gameStore';

// Pre-allocated vectors (ZERO per-frame allocations)
const _targetPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _euler = new THREE.Euler();
const _shake = new THREE.Vector3();

export default function useChaseCamera(carRef: any) {
  useFrame((state, delta) => {
    if (!carRef.current) return;
    
    const pos = carRef.current.position;
    const rotY = carRef.current.rotation.y;
    _euler.set(0, rotY, 0);

    const { speed, hitWall, isBoosting } = useGameStore.getState();
    
    // Dynamic FOV
    const baseFov = 60 + (speed / 50) * 12 + (isBoosting ? 8 : 0);
    state.camera.fov = THREE.MathUtils.lerp(state.camera.fov, baseFov, 3 * delta);
    state.camera.updateProjectionMatrix();

    // Dynamic chase
    const h = 3.5 + (speed / 50) * 1.5;
    const d = 10 + (speed / 50) * 4;
    _offset.set(0, h, d).applyEuler(_euler);
    _targetPos.set(pos.x, pos.y, pos.z).add(_offset);
    
    // Camera shake
    if (hitWall) {
      _shake.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.3);
      _targetPos.add(_shake);
    }

    state.camera.position.lerp(_targetPos, Math.min(1, 6 * delta));
    
    _offset.set(0, 0.8, -12).applyEuler(_euler);
    _lookAt.set(pos.x, pos.y, pos.z).add(_offset);
    state.camera.lookAt(_lookAt);
  });
}
