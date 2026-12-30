
import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function HeroAtmosphere() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();

    const camera = new THREE.OrthographicCamera(
      -8, 8, 5, -5, 0.1, 100
    );
    camera.position.z = 10;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Membuat bentuk daun yang lebih alami dan meruncing
    const leafShape = new THREE.Shape();

    leafShape.moveTo(0, 0);

    leafShape.bezierCurveTo(
      0.25, 0.02,
      0.62, 0.22,
      1.15, 0.72
    );

    leafShape.bezierCurveTo(
      0.72, 0.82,
      0.25, 0.45,
      0, 0
    );

    const leafGeometry = new THREE.ShapeGeometry(
      leafShape,
      20
    );

    const leafMaterial = new THREE.MeshBasicMaterial({
      color: 0x355b3d,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Tulang utama daun
    const veinPoints = [];

    for (let i = 0; i <= 12; i++) {
      const t = i / 12;

      veinPoints.push(
        new THREE.Vector3(
          1.15 * t,
          0.72 * t * t,
          0.02
        )
      );
    }

    const veinGeometry = new THREE.BufferGeometry().setFromPoints(
      veinPoints
    );

    const veinMaterial = new THREE.LineBasicMaterial({
      color: 0x24452e,
      transparent: true,
      opacity: 0.45,
    });

    // Tulang cabang daun
    const branchPoints = [];

    for (let i = 1; i <= 4; i++) {
      const t = i / 5;

      const x = 1.15 * t;
      const y = 0.72 * t * t;

      branchPoints.push(
        new THREE.Vector3(x, y, 0.02),
        new THREE.Vector3(
          x - 0.18,
          y + 0.16 * (1 - t),
          0.02
        )
      );

      branchPoints.push(
        new THREE.Vector3(x, y, 0.02),
        new THREE.Vector3(
          x + 0.13,
          y - 0.13 * t,
          0.02
        )
      );
    }

    const branchGeometry = new THREE.BufferGeometry().setFromPoints(
      branchPoints
    );

    const branchMaterial = new THREE.LineBasicMaterial({
      color: 0x355b3d,
      transparent: true,
      opacity: 0.28,
    });

    // Posisi daun dalam koordinat relatif layar.
    // Daun ditempatkan di pinggir, bukan di area headline.
    const leafSettings = [
      { x: -0.91, y: -0.70, scale: 0.95, rotation: 0.25 },
      { x: 0.91, y: 0.78, scale: 1.05, rotation: 2.8 },
      { x: 0.96, y: -0.42, scale: 0.85, rotation: 3.1 },
      { x: -0.93, y: 0.58, scale: 0.75, rotation: 0.5 },
      { x: 0.82, y: -0.82, scale: 0.9, rotation: 2.4 },
    ];

    const leaves = [];

    leafSettings.forEach((setting, index) => {
      const group = new THREE.Group();

      const leaf = new THREE.Mesh(
        leafGeometry,
        leafMaterial
      );

      leaf.scale.setScalar(setting.scale);
      group.add(leaf);

      const mainVein = new THREE.Line(
        veinGeometry,
        veinMaterial
      );

      mainVein.scale.setScalar(setting.scale);
      group.add(mainVein);

      const branches = new THREE.LineSegments(
        branchGeometry,
        branchMaterial
      );

      branches.scale.setScalar(setting.scale);
      group.add(branches);

      scene.add(group);

      leaves.push({
        group,
        ...setting,
        speed: 0.3 + index * 0.07,
        phase: index * 1.3,
      });
    });

    // Partikel cahaya yang sangat halus
    const particleCount = 24;
    const particlePositions = new Float32Array(
      particleCount * 3
    );

    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] =
        (Math.random() - 0.5) * 18;

      particlePositions[i * 3 + 1] =
        (Math.random() - 0.5) * 9;

      particlePositions[i * 3 + 2] = -1;
    }

    const particleGeometry = new THREE.BufferGeometry();

    particleGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );

    const particleMaterial = new THREE.PointsMaterial({
      color: 0xb0a77b,
      size: 0.035,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });

    const particles = new THREE.Points(
      particleGeometry,
      particleMaterial
    );

    scene.add(particles);

    // Mouse parallax
    const pointer = { x: 0, y: 0 };
    const targetPointer = { x: 0, y: 0 };

    const handlePointerMove = (event) => {
      const rect = container.getBoundingClientRect();

      targetPointer.x =
        ((event.clientX - rect.left) / rect.width - 0.5) * 2;

      targetPointer.y =
        ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    container.addEventListener(
      "pointermove",
      handlePointerMove
    );

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      const aspect = width / height;

      camera.left = -5 * aspect;
      camera.right = 5 * aspect;
      camera.top = 5;
      camera.bottom = -5;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);

      // Posisi daun dihitung ulang mengikuti ukuran layar
      leaves.forEach((leaf) => {
        leaf.baseX = leaf.x * 5 * aspect * 0.94;
        leaf.baseY = leaf.y * 4.4;
      });
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animationFrame;
    let elapsed = 0;
    let previousTime = 0;

    const animate = (time) => {
      animationFrame = requestAnimationFrame(animate);

      const delta = previousTime
        ? Math.min((time - previousTime) / 1000, 0.05)
        : 0;

      previousTime = time;

      if (!reduceMotion) {
        elapsed += delta;

        pointer.x +=
          (targetPointer.x - pointer.x) * 0.02;

        pointer.y +=
          (targetPointer.y - pointer.y) * 0.02;

        leaves.forEach((leaf) => {
          const {
            group,
            baseX,
            baseY,
            speed,
            phase,
            rotation,
          } = leaf;

          group.position.x =
            baseX +
            Math.sin(elapsed * speed + phase) * 0.14;

          group.position.y =
            baseY +
            Math.cos(elapsed * speed + phase) * 0.18;

          group.rotation.z =
            rotation +
            Math.sin(elapsed * speed + phase) * 0.09;
        });

        particles.position.y =
          Math.sin(elapsed * 0.2) * 0.1;
      }

      camera.position.x +=
        (pointer.x * 0.1 - camera.position.x) * 0.02;

      camera.position.y +=
        (-pointer.y * 0.07 - camera.position.y) * 0.02;

      renderer.render(scene, camera);
    };

    animationFrame = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrame);

      container.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      window.removeEventListener("resize", handleResize);

      leafGeometry.dispose();
      veinGeometry.dispose();
      branchGeometry.dispose();

      leafMaterial.dispose();
      veinMaterial.dispose();
      branchMaterial.dispose();

      particleGeometry.dispose();
      particleMaterial.dispose();

      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="absolute inset-0 z-[1] pointer-events-none overflow-hidden"
    />
  );
}
