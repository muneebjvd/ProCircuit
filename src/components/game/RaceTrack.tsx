import { useMemo } from 'react';

export default function RaceTrack() {
  const sL = 300; // straightLength
  const cR = 100; // curveRadius
  const tW = 30;  // trackWidth

  // Pre-compute all track decorations once
  const laneMarkings = useMemo(() => {
    const marks: JSX.Element[] = [];
    for (let d = -sL/2; d < sL/2; d += 10) {
      marks.push(
        <mesh key={`t${d}`} position={[d + 2, 0.02, cR]} rotation={[-Math.PI/2, 0, 0]}>
          <planeGeometry args={[4, 0.3]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>,
        <mesh key={`b${d}`} position={[d + 2, 0.02, -cR]} rotation={[-Math.PI/2, 0, 0]}>
          <planeGeometry args={[4, 0.3]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      );
    }
    return marks;
  }, []);

  const curbs = useMemo(() => {
    const items: JSX.Element[] = [];
    for (let d = -sL/2; d < sL/2; d += 6) {
      const isRed = (Math.floor((d + sL/2) / 3) % 2) === 0;
      const c1 = isRed ? '#dc2626' : '#ffffff';
      const c2 = isRed ? '#ffffff' : '#dc2626';
      items.push(
        <mesh key={`co${d}`} position={[d + 1.5, 0.01, cR + tW/2]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[3, 1.5]} /><meshBasicMaterial color={c1} /></mesh>,
        <mesh key={`ci${d}`} position={[d + 1.5, 0.01, cR - tW/2]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[3, 1.5]} /><meshBasicMaterial color={c2} /></mesh>,
        <mesh key={`bo${d}`} position={[d + 1.5, 0.01, -(cR + tW/2)]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[3, 1.5]} /><meshBasicMaterial color={c1} /></mesh>,
        <mesh key={`bi${d}`} position={[d + 1.5, 0.01, -(cR - tW/2)]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[3, 1.5]} /><meshBasicMaterial color={c2} /></mesh>
      );
    }
    return items;
  }, []);

  const arrows = useMemo(() => {
    const items: JSX.Element[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI;
      items.push(
        <mesh key={`ar${i}`} position={[sL/2 + Math.sin(a - Math.PI/2) * cR, 0.03, Math.cos(a - Math.PI/2) * cR]} rotation={[-Math.PI/2, 0, -(a - Math.PI/2)]}>
          <planeGeometry args={[2, 4]} /><meshBasicMaterial color="#22d3ee" transparent opacity={0.5} />
        </mesh>,
        <mesh key={`al${i}`} position={[-sL/2 + Math.sin(a + Math.PI/2) * cR, 0.03, Math.cos(a + Math.PI/2) * cR]} rotation={[-Math.PI/2, 0, -(a + Math.PI/2)]}>
          <planeGeometry args={[2, 4]} /><meshBasicMaterial color="#22d3ee" transparent opacity={0.5} />
        </mesh>
      );
    }
    return items;
  }, []);

  return (
    <group>
      {/* Track Surface */}
      <group position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {/* Ground */}
        <mesh receiveShadow position={[0, 0, -0.1]}>
          <planeGeometry args={[1200, 1200]} />
          <meshStandardMaterial color="#064e3b" roughness={1} />
        </mesh>
        {/* Asphalt Straights */}
        <mesh receiveShadow position={[0, cR, 0]}>
          <planeGeometry args={[sL, tW]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh receiveShadow position={[0, -cR, 0]}>
          <planeGeometry args={[sL, tW]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Curves */}
        <mesh receiveShadow position={[sL / 2, 0, 0]}>
          <ringGeometry args={[cR - tW/2, cR + tW/2, 32, 1, -Math.PI/2, Math.PI]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh receiveShadow position={[-sL / 2, 0, 0]}>
          <ringGeometry args={[cR - tW/2, cR + tW/2, 32, 1, Math.PI/2, Math.PI]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.7} metalness={0.1} />
        </mesh>
      </group>

      {/* Finish Line (single mesh, not 40 individual squares) */}
      <mesh position={[0, 0.02, cR]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={[5, tW]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-1.5, 0.025, cR]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={[2, tW]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <mesh position={[1.5, 0.025, cR]} rotation={[-Math.PI/2, 0, 0]}>
        <planeGeometry args={[2, tW]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Braking Zones */}
      {[1, 2].map(i => (
        <group key={`bz${i}`}>
          <mesh position={[sL/2 - i * 25, 0.02, cR]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[2, tW * 0.7]} /><meshBasicMaterial color="#ef4444" transparent opacity={0.3} /></mesh>
          <mesh position={[-(sL/2 - i * 25), 0.02, -cR]} rotation={[-Math.PI/2, 0, 0]}><planeGeometry args={[2, tW * 0.7]} /><meshBasicMaterial color="#ef4444" transparent opacity={0.3} /></mesh>
        </group>
      ))}

      {laneMarkings}
      {curbs}
      {arrows}

      {/* Tyre Walls */}
      <mesh position={[0, 1, cR + tW/2 + 2]} castShadow={false} receiveShadow><boxGeometry args={[sL, 2, 2]} /><meshStandardMaterial color="#b91c1c" roughness={0.9} /></mesh>
      <mesh position={[0, 1, -(cR + tW/2 + 2)]} castShadow={false} receiveShadow><boxGeometry args={[sL, 2, 2]} /><meshStandardMaterial color="#ffffff" roughness={0.9} /></mesh>
      <mesh position={[sL/2, 1, 0]} castShadow={false}><ringGeometry args={[cR + tW/2 + 1, cR + tW/2 + 3, 24, 1, -Math.PI/2, Math.PI]} /><meshStandardMaterial color="#b91c1c" /></mesh>
      <mesh position={[-sL/2, 1, 0]} castShadow={false}><ringGeometry args={[cR + tW/2 + 1, cR + tW/2 + 3, 24, 1, Math.PI/2, Math.PI]} /><meshStandardMaterial color="#ffffff" /></mesh>

      {/* Finish Gantry */}
      <group position={[0, 0, cR]}>
        <mesh position={[-tW/2 - 2, 6, 0]}><boxGeometry args={[1, 12, 1]} /><meshStandardMaterial color="#334155" metalness={0.8} /></mesh>
        <mesh position={[tW/2 + 2, 6, 0]}><boxGeometry args={[1, 12, 1]} /><meshStandardMaterial color="#334155" metalness={0.8} /></mesh>
        <mesh position={[0, 12, 0]}><boxGeometry args={[tW + 6, 1, 2]} /><meshStandardMaterial color="#1e293b" metalness={0.7} /></mesh>
        <mesh position={[0, 12, -1.1]}><planeGeometry args={[tW + 4, 0.8]} /><meshBasicMaterial color="#22d3ee" /></mesh>
        <mesh position={[0, 10, -1.1]}><planeGeometry args={[8, 2]} /><meshBasicMaterial color="#fbbf24" /></mesh>
      </group>
    </group>
  );
}
