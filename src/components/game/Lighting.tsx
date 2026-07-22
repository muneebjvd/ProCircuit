import { Environment } from '@react-three/drei';

export default function Lighting() {
  return (
    <>
      {/* Bright ambient for visibility */}
      <ambientLight intensity={0.7} color="#e0e7ff" />
      
      {/* Main directional - single shadow caster */}
      <directionalLight 
        position={[100, 200, 50]} 
        intensity={1.5} 
        color="#fef3c7" 
        castShadow 
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={600}
        shadow-camera-left={-200}
        shadow-camera-right={200}
        shadow-camera-top={200}
        shadow-camera-bottom={-200}
      />
      
      {/* Fill light (no shadow) */}
      <directionalLight position={[-100, 150, -50]} intensity={0.5} color="#93c5fd" />
      
      {/* Central arena spot (no shadow) */}
      <spotLight 
        position={[0, 120, 0]} 
        intensity={3} 
        color="#e0f2fe" 
        penumbra={1} 
        distance={400}
        angle={0.8}
        castShadow={false}
      />

      <Environment preset="night" />
    </>
  );
}
