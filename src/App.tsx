/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Text } from '@react-three/drei';
import { Menu, Box, Cylinder, Plus, Layers, Settings, ChevronLeft, Save, Undo, Play, RotateCcw } from 'lucide-react';

// --- State Types ---
type View = 'splash' | 'dashboard' | 'editor';

// --- Placeholder Components ---
const SplashScreen = ({ onComplete }: { onComplete: () => void }) => (
  <motion.div 
    className="h-screen flex items-center justify-center bg-[#151619]"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    onClick={onComplete}
  >
    <h1 className="text-4xl font-bold text-[#f27d2f] cursor-pointer">MultiAxis CAM Studio</h1>
  </motion.div>
);

const Dashboard = ({ onNavigate }: { onNavigate: (view: View) => void }) => (
  <div className="h-screen p-8 bg-[#151619] text-[#FFFFFF]">
    <h1 className="text-2xl font-bold mb-8">Dashboard</h1>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="p-6 bg-[#202124] rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Start New Project</h2>
        <button onClick={() => onNavigate('editor')} className="px-4 py-2 bg-[#f27d2f] rounded text-sm font-semibold">New Project</button>
      </div>
      <div className="p-6 bg-[#202124] rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Saved Projects</h2>
        <p className="text-sm text-[#8E9299]">No saved projects found.</p>
      </div>
    </div>
  </div>
);

