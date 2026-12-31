// 3D world: the real streets as the ground, with characters standing where players really are.
(function () {
  let spin = 0, view = null, photos = [], renderer, scene, cam, root, sun, hemi, box, centre = null, me = null, yaw = 0, dist = 22, last = 0, onTap = null;
  const things = new Map();
  const mat = (c, glow) => new THREE.MeshLambertMaterial({ color: c, emissive: glow ? c : 0x000000, emissiveIntensity: glow ? 0.55 : 0 });
  function mesh(g, m, x, y, z, parent) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
  const local = p => ({ x: (p.lng - centre.lng) * 111320 * Math.cos(centre.lat * Math.PI / 180), z: -(p.lat - centre.lat) * 111320 });

  function label(text, color) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96;
    const g = c.getContext('2d'); g.font = 'bold 46px system-ui,sans-serif'; g.textAlign = 'center';
    const w = Math.min(500, g.measureText(text).width + 36);
    g.fillStyle = 'rgba(8,12,24,.82)'; g.fillRect(256 - w / 2, 14, w, 68); g.fillStyle = color || '#fff'; g.fillText(text, 256, 64, 480);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, sizeAttenuation: false, fog: false }));
    s.scale.set(0.22, 0.0413, 1); s.center.set(0.5, -0.5); // sits just above its owner on screen s.renderOrder = 10; return s;
  }
  // Original "explorer" character: coat, round head, peaked cap, legs that walk
  function explorer(color) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const coat = mat(color), dark = mat(0x222a3a), skin = mat(0xd9a066);
    const legs = [-0.22, 0.22].map(x => { const hip = new THREE.Group(); hip.position.set(x, 0.85, 0); mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.85, 10), dark, 0, -0.42, 0, hip); body.add(hip); return hip; });
    mesh(new THREE.CylinderGeometry(0.33, 0.52, 1.05, 14), coat, 0, 1.33, 0, body);
    const arms = [-1, 1].map(k => { const sh = new THREE.Group(); sh.position.set(k * 0.45, 1.75, 0); sh.rotation.z = k * 0.18; mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.8, 8), coat, 0, -0.38, 0, sh); body.add(sh); return sh; });
    mesh(new THREE.SphereGeometry(0.34, 18, 14), skin, 0, 2.18, 0, body);
    mesh(new THREE.SphereGeometry(0.36, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), coat, 0, 2.27, 0, body);
    mesh(new THREE.BoxGeometry(0.42, 0.07, 0.3), coat, 0, 2.3, 0.42, body);
    [-0.12, 0.12].forEach(x => mesh(new THREE.SphereGeometry(0.045, 8, 6), dark, x, 2.19, 0.32, body));
    const ring = mesh(new THREE.RingGeometry(0.75, 0.95, 32), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }), 0, 0.06, 0, g);
    ring.rotation.x = -Math.PI / 2;
    g.scale.setScalar(1.35);
    g.userData.anim = (t, moving) => {
      const a = moving ? Math.sin(t * 9) * 0.7 : 0;
      legs[0].rotation.x = a; legs[1].rotation.x = -a; arms[0].rotation.x = -a; arms[1].rotation.x = a;
      body.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.08 : Math.sin(t * 2) * 0.03;
    };
    return g;
  }
  function beacon(color, radius) {
    const g = new THREE.Group();
    const gem = mesh(new THREE.OctahedronGeometry(0.75), mat(color, true), 0, 2.4, 0, g);
    const beam = mesh(new THREE.CylinderGeometry(0.35, 0.8, 16, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }), 0, 8, 0, g);
    beam.castShadow = false;
    const ring = mesh(new THREE.RingGeometry(radius - 0.35, radius, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), 0, 0.05, 0, g);
    ring.rotation.x = -Math.PI / 2;
    g.userData.anim = t => { gem.rotation.y = t * 1.5; gem.position.y = 2.4 + Math.sin(t * 2.5) * 0.35; };
    return g;
  }
  function body(color) {
    const g = new THREE.Group(), e = explorer(color);
    e.rotation.x = -Math.PI / 2; e.position.set(0, 0.6, 1.4); g.add(e);
    const pool = mesh(new THREE.CircleGeometry(1.9, 32), new THREE.MeshBasicMaterial({ color: 0x5b0f16 }), 0, 0.03, 0, g); pool.rotation.x = -Math.PI / 2;
    return g;
  }
  function plaza(radius) {
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.5, 28), mat(0x3a4a6b), 0, 0.25, 0, g);
    mesh(new THREE.SphereGeometry(0.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xe4572e, true), 0, 0.5, 0, g);
    const wall = mesh(new THREE.CylinderGeometry(radius, radius, 1.2, 96, 1, true), new THREE.MeshBasicMaterial({ color: 0x35c8ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), 0, 0.6, 0, g);
    wall.castShadow = false; return g;
  }
  function ground(sat) {
    const base = mesh(new THREE.PlaneGeometry(1600, 1600), mat(0x172033), 0, -0.08, 0, root); base.rotation.x = -Math.PI / 2; base.receiveShadow = true;
    const grid = new THREE.GridHelper(600, 120, 0x2b4a6f, 0x1f3550); grid.position.y = -0.05; root.add(grid);
    const z = sat ? sat.max : 19, n = 2 ** z, lat = centre.lat * Math.PI / 180;
    const tx = (centre.lng + 180) / 360 * n, ty = (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * n;
    const size = 40075016.686 * Math.cos(lat) / n, loader = new THREE.TextureLoader(), span = sat ? 2 : 4;
    for (let dx = -span; dx <= span; dx++) for (let dy = -span; dy <= span; dy++) {
      const x = Math.floor(tx) + dx, y = Math.floor(ty) + dy;
      const url = sat ? sat.url.replace('{z}', z).replace('{x}', x).replace('{y}', y)
        : 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
      loader.load(url, raw => {
        let tex = raw;
        if (!sat) {
          // Recolour the street map to slate blue and charcoal
          const c = document.createElement('canvas'); c.width = c.height = 256;
          const g = c.getContext('2d'); g.filter = 'grayscale(1) invert(1) contrast(1.25)'; g.drawImage(raw.image, 0, 0);
          g.filter = 'none'; g.globalCompositeOperation = 'screen'; g.fillStyle = '#172554'; g.fillRect(0, 0, 256, 256);
          tex = new THREE.CanvasTexture(c);
        }
        if (sat) {
          // Lift contrast and colour so roofs and lanes stand out in sunlight
          const c = document.createElement('canvas'); c.width = raw.image.width; c.height = raw.image.height;
          const g = c.getContext('2d'); g.filter = 'brightness(1.12) contrast(1.18) saturate(1.2)'; g.drawImage(raw.image, 0, 0);
          tex = new THREE.CanvasTexture(c);
        }
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        // A photo already has its own light, so it is drawn at full brightness
        const material = sat ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshLambertMaterial({ map: tex });
        if (sat) photos.push(material);
        const t = mesh(new THREE.PlaneGeometry(size, size), material, (x + 0.5 - tx) * size, 0, (y + 0.5 - ty) * size, root);
        t.rotation.x = -Math.PI / 2; t.receiveShadow = true; t.castShadow = false;
      }, undefined, () => { if (sat && window.onTileError) window.onTileError(); });
    }
  }
  function init(el, tap) {
    box = el; onTap = tap;
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; el.appendChild(renderer.domElement);
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(55, 1, 0.5, 900);
    hemi = new THREE.HemisphereLight(0xcfe4ff, 0x35402f, 1.9); scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(30, 55, 20); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60 }); scene.add(sun, sun.target);
    let down = null, pinch = 0;
    pointersDown = () => pts.size > 0;
    const cv = renderer.domElement; cv.style.touchAction = 'none';
    const pts = new Map();
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, moved: false }; pinch = 0; };
    cv.onpointermove = e => {
      const old = pts.get(e.pointerId); if (!old) return; pts.set(e.pointerId, e);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) dist = Math.max(9, Math.min(45, dist * pinch / d)); pinch = d; if (down) down.moved = true; return; }
      yaw -= (e.clientX - old.clientX) * 0.008; spin = -(e.clientX - old.clientX) * 0.008; if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    };
    cv.onpointercancel = e => pts.delete(e.pointerId);
    cv.onpointerup = e => {
      pts.delete(e.pointerId);
      if (!down || down.moved || !onTap || !centre) return;
      const r = cv.getBoundingClientRect(), ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
      const hit = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
      if (hit) onTap({ lat: centre.lat - hit.z / 111320, lng: centre.lng + hit.x / (111320 * Math.cos(centre.lat * Math.PI / 180)) });
    };
    requestAnimationFrame(frame);
  }
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!me || !box.clientWidth) return; // offsetParent is null for fixed elements
    const t = ms / 1000, dt = Math.min(0.1, t - last || 0.016); last = t;
    const w = box.clientWidth, h = box.clientHeight;
    if (renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) || renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())) { renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    for (const o of things.values()) {
      // Linear glide from the old position to the new one over 800 ms
      const k = Math.min(1, (ms - o.since) / 800), dx = o.to.x - o.from.x, dz = o.to.z - o.from.z;
      o.obj.position.x = o.from.x + dx * k; o.obj.position.z = o.from.z + dz * k;
      const moving = o.walks && k < 1 && Math.hypot(dx, dz) > 0.25;
      if (moving) o.obj.rotation.y = Math.atan2(dx, dz);
      if (o.obj.userData.anim) o.obj.userData.anim(t, moving);
    }
    const mine = things.get('me').obj.position;
    if (halo) { halo.position.set(mine.x, 0.07, mine.z); halo.scale.setScalar(Math.max(1, me.acc || 1)); halo.visible = !!me.acc; }
    rings.forEach((r, i) => { const k = (t / 2.4 + i / 3) % 1; r.position.set(mine.x, 0.1, mine.z); r.scale.setScalar(1 + k * 16); r.material.opacity = 0.7 * (1 - k); });
    const flat = window.World.flat;
    if (!pointersDown()) { yaw += spin; spin *= Math.pow(0.02, dt * 2); }
    const want = { x: mine.x, z: mine.z, dist, tilt: flat ? 1 : 0, yaw };
    if (!view) view = { ...want };
    const ease = 1 - Math.exp(-dt * 7);
    for (const k in want) view[k] += (want[k] - view[k]) * ease;
    const back = view.dist * (0.75 - 0.73 * view.tilt), up = view.dist * (0.7 + 0.8 * view.tilt);
    cam.position.set(view.x + Math.sin(view.yaw) * back, up, view.z + Math.cos(view.yaw) * back);
    cam.lookAt(view.x, 1.5, view.z);
    // Grow characters a little when zoomed out so they stay visible
    for (const o of things.values()) if (o.walks) o.obj.scale.setScalar(1.35 * Math.max(1, view.dist * (1 + view.tilt) / 24));
    sun.position.set(mine.x + 30, 55, mine.z + 20); sun.target.position.copy(mine);
    renderer.render(scene, cam);
  }
  // items: [{key, kind, pos, color, name}]
  let rings = [], halo = null, pointersDown = () => false;
  window.World = {
    flat: false,
    update(el, state, pos, items, tap) {
      if (!renderer) init(el, tap);
      const key = state.gameId + (state.sat ? ':sat' : ':street');
      if (!root || root.userData.key !== key) {
        if (root) scene.remove(root);
        root = new THREE.Group(); root.userData.key = key; scene.add(root); things.clear(); photos = []; view = null; centre = state.centre; ground(state.sat);
        const p = plaza(state.settings.playRadius); root.add(p);
        rings = [0, 1, 2].map(() => { const r = mesh(new THREE.RingGeometry(0.93, 1, 64), new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, side: THREE.DoubleSide, depthWrite: false }), 0, 0.1, 0, root); r.rotation.x = -Math.PI / 2; r.castShadow = false; return r; });
        halo = mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.14, depthWrite: false }), 0, 0.07, 0, root); halo.rotation.x = -Math.PI / 2; halo.castShadow = false;
        el.querySelectorAll('.credit,.maplogo').forEach(x => x.remove());
        el.insertAdjacentHTML('beforeend', state.sat ? '<span class="credit">&copy; MapTiler &copy; OpenStreetMap contributors</span><a class="maplogo" href="https://www.maptiler.com"><img src="https://api.maptiler.com/resources/logo.svg" alt="MapTiler"></a>' : '<span class="credit">&copy; OpenStreetMap contributors</span>');
      }
      me = pos;
      const seen = new Set();
      for (const it of items) {
        const k = it.key, sig = it.kind + it.color + it.name; seen.add(k);
        let o = things.get(k);
        const to = local(it.pos);
        if (!o || o.sig !== sig) {
          if (o) root.remove(o.obj);
          const obj = it.kind === 'player' ? explorer(it.color) : it.kind === 'body' ? body(it.color) : beacon(it.color, it.radius);
          if (it.name) { const s = label(it.name, it.text); s.position.y = it.kind === 'player' ? 3.2 : 4.4; obj.add(s); }
          obj.position.set(to.x, 0, to.z); root.add(obj);
          o = { obj, sig, walks: it.kind === 'player', from: to, to, since: 0 }; things.set(k, o);
        }
        if (to.x !== o.to.x || to.z !== o.to.z) { o.from = { x: o.obj.position.x, z: o.obj.position.z }; o.to = to; o.since = performance.now(); }
      }
      for (const [k, o] of things) if (!seen.has(k)) { root.remove(o.obj); things.delete(k); }
      const sky = state.dark ? 0x02030a : state.sabotage ? 0x3b0d14 : 0x0f172a;
      // No haze over the photo unless the lights are out
      const clear = state.sat && !state.sabotage;
      scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, state.dark ? 14 : clear ? 300 : 60, state.dark ? 40 : clear ? 800 : 230);
      photos.forEach(m => m.color.setScalar(state.dark ? 0.12 : state.sabotage ? 0.6 : 1));
      hemi.intensity = state.dark ? 0.25 : 1.9; sun.intensity = state.dark ? 0.1 : 2.2;
    }
  };
})();
