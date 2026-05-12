import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Environment, Float, PresentationControls } from '@react-three/drei';
import * as THREE from 'three';

interface AirplaneProps {
  rotationZ: number;
}

function AirplaneModel({ rotationZ }: AirplaneProps) {
  const meshRef = useRef<THREE.Group>(null);

  // Convert degrees to radians for Three.js
  const rad = (rotationZ * Math.PI) / 180;

  return (
    <group ref={meshRef} rotation={[0, 0, -rad]}>
      {/* Fuselage */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.5, 2, 0.5]} />
        <meshStandardMaterial color="#ffffff" emissive="#333333" />
      </mesh>

      {/* Nose */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <coneGeometry args={[0.25, 0.5, 32]} />
        <meshStandardMaterial color="#39FF14" emissive="#124407" />
      </mesh>

      {/* Main Wings */}
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[3, 0.4, 0.1]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      {/* Tail - Horizontal Stabilizers */}
      <mesh position={[0, -0.8, 0]} castShadow>
        <boxGeometry args={[1.2, 0.3, 0.05]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>

      {/* Tail - Vertical Fin */}
      <mesh position={[0, -0.8, 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <boxGeometry args={[0.1, 0.5, 0.5]} />
        <meshStandardMaterial color="#39FF14" />
      </mesh>
    </group>
  );
}

export function Airplane3D({ rotationZ }: AirplaneProps) {
  return (
    <div className="w-full h-full">
      <Canvas shadows gl={{ antialias: true }}>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} castShadow />
        <spotLight position={[-10, 10, 10]} angle={0.15} penumbra={1} intensity={1} />
        
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
          <AirplaneModel rotationZ={rotationZ} />
        </Float>
        
        <Environment preset="city" />
      </Canvas>
    </div>
  );
}
