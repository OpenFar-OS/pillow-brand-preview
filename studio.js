// FarSoma 3D Studio — interactive 360° product viewer (Three.js bundled locally)
const stage = document.getElementById('studioStage');
if (stage) init();

async function init(){
  const canvas = document.getElementById('studioCanvas');
  const fallback = document.getElementById('studioFallback');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let THREE;
  try {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
    THREE = await import('./assets/vendor/three.module.js');
  } catch (e) { showFallback(); return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { showFallback(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2c4, 1.15));
  const key = new THREE.DirectionalLight(0xfff6ea, 2.3);
  key.position.set(4, 7, 5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  key.shadow.bias = -0.0004; key.shadow.radius = 6;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfeaf2, 0.9); fill.position.set(-6, 3, -4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.7); rim.position.set(0, 4, -7); scene.add(rim);

  // soft studio floor shadow
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const loader = new THREE.TextureLoader();
  const load = (u, srgb = true) => new Promise((res, rej) => loader.load(u, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej));
  let latTex, logoTex;
  try { [latTex, logoTex] = await Promise.all([load(ROOT + 'assets/lattice-macro.webp'), load(ROOT + 'assets/brand/farsoma/farsoma-wordmark.svg')]); }
  catch (e) { showFallback(); return; }

  // --- textures: knit cover + lattice from the real macro photo ---
  const knit = makeKnit();
  const latticeCol = cropCanvas(latTex.image, 0.36, 0.66, 0.30, 0.30);
  const bump = grayCanvas(latticeCol);

  function tex(c, rep){ const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; }
  function btex(c, rep){ const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; }

  const coverMat = new THREE.MeshPhysicalMaterial({ map: tex(knit, 5), color: 0xfbf8f2, roughness: 0.92, sheen: 0.6, sheenColor: new THREE.Color(0xffffff) });
  const latticeMat = new THREE.MeshStandardMaterial({ map: tex(latticeCol, 2.2), bumpMap: btex(bump, 2.2), bumpScale: 0.55, color: 0xffffff, roughness: 0.62 });
  const latticeSideMat = new THREE.MeshStandardMaterial({ map: tex(latticeCol, 1.1), bumpMap: btex(bump, 1.1), bumpScale: 0.5, color: 0xf4f8fa, roughness: 0.62 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xf3efe7, roughness: 0.8 });

  // standardized v1.1 mark decal
  const logoImg = logoTex.image;
  const lc = document.createElement('canvas'); lc.width = 1148; lc.height = 224;
  lc.getContext('2d').drawImage(logoImg, 0, 0, 1148, 224);
  const ltex = new THREE.CanvasTexture(lc); ltex.colorSpace = THREE.SRGBColorSpace;
  function decal(w){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 224 / 1148), new THREE.MeshStandardMaterial({ map: ltex, transparent: true, opacity: 0.85, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.renderOrder = 2; return m;
  }

  var FOOT = [[0.00,0.50],[0.06,0.70],[0.16,0.78],[0.30,0.77],[0.46,0.80],[0.60,0.90],[0.74,1.00],[0.84,0.98],[0.93,0.86],[1.00,0.62],[0.99,0.36],[0.92,0.18],[0.82,0.10],[0.70,0.09],[0.58,0.16],[0.44,0.30],[0.30,0.33],[0.16,0.30],[0.06,0.34]];
  let poly; poly = footPoly();
  const icx = poly.reduce((a, p) => a + p[0], 0) / poly.length, icz = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  const insoleOutline = polyOutline(icx, icz);
  const pillow = buildPillow();
  const insole = buildInsole();
  scene.add(pillow, insole);
  let current = 'pillow';
  insole.visible = false;
  insole.scale.setScalar(1.12);

  // ---------- geometry helpers ----------
  function roundedRectSD(x, z, hx, hz, r){
    const qx = Math.abs(x) - (hx - r), qz = Math.abs(z) - (hz - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
  }
  function g(x, c, s){ return Math.exp(-((x - c) * (x - c)) / (2 * s * s)); }
  function smooth(a, b, x){ const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // adult contoured pillow ~ 60 x 38 x 11 cm (units: 10 cm)
  function pillowTop(x, z){
    const d = roundedRectSD(x, z, 3.0, 1.9, 0.75);
    const edge = smooth(-0.55, 0.0, d);            // 0 inside, 1 at edge -> rounded rim
    let h = 1.42 - 0.30 * edge;
    // raised cervical bolster along the front edge (z > 0)
    h += 0.42 * g(z, 1.22, 0.40) * (1 - 0.55 * Math.pow(Math.abs(x) / 3, 4));
    // raised rear bolster
    h += 0.20 * g(z, -1.32, 0.48);
    // central occipital cradle
    h -= 0.40 * g(x, 0, 0.95) * g(z, -0.08, 0.72);
    // side-sleep wings slightly higher
    h += 0.22 * (g(x, 2.15, 0.55) + g(x, -2.15, 0.55)) * g(z, 0.1, 1.2);
    return h;
  }
  function pillowBottom(x, z){
    const d = roundedRectSD(x, z, 3.0, 1.9, 0.75);
    return 0.0 + 0.26 * smooth(-0.5, 0.0, d);
  }
  function buildPillow(){
    const grp = new THREE.Group();
    const hx = 3.0, hz = 1.9, N = 150, M = 100;
    const geo = loftSolid(rrectOutline(hx, hz, 0.75), 70, 200, pillowTop, pillowBottom, 0.17);
    const mesh = new THREE.Mesh(geo, [coverMat, latticeMat, latticeSideMat]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh);
    // zipper seam hint along the front rim
    const mk = decal(0.95);
    mk.rotation.x = -Math.PI / 2;
    mk.position.set(-1.9, pillowTop(-1.9, 1.25) + 0.014, 1.25);
    mk.rotation.z = 0.0;
    grp.add(mk);
    grp.position.y = 0.02;
    return grp;
  }

  // adult insole outline (length ~26 cm -> 5.2 units), u along length: 0 heel .. 1 toe
  function footPoly(){
    const pts = FOOT.map(([u, v]) => [(u - 0.5) * 5.2, (v - 0.54) * 2.05]);
    // smooth via Catmull-Rom
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'catmullrom', 0.5);
    return curve.getPoints(220).map(p => [p.x, p.z]);
  }
  function inside(x, z){
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;
    }
    return c;
  }
  function distEdge(x, z){
    let m = 1e9;
    for (let i = 0; i < poly.length; i += 2) m = Math.min(m, Math.hypot(poly[i][0] - x, poly[i][1] - z));
    return m;
  }
  function insoleTop(x, z){
    const u = x / 5.2 + 0.5;
    const de = distEdge(x, z);
    const rim = 1 - smooth(0.0, 0.22, de);
    let h = 0.30;
    // heel cup: raised rim around heel, depressed centre
    h += 0.20 * g(u, 0.05, 0.10) + 0.10 * rim * g(u, 0.16, 0.16);
    h -= 0.07 * g(u, 0.17, 0.09) * g(z, 0, 0.6);
    // sculpted midfoot arch bolster on the medial side (z > 0)
    h += 0.46 * g(u, 0.47, 0.13) * g(z, 0.55, 0.42);
    // lateral midfoot wall
    h += 0.10 * rim * g(u, 0.5, 0.15);
    // forefoot flex zone: thinner and flatter
    h -= 0.06 * g(u, 0.76, 0.10);
    // metatarsal pad
    h += 0.05 * g(u, 0.66, 0.06) * g(z, -0.05, 0.35);
    return h;
  }
  function insoleBottom(){ return 0.0; }
  function buildInsole(){
    const grp = new THREE.Group();
    const geo = loftSolid(insoleOutline, 60, 220, (x, z) => insoleTop(x + icx, z + icz), () => 0, 0.16);
    const topMat = new THREE.MeshStandardMaterial({ map: tex(latticeCol, 2.6), bumpMap: btex(bump, 2.6), bumpScale: 0.4, color: 0xf1f6f8, roughness: 0.6 });
    const mesh = new THREE.Mesh(geo, [topMat, latticeMat, edgeMat]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh);
    const mk = decal(0.62);
    mk.rotation.x = -Math.PI / 2; mk.rotation.z = -Math.PI / 2;
    mk.position.set(-1.85 - icx, insoleTop(-1.85, 0) + 0.012, 0.0 - icz);
    grp.add(mk);
    // present the insole at a comfortable viewing tilt (angled, not flat)
    return grp;
  }

  // Build a closed solid by lofting concentric rings from the centre out to a smooth outline,
  // so the side walls follow the true contour instead of grid stair-steps.
  // groups: 0 top, 1 bottom, 2 sides
  function loftSolid(outlineFn, R, A, topF, botF, uvScale){
    const pos = [], uv = [], top = [], bot = [], side = [];
    const addV = (x, y, z) => { pos.push(x, y, z); uv.push(x * uvScale * 3 + 0.5, z * uvScale * 3 + 0.5); return pos.length / 3 - 1; };
    const ring = [];
    const cT = addV(0, topF(0, 0), 0), cB = addV(0, botF(0, 0), 0);
    for (let k = 1; k <= R; k++) {
      const t = k / R, rt = [], rb = [];
      for (let a = 0; a < A; a++) {
        const th = a / A * Math.PI * 2;
        const [bx, bz] = outlineFn(th);
        const x = bx * t, z = bz * t;
        rt.push(addV(x, topF(x, z), z)); rb.push(addV(x, botF(x, z), z));
      }
      ring.push([rt, rb]);
    }
    const [r1t, r1b] = ring[0];
    for (let a = 0; a < A; a++) {
      const n = (a + 1) % A;
      top.push(cT, r1t[n], r1t[a]);
      bot.push(cB, r1b[a], r1b[n]);
    }
    for (let k = 1; k < R; k++) {
      const [it, ib] = ring[k - 1], [ot, ob] = ring[k];
      for (let a = 0; a < A; a++) {
        const n = (a + 1) % A;
        top.push(it[a], ot[n], ot[a], it[a], it[n], ot[n]);
        bot.push(ib[a], ob[a], ob[n], ib[a], ob[n], ib[n]);
      }
    }
    const [et, eb] = ring[R - 1];
    const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const sb = [], st = [];
    let per = 0; const cum = [0];
    for (let a = 0; a < A; a++) {
      const p = P(eb[a]), q = P(eb[(a + 1) % A]);
      per += Math.hypot(q[0] - p[0], q[2] - p[2]); cum.push(per);
    }
    for (let a = 0; a <= A; a++) {
      const k = a % A, pb = P(eb[k]), pt = P(et[k]);
      const u = cum[a] * uvScale * 3;
      sb.push(addV(pb[0], pb[1], pb[2])); uv[uv.length - 2] = u; uv[uv.length - 1] = pb[1] * uvScale * 3;
      st.push(addV(pt[0], pt[1], pt[2])); uv[uv.length - 2] = u; uv[uv.length - 1] = pt[1] * uvScale * 3;
    }
    for (let a = 0; a < A; a++) side.push(sb[a], st[a], st[a + 1], sb[a], st[a + 1], sb[a + 1]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...top, ...bot, ...side]);
    geo.addGroup(0, top.length, 0);
    geo.addGroup(top.length, bot.length, 1);
    geo.addGroup(top.length + bot.length, side.length, 2);
    geo.computeVertexNormals();
    return geo;
  }
  // rounded-rectangle outline by angle
  function rrectOutline(hx, hz, r){
    return th => {
      const dx = Math.cos(th), dz = Math.sin(th);
      let lo = 0, hi = Math.hypot(hx, hz) * 1.2;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (roundedRectSD(dx * m, dz * m, hx, hz, r) <= 0) lo = m; else hi = m; }
      return [dx * lo, dz * lo];
    };
  }
  // polygon outline by ray from centroid
  function polyOutline(cx, cz){
    return th => {
      const dx = Math.cos(th), dz = Math.sin(th);
      let best = 1e9;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const x1 = poly[j][0] - cx, z1 = poly[j][1] - cz, x2 = poly[i][0] - cx, z2 = poly[i][1] - cz;
        const ex = x2 - x1, ez = z2 - z1;
        const den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = (x1 * ez - z1 * ex) / den;
        const u = (x1 * dz - z1 * dx) / den;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.min(best, t);
      }
      return [dx * best, dz * best];
    };
  }

  function cropCanvas(img, x, y, w, h){
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, img.width * x, img.height * y, img.width * w, img.height * h, 0, 0, 512, 512);
    return c;
  }
  function grayCanvas(src){
    const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const ctx = c.getContext('2d'); ctx.drawImage(src, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height); const p = d.data;
    for (let i = 0; i < p.length; i += 4) { const v = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; p[i] = p[i + 1] = p[i + 2] = v; }
    ctx.putImageData(d, 0, 0); return c;
  }
  function makeKnit(){
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#F4F7FA'; ctx.fillRect(0, 0, 512, 512);
    const s = 16;
    for (let y = 0; y < 512 + s; y += s) for (let x = 0; x < 512 + s; x += s) {
      const ox = ((y / s) % 2) * s / 2;
      ctx.strokeStyle = 'rgba(170,165,155,.30)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(x + ox, y); ctx.quadraticCurveTo(x + ox + s * 0.25, y + s * 0.55, x + ox + s * 0.5, y + s * 0.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x + ox + 2, y + 1); ctx.quadraticCurveTo(x + ox + s * 0.25, y + s * 0.5, x + ox + s * 0.5 - 2, y + s * 0.1); ctx.stroke();
    }
    return c;
  }

  // ---------- interaction ----------
  const tilt = new THREE.Group();          // pitch (x)
  const spin = new THREE.Group();          // yaw (y)
  scene.add(tilt); tilt.add(spin);
  spin.add(pillow, insole);

  let yaw = -0.55, pitch = 0.42, targetYaw = yaw, targetPitch = pitch;
  let auto = !reduce, dragging = false, lastX = 0, lastY = 0, vx = 0, resumeTimer = 0;
  const userPaused = { v: false };
  let camDist = 11.5, targetDist = 11.5, lookY = 0.5;
  const presets = {
    pillow: {
      orbit: { pitch: 0.42 },
      cervical: { yaw: 1.25, pitch: 0.16, dist: 11.2 },
      lattice: { yaw: 0.35, pitch: 0.10, dist: 8.6 },
      underside: { yaw: -0.4, pitch: -0.95, dist: 11.5 }
    },
    insole: {
      orbit: { pitch: 0.62 },
      cervical: { yaw: 0.05, pitch: 0.14, dist: 9.6 },
      lattice: { yaw: 0.25, pitch: 1.05, dist: 8.4 },
      underside: { yaw: -0.3, pitch: -1.0, dist: 10.4 }
    }
  };
  let fitDist = 11.5;

  function resize(){
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    fitDist = (w / h < 0.95 ? 17.0 : 9.0) * (current === 'insole' ? 0.86 : 1);
    targetDist = fitDist * (targetDist / (camDist || fitDist) || 1);
    if (!isFinite(targetDist)) targetDist = fitDist;
    requestRender();
  }
  new ResizeObserver(resize).observe(stage);

  let visible = false, raf = 0, last = performance.now();
  function requestRender(){ if (!raf) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) requestRender(); }, { threshold: 0.05 }).observe(stage);

  function frame(now){
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (auto && !dragging) targetYaw += dt * 0.32;
    if (!dragging && Math.abs(vx) > 0.0001) { targetYaw += vx; vx *= 0.94; }
    yaw += (targetYaw - yaw) * Math.min(1, dt * 6);
    pitch += (targetPitch - pitch) * Math.min(1, dt * 6);
    camDist += (targetDist - camDist) * Math.min(1, dt * 4);
    spin.rotation.y = yaw;
    tilt.rotation.x = pitch;
    const obj = current === 'pillow' ? pillow : insole;
    camera.position.set(0, lookY + Math.sin(0.0) , camDist);
    camera.lookAt(0, lookY, 0);
    renderer.render(scene, camera);
    stage.classList.add('is-ready');
    const moving = auto || dragging || Math.abs(vx) > 0.0001 || Math.abs(targetYaw - yaw) > 0.0005 || Math.abs(targetPitch - pitch) > 0.0005 || Math.abs(targetDist - camDist) > 0.001;
    if (visible && moving) raf = requestAnimationFrame(frame);
    else if (visible && !moving && auto) raf = requestAnimationFrame(frame);
  }

  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', e => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; vx = 0;
    canvas.setPointerCapture(e.pointerId); stage.classList.add('is-dragging');
    clearTimeout(resumeTimer); requestRender();
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    targetYaw += dx * 0.008; vx = dx * 0.004;
    targetPitch = Math.max(-1.35, Math.min(1.35, targetPitch + dy * 0.006));
    requestRender();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false; stage.classList.remove('is-dragging');
    clearTimeout(resumeTimer);
    if (!userPaused.v && !reduce) resumeTimer = setTimeout(() => { auto = true; setState(); requestRender(); }, 2600);
    requestRender();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', endDrag);
  canvas.addEventListener('pointerdown', () => { auto = false; setState(); });

  // ---------- UI ----------
  const $ = s => document.querySelector(s);
  const pauseBtn = $('#studioPause');
  function setState(){
    if (!pauseBtn) return;
    const running = auto;
    pauseBtn.setAttribute('aria-pressed', String(!running));
    pauseBtn.querySelector('span').textContent = running ? 'Pause rotation' : 'Resume rotation';
    stage.dataset.rotating = running ? 'true' : 'false';
  }
  pauseBtn && pauseBtn.addEventListener('click', () => {
    if (auto) { auto = false; userPaused.v = true; }
    else { auto = true; userPaused.v = false; }
    setState(); requestRender();
  });
  document.querySelectorAll('[data-studio-view]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.studioView;
    document.querySelectorAll('[data-studio-view]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const P = presets[current][v];
    if (v === 'orbit') {
      targetPitch = P.pitch; targetDist = fitDist; auto = !userPaused.v && !reduce ? true : auto;
    } else {
      auto = false;
      const cur = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let t = P.yaw; while (t - cur > Math.PI) t -= Math.PI * 2; while (cur - t > Math.PI) t += Math.PI * 2;
      targetYaw = yaw + (t - cur);
      targetPitch = P.pitch; targetDist = P.dist * (fitDist / 11.5);
    }
    setState(); requestRender();
  }));
  const caps = {
    pillow: ['FarSoma 3D Zoned-Lattice Pillow', 'Adult contour · 60 × 40 × 15 cm · 2.2 kg', 'Covered in a breathable knitted cover; the unzipped lattice core shows the open-cell structure.'],
    insole: ['FarSoma Custom 3D Arch Insole', 'Adult anatomical contour · sized to the individual 3D plantar scan', 'Forefoot flex zone, sculpted midfoot arch bolster and cushioned heel cup in multi-density lattice.']
  };
  document.querySelectorAll('[data-studio-product]').forEach(b => b.addEventListener('click', () => {
    current = b.dataset.studioProduct;
    document.querySelectorAll('[data-studio-product]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    pillow.visible = current === 'pillow'; insole.visible = current === 'insole';
    const c = caps[current];
    $('#studioName').textContent = c[0]; $('#studioSpec').textContent = c[1];
    const cb = $('[data-studio-view="cervical"]'); if (cb) cb.textContent = current === 'pillow' ? 'Cervical Curve' : 'Arch Profile';
    document.querySelectorAll('[data-studio-view]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.studioView === 'orbit')));
    targetDist = fitDist; targetPitch = presets[current].orbit.pitch;
    requestRender();
  }));

  // center vertically
  pillow.position.y = -0.5; insole.position.y = -0.2;
  resize();
  targetDist = camDist = fitDist;
  setState();
  requestRender();

  function showFallback(){
    stage.classList.add('no-webgl');
    if (fallback) fallback.hidden = false;
    canvas.hidden = true;
  }
  
  // v2: 6-mode studio controls + ?product= deep-link support
  const modeCopy = {
    orbit: "360° View: Drag freely to inspect the continuous outer contour and breathable knitted cover from every angle.",
    inside: "Inside View: Cover peeled away to inspect the continuous, glue-free open-cell 3D-printed spiral lattice core.",
    exploded: "Exploded View: Layer breakdown — breathable knitted outer cover, zoned elastomeric lattice core, and stable base foundation.",
    zones: "Support Zones: Highlighting regional stiffness calibration — firmer cervical bolster / medial arch, gentler cranial cradle / forefoot flex.",
    compression: "Compression Test: Visualizing elastic lattice buckling under load with immediate rebound and zero viscoelastic lag.",
    fit: "Fit Simulation: Comparing Soft vs. Firm and Low / Medium / High profiles matched via Find Your Fit."
  };
  let compressionAnim = false;
  let explodedOn = false;
  const modePanel = document.getElementById('studioModePanel');

  function applyStudioMode(mode) {
    document.querySelectorAll('[data-studio-mode]').forEach(btn =>
      btn.setAttribute('aria-pressed', String(btn.dataset.studioMode === mode))
    );
    if (modePanel && modeCopy[mode]) modePanel.textContent = modeCopy[mode];
    compressionAnim = (mode === 'compression');
    explodedOn = (mode === 'exploded');
    if (typeof pillow !== 'undefined') {
      pillow.scale.set(1, 1, 1);
    }
    if (mode === 'inside') {
      const btn = document.querySelector('[data-studio-view="inside"]') || document.querySelector('[data-studio-cover="open"]');
      if (btn) btn.click();
    } else if (mode === 'orbit') {
      const btn = document.querySelector('[data-studio-view="orbit"]');
      if (btn) btn.click();
    } else if (mode === 'zones') {
      const btn = document.querySelector('[data-studio-view="cervical"]');
      if (btn) btn.click();
    } else if (mode === 'exploded') {
      const btn = document.querySelector('[data-studio-cover="open"]');
      if (btn) btn.click();
      targetPitch = 0.55;
    } else if (mode === 'compression') {
      targetPitch = 0.35;
      let t = 0;
      const pulse = () => {
        if (!compressionAnim) return;
        t += 0.08;
        const s = 1 - Math.abs(Math.sin(t)) * 0.14;
        if (typeof pillow !== 'undefined') pillow.scale.y = s;
        if (typeof insole !== 'undefined') insole.scale.y = 1 - Math.abs(Math.sin(t)) * 0.1;
        requestRender();
        requestAnimationFrame(pulse);
      };
      requestAnimationFrame(pulse);
    } else if (mode === 'fit') {
      targetPitch = 0.25;
      targetYaw += 0.6;
    }
    requestRender();
  }
  document.querySelectorAll('[data-studio-mode]').forEach(btn =>
    btn.addEventListener('click', () => applyStudioMode(btn.dataset.studioMode))
  );

  // ?product= deep-link support
  const params = new URLSearchParams(window.location.search);
  const prodParam = (params.get('product') || '').toLowerCase();
  if (prodParam.includes('insole')) {
    const insBtn = document.querySelector('[data-studio-product="insole"]');
    if (insBtn) insBtn.click();
  }
  const modeParam = (params.get('mode') || '').toLowerCase();
  if (modeParam && modeCopy[modeParam]) applyStudioMode(modeParam);

  const lazyOverlay = document.getElementById('studioLazyOverlay');
  if (lazyOverlay) lazyOverlay.hidden = true;

  // expose for verification
  window.__studio = { get yaw(){ return yaw; }, get auto(){ return auto; }, get product(){ return current; } };
}
