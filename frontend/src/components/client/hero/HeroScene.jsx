import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Float,
  RoundedBox,
  useTexture,
} from "@react-three/drei";
import * as THREE from "three";

import toteTexture from "../../../assets/products/hero/tote-bag.png";
import pouchTexture from "../../../assets/products/hero/botanical-pouch.png";
import pillowTexture from "../../../assets/products/hero/fern-pillow.png";

// ==========================================
// PRODUCT TEXTURE
// ==========================================

function ProductPrint({ src, width, height, position }) {
  const texture = useTexture(src);

  const map = useMemo(() => {
    const cloned = texture.clone();
    cloned.colorSpace = THREE.SRGBColorSpace;
    cloned.anisotropy = 16;
    cloned.needsUpdate = true;
    return cloned;
  }, [texture]);

  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        map={map}
        transparent
        alphaTest={0.02}
        side={THREE.DoubleSide}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}

// ==========================================
// TOTE BAG HANDLE
// ==========================================

function ToteHandle() {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 0.85, 0),
      new THREE.Vector3(-0.48, 1.35, 0),
      new THREE.Vector3(-0.36, 1.95, 0),
      new THREE.Vector3(0, 2.15, 0),
      new THREE.Vector3(0.36, 1.95, 0),
      new THREE.Vector3(0.48, 1.35, 0),
      new THREE.Vector3(0.48, 0.85, 0),
    ]);

    return new THREE.TubeGeometry(curve, 48, 0.065, 12, false);
  }, []);

  return (
    <mesh geometry={geometry} position={[0, 0, 0.02]} castShadow>
      <meshStandardMaterial color="#d9c8a9" roughness={0.95} />
    </mesh>
  );
}

// ==========================================
// TOTE BAG
// ==========================================

function ToteBag() {
  const group = useRef(null);

  useFrame((state) => {
    if (!group.current) return;

    group.current.rotation.y =
      -0.12 + Math.sin(state.clock.elapsedTime * 0.4) * 0.035;
  });

  return (
    <Float speed={0.8} rotationIntensity={0.015} floatIntensity={0.045}>
      <group ref={group} position={[-0.65, 0.15, 0]}>
        <RoundedBox
          args={[1.75, 2.05, 0.34]}
          radius={0.09}
          smoothness={8}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#eee6d7" roughness={0.98} />
        </RoundedBox>

        <ProductPrint
          src={toteTexture}
          width={1.5}
          height={1.65}
          position={[0, -0.04, 0.181]}
        />

        <ToteHandle />

        {[-0.48, 0.48].map((x) => (
          <mesh
            key={x}
            position={[x, 0.85, 0.04]}
            castShadow
          >
            <boxGeometry args={[0.19, 0.22, 0.09]} />
            <meshStandardMaterial color="#dfd2bc" roughness={0.95} />
          </mesh>
        ))}
      </group>
    </Float>
  );
}

// ==========================================
// BOTANICAL PILLOW
// ==========================================

function Pillow() {
  const group = useRef(null);

  useFrame((state) => {
    if (!group.current) return;

    group.current.rotation.y =
      -0.18 + Math.sin(state.clock.elapsedTime * 0.35 + 2) * 0.025;
  });

  return (
    <Float speed={0.7} rotationIntensity={0.012} floatIntensity={0.04}>
      <group
        ref={group}
        position={[2.0, 0.65, -0.55]}
        rotation={[0.05, -0.18, -0.04]}
      >
        <RoundedBox
          args={[1.9, 1.9, 0.5]}
          radius={0.18}
          smoothness={10}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#e9e1d2" roughness={1} />
        </RoundedBox>

        <ProductPrint
          src={pillowTexture}
          width={1.65}
          height={1.65}
          position={[0, 0, 0.256]}
        />
      </group>
    </Float>
  );
}

// ==========================================
// BOTANICAL POUCH
// ==========================================

