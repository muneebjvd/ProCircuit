# Pro Circuit | AI Racing 🏎️

![Pro Circuit Gameplay Banner](https://img.shields.io/badge/Status-Beta-success?style=for-the-badge) ![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js) ![Three.js](https://img.shields.io/badge/Three.js-R3F-black?style=for-the-badge&logo=three.js)

**Pro Circuit** is a high-performance, arcade-style racing game built entirely on the web. It uses **Computer Vision** (Google MediaPipe) to allow players to drive the car purely using hand gestures via their webcam, eliminating the need for a keyboard or controller. 

This project demonstrates how far web-based graphics and real-time AI inference can be pushed, delivering a solid 60+ FPS cinematic racing experience right in the browser.

---

## ✨ Key Features

- **AI Gesture Control**: Drive the car entirely hands-free. The game utilizes the device webcam to track hand landmarks in real-time, translating palm positions and fist closures into steering, throttle, and braking inputs.
- **AAA Arcade Visuals**: Features high-fidelity graphics including PBR materials, dynamic LED stadium screens, procedural exhaust flames, glowing brake lights, and dynamic FOV speed effects.
- **Procedural Web Audio Engine**: Zero external audio assets are used. The engine idle, acceleration, brake squeals, obstacle crashes, and boost pad whooshes are entirely synthesized in real-time using the Web Audio API.
- **Custom Kinematic Physics Engine**: Stripped out heavy rigid-body physics engines (like Rapier) in favor of a pure, lightweight mathematical kinematic controller. This guarantees zero physics clipping, predictable arcade handling (drift, acceleration, drag), and buttery smooth frame rates.
- **60 FPS Optimized Rendering**: Extremely optimized `useFrame` loops featuring zero per-frame object allocations, `InstancedMesh` for 1,200+ crowd members, geometry culling, and throttled animation loops.

---

## 🎮 Gameplay Mechanics

### Controls (Gesture AI)
- **Steer Left/Right**: Move your open palm left or right relative to the center of your webcam frame.
- **Accelerate**: Show an open palm.
- **Brake**: Close your hand into a fist.

*(Keyboard fallbacks are also enabled for debugging: W/Up = Accelerate, S/Down = Brake, A/D/Left/Right = Steer).*

### Track Elements
- **Boost Pads**: Drive over glowing cyan floor pads to instantly gain a 1.8x speed multiplier for 2 seconds, triggering widened FOV and massive exhaust flames.
- **Traffic Cones**: Light obstacles. Clipping them slows you down slightly (8% penalty) and emits a sharp ping.
- **Tire Stacks**: Medium obstacles. Hitting them causes a 15% speed penalty and a heavy thud.
- **Concrete Barriers**: Heavy obstacles along straights. Crashing into them causes a 40% speed drop and severe camera shake.

---

## 🛠️ Technology Stack

### Core
- **Framework**: [Next.js (App Router)](https://nextjs.org/)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: [Zustand](https://github.com/pmndrs/zustand) (Crucial for high-speed cross-component communication without React re-renders)

### 3D & Rendering
- **Graphics Library**: [Three.js](https://threejs.org/)
- **React Wrapper**: [React Three Fiber (R3F)](https://docs.pmnd.rs/react-three-fiber/getting-started/introduction)
- **Helpers & Environment**: [Drei](https://github.com/pmndrs/drei)

### AI & Inference
- **Hand Tracking**: [@mediapipe/tasks-vision](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (Running via WebAssembly / WebGL delegates).

### Audio
- **Sound Generation**: Native [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) (Oscillators, Biquad Filters, Gain Nodes).

---

## 🏗️ Architecture & Optimizations

This game relies on several advanced web optimization techniques to maintain maximum performance:

1. **Zero-Allocation Game Loop**: 
   Inside `Car.tsx` and `ChaseCamera.tsx`, all `THREE.Vector3`, `THREE.Euler`, and `THREE.Color` objects are instantiated *once* outside the component. They are reused via `.set()` and `.copy()` every frame to completely eliminate Garbage Collection (GC) pauses.
2. **Instanced Rendering**: 
   The stadium walls, LED screens, and the entire 1,200-person crowd are rendered using `InstancedMesh`. This turns thousands of individual draw calls into a single GPU command.
3. **Throttled Animations**: 
   Background animations do not need 60 FPS updates. 
   - The crowd "Mexican wave" animation updates every 10th frame.
   - The LED screen colors shift every 6th frame.
   - Boost pad pulsing updates every 4th frame.
4. **Pure Math Collision**: 
   Instead of using CPU-heavy raycasting or physics bounds, the track boundary is defined purely mathematically (a capsule/pill shape consisting of two semi-circles and a rectangle). Position clamping is done using simple trigonometry in `O(1)` time.

---

## 🚀 Running Locally

### Prerequisites
- Node.js 18.x or higher
- A working webcam (for Gesture AI)

### Installation

1. Clone the repository and navigate into the directory:
```bash
cd gesture-drive
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`.
5. Grant **Webcam permissions** when prompted.
6. Click **"Start Engine"** to initialize the Web Audio API and start the race!

---

*Designed and engineered as a technical demonstration of Modern Web Graphics & AI capabilities.*
