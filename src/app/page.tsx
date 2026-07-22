'use client';

import dynamic from 'next/dynamic';
import LoadingScreen from '@/components/LoadingScreen';

// Disable SSR for components that rely on browser APIs (Webcam, Canvas)
const Scene = dynamic(() => import('@/components/Scene'), { ssr: false });
const HandTracking = dynamic(() => import('@/components/HandTracking'), { ssr: false });
const HUD = dynamic(() => import('@/components/HUD'), { ssr: false });

export default function Home() {
  return (
    <main className="relative w-full h-screen overflow-hidden bg-black text-white">
      <LoadingScreen />
      {/* 3D Game Environment */}
      <Scene />
      
      {/* UI & Telemetry Overlay */}
      <HUD />
      
      {/* Webcam & AI Engine Overlay */}
      <HandTracking />
      
      {/* Loading Overlay */}
      <div id="loader" className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-black transition-opacity duration-1000 hidden">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h1 className="text-2xl font-bold tracking-widest text-blue-400 uppercase">GestureDrive AI</h1>
          <p className="mt-2 opacity-50">Initializing Neural Link...</p>
        </div>
      </div>
    </main>
  );
}
