
import { Suspense, useRef, useMemo, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  ContactShadows,
  Environment,
  useTexture,
} from "@react-three/drei";
import * as THREE from "three";

import product1 from "../../../assets/products/product-1.png";
import product2 from "../../../assets/products/product-2.png";
import product3 from "../../../assets/products/product-3.png";
import product4 from "../../../assets/products/product-4.png";

// FABRIC WAVE
function updateFabricGeometry(geometry, originalPositions, time) {
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i++) {
    const x = originalPositions[i * 3];
    const y = originalPositions[i * 3 + 1];

    const wave1 = Math.sin(y * 2.2 + time * 1.2) * 0.1;
    const wave2 = Math.sin(x * 2.5 - time * 0.8) * 0.07;
    const wave3 = Math.cos((x + y) * 1.5 + time) * 0.035;

    positions.setZ(i, wave1 + wave2 + wave3);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();
}

// ISOMETRIC PRODUCT
function FloatingProduct({
  image,
  position,
  scale = 1,
  rotation = [0, 0, 0],
  speed = 1,
}) {
  const meshRef = useRef(null);
  const elapsed = useRef(0);

  const texture = useTexture(image);

  const geometry = useMemo(() => {
    return new THREE.PlaneGeometry(1.8, 2.3, 40, 48);
  }, []);

  const originalPositions = useMemo(() => {
    return geometry.attributes.position.array.slice();
  }, [geometry]);

  const material = useMemo(() => {
    const clonedTexture = texture.clone();

    clonedTexture.colorSpace = THREE.SRGBColorSpace;
    clonedTexture.anisotropy = 16;

    return new THREE.MeshBasicMaterial({
      map: clonedTexture,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
      toneMapped: false,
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

    const time = elapsed.current * speed;

    updateFabricGeometry(
      geometry,
      originalPositions,
      time
    );

    meshRef.current.rotation.x = THREE.MathUtils.lerp(
      meshRef.current.rotation.x,
      rotation[0] + state.pointer.y * 0.035,
      0.04
    );

    meshRef.current.rotation.z = THREE.MathUtils.lerp(
      meshRef.current.rotation.z,
      rotation[2] - state.pointer.x * 0.06,
      0.04
    );

    meshRef.current.rotation.y =
      rotation[1] + Math.sin(time * 0.4) * 0.08;
  });

  return (
    <Float
      speed={0.8 * speed}
      rotationIntensity={0.035}
      floatIntensity={0.16}
    >
      <mesh
        ref={meshRef}
        geometry={geometry}
        material={material}
        position={position}
        scale={scale}
        castShadow
        receiveShadow
      />
    </Float>
  );
}

// ISOMETRIC DISPLAY PLATFORM
function DisplayPlatform({
  position,
  size = [2.4, 0.22, 1.5],
  color = "#d8d0bd",
}) {
  const geometry = useMemo(() => {
    return new THREE.BoxGeometry(...size);
  }, [size]);

  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0,
    });
  }, [color]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      position={position}
      castShadow
      receiveShadow
    />
  );
}

// BOTANICAL LEAF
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

    leafRef.current.position.y =
      position[1] + Math.sin(time * 0.8) * 0.1;

    leafRef.current.rotation.z =
      rotation[2] + Math.sin(time * 0.6) * 0.1;

    leafRef.current.rotation.x =
      rotation[0] + Math.cos(time * 0.5) * 0.06;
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
    <group
      ref={leafRef}
      position={position}
      rotation={rotation}
      scale={scale}
    >
      <mesh
        geometry={leafGeometry}
        material={material}
        castShadow
      />

      <line
        geometry={veinGeometry}
        material={veinMaterial}
      />
    </group>
  );
}

// PRODUCT COLLECTION
function FloatingProducts() {
  return (
    <>
      {/* BACK DISPLAY */}
      <DisplayPlatform
        position={[1.7, -1.45, -0.8]}
        size={[3.1, 0.22, 1.8]}
        color="#d8d0bd"
      />

      <DisplayPlatform
        position={[4.1, -1.45, -0.5]}
        size={[2.3, 0.22, 1.8]}
        color="#c9c1ae"
      />

      {/* LEFT PRODUCT */}
      <FloatingProduct
        image={product1}
        position={[-1.2, 0.65, 0.7]}
        scale={1.3}
        rotation={[0.22, -0.12, 0.15]}
        speed={0.8}
      />

      {/* CENTER LEFT */}
      <FloatingProduct
        image={product2}
        position={[0.8, -0.25, 1.2]}
        scale={1.25}
        rotation={[0.18, 0.18, -0.12]}
        speed={1}
      />

      {/* CENTER TOP */}
      <FloatingProduct
        image={product3}
        position={[2.5, 1.05, -0.1]}
        scale={1.35}
        rotation={[0.25, -0.2, 0.12]}
        speed={0.9}
      />

      {/* RIGHT TOP */}
      <FloatingProduct
        image={product4}
        position={[4.3, 0.35, 0.8]}
        scale={1.25}
        rotation={[0.18, 0.18, -0.18]}
        speed={1.1}
      />

      {/* LOWER CENTER */}
      <FloatingProduct
        image={product1}
        position={[1.8, -1.35, 1.4]}
        scale={1.05}
        rotation={[0.15, -0.15, 0.18]}
        speed={0.85}
      />

      {/* LOWER RIGHT */}
      <FloatingProduct
        image={product2}
        position={[4.1, -1.2, 1.2]}
        scale={1.1}
        rotation={[0.2, 0.15, -0.15]}
        speed={1}
      />
    </>
  );
}

// BOTANICAL DECORATION
function FloatingLeaves() {
  const leaves = [
    {
      position: [-1.8, 1.7, 0.3],
      rotation: [0.3, 0.2, 0.8],
      scale: 0.55,
      color: "#71875b",
      speed: 0.8,
    },
    {
      position: [0.1, 1.9, -0.5],
      rotation: [0.4, 0.2, -0.7],
      scale: 0.45,
      color: "#9aab78",
      speed: 1,
    },
    {
      position: [3.4, 1.8, 0.2],
      rotation: [0.2, 0.3, 0.9],
      scale: 0.55,
      color: "#647b4e",
      speed: 0.9,
    },
    {
      position: [5.2, 0.7, 0.3],
      rotation: [0.3, 0.2, -0.6],
      scale: 0.65,
      color: "#9aab78",
      speed: 1.1,
    },
    {
      position: [0.1, -1.7, 0.2],
      rotation: [0.2, 0.4, -0.5],
      scale: 0.4,
      color: "#a4a875",
      speed: 0.9,
    },
    {
      position: [5.1, -1.8, 0.2],
      rotation: [0.1, 0.4, 0.9],
      scale: 0.5,
      color: "#647b4e",
      speed: 1,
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

// MAIN SCENE
function Scene() {
  return (
    <>
      <ambientLight intensity={1.4} />

      <directionalLight
        position={[4, 7, 6]}
        intensity={2}
        castShadow
      />

      <pointLight
        position={[-3, 2, 4]}
        intensity={0.7}
        color="#e5d6b8"
      />

      <Suspense fallback={null}>
        <FloatingProducts />

        <FloatingLeaves />

        <ContactShadows
          position={[1.5, -2.1, -0.8]}
          opacity={0.3}
          scale={11}
          blur={2.8}
        />

        <Environment preset="studio" />
      </Suspense>
    </>
  );
}

// HERO SCENE
export default function HeroScene() {
  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none">
      <Canvas
        camera={{
          position: [3.2, 3.2, 10],
          fov: 42,
        }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <Scene />
      </Canvas>
    </div>
  );
}