function Pouch() {
  const group = useRef(null);

  useFrame((state) => {
    if (!group.current) return;

    group.current.rotation.y =
      -0.2 + Math.sin(state.clock.elapsedTime * 0.5 + 1) * 0.025;
  });

  return (
    <Float speed={0.9} rotationIntensity={0.015} floatIntensity={0.05}>
      <group
        ref={group}
        position={[1.1, -1.0, 1.15]}
        rotation={[0.05, -0.2, -0.04]}
      >
        <RoundedBox
          args={[1.65, 1.05, 0.48]}
          radius={0.13}
          smoothness={8}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#d8c8ad" roughness={0.98} />
        </RoundedBox>

        <ProductPrint
          src={pouchTexture}
          width={1.43}
          height={0.83}
          position={[0, -0.01, 0.246]}
        />

        <mesh position={[0, 0.54, 0]}>
          <boxGeometry args={[1.5, 0.045, 0.48]} />
          <meshStandardMaterial
            color="#94704b"
            metalness={0.55}
            roughness={0.45}
          />
        </mesh>

        <mesh position={[0.7, 0.55, 0.25]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[0.07, 0.2, 0.04]} />
          <meshStandardMaterial
            color="#a47d4e"
            metalness={0.7}
            roughness={0.35}
          />
        </mesh>
      </group>
    </Float>
  );
}

// ==========================================
// STONE PODIUM
// ==========================================

function Podium({ position, size, color = "#d8d0c0" }) {
  return (
    <RoundedBox
      position={position}
      args={size}
      radius={0.07}
      smoothness={5}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} roughness={0.95} />
    </RoundedBox>
  );
}

function DisplayPlatforms() {
  return (
    <>
      {/* Tote podium */}
      <Podium
        position={[-0.65, -1.25, -0.15]}
        size={[2.35, 0.38, 1.55]}
        color="#d9d0bf"
      />

      {/* Pillow podium */}
      <Podium
        position={[2.0, -1.45, -0.55]}
        size={[2.35, 0.38, 1.55]}
        color="#d4cbbb"
      />

      {/* Pouch podium */}
      <Podium
        position={[1.1, -1.65, 1.05]}
        size={[2.05, 0.3, 1.2]}
        color="#e3dac9"
      />
    </>
  );
}

// ==========================================
// DECORATIVE BOTANICAL LEAVES
// ==========================================

function BotanicalLeaf({ position, rotation, scale, color }) {
  const leaf = useRef(null);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();

    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.35, 0.25, 0.55, 0.75, 0, 1);
    shape.bezierCurveTo(-0.55, 0.75, -0.35, 0.25, 0, 0);

    return new THREE.ShapeGeometry(shape, 24);
  }, []);

  useFrame((state) => {
    if (!leaf.current) return;

    leaf.current.rotation.z =
      rotation[2] + Math.sin(state.clock.elapsedTime * 0.5) * 0.035;
  });

  return (
    <mesh
      ref={leaf}
      geometry={geometry}
      position={position}
      rotation={rotation}
      scale={scale}
    >
      <meshStandardMaterial
        color={color}
        side={THREE.DoubleSide}
        roughness={1}
      />
    </mesh>
  );
}

function DecorativeLeaves() {
  const leaves = [
    {
      position: [-2.4, 1.8, -0.8],
      rotation: [0.2, 0.3, 0.8],
      scale: 0.65,
      color: "#78865b",
    },
    {
      position: [3.5, 1.7, -0.7],
      rotation: [0.2, 0.3, -0.7],
      scale: 0.75,
      color: "#647b4e",
    },
    {
      position: [4.0, -1.0, 0],
      rotation: [0.2, 0.3, 0.6],
      scale: 0.6,
      color: "#829066",
    },
  ];

  return (
    <>
      {leaves.map((leaf, index) => (
        <BotanicalLeaf key={index} {...leaf} />
      ))}
    </>
  );
}

// ==========================================
// SCENE
// ==========================================

function Scene() {
  return (
    <>
      <ambientLight intensity={1.3} />

      <directionalLight
        position={[-3, 7, 6]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <directionalLight
        position={[4, 3, -3]}
        intensity={0.7}
        color="#f3dfc0"
      />

      <group position={[2.5, 0, 0]}>
        <DisplayPlatforms />

        <ToteBag />
        <Pillow />
        <Pouch />

        <DecorativeLeaves />
      </group>

      <ContactShadows
        position={[2.5, -1.85, 0]}
        opacity={0.35}
        scale={9}
        blur={2.5}
        far={4}
        resolution={512}
      />

      <Environment preset="studio" />
    </>
  );
}

// ==========================================
// HERO SCENE
// ==========================================

export default function HeroScene() {
  return (
    <div className="absolute inset-0 z-0 h-full w-full pointer-events-none">
      <Canvas
        shadows
        camera={{
          position: [0, 1.1, 11],
          fov: 38,
        }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
