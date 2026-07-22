import { create } from 'zustand';

interface GameState {
  // Controls
  steering: number; // -1 (left) to 1 (right)
  acceleration: number; // 0 to 1
  brake: number; // 0 to 1
  
  // Game Info
  fps: number;
  confidence: number;
  currentGesture: string;
  handVisible: boolean;
  isAIReady: boolean;
  is3DReady: boolean;
  lap: number;
  lapTime: number;
  bestLapTime: number;
  speed: number;
  nitro: number;
  
  // Polish State
  isBoosting: boolean;
  boostTimer: number;
  hitWall: boolean;
  
  // Setters
  setControls: (controls: Partial<Pick<GameState, 'steering' | 'acceleration' | 'brake'>>) => void;
  setGameInfo: (info: Partial<Pick<GameState, 'fps' | 'confidence' | 'currentGesture' | 'handVisible' | 'isAIReady' | 'is3DReady' | 'lap' | 'lapTime' | 'bestLapTime' | 'speed' | 'nitro' | 'isBoosting' | 'boostTimer' | 'hitWall'>>) => void;
}

export const useGameStore = create<GameState>((set) => ({
  steering: 0,
  acceleration: 0,
  brake: 0,
  fps: 0,
  confidence: 0,
  currentGesture: 'None',
  handVisible: false,
  isAIReady: false,
  is3DReady: false,
  lap: 0,
  lapTime: 0,
  bestLapTime: 9999,
  speed: 0,
  nitro: 100,
  isBoosting: false,
  boostTimer: 0,
  hitWall: false,
  setControls: (controls) => set((state) => ({ ...state, ...controls })),
  setGameInfo: (info) => set((state) => ({ ...state, ...info })),
}));
