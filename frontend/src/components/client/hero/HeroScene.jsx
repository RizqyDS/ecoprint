import { Suspense, useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  ContactShadows,
  Environment,
  useTexture,
} from "@react-three/drei";
import * as THREE from "three";

import productImage from "../../../assets/products/product-1.png";

function updateFabricGeometry(geometry, originalPositions, time) {
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i++) {
    const x = originalPositions[i * 3];
    const y = originalPositions[i * 3 + 1];

    const wave1 = Math.sin(y * 2.2 + time * 1.2) * 0.12;
    const wave2 = Math.sin(x * 2.5 - time * 0.8) * 0.08;
    const wave3 = Math.cos((x + y) * 1.5 + time) * 0.04;

    positions.setZ(i, wave1 + wave2 + wave3);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

function BotanicalLeaf({
  position,
  rotation,
  scale = 1,
  color = "#647b4e",
  speed = 1,
}) {
  const leafRef = useRef(null);

  const leafGeometry = useMemo(() => {
    const shape = new THREE.Shape();

    shape.moveTo(0, 0);

    shape.bezierCurveTo(0.35, 0.25, 0.55, 0.75, 0, 1);

    shape.bezierCurveTo(-0.55, 0.75, -0.35, 0.25, 0, 0);

    return new THREE.ShapeGeometry(shape, 24);
  }, []);

  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0,
    });
  }, [color]);

  const veinGeometry = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0.05, 0.015),
      new THREE.Vector3(0, 0.95, 0.015),
    ];

    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  const veinMaterial = useMemo(() => {
    return new THREE.LineBasicMaterial({
      color: "#d9d6a8",
      transparent: true,
      opacity: 0.65,
    });
  }, []);

  useFrame((state) => {
    if (!leafRef.current) return;

    const time = state.clock.elapsedTime * speed;

    leafRef.current.position.y = position[1] + Math.sin(time * 0.8) * 0.12;

    leafRef.current.rotation.z = rotation[2] + Math.sin(time * 0.6) * 0.12;

    leafRef.current.rotation.x = rotation[0] + Math.cos(time * 0.5) * 0.08;
  });

  useEffect(() => {
    return () => {
      leafGeometry.dispose();
      material.dispose();
      veinGeometry.dispose();
      veinMaterial.dispose();
    };
  }, [leafGeometry, material, veinGeometry, veinMaterial]);

  return (
    <group ref={leafRef} position={position} rotation={rotation} scale={scale}>
      <mesh geometry={leafGeometry} material={material} castShadow />

      <line geometry={veinGeometry} material={veinMaterial} />
    </group>
  );
}

function FloatingLeaves() {
  const leaves = [
    {
      position: [-2.1, 1.1, 0.2],
      rotation: [0.2, 0.3, 0.8],
      scale: 0.55,
      color: "#71875b",
      speed: 0.8,
    },
    {
      position: [2.0, 0.7, -0.3],
      rotation: [0.4, 0.2, -0.7],
      scale: 0.7,
      color: "#9aab78",
      speed: 1.1,
    },
    {
      position: [-1.8, -1.2, 0.4],
      rotation: [0.3, 0.5, -0.5],
      scale: 0.4,
      color: "#a4a875",
      speed: 0.9,
    },
    {
      position: [1.9, -1.3, 0.2],
      rotation: [0.1, 0.4, 0.9],
      scale: 0.5,
      color: "#647b4e",
      speed: 1.2,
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

function FloatingProduct() {
  const meshRef = useRef(null);
  const elapsed = useRef(0);

  const texture = useTexture(productImage);

  const geometry = useMemo(() => {
    return new THREE.PlaneGeometry(3, 3.8, 48, 64);
  }, []);

  const originalPositions = useMemo(() => {
    return geometry.attributes.position.array.slice();
  }, [geometry]);

  const material = useMemo(() => {
    const clonedTexture = texture.clone();

    clonedTexture.colorSpace = THREE.SRGBColorSpace;
    clonedTexture.anisotropy = 16;

    return new THREE.MeshStandardMaterial({
      map: clonedTexture,
      roughness: 0.9,
      metalness: 0,
      side: THREE.DoubleSide,
    });
  }, [texture]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    elapsed.current += delta;

    const time = elapsed.current;

    updateFabricGeometry(geometry, originalPositions, time);

    const targetX = state.pointer.y * 0.12;
    const targetZ = -state.pointer.x * 0.15;

    meshRef.current.rotation.x = THREE.MathUtils.lerp(
      meshRef.current.rotation.x,
      targetX,
      0.04,
    );

    meshRef.current.rotation.z = THREE.MathUtils.lerp(
      meshRef.current.rotation.z,
      targetZ,
      0.04,
    );

    meshRef.current.rotation.y = Math.sin(time * 0.3) * 0.12;
  });

  return (
    <Float speed={1.2} rotationIntensity={0.08} floatIntensity={0.25}>
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        castShadow
        receiveShadow
      />
    </Float>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={1.2} />

      <directionalLight position={[3, 5, 5]} intensity={2} castShadow />

      <pointLight position={[-3, 1, 2]} intensity={0.8} color="#d8c6a5" />

      <Suspense fallback={null}>
        <FloatingProduct />

        <FloatingLeaves />

        <ContactShadows
          position={[0, -2.2, 0]}
          opacity={0.25}
          scale={8}
          blur={2.5}
        />

        <Environment preset="studio" />
      </Suspense>
    </>
  );
}

export default function HeroScene() {
  return (
    <div className="w-full h-87.5 md:h-125 lg:h-155">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 40 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
