import { useRef, useMemo, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';

interface GateInfo {
  id: string;
  name: string;
  opening: number;
  flow: number;
}

interface GeneratorInfo {
  id: string;
  name: string;
  output: number;
  maxOutput: number;
  status: string;
}

interface ThreeSceneProps {
  gates?: GateInfo[];
  generators?: GeneratorInfo[];
  waterLevel?: number;
}

function Terrain() {
  const meshRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(30, 24, 60, 48);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const distFromCenter = Math.sqrt(x * x + y * y);
      const noise =
        Math.sin(x * 0.5) * Math.cos(y * 0.3) * 1.5 +
        Math.sin(x * 0.2 + y * 0.4) * 0.8 +
        Math.sin(x * 1.2) * Math.cos(y * 0.9) * 0.3;
      const valleyFactor = Math.max(0, 1 - Math.abs(x) / 12);
      const z = noise * (1 - valleyFactor * 0.6) - distFromCenter * 0.05 + 1;
      pos.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh ref={meshRef} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <meshStandardMaterial
        color="#2D4A1E"
        roughness={0.85}
        metalness={0.1}
        flatShading
      />
    </mesh>
  );
}

function WaterPlane({ level = 0 }: { level?: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    if (!materialRef.current) return;
    const t = state.clock.elapsedTime;
    materialRef.current.opacity = 0.7 + Math.sin(t * 0.5) * 0.05;
  });

  return (
    <mesh ref={meshRef} position={[0, level * 0.15 - 0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[30, 24, 40, 40]} />
      <meshStandardMaterial
        ref={materialRef}
        color="#0066AA"
        transparent
        opacity={0.7}
        roughness={0.2}
        metalness={0.6}
        emissive="#003366"
        emissiveIntensity={0.3}
      />
    </mesh>
  );
}

