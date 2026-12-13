// 3D Hero Scene using Three.js (Graduation Cap, Rupee Coins, Scroll, Sparkles)
// Accepts injected THREE + RoomEnvironment so both CDN importmaps and bundled Vite work identically.

export function createHeroScene(THREE, RoomEnvironment, container, options = {}) {
  if (!container || !THREE) return { setScrollProgress() {}, setTheme() {}, destroy() {} };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Software WebGL detector (never checks UA)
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

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    // WebGL unavailable -> static CSS gradient fallback remains visible
    return { setScrollProgress() {}, setTheme() {}, destroy() {} };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const canvas = renderer.domElement;
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.2, 8.8);

  // Procedural studio environment for PBR highlights on metallic/glass coins
  let envRT = null;
  if (RoomEnvironment) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();
  }

  // Warm/Cool 3-point lighting rig
  const hemiLight = new THREE.HemisphereLight(0xd8ccff, 0x26164f, 1.0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
  keyLight.position.set(4.5, 6.5, 5.5);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0xff8fd8, 4.5, 22);
  rimLight.position.set(-5.2, 2.6, -2.5);
  scene.add(rimLight);

  const mintLight = new THREE.PointLight(0x8fffe0, 3.2, 20);
  mintLight.position.set(4.8, -3.2, 2.2);
  scene.add(mintLight);

  const disposables = [];
  const track = (item) => {
    disposables.push(item);
    return item;
  };

  // --- Procedural Textures ---
  function makeRupeeCoinTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, '#fff4b8');
    grad.addColorStop(0.75, '#f2c94c');
    grad.addColorStop(1, '#c48d1c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(130, 82, 0, 0.45)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 98, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#734200';
    ctx.font = 'bold 124px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', 128, 134);

    const tex = track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  function makeScrollTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f8f2ff';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#cfc2f5';
    for (let y = 54; y <= 198; y += 26) {
      ctx.fillRect(42, y, y === 198 ? 110 : 172, 8);
    }
    const tex = track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSparkleTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(185,168,255,0.85)');
    g.addColorStop(1, 'rgba(185,168,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // --- 1. Composite Graduation Cap (7 parts) ---
  function buildGraduationCap() {
    const cap = new THREE.Group();

    const boardMat = track(new THREE.MeshPhysicalMaterial({
      color: 0x3b238a,
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }));
    const goldMat = track(new THREE.MeshStandardMaterial({
      color: 0xffcf5c,
      roughness: 0.24,
      metalness: 0.88,
    }));
    const tasselMat = track(new THREE.MeshStandardMaterial({
      color: 0xff8fd8,
      roughness: 0.52,
      metalness: 0.1,
    }));

    // Mortarboard diamond via beveled ExtrudeGeometry
    const boardShape = new THREE.Shape();
    boardShape.moveTo(0, 1.05);
    boardShape.lineTo(1.05, 0);
    boardShape.lineTo(0, -1.05);
    boardShape.lineTo(-1.05, 0);
    boardShape.closePath();

    const boardGeo = track(new THREE.ExtrudeGeometry(boardShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    }));
    boardGeo.center();
    const boardMesh = new THREE.Mesh(boardGeo, boardMat);
    boardMesh.rotation.x = Math.PI / 2;
    boardMesh.position.y = 0.26;
    cap.add(boardMesh);

    // Skullcap
    const crownGeo = track(new THREE.CylinderGeometry(0.62, 0.68, 0.56, 24));
    const crownMesh = new THREE.Mesh(crownGeo, boardMat);
    crownMesh.position.y = -0.02;
    cap.add(crownMesh);

    // Gold band ring
    const trimGeo = track(new THREE.TorusGeometry(0.66, 0.03, 12, 32));
    const trimMesh = new THREE.Mesh(trimGeo, goldMat);
    trimMesh.rotation.x = Math.PI / 2;
    trimMesh.position.y = -0.26;
    cap.add(trimMesh);

    // Top button finial
    const btnGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 0.07, 16));
    const btnMesh = new THREE.Mesh(btnGeo, goldMat);
    btnMesh.position.y = 0.34;
    cap.add(btnMesh);

    // Tassel cord
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 0),
      new THREE.Vector3(0.42, 0.36, 0.38),
      new THREE.Vector3(0.72, 0.24, 0.62),
      new THREE.Vector3(0.76, -0.18, 0.66),
    ]);
    const cordGeo = track(new THREE.TubeGeometry(cordCurve, 20, 0.022, 8, false));
    cap.add(new THREE.Mesh(cordGeo, goldMat));

    // Tassel drop + knot bead
    const beadGeo = track(new THREE.SphereGeometry(0.055, 12, 12));
    const beadMesh = new THREE.Mesh(beadGeo, goldMat);
    beadMesh.position.set(0.76, -0.2, 0.66);
    cap.add(beadMesh);

    const dropGeo = track(new THREE.ConeGeometry(0.095, 0.32, 14));
    const dropMesh = new THREE.Mesh(dropGeo, tasselMat);
    dropMesh.position.set(0.76, -0.39, 0.66);
    cap.add(dropMesh);

    cap.position.set(-2.9, 1.15, -0.6);
    cap.rotation.set(0.28, 0.45, -0.18);
    cap.scale.setScalar(1.05);
    return cap;
  }

  // --- 2. Composite Rupee Coin (4 parts each) ---
  const rupeeTexture = makeRupeeCoinTexture();
  function buildRupeeCoin(x, y, z, scale, phase) {
    const coin = new THREE.Group();

    const rimMat = track(new THREE.MeshPhysicalMaterial({
      color: 0xf7c95c,
      roughness: 0.2,
      metalness: 0.9,
      clearcoat: 0.85,
    }));
    const faceMat = track(new THREE.MeshStandardMaterial({
      map: rupeeTexture,
      roughness: 0.35,
      metalness: 0.65,
    }));
    const haloMat = track(new THREE.MeshPhysicalMaterial({
      color: 0xb9a8ff,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
    }));

    const rimGeo = track(new THREE.TorusGeometry(0.55, 0.075, 14, 32));
    coin.add(new THREE.Mesh(rimGeo, rimMat));

    const bodyGeo = track(new THREE.CylinderGeometry(0.51, 0.51, 0.09, 28));
    const bodyMesh = new THREE.Mesh(bodyGeo, faceMat);
    bodyMesh.rotation.x = Math.PI / 2;
    coin.add(bodyMesh);

    const haloGeo = track(new THREE.TorusGeometry(0.68, 0.025, 10, 32));
    coin.add(new THREE.Mesh(haloGeo, haloMat));

    coin.position.set(x, y, z);
    coin.scale.setScalar(scale);
    coin.userData = { baseY: y, phase, rotSpeed: 0.45 + phase * 0.12 };
    return coin;
  }

  // --- 3. Composite Floating Scroll / Certificate (4 parts) ---
  const scrollTexture = makeScrollTexture();
  function buildScroll() {
    const scroll = new THREE.Group();

    const paperMat = track(new THREE.MeshStandardMaterial({
      map: scrollTexture,
      roughness: 0.68,
      metalness: 0.02,
    }));
    const ribbonMat = track(new THREE.MeshStandardMaterial({
      color: 0x6c4bff,
      roughness: 0.32,
      metalness: 0.25,
    }));
    const sealMat = track(new THREE.MeshStandardMaterial({
      color: 0xff8fd8,
      roughness: 0.28,
      metalness: 0.45,
    }));

    const rollGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 1.55, 22));
    const rollMesh = new THREE.Mesh(rollGeo, paperMat);
    rollMesh.rotation.z = Math.PI / 2;
    scroll.add(rollMesh);

    const endCapGeo = track(new THREE.TorusGeometry(0.24, 0.035, 10, 22));
    const leftEnd = new THREE.Mesh(endCapGeo, paperMat);
    leftEnd.rotation.y = Math.PI / 2;
    leftEnd.position.x = -0.77;
    scroll.add(leftEnd);

    const rightEnd = new THREE.Mesh(endCapGeo, paperMat);
    rightEnd.rotation.y = Math.PI / 2;
    rightEnd.position.x = 0.77;
    scroll.add(rightEnd);

    const bandGeo = track(new THREE.TorusGeometry(0.255, 0.04, 12, 24));
    const bandMesh = new THREE.Mesh(bandGeo, ribbonMat);
    bandMesh.rotation.y = Math.PI / 2;
    scroll.add(bandMesh);

    const sealGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 18));
    const sealMesh = new THREE.Mesh(sealGeo, sealMat);
    sealMesh.position.set(0, 0, 0.27);
    sealMesh.rotation.x = Math.PI / 2;
    scroll.add(sealMesh);

    scroll.position.set(2.8, -1.25, -0.8);
    scroll.rotation.set(0.35, -0.5, 0.22);
    return scroll;
  }

  // --- 4. Sparkle Field ---
  const sparkleCount = isSoftwareGl ? 60 : 120;
  const sparklePositions = new Float32Array(sparkleCount * 3);
  for (let i = 0; i < sparkleCount; i++) {
    sparklePositions[i * 3] = (Math.random() - 0.5) * 15;
    sparklePositions[i * 3 + 1] = (Math.random() - 0.5) * 9.5;
    sparklePositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
  }
  const sparkleGeo = track(new THREE.BufferGeometry());
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
  const sparkleMat = track(new THREE.PointsMaterial({
    size: 0.19,
    map: makeSparkleTexture(),
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const sparkles = new THREE.Points(sparkleGeo, sparkleMat);
  rootGroup.add(sparkles);

  const capGroup = buildGraduationCap();
  const scrollGroup = buildScroll();
  const coins = [
    buildRupeeCoin(3.1, 1.35, -0.9, 0.92, 0.2),
    buildRupeeCoin(-3.2, -1.4, -1.3, 0.78, 1.6),
    buildRupeeCoin(0.4, 2.25, -2.4, 0.62, 2.9),
  ];

  rootGroup.add(capGroup, scrollGroup, ...coins);

  // Pointer parallax & scroll state
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollProgress = 0;

  function onPointerMove(e) {
    pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.targetY = -((e.clientY / window.innerHeight) * 2 - 1);
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Pause rendering when tab hidden or hero completely scrolled away if desired,
  // while gently drifting during hero view
  let isTabVisible = !document.hidden;
  let isInHeroZone = true;
  let frameId = 0;
  let disposed = false;

  const heroEl = document.getElementById('heroSection');
  let heroObserver = null;
  if (heroEl && 'IntersectionObserver' in window) {
    heroObserver = new IntersectionObserver(
      (entries) => {
        isInHeroZone = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    heroObserver.observe(heroEl);
  }

  function onVisibilityChange() {
    isTabVisible = !document.hidden;
    if (isTabVisible && !reducedMotion && !frameId && !disposed) {
      clock.getDelta();
      scheduleNext();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  function onResize() {
    if (disposed) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    if (reducedMotion) renderer.render(scene, camera);
  }
  window.addEventListener('resize', onResize);

  const clock = new THREE.Clock();
  let elapsed = 0;

  function afterDraw(cb) {
    const gl = renderer.getContext();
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
  }

  function renderStep(dt) {
    elapsed += dt;
    const dampFactor = 1 - Math.exp(-5 * dt);
    pointer.x += (pointer.targetX - pointer.x) * dampFactor;
    pointer.y += (pointer.targetY - pointer.y) * dampFactor;

    // Gentle scroll depth drift
    rootGroup.position.y = scrollProgress * 1.4;
    rootGroup.rotation.y = pointer.x * 0.14 + scrollProgress * 0.22;
    rootGroup.rotation.x = -pointer.y * 0.08;

    capGroup.position.y = 1.15 + Math.sin(elapsed * 1.25) * 0.18;
    capGroup.rotation.y = 0.45 + Math.sin(elapsed * 0.65) * 0.25 + pointer.x * 0.18;

    scrollGroup.position.y = -1.25 + Math.cos(elapsed * 1.05) * 0.16;
    scrollGroup.rotation.z = 0.22 + Math.sin(elapsed * 0.7) * 0.12;

    for (const coin of coins) {
      const { baseY, phase, rotSpeed } = coin.userData;
      coin.position.y = baseY + Math.sin(elapsed * 1.4 + phase) * 0.16;
      coin.rotation.y = elapsed * rotSpeed + pointer.x * 0.25;
      coin.rotation.x = Math.sin(elapsed * 0.8 + phase) * 0.22;
    }

    sparkles.rotation.y = elapsed * 0.03;
    renderer.render(scene, camera);
  }

  function scheduleNext() {
    if (disposed || reducedMotion) return;
    frameId = requestAnimationFrame(tick);
  }

  function tick() {
    frameId = 0;
    if (disposed) return;
    if (!isTabVisible || !isInHeroZone) {
      // Idle poll lightly when scrolled past hero or hidden
      frameId = window.setTimeout(scheduleNext, 250);
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.08);
    renderStep(dt);
    if (isSoftwareGl) {
      afterDraw(scheduleNext);
    } else {
      scheduleNext();
    }
  }

  // Initial draw
  renderStep(0.016);
  if (!reducedMotion) {
    scheduleNext();
  }

  return {
    setScrollProgress(p) {
      scrollProgress = p;
      if (reducedMotion && !disposed) {
        renderStep(0);
      }
    },
    setTheme(theme) {
      const isLight = theme === 'light';
      sparkleMat.opacity = isLight ? 0.45 : 0.85;
      hemiLight.intensity = isLight ? 1.35 : 1.0;
      if (reducedMotion && !disposed) renderer.render(scene, camera);
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (heroObserver) heroObserver.disconnect();
      if (envRT) envRT.dispose();
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      canvas.remove();
    },
  };
}
