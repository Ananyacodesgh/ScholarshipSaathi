import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface HeroSceneCanvasProps {
  theme: 'dark' | 'light';
  scrollProgress: number;
}

export function HeroSceneCanvas({ theme, scrollProgress }: HeroSceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(scrollProgress);
  const themeRef = useRef(theme);
  const sceneHooksRef = useRef<{
    setTheme: (t: 'dark' | 'light') => void;
    setScroll: (p: number) => void;
  } | null>(null);

  useEffect(() => {
    scrollRef.current = scrollProgress;
    sceneHooksRef.current?.setScroll(scrollProgress);
  }, [scrollProgress]);

  useEffect(() => {
    themeRef.current = theme;
    sceneHooksRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const canvas = renderer.domElement;
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.2, 8.8);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Warm Sunlit Yellow + Sunset Orange + Pinkish Tint lighting rig
    const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x9a3412, 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3c4, 1.85);
    keyLight.position.set(4.5, 6.5, 5.5);
    scene.add(keyLight);

    const orangeRim = new THREE.PointLight(0xf97316, 4.0, 24);
    orangeRim.position.set(-5.2, 2.5, -2.0);
    scene.add(orangeRim);

    const pinkRim = new THREE.PointLight(0xf472b6, 3.6, 24);
    pinkRim.position.set(5.0, -2.8, 2.2);
    scene.add(pinkRim);

    const disposables: Array<{ dispose?: () => void }> = [];
    const track = <T extends { dispose?: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const makeRupeeTexture = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
      grad.addColorStop(0, '#FEF3C7');
      grad.addColorStop(0.75, '#F59E0B');
      grad.addColorStop(1, '#B45309');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 98, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#451A03';
      ctx.font = 'bold 124px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('₹', 128, 134);

      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return tex;
    };

    const makeScrollTexture = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#E2E8F0';
      for (let y = 54; y <= 198; y += 26) {
        ctx.fillRect(42, y, y === 198 ? 110 : 172, 8);
      }
      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const makeSparkleTexture = () => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.92)');
      g.addColorStop(0.5, 'rgba(249, 115, 22, 0.62)');
      g.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Composite Graduation Cap (7 parts)
    const capGroup = new THREE.Group();
    const capMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xea580c,
        roughness: 0.24,
        metalness: 0.14,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.24,
        metalness: 0.88,
      })
    );
    const tasselMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.44,
        metalness: 0.12,
      })
    );

    const boardShape = new THREE.Shape();
    boardShape.moveTo(0, 1.05);
    boardShape.lineTo(1.05, 0);
    boardShape.lineTo(0, -1.05);
    boardShape.lineTo(-1.05, 0);
    boardShape.closePath();

    const boardGeo = track(
      new THREE.ExtrudeGeometry(boardShape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 2,
      })
    );
    boardGeo.center();
    const boardMesh = new THREE.Mesh(boardGeo, capMat);
    boardMesh.rotation.x = Math.PI / 2;
    boardMesh.position.y = 0.26;
    capGroup.add(boardMesh);

    const crownMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.68, 0.56, 24)), capMat);
    crownMesh.position.y = -0.02;
    capGroup.add(crownMesh);

    const trimMesh = new THREE.Mesh(track(new THREE.TorusGeometry(0.66, 0.03, 12, 32)), goldMat);
    trimMesh.rotation.x = Math.PI / 2;
    trimMesh.position.y = -0.26;
    capGroup.add(trimMesh);

    const btnMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 16)), goldMat);
    btnMesh.position.y = 0.34;
    capGroup.add(btnMesh);

    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0),
      new THREE.Vector3(0.42, 0.36, 0.38),
      new THREE.Vector3(0.72, 0.24, 0.62),
      new THREE.Vector3(0.76, -0.18, 0.66),
    ]);
    capGroup.add(new THREE.Mesh(track(new THREE.TubeGeometry(cordCurve, 20, 0.022, 8, false)), goldMat));

    const beadMesh = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 12, 12)), goldMat);
    beadMesh.position.set(0.76, -0.2, 0.66);
    capGroup.add(beadMesh);

    const dropMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.095, 0.32, 14)), tasselMat);
    dropMesh.position.set(0.76, -0.39, 0.66);
    capGroup.add(dropMesh);

    capGroup.position.set(-2.95, 1.15, -0.6);
    capGroup.rotation.set(0.28, 0.45, -0.18);
    capGroup.scale.setScalar(1.0);

    // 2. Rupee Coins
    const rupeeTex = makeRupeeTexture();
    const buildRupeeCoin = (x: number, y: number, z: number, scale: number, phase: number) => {
      const coin = new THREE.Group();
      const rimMat = track(
        new THREE.MeshPhysicalMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.88, clearcoat: 0.85 })
      );
      const faceMat = track(
        new THREE.MeshStandardMaterial({ map: rupeeTex, roughness: 0.35, metalness: 0.6 })
      );
      const haloMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0xf472b6,
          roughness: 0.14,
          metalness: 0.05,
          transparent: true,
          opacity: 0.38,
        })
      );

      coin.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.55, 0.075, 14, 32)), rimMat));
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.51, 0.51, 0.09, 28)), faceMat);
      body.rotation.x = Math.PI / 2;
      coin.add(body);
      coin.add(new THREE.Mesh(track(new THREE.TorusGeometry(0.68, 0.025, 10, 32)), haloMat));
      coin.position.set(x, y, z);
      coin.scale.setScalar(scale);
      coin.userData = { baseY: y, phase, rotSpeed: 0.45 + phase * 0.12 };
      return coin;
    };

    const coins = [
      buildRupeeCoin(3.15, 1.35, -0.9, 0.9, 0.2),
      buildRupeeCoin(-3.2, -1.4, -1.3, 0.75, 1.6),
      buildRupeeCoin(0.4, 2.25, -2.4, 0.6, 2.9),
    ];

    // 3. Scroll / Certificate
    const scrollGroup = new THREE.Group();
    const paperMat = track(new THREE.MeshStandardMaterial({ map: makeScrollTexture(), roughness: 0.65 }));
    const ribbonMat = track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3, metalness: 0.2 }));
    const sealMat = track(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.28, metalness: 0.4 }));

    const rollMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 1.55, 22)), paperMat);
    rollMesh.rotation.z = Math.PI / 2;
    scrollGroup.add(rollMesh);

    const endCapGeo = track(new THREE.TorusGeometry(0.24, 0.035, 10, 22));
    const leftEnd = new THREE.Mesh(endCapGeo, paperMat);
    leftEnd.rotation.y = Math.PI / 2;
    leftEnd.position.x = -0.77;
    scrollGroup.add(leftEnd);

    const rightEnd = new THREE.Mesh(endCapGeo, paperMat);
    rightEnd.rotation.y = Math.PI / 2;
    rightEnd.position.x = 0.77;
    scrollGroup.add(rightEnd);

    const bandMesh = new THREE.Mesh(track(new THREE.TorusGeometry(0.255, 0.04, 12, 24)), ribbonMat);
    bandMesh.rotation.y = Math.PI / 2;
    scrollGroup.add(bandMesh);

    const sealMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 18)), sealMat);
    sealMesh.position.set(0, 0, 0.27);
    sealMesh.rotation.x = Math.PI / 2;
    scrollGroup.add(sealMesh);

    scrollGroup.position.set(2.85, -1.25, -0.8);
    scrollGroup.rotation.set(0.35, -0.5, 0.22);

    // 4. Subtle drifting particles
    const sparkleCount = isSoftwareGl ? 45 : 90;
    const sparklePositions = new Float32Array(sparkleCount * 3);
    for (let i = 0; i < sparkleCount; i++) {
      sparklePositions[i * 3] = (Math.random() - 0.5) * 15;
      sparklePositions[i * 3 + 1] = (Math.random() - 0.5) * 9.5;
      sparklePositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
    }
    const sparkleGeo = track(new THREE.BufferGeometry());
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    const sparkleMat = track(
      new THREE.PointsMaterial({
        size: 0.18,
        map: makeSparkleTexture(),
        transparent: true,
        opacity: themeRef.current === 'light' ? 0.45 : 0.75,
        depthWrite: false,
      })
    );
    const sparkles = new THREE.Points(sparkleGeo, sparkleMat);

    rootGroup.add(sparkles, capGroup, scrollGroup, ...coins);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let isTabVisible = !document.hidden;
    let isHeroVisible = true;
    let frameId = 0;
    let disposed = false;

    const heroEl = document.getElementById('heroSection');
    let heroObserver: IntersectionObserver | null = null;
    if (heroEl && 'IntersectionObserver' in window) {
      heroObserver = new IntersectionObserver(
        (entries) => {
          isHeroVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 }
      );
      heroObserver.observe(heroEl);
    }

    const clock = new THREE.Clock();
    let elapsed = 0;

    const renderStep = (dt: number) => {
      elapsed += dt;
      const damp = 1 - Math.exp(-5 * dt);
      pointer.x += (pointer.targetX - pointer.x) * damp;
      pointer.y += (pointer.targetY - pointer.y) * damp;

      rootGroup.position.y = scrollRef.current * 1.3;
      rootGroup.rotation.y = pointer.x * 0.14 + scrollRef.current * 0.2;
      rootGroup.rotation.x = -pointer.y * 0.08;

      capGroup.position.y = 1.15 + Math.sin(elapsed * 1.2) * 0.16;
      capGroup.rotation.y = 0.45 + Math.sin(elapsed * 0.65) * 0.22 + pointer.x * 0.16;

      scrollGroup.position.y = -1.25 + Math.cos(elapsed * 1.05) * 0.15;
      scrollGroup.rotation.z = 0.22 + Math.sin(elapsed * 0.7) * 0.1;

      for (const coin of coins) {
        const { baseY, phase, rotSpeed } = coin.userData;
        coin.position.y = baseY + Math.sin(elapsed * 1.35 + phase) * 0.15;
        coin.rotation.y = elapsed * rotSpeed + pointer.x * 0.22;
        coin.rotation.x = Math.sin(elapsed * 0.8 + phase) * 0.2;
      }

      sparkles.rotation.y = elapsed * 0.025;
      renderer.render(scene, camera);
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const scheduleNext = () => {
      if (disposed || reducedMotion) return;
      frameId = requestAnimationFrame(tick);
    };

    const tick = () => {
      frameId = 0;
      if (disposed) return;
      if (!isTabVisible || !isHeroVisible) {
        frameId = window.setTimeout(scheduleNext, 250);
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.08);
      renderStep(dt);
      if (isSoftwareGl) afterDraw(scheduleNext);
      else scheduleNext();
    };

    const onVisibility = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && !reducedMotion && !frameId && !disposed) {
        clock.getDelta();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onResize = () => {
      if (disposed) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      if (reducedMotion) renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    sceneHooksRef.current = {
      setTheme: (t) => {
        sparkleMat.opacity = t === 'light' ? 0.45 : 0.75;
        hemiLight.intensity = t === 'light' ? 1.35 : 1.05;
        if (reducedMotion && !disposed) renderer.render(scene, camera);
      },
      setScroll: () => {
        if (reducedMotion && !disposed) renderStep(0);
      },
    };

    renderStep(0.016);
    if (!reducedMotion) scheduleNext();

    return () => {
      disposed = true;
      sceneHooksRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      heroObserver?.disconnect();
      envRT.dispose();
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return <div ref={containerRef} className="hero-canvas-layer" aria-hidden="true" />;
}
