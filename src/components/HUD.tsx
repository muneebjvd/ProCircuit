'use client';

import { useGameStore } from '@/store/gameStore';

function formatTime(seconds: number) {
  if (seconds >= 9999) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = (seconds % 60).toFixed(2);
  return `${m}:${s.padStart(5, '0')}`;
}

export default function HUD() {
  const { fps, confidence, currentGesture, acceleration, brake, handVisible, lap, lapTime, bestLapTime, speed, nitro, isBoosting } = useGameStore();

  const speedDisplay = Math.floor(speed * 2);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden select-none" style={{ fontFamily: 'Arial, sans-serif' }}>
      
      {/* Top Left: Position & Lap */}
      <div className="absolute top-8 left-8 flex flex-col">
        <div className="text-white text-5xl font-black italic tracking-tighter" style={{ textShadow: '2px 2px 0 #000' }}>
          LAP {lap}
        </div>
        <div className="text-white/80 font-bold text-sm tracking-widest uppercase mt-1" style={{ textShadow: '1px 1px 0 #000' }}>
          PRO CIRCUIT
        </div>
      </div>

      {/* Top Right: Times */}
      <div className="absolute top-8 right-8 flex flex-col items-end">
        <div className="bg-black/80 px-4 py-2 border-l-4 border-yellow-400 mb-2 w-48 flex justify-between items-center">
          <span className="text-gray-400 text-xs font-bold tracking-widest">BEST</span>
          <span className="text-yellow-400 text-lg font-mono font-bold">{formatTime(bestLapTime)}</span>
        </div>
        <div className="bg-black/80 px-4 py-2 border-l-4 border-white w-48 flex justify-between items-center">
          <span className="text-gray-400 text-xs font-bold tracking-widest">CURRENT</span>
          <span className="text-white text-xl font-mono font-bold">{formatTime(lapTime)}</span>
        </div>
      </div>

      {/* Bottom Right: Speedometer */}
      <div className="absolute bottom-8 right-8 flex items-end">
        <div className="flex flex-col items-end mr-4">
          <div className="text-gray-300 font-bold text-sm tracking-widest mb-[-5px]" style={{ textShadow: '1px 1px 0 #000' }}>MPH</div>
          <div className={`text-7xl font-black italic tracking-tighter ${isBoosting ? 'text-cyan-400 animate-pulse' : 'text-white'}`} style={{ textShadow: '3px 3px 0 #000' }}>
            {speedDisplay}
          </div>
        </div>
        
        {/* RPM/Gear Visuals */}
        <div className="flex flex-col gap-1 w-8 h-24 justify-end bg-black/50 p-1">
          {Array.from({ length: 10 }).map((_, i) => {
            const isActive = (speed / 25) > (1 - i / 10);
            const color = i < 3 ? 'bg-red-500' : i < 6 ? 'bg-yellow-400' : 'bg-white';
            return (
              <div key={i} className={`w-full h-2 ${isActive ? color : 'bg-gray-800'}`} />
            );
          })}
        </div>
      </div>

      {/* Bottom Left: Controls & Gesture */}
      <div className="absolute bottom-8 left-8 flex flex-col gap-3 w-64">
        {/* Nitro */}
        <div className="bg-black/80 p-3 border-l-4 border-blue-500">
          <div className="flex justify-between text-xs font-bold text-gray-400 tracking-widest mb-2">
            <span>NITRO</span>
            <span className={isBoosting ? 'text-cyan-400' : 'text-white'}>{Math.floor(nitro)}%</span>
          </div>
          <div className="h-1.5 w-full bg-gray-800">
            <div className={`h-full ${isBoosting ? 'bg-cyan-400' : 'bg-blue-500'}`} style={{ width: `${nitro}%` }} />
          </div>
        </div>

        {/* Inputs */}
        <div className="bg-black/80 p-3 border-l-4 border-white">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 tracking-widest w-8">THR</span>
              <div className="h-1.5 flex-1 bg-gray-800">
                <div className="h-full bg-green-500" style={{ width: `${acceleration * 100}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-gray-400 tracking-widest w-8">BRK</span>
              <div className="h-1.5 flex-1 bg-gray-800">
                <div className="h-full bg-red-500" style={{ width: `${(1 - brake) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Gesture Status */}
        <div className={`bg-black/80 p-3 border-l-4 ${handVisible ? 'border-green-500' : 'border-red-500'}`}>
          <div className="flex justify-between text-xs font-bold text-gray-400 tracking-widest mb-1">
            <span>AI CORE</span>
            <span className={handVisible ? 'text-green-500' : 'text-red-500'}>
              {handVisible ? 'TRACKING' : 'OFFLINE'}
            </span>
          </div>
          <div className="text-white font-black italic tracking-wide text-lg">
            {currentGesture.toUpperCase()}
          </div>
          <div className="h-1 w-full bg-gray-800 mt-2">
            <div className="h-full bg-gray-400 transition-all" style={{ width: `${confidence * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Debug FPS (Top Center) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/50 px-2 py-1 text-[10px] text-gray-400 font-mono tracking-widest">
        FPS: {fps}
      </div>

    </div>
  );
}