function DamStructure({ gates = [], generators = [] }: { gates?: GateInfo[]; generators?: GeneratorInfo[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const defaultGates: GateInfo[] = gates.length > 0 ? gates : [
    { id: 'g1', name: '1号闸门', opening: 75, flow: 120 },
    { id: 'g2', name: '2号闸门', opening: 50, flow: 80 },
    { id: 'g3', name: '3号闸门', opening: 100, flow: 160 },
  ];

  const defaultGens: GeneratorInfo[] = generators.length > 0 ? generators : [
    { id: 'gen1', name: '1号机组', output: 45, maxOutput: 60, status: 'running' },
    { id: 'gen2', name: '2号机组', output: 38, maxOutput: 60, status: 'running' },
    { id: 'gen3', name: '3号机组', output: 0, maxOutput: 60, status: 'stopped' },
  ];

  return (
    <group position={[0, 0.5, 0]}>
      {/* Dam wall */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[6, 2.8, 1.2]} />
        <meshStandardMaterial color="#4A5568" roughness={0.7} metalness={0.3} />
      </mesh>

      {/* Dam top */}
      <mesh position={[0, 2.7, 0]} castShadow>
        <boxGeometry args={[6.4, 0.2, 1.4]} />
        <meshStandardMaterial color="#5A6578" roughness={0.6} metalness={0.4} />
      </mesh>

      {/* Gates */}
      {defaultGates.map((gate, i) => {
        const xPos = -2 + i * 2;
        const gateHeight = (gate.opening / 100) * 1.8;
        return (
          <group key={gate.id} position={[xPos, 0, 0]}>
            {/* Gate frame */}
            <mesh position={[0, 0.3, 0.65]} castShadow>
              <boxGeometry args={[0.8, 2.2, 0.1]} />
              <meshStandardMaterial color="#718096" metalness={0.5} roughness={0.4} />
            </mesh>
            {/* Gate door */}
            <mesh
              position={[0, gateHeight / 2 + 0.1, 0.7]}
              castShadow
              onPointerOver={() => setHovered(gate.id)}
              onPointerOut={() => setHovered(null)}
              onClick={() => setSelected(selected === gate.id ? null : gate.id)}
            >
              <boxGeometry args={[0.7, gateHeight || 0.05, 0.08]} />
              <meshStandardMaterial
                color={hovered === gate.id ? '#00D4FF' : '#2D3748'}
                emissive={hovered === gate.id ? '#00D4FF' : '#000000'}
                emissiveIntensity={0.3}
                metalness={0.7}
                roughness={0.3}
              />
            </mesh>
            {/* Opening indicator light */}
            <mesh position={[0, 2.3, 0.75]}>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial
                color={gate.opening > 0 ? '#00E676' : '#FF2D55'}
                emissive={gate.opening > 0 ? '#00E676' : '#FF2D55'}
                emissiveIntensity={1}
              />
            </mesh>
            {(hovered === gate.id || selected === gate.id) && (
              <Html position={[0, 3.2, 0.7]} center>
                <div className="panel px-3 py-2 text-xs whitespace-nowrap pointer-events-none" style={{ background: 'rgba(17,27,46,0.95)' }}>
                  <div className="text-cyan font-orbitron text-[11px] mb-1">{gate.name}</div>
                  <div className="text-lightblue/70">开度: <span className="font-mono text-green">{gate.opening}%</span></div>
                  <div className="text-lightblue/70">流量: <span className="font-mono text-cyan">{gate.flow} m³/s</span></div>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Generator buildings */}
      {defaultGens.map((gen, i) => {
        const xPos = -1.5 + i * 1.5;
        const heatRatio = gen.output / gen.maxOutput;
        const heatColor = new THREE.Color().lerpColors(
          new THREE.Color('#0066FF'),
          new THREE.Color('#FF4400'),
          heatRatio
        );
        return (
          <group key={gen.id} position={[xPos, 2.9, 0]}>
            <mesh
              castShadow
              onPointerOver={() => setHovered(gen.id)}
              onPointerOut={() => setHovered(null)}
              onClick={() => setSelected(selected === gen.id ? null : gen.id)}
            >
              <boxGeometry args={[1, 0.5, 0.8]} />
              <meshStandardMaterial
                color={heatColor}
                emissive={heatColor}
                emissiveIntensity={heatRatio * 0.5}
                metalness={0.6}
                roughness={0.3}
              />
            </mesh>
            {/* Stack/chimney */}
            <mesh position={[0, 0.4, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.12, 0.4, 8]} />
              <meshStandardMaterial color="#4A5568" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Status light */}
            <mesh position={[0, 0.65, 0]}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshStandardMaterial
                color={gen.status === 'running' ? '#00E676' : gen.status === 'fault' ? '#FF2D55' : '#FF6B35'}
                emissive={gen.status === 'running' ? '#00E676' : gen.status === 'fault' ? '#FF2D55' : '#FF6B35'}
                emissiveIntensity={1.5}
              />
            </mesh>
            {(hovered === gen.id || selected === gen.id) && (
              <Html position={[0, 1.2, 0]} center>
                <div className="panel px-3 py-2 text-xs whitespace-nowrap pointer-events-none" style={{ background: 'rgba(17,27,46,0.95)' }}>
                  <div className="text-cyan font-orbitron text-[11px] mb-1">{gen.name}</div>
                  <div className="text-lightblue/70">出力: <span className="font-mono text-green">{gen.output} MW</span></div>
                  <div className="text-lightblue/70">状态: <span className={`font-mono ${gen.status === 'running' ? 'text-green' : gen.status === 'fault' ? 'text-red' : 'text-orange'}`}>{gen.status === 'running' ? '运行' : gen.status === 'fault' ? '故障' : '停机'}</span></div>
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function ThreeScene({ gates, generators, waterLevel = 85 }: ThreeSceneProps) {
  return (
    <div className="w-full h-full rounded-lg overflow-hidden" style={{ background: '#060E1A' }}>
      <Canvas
        camera={{ position: [8, 8, 10], fov: 45, near: 0.1, far: 100 }}
        shadows
        gl={{ antialias: true, alpha: false }}
      >
        <fog attach="fog" args={['#060E1A', 15, 35]} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 15, 5]} intensity={0.8} castShadow shadow-mapSize={[1024, 1024]} />
        <pointLight position={[0, 4, 0]} intensity={0.5} color="#00D4FF" distance={15} />
        <pointLight position={[-3, 2, 2]} intensity={0.3} color="#00E676" distance={10} />

        <Terrain />
        <WaterPlane level={waterLevel / 100} />
        <DamStructure gates={gates} generators={generators} />

        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={5}
          maxDistance={25}
          maxPolarAngle={Math.PI / 2.1}
        />

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.4}
            luminanceSmoothing={0.9}
            intensity={0.8}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
