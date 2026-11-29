import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface OrbitalGlobeCanvasProps {
  className?: string;
}

export function OrbitalGlobeCanvas({ className = '' }: OrbitalGlobeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState<'none' | 'reduced-motion' | 'no-webgl'>('none');

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotionQuery.matches) {
      setFallbackMode('reduced-motion');
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL vs GPU and check WebGL availability cleanly
    let isSoftwareGl = false;
    let hasWebGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (gl) {
        hasWebGl = true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      hasWebGl = false;
    }

    if (!hasWebGl) {
      setFallbackMode('no-webgl');
      return;
    }

    const isMobile = window.innerWidth < 768;
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05080a, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.35, isMobile ? 7.6 : 6.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode('no-webgl');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment reflection for metallic orbital rings
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-point emerald/cyan lighting rig
    const hemiLight = new THREE.HemisphereLight(0x34d399, 0x04110f, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xa7f3d0, 2.2);
    keyLight.position.set(5, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.8);
    rimLight.position.set(-5, -3, -4);
    scene.add(rimLight);

    // Composite hero group: luminous particle globe + geodesic core + 3 orbital rings + instanced nodes
    const orbitalRoot = new THREE.Group();
    scene.add(orbitalRoot);

    // 1. Inner translucent geodesic lattice
    const coreGeo = new THREE.IcosahedronGeometry(1.48, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x047857,
      emissiveIntensity: 0.42,
      roughness: 0.28,
      metalness: 0.72,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    orbitalRoot.add(coreMesh);

    // 2. Luminous Fibonacci particle globe
    const particleCount = isMobile ? 650 : 1100;
    const globePositions = new Float32Array(particleCount * 3);
    const globeColors = new Float32Array(particleCount * 3);
    const emeraldColor = new THREE.Color(0x10b981);
    const cyanColor = new THREE.Color(0x22d3ee);
    const _tempColor = new THREE.Color();

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < particleCount; i++) {
      const y = 1 - (i / (particleCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const r = 1.68 + (i % 5) * 0.015;
      globePositions[i * 3] = Math.cos(theta) * radiusAtY * r;
      globePositions[i * 3 + 1] = y * r;
      globePositions[i * 3 + 2] = Math.sin(theta) * radiusAtY * r;

      _tempColor.copy(emeraldColor).lerp(cyanColor, (y + 1) * 0.45);
      globeColors[i * 3] = _tempColor.r;
      globeColors[i * 3 + 1] = _tempColor.g;
      globeColors[i * 3 + 2] = _tempColor.b;
    }

    const globeGeo = new THREE.BufferGeometry();
    globeGeo.setAttribute('position', new THREE.BufferAttribute(globePositions, 3));
    globeGeo.setAttribute('color', new THREE.BufferAttribute(globeColors, 3));

    const globeMat = new THREE.PointsMaterial({
      size: isMobile ? 0.045 : 0.038,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particleGlobe = new THREE.Points(globeGeo, globeMat);
    orbitalRoot.add(particleGlobe);

    // 3. Three tilted metallic-emerald & cyan orbital rings
    const ringConfigs = [
      { radius: 2.35, tube: 0.022, color: 0x10b981, emissive: 0x059669, tiltX: 1.05, tiltY: 0.35, speed: 0.16 },
      { radius: 2.72, tube: 0.018, color: 0x22d3ee, emissive: 0x0891b2, tiltX: -0.78, tiltY: 0.92, speed: -0.12 },
      { radius: 3.08, tube: 0.014, color: 0x34d399, emissive: 0x047857, tiltX: 0.42, tiltY: -1.1, speed: 0.09 },
    ];

    const ringGroups: { group: THREE.Group; speed: number }[] = [];
    const ringGeometries: THREE.BufferGeometry[] = [];
    const ringMaterials: THREE.Material[] = [];

    for (const cfg of ringConfigs) {
      const rGroup = new THREE.Group();
      rGroup.rotation.set(cfg.tiltX, cfg.tiltY, 0);

      const torusGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 120);
      const torusMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.emissive,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.88,
        transparent: true,
        opacity: 0.88,
      });
      const torusMesh = new THREE.Mesh(torusGeo, torusMat);
      rGroup.add(torusMesh);

      // Orbiting satellite beacon on each ring
      const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.1,
        roughness: 0.15,
        metalness: 0.9,
      });
      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeMesh.position.set(cfg.radius, 0, 0);
      rGroup.add(nodeMesh);

      ringGeometries.push(torusGeo, nodeGeo);
      ringMaterials.push(torusMat, nodeMat);
      orbitalRoot.add(rGroup);
      ringGroups.push({ group: rGroup, speed: cfg.speed });
    }

    // 4. Slow ambient drifting particle field
    const dustCount = isMobile ? 120 : 240;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 14;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0x6ee7b7,
      size: 0.032,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dustField = new THREE.Points(dustGeo, dustMat);
    scene.add(dustField);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Mouse parallax & lifecycle state
    let pointerX = 0;
    let pointerY = 0;
    let isTabVisible = !document.hidden;
    let isInViewport = true;
    let contextLost = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * -0.35;
    };

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const scheduleNext = () => {
      if (!isTabVisible || !isInViewport || contextLost) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (!isTabVisible || !isInViewport || contextLost) return;
      const delta = Math.min(clock.getDelta(), 0.1);

      particleGlobe.rotation.y += delta * 0.11;
      coreMesh.rotation.y -= delta * 0.08;
      coreMesh.rotation.x += delta * 0.04;

      for (const item of ringGroups) {
        item.group.rotation.z += delta * item.speed;
      }

      dustField.rotation.y += delta * 0.025;

      // Smooth damped pointer parallax
      orbitalRoot.rotation.y = THREE.MathUtils.damp(orbitalRoot.rotation.y, pointerX, 3.2, delta);
      orbitalRoot.rotation.x = THREE.MathUtils.damp(orbitalRoot.rotation.x, pointerY, 3.2, delta);

      renderer.render(scene, camera);
      scheduleNext();
    };

    const startLoopIfReady = () => {
      if (isTabVisible && isInViewport && !contextLost) {
        clock.getDelta();
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (!isTabVisible) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
      } else {
        startLoopIfReady();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        isInViewport = visible;
        if (!visible) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
        } else {
          startLoopIfReady();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      setFallbackMode('no-webgl');
    };

    const handleContextRestored = () => {
      contextLost = false;
      setFallbackMode('none');
      startLoopIfReady();
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    startLoopIfReady();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      coreGeo.dispose();
      coreMat.dispose();
      globeGeo.dispose();
      globeMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      ringGeometries.forEach((g) => g.dispose());
      ringMaterials.forEach((m) => m.dispose());
      envTexture.dispose();
      renderer.dispose();
    };
  }, []);

  if (fallbackMode !== 'none') {
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center ${className}`}
        aria-label="Orbital career telemetry sphere graphic"
      >
        <svg viewBox="0 0 360 360" className="w-72 h-72 sm:w-88 sm:h-88 opacity-90" fill="none">
          <defs>
            <radialGradient id="globe-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
              <stop offset="65%" stopColor="#06B6D4" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#05080A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="180" cy="180" r="150" fill="url(#globe-glow)" />
          <circle cx="180" cy="180" r="82" stroke="#10B981" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="4 4" />
          <ellipse cx="180" cy="180" rx="135" ry="46" transform="rotate(-24 180 180)" stroke="#10B981" strokeWidth="1.5" strokeOpacity="0.7" />
          <ellipse cx="180" cy="180" rx="146" ry="52" transform="rotate(32 180 180)" stroke="#22D3EE" strokeWidth="1.3" strokeOpacity="0.55" />
          <circle cx="294" cy="128" r="5" fill="#22D3EE" />
          <circle cx="72" cy="112" r="4" fill="#10B981" />
        </svg>
      </div>
    );
  }

  return <div ref={containerRef} className={`w-full h-full ${className}`} aria-hidden="true" />;
}