export default function App() {
  const [view, setView] = useState<View>('splash');
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const controlsRef = useRef<any>(null);
  const [viewIndex, setViewIndex] = useState(0);
  const [gridSettings, setGridSettings] = useState({
    visiblePlanes: { xy: true, xz: false, yz: false },
    cellSize: 1,
    cellColor: '#70d6ff',
    showAxes: true
  });
  type ShapeItem = {
    id: string;
    kind: 'box' | 'cylinder';
    position: [number, number, number];
    scale: [number, number, number];
    color: string;
  };
  const [shapes, setShapes] = useState<ShapeItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleModelingTool = (toolName: string) => {
    if (toolName === 'Box' || toolName === 'Cylinder') {
      const idx = shapes.length;
      const offset = (idx % 5) * 1.6 - 3.2;
      const newItem: ShapeItem = {
        id: `${toolName.toLowerCase()}-${Date.now()}`,
        kind: toolName === 'Box' ? 'box' : 'cylinder',
        position: [offset, 0.75, 0],
        scale: [1.2, 1.5, 1.2],
        color: toolName === 'Box' ? '#f27d2f' : '#38bdf8',
      };
      setShapes((prev) => [...prev, newItem]);
      setSelectedId(newItem.id);
    } else if (toolName === 'Extrude') {
      const targetId = selectedId || shapes[shapes.length - 1]?.id;
      if (!targetId) return;
      setShapes((prev) =>
        prev.map((s) =>
          s.id === targetId
            ? { ...s, scale: [s.scale[0], +(s.scale[1] + 0.75).toFixed(2), s.scale[2]], position: [s.position[0], +((s.scale[1] + 0.75) / 2).toFixed(2), s.position[2]] }
            : s
        )
      );
    } else if (toolName === 'Boolean') {
      if (shapes.length < 2) return;
      const last = shapes[shapes.length - 1];
      const prev = shapes[shapes.length - 2];
      const merged: ShapeItem = {
        id: `bool-${Date.now()}`,
        kind: prev.kind,
        position: [
          (prev.position[0] + last.position[0]) / 2,
          Math.max(prev.position[1], last.position[1]),
          (prev.position[2] + last.position[2]) / 2,
        ],
        scale: [
          +(prev.scale[0] + last.scale[0] * 0.5).toFixed(2),
          Math.max(prev.scale[1], last.scale[1]),
          +(prev.scale[2] + last.scale[2] * 0.5).toFixed(2),
        ],
        color: '#22c55e',
      };
      setShapes((list) => [...list.slice(0, -2), merged]);
      setSelectedId(merged.id);
    }
  };

  const views = [
    { name: 'ISO', pos: [5, 5, 5] },
    { name: 'TOP', pos: [0, 10, 0] },
    { name: 'FRONT', pos: [0, 0, 10] },
    { name: 'RIGHT', pos: [10, 0, 0] }
  ];

  const cycleView = () => {
    const next = (viewIndex + 1) % views.length;
    setViewIndex(next);
    const { pos } = views[next];
    if (controlsRef.current) {
      controlsRef.current.object.position.set(pos[0], pos[1], pos[2]);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  if (view === 'splash') return <SplashScreen onComplete={() => setView('dashboard')} />;
  if (view === 'dashboard') return <Dashboard onNavigate={setView} />;

  return (
    <div className="flex h-screen bg-[#151619] text-[#FFFFFF] font-sans overflow-hidden">
      {/* ...existing editor view */}
      <motion.aside
        initial={false}
        animate={{ width: isNavOpen ? 256 : 0, opacity: isNavOpen ? 1 : 0, pointerEvents: isNavOpen ? 'auto' : 'none' }}
        className={`fixed md:relative inset-y-0 left-0 bg-[#151619] h-full z-30 ${isNavOpen ? 'border-r border-[#333]' : ''}`}
      >
        <div className="p-6 flex flex-col gap-6 w-64 h-full">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight text-[#f27d2f]">MultiAxis CAM Studio</h1>
            <button onClick={() => setIsNavOpen(false)} className="p-1 hover:bg-[#333] rounded">
              <ChevronLeft size={18} />
            </button>
          </div>
          <nav className="flex flex-col gap-2">
            {['Project', 'Dashboard', 'CNC Setup', 'Simulation', 'Export'].map((item) => (
              <button 
                key={item} 
                onClick={() => item === 'Dashboard' && setView('dashboard')}
                className="text-sm font-medium text-left p-2 rounded hover:bg-[#333]"
              >
                {item}
              </button>
            ))}
          </nav>
        </div>
      </motion.aside>

      <main className="flex-1 p-0 relative h-full">
        <button onClick={() => setIsNavOpen(!isNavOpen)} className="absolute top-6 left-6 z-20 p-2 bg-[#151619] border border-[#333] rounded hover:bg-[#333]"><Menu size={20} /></button>
        <button onClick={() => setIsToolsOpen(!isToolsOpen)} className="absolute top-6 right-6 z-20 p-2 bg-[#151619] border border-[#333] rounded hover:bg-[#333]"><Layers size={20} /></button>
        
        {/* Undo/Save Controls */}
        <div className="absolute top-6 left-20 z-20 flex gap-2">
          <button onClick={cycleView} className="p-2 border border-[#333] rounded hover:bg-[#333] flex items-center gap-2 text-xs">
            <RotateCcw size={16} />
            View: {views[viewIndex].name}
          </button>
          <button className="p-2 border border-[#333] rounded hover:bg-[#333]"><Undo size={18} /></button>
          <button className="p-2 border border-[#333] rounded hover:bg-[#333]"><Save size={18} /></button>
        </div>

        <Canvas camera={{ position: [0, 5, 10], fov: 50 }}>
          <color attach="background" args={['#151619']} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} />
          {gridSettings.visiblePlanes.xy && (
            <group rotation={[0, 0, 0]}>
              <Grid 
                key="xy"
                infiniteGrid 
                cellSize={gridSettings.cellSize} 
                cellThickness={0.4} 
                sectionSize={10}
                sectionThickness={1.5}
                cellColor="#70d6ff"
                sectionColor="#f27d2f"
              />
            </group>
          )}
          {gridSettings.visiblePlanes.xz && (
            <group rotation={[Math.PI / 2, 0, 0]}>
              <Grid 
                key="xz"
                infiniteGrid 
                cellSize={gridSettings.cellSize} 
                cellThickness={0.4} 
                sectionSize={10}
                sectionThickness={1.5}
                cellColor="#70d610"
                sectionColor="#f27d2f"
              />
            </group>
          )}
          {gridSettings.visiblePlanes.yz && (
            <group rotation={[0, Math.PI / 2, Math.PI / 2]}>
              <Grid 
                key="yz"
                infiniteGrid 
                cellSize={gridSettings.cellSize} 
                cellThickness={0.4} 
                sectionSize={10}
                sectionThickness={1.5}
                cellColor="#d67010"
                sectionColor="#f27d2f"
              />
            </group>
          )}
          {/* X: red, Y: blue, Z: green axes at origin for reference */}
          {gridSettings.showAxes && (
            <>
              <Line points={[-100, 0, 0, 100, 0, 0]} color="red" lineWidth={2} />
              <Text position={[105, 0, 0]} color="red" fontSize={4}>X</Text>
              <Line points={[0, -100, 0, 0, 100, 0]} color="blue" lineWidth={2} />
              <Text position={[0, 105, 0]} color="blue" fontSize={4}>Y</Text>
              <Line points={[0, 0, -100, 0, 0, 100]} color="green" lineWidth={2} />
              <Text position={[0, 0, 105]} color="green" fontSize={4}>Z</Text>
            </>
          )}
          {shapes.map((shape) => (
            <mesh
              key={shape.id}
              position={shape.position}
              scale={shape.scale}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(shape.id);
              }}
            >
              {shape.kind === 'box' ? <boxGeometry args={[1, 1, 1]} /> : <cylinderGeometry args={[0.5, 0.5, 1, 32]} />}
              <meshStandardMaterial color={shape.id === selectedId ? '#ffffff' : shape.color} metalness={0.35} roughness={0.4} />
            </mesh>
          ))}
          <OrbitControls ref={controlsRef} makeDefault />
        </Canvas>
      </main>

      <motion.aside
        initial={false}
        animate={{ width: isToolsOpen ? 256 : 0, opacity: isToolsOpen ? 1 : 0, pointerEvents: isToolsOpen ? 'auto' : 'none' }}
        className={`fixed md:relative inset-y-0 right-0 bg-[#151619] h-full z-30 ${isToolsOpen ? 'border-l border-[#333]' : ''}`}
      >
        <div className="p-6 flex flex-col gap-6 w-64 h-full">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#8E9299]">Grid Controls</h2>
            <button onClick={() => setIsToolsOpen(false)} className="p-1 hover:bg-[#333] rounded">
              <ChevronLeft className="rotate-180" size={18} />
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {[
              { id: 'xz', label: 'Ground (XZ)' },
              { id: 'xy', label: 'Front (XY)' },
              { id: 'yz', label: 'Side (YZ)' }
            ].map(({ id, label }) => (
              <label key={id} className="flex items-center gap-2 text-sm">
                <input 
                  type="checkbox" 
                  checked={gridSettings.visiblePlanes[id as keyof typeof gridSettings.visiblePlanes]} 
                  onChange={() => setGridSettings(p => ({ ...p, visiblePlanes: { ...p.visiblePlanes, [id]: !p.visiblePlanes[id as keyof typeof p.visiblePlanes] } }))}
                  className="rounded border-[#333] bg-[#202124]"
                />
                {label}
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-[#333]">
            <label className="text-xs text-[#8E9299]">Cell Size</label>
            <input 
              type="range" 
              min="0.1" 
              max="5" 
              step="0.1" 
              value={gridSettings.cellSize} 
              onChange={(e) => setGridSettings(p => ({ ...p, cellSize: parseFloat(e.target.value) }))}
              className="w-full"
            />
            <label className="flex items-center gap-2 text-sm">
              <input 
                type="checkbox" 
                checked={gridSettings.showAxes}
                onChange={() => setGridSettings(p => ({ ...p, showAxes: !p.showAxes }))}
                className="rounded border-[#333] bg-[#202124]"
              />
              Show Axes
            </label>
          </div>

          <div className="flex items-center justify-between mt-6">
            <h2 className="text-lg font-semibold text-[#8E9299]">Modeling Tools</h2>
          </div>
            <div className="grid grid-cols-2 gap-2">
            {[ { name: 'Box', icon: Box }, { name: 'Cylinder', icon: Cylinder }, { name: 'Extrude', icon: Plus }, { name: 'Boolean', icon: Layers } ].map((tool) => (
                <button
                key={tool.name}
                type="button"
                onClick={() => handleModelingTool(tool.name)}
                className="flex flex-col items-center justify-center gap-2 p-3 bg-[#202124] rounded-lg text-xs hover:bg-[#333] transition"
                >
                <tool.icon size={20} />
                {tool.name}
                </button>
            ))}
            </div>
        </div>
      </motion.aside>
    </div>
  );
}


