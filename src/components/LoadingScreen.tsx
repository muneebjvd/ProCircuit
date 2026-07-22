'use client';

import { useGameStore } from '@/store/gameStore';

export default function LoadingScreen() {
  const { isAIReady, is3DReady } = useGameStore();
  const isReady = isAIReady && is3DReady;

  if (isReady) return null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black text-white">
      <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-500 mb-8 drop-shadow-lg">
        GestureDrive AI
      </h1>
      <div className="w-80 h-3 bg-gray-800 rounded-full overflow-hidden shadow-inner">
         <div 
           className="h-full bg-gradient-to-r from-orange-400 to-yellow-400 transition-all duration-700 ease-out" 
           style={{ width: isAIReady && is3DReady ? '100%' : (isAIReady || is3DReady ? '50%' : '10%') }}
         ></div>
      </div>
      <p className="mt-6 text-xl text-amber-200 animate-pulse font-medium tracking-wide">
        {!is3DReady ? "Constructing Stadium Physics..." : !isAIReady ? "Initializing Neural Vision Engine..." : "Ready to Drive!"}
      </p>
    </div>
  );
}
