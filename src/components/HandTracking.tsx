'use client';

import { useEffect, useRef, useState } from 'react';
import { HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { useGameStore } from '@/store/gameStore';

export default function HandTracking() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const setControls = useGameStore((state) => state.setControls);
  const setGameInfo = useGameStore((state) => state.setGameInfo);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastInferenceTimeRef = useRef(0);
  const requestRef = useRef<number>(0);
  const fpsRef = useRef<{ frames: number; lastTime: number }>({ frames: 0, lastTime: performance.now() });

  useEffect(() => {
    async function initMediaPipe() {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU" // Revert to GPU as CPU caused severe lag on user's machine
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        handLandmarkerRef.current = handLandmarker;
        setIsLoaded(true);
        setGameInfo({ isAIReady: true });
        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
      }
    }
    initMediaPipe();

    return () => {
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  const startWebcam = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        // Lower resolution to improve performance!
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener("loadeddata", predictWebcam);
        }
      } catch (error) {
        console.error("Webcam access denied", error);
      }
    }
  };

  const predictWebcam = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const handLandmarker = handLandmarkerRef.current;
    if (!video || !canvas || !handLandmarker) return;

    const now = performance.now();
    // Throttle inference to ~10 FPS (100ms interval) to guarantee no physics lag!
    if (lastVideoTimeRef.current !== video.currentTime && now - lastInferenceTimeRef.current >= 100) {
      lastVideoTimeRef.current = video.currentTime;
      lastInferenceTimeRef.current = now;
      
      const startTimeMs = performance.now();
      const results = handLandmarker.detectForVideo(video, startTimeMs);

      // Process heuristics
      let steering = 0;
      let acceleration = 0;
      let brake = 0;
      let gesture = "None";
      let handVisible = false;

      if (results.landmarks && results.landmarks.length > 0) {
        handVisible = true;
        const landmarks = results.landmarks[0];
        
        // Basic gesture heuristics
        const wrist = landmarks[0];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];
        
        const indexMcp = landmarks[5];
        const middleMcp = landmarks[9];
        
        // Rotation invariant open/close detection
        const distance = (p1: any, p2: any) => Math.hypot(p1.x - p2.x, p1.y - p2.y);
        
        const isIndexOpen = distance(indexTip, wrist) > distance(indexMcp, wrist) * 1.3;
        const isMiddleOpen = distance(middleTip, wrist) > distance(middleMcp, wrist) * 1.3;
        const isRingOpen = distance(ringTip, wrist) > distance(landmarks[13], wrist) * 1.3;
        const isPinkyOpen = distance(pinkyTip, wrist) > distance(landmarks[17], wrist) * 1.3;
        
        const openFingersCount = [isIndexOpen, isMiddleOpen, isRingOpen, isPinkyOpen].filter(Boolean).length;
        
        // If 3 or more fingers are open, it's a palm. If 1 or 0, it's a fist.
        if (openFingersCount >= 3) {
          acceleration = 1;
          gesture = "Accelerate";
        } else if (openFingersCount <= 1) {
          brake = 1;
          gesture = "Brake";
        }

        // Steering based on horizontal position of the hand (wrist.x)
        let rawSteer = (0.5 - wrist.x) * 3; 
        steering = Math.max(-1, Math.min(1, rawSteer));
        
        // Draw landmarks
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const drawingUtils = new DrawingUtils(ctx);
          for (const hand of results.landmarks) {
            drawingUtils.drawConnectors(hand, HandLandmarker.HAND_CONNECTIONS, {
              color: "#00FF00",
              lineWidth: 3
            });
            drawingUtils.drawLandmarks(hand, { color: "#FF0000", lineWidth: 1 });
          }
          ctx.restore();
        }
      } else {
        // Clear canvas if no hands
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }

      setControls({ steering, acceleration, brake });
      
      // Update Game Info (minus FPS, which is now handled by the 3D loop for accuracy)
      setGameInfo({
        confidence: results.handednesses?.[0]?.[0]?.score || 0,
        currentGesture: gesture,
        handVisible
      });
    }
    
    requestRef.current = requestAnimationFrame(predictWebcam);
  };

  return (
    <div className="absolute top-4 right-4 z-50">
      <div className="relative w-64 h-48 bg-black/50 rounded-xl overflow-hidden backdrop-blur-md border border-white/10 shadow-2xl">
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-white text-sm">
            Loading AI Engine...
          </div>
        )}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover mirror"
          autoPlay
          playsInline
          style={{ transform: "scaleX(-1)" }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover"
          width={640}
          height={480}
          style={{ transform: "scaleX(-1)" }}
        />
      </div>
    </div>
  );
}
