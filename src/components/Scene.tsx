import React, { Suspense, useEffect, useState, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { useGameStore } from '@/store/gameStore';
import Lighting from './game/Lighting';
import RaceTrack from './game/RaceTrack';
import Car from './game/Car';
import Stadium from './game/Stadium';
import Crowd from './game/Crowd';
import Obstacles from './game/Obstacles';
import HUD from './HUD';
import HandTracking from './HandTracking';

function FpsCounter() {
  const setGameInfo = useGameStore(state => state.setGameInfo);
  const ref = useRef({ frames: 0, last: performance.now() });
  useFrame(() => {
    ref.current.frames++;
    const now = performance.now();
    if (now - ref.current.last >= 1000) {
      setGameInfo({ fps: ref.current.frames });
      ref.current.frames = 0;
      ref.current.last = now;
    }
  });
  return null;
}

export default function Scene() {
  const [mounted, setMounted] = useState(false);
  const [started, setStarted] = useState(false);
  const setGameInfo = useGameStore(state => state.setGameInfo);

  useEffect(() => {
    setMounted(true);
    setGameInfo({ is3DReady: true });
  }, [setGameInfo]);

  if (!mounted) return null;

  return (
    <div className="w-screen h-screen bg-black overflow-hidden relative">
      {!started && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <button 
            onClick={() => {
              import('@/lib/AudioEngine').then(m => m.initAudio());
              setStarted(true);
            }}
            className="px-8 py-4 bg-white text-black font-black text-2xl tracking-widest uppercase hover:bg-gray-200 transition-colors"
            style={{ fontFamily: 'Arial, sans-serif' }}
          >
            Start Engine
          </button>
        </div>
      )}

      <Canvas 
        shadows 
        camera={{ fov: 60, near: 0.5, far: 1500, position: [0, 5, 10] }}
        gl={{ 
          antialias: false,
          alpha: false, 
          powerPreference: 'high-performance',
          stencil: false,
          depth: true,
        }}
        dpr={[0.75, 1]}
        performance={{ min: 0.5 }}
      >
        <Suspense fallback={null}>
          <color attach="background" args={['#0a0a1a']} />
          <fog attach="fog" args={['#0a0a1a', 120, 600]} />
          
          <Lighting />

          <RaceTrack />
          <Stadium />
          <Crowd />
          <Obstacles />
          <Car />

          <FpsCounter />
          <Environment preset="night" />
        </Suspense>
      </Canvas>
      {started && <HUD />}
      {started && <HandTracking />}
    </div>
  );
}
