/* Kota mini 3D yang bisa diklik. Sumber: berkas ini. Hasil bundel: assets/city/city.js
   Bangun:  npm i three fflate esbuild  lalu  npx esbuild tools/city/city.src.js --bundle --minify --format=iife --outfile=assets/city/city.js
   Model:   tools/model/export_city.py (Blender) -> assets/city/city.bin.gz */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, MeshStandardMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, PointLight,
  Color, Vector2, Vector3, Vector4, Matrix4, Quaternion, Euler, Raycaster, Box3, Plane, BoxGeometry, SphereGeometry, PlaneGeometry, DynamicDrawUsage, PCFShadowMap, NeutralToneMapping, AdditiveBlending, DoubleSide, MathUtils
} from "three";
import { gunzipSync } from "fflate";

const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const lerp = MathUtils.lerp, clamp = MathUtils.clamp, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

/* Yang bisa ditemukan. Urutan = urutan tombol di bawah kota. */
const FINDS = [
  { id: "bike", name: "Motor ojol", say: "Tin tin! BreathSafe mengukur udara di dekat pengemudi ojol.", url: "/projects/breathsafe/" },
  { id: "river", name: "Sungai", say: "Ada ikannya. Telusur Kali mencari ruas tempat pencemaran naik.", url: "/projects/telusur-kali/" },
  { id: "station", name: "Titik pantau", say: "Di antara dua titik ini BOD naik dari 3,4 jadi 5,5 kali batas.", url: "/projects/telusur-kali/" },
  { id: "shop", name: "Warung", say: "Stok datang! NEXA-Sphere memperkirakan kebutuhan belanja outlet.", url: "/projects/nexa-sphere/" },
  { id: "campus", name: "Kampus", say: "Deadline aman. NEXA Campus mengingatkan tugas yang dicatat.", url: "/projects/nexa-campus/" },
  { id: "house", name: "Rumah", say: "Ada orang di rumah. SmartHomeAI membantu mencari barang.", url: "/projects/smarthomeai/" },
  { id: "tree", name: "Pohon", say: "Burungnya kaget. Coba pohon yang lain." },
  { id: "tower", name: "Gedung", say: "Lembur semua lantainya." },
  { id: "night", name: "Malam", say: "Lampu kota nyala. Klik rumah dan gedung satu-satu." }
];
const STORE = "tiny-city-found";

window.TinyCity = async function (box, opt) {
  const reduced = opt && opt.reduced;
  function fail(t) { const p = el("p", "city__fail", t); box.appendChild(p); }
  let data;
  try {
    const r = await fetch("/assets/city/city.bin.gz?v=20261228"); if (!r.ok) throw 0;
    let buf = await r.arrayBuffer();
    const u = new Uint8Array(buf); data = u[0] === 0x1f && u[1] === 0x8b ? gunzipSync(u).slice().buffer : buf;
  } catch (e) { return fail("Kota 3D gagal dimuat. Coba muat ulang halaman."); }
  const hl = new DataView(data).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, hl))), META = head.meta;

  /* ---------- Panggung ---------- */
  const view = el("div", "city__view"); view.tabIndex = 0; view.setAttribute("role", "application"); view.setAttribute("aria-label", "Kota mini 3D. Panah kiri dan kanan untuk memutar, tombol di bawah untuk memainkan tiap bagian.");
  let renderer;
  try { renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { return fail("Browser ini tidak mendukung 3D, jadi yang tampil gambar diam."); }
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  view.appendChild(renderer.domElement);
  const scene = new Scene(), cam = new PerspectiveCamera(26, 1, 1, 80), city = new Group(); scene.add(city);
  const hemi = new HemisphereLight(0xdfeefa, 0xc9b79c, 2.15), sun = new DirectionalLight(0xfff0d8, 2.75);
  sun.position.set(-7, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 2, far: 30 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  scene.add(hemi, sun);

  /* ---------- Geometri ---------- */
  const U = { night: { value: 0 }, time: { value: 0 }, drops: { value: Array.from({ length: 6 }, () => new Vector4(0, 0, -99, 0)) }, flow: { value: -9 } };
  let off = 4 + hl; const GEO = {};
  const pad = n => n + (-n & 3);
  for (const g of head.g) {
    const q = new BufferGeometry(), P = new Int16Array(data, off, g.v * 4); off += pad(g.v * 8);
    const N = new Int8Array(data, off, g.v * 4); off += pad(g.v * 4); const C = new Uint8Array(data, off, g.v * 4); off += pad(g.v * 4);
    const I = g.w === 2 ? new Uint16Array(data, off, g.i) : new Uint32Array(data, off, g.i); off += pad(g.i * g.w);
    const pos = new Float32Array(g.v * 3), col = new Float32Array(g.v * 3), gl = new Float32Array(g.v), c = new Color();
    for (let i = 0; i < g.v; i++) {
      for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[i * 4 + k] / 32767 * g.s;
      const a = C[i * 4 + 3], ao = (a & 127) / 127; gl[i] = a >> 7; c.setRGB(C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255, "srgb"); col[i * 3] = c.r * ao; col[i * 3 + 1] = c.g * ao; col[i * 3 + 2] = c.b * ao;
    }
    q.setAttribute("position", new BufferAttribute(pos, 3)); q.setAttribute("normal", new BufferAttribute(N, 4, true)); q.setAttribute("color", new BufferAttribute(col, 3)); q.setAttribute("glass", new BufferAttribute(gl, 1)); q.setIndex(new BufferAttribute(I, 1));
    q.computeBoundingSphere(); GEO[g.n] = { q, p: g.p };
  }
  /* Material: kaca menyala saat malam atau saat bangunannya diklik (uLit) */
  function solid(lit) {
    const m = new MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }); m.userData.lit = { value: lit || 0 };
    m.onBeforeCompile = s => {
      s.uniforms.uNight = U.night; s.uniforms.uLit = m.userData.lit;
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float glass; varying float vGlass;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlass = glass;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlass; uniform float uNight, uLit;").replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += step(.5, vGlass) * vec3(1., .66, .26) * max(uLit * (.55 + .75 * uNight), uNight * .1);");
    };
    m.customProgramCacheKey = () => "solid"; return m;
  }
  const ground = solid(), OBJ = {};
  for (const n in GEO) {
    if (/^(tree|bike|fish|water)/.test(n)) continue;
    const m = new Mesh(GEO[n].q, n === "ground" ? ground : solid()); m.position.set(...GEO[n].p); m.castShadow = true; m.receiveShadow = true; m.userData = { y: GEO[n].p[1], v: 0, s: 0 }; city.add(m); OBJ[n] = m;
  }
  /* Sungai: riak dari klik dan arus di shader */
  const waterMat = new MeshStandardMaterial({ color: 0x0e7f9c, roughness: .16, metalness: .05 });
  waterMat.onBeforeCompile = s => {
    s.uniforms.uTime = U.time; s.uniforms.uDrops = U.drops; s.uniforms.uNight = U.night;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; uniform float uTime, uNight; uniform vec4 uDrops[6];")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float w = sin(vW.x * 5. - uTime * 1.6 + sin(vW.z * 4. + uTime)) * sin(vW.z * 7. + uTime * .9 + sin(vW.x * 3.));
        diffuseColor.rgb += smoothstep(.72, 1., w) * .16; float ring = 0.;
        for (int i = 0; i < 6; i++) { float t = uTime - uDrops[i].z; float d = distance(vW.xz, uDrops[i].xy); if (t < 2.6) for (int k = 0; k < 3; k++) { float r = (t - float(k) * .22) * .62; if (r > 0.) ring += (1. - smoothstep(0., .035, abs(d - r))) * exp(-t * 1.5); } }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .97, 1.), clamp(ring, 0., .85));`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(normal + vec3(sin(vW.x * 9. + uTime * 1.4), 0., cos(vW.z * 11. - uTime * 1.1)) * .05);");
  };
  const water = new Mesh(GEO.water.q, waterMat); water.position.set(...GEO.water.p); water.receiveShadow = true; city.add(water);

  /* Pohon: dua bentuk, banyak salinan */
  const M4 = new Matrix4(), V = new Vector3(), Q = new Quaternion(), E = new Euler(), SV = new Vector3(), COL = new Color();
  const trees = META.trees.map(t => ({ x: t[0], z: -t[1], k: t[2], g: t[3], r: t[4], sh: 0 })), treeM = [0, 1].map(g => { const L = trees.filter(t => t.g === g), m = new InstancedMesh(GEO["tree" + g].q, solid(), L.length); L.forEach((t, i) => { t.m = m; t.i = i; }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; city.add(m); return m; });
  function setTree(t, time) { E.set(t.sh * Math.sin(time * 26) * .16, t.r, t.sh * Math.cos(time * 22) * .16); t.m.setMatrixAt(t.i, M4.compose(V.set(t.x, 0, t.z), Q.setFromEuler(E), SV.setScalar(t.k))); t.m.instanceMatrix.needsUpdate = true; }
  trees.forEach(t => setTree(t, 0));

  /* Motor: jalan terus di jalurnya */
  const road = META.road.map(p => new Vector3(p[0], 0, -p[1])), seg = [0]; for (let i = 1; i < road.length; i++) seg[i] = seg[i - 1] + road[i].distanceTo(road[i - 1]); const LEN = seg[seg.length - 1];
  function along(d, out, dir) { let i = 1; while (i < seg.length - 1 && seg[i] < d) i++; const t = clamp((d - seg[i - 1]) / (seg[i] - seg[i - 1]), 0, 1); out.lerpVectors(road[i - 1], road[i], t); if (dir) { dir.subVectors(road[Math.min(i + 1, road.length - 1)], road[Math.max(i - 2, 0)]).normalize(); } }
  const JACKET = [0x1e8a54, 0x1e8a54, 0xf0a30a, 0x2c5b8c, 0x1e8a54, 0xc4512d], headGeo = new SphereGeometry(.05, 8, 6), beamMat = new MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const bikes = JACKET.map((c, i) => {
    const q = GEO.bike.q.clone(), col = q.attributes.color.array.slice(); COL.set(c);
    for (let k = 0; k < col.length; k += 3) if (col[k] > .5 && col[k + 1] < .02 && col[k + 2] > .5) { col[k] = COL.r; col[k + 1] = COL.g; col[k + 2] = COL.b; }
    q.setAttribute("color", new BufferAttribute(col, 3)); const g = new Group(), m = new Mesh(q, solid()), lamp = new Mesh(headGeo, beamMat); lamp.position.set(.25, .36, 0); lamp.scale.setScalar(1.6); m.castShadow = true; m.position.y = .045; m.add(lamp); g.add(m); city.add(g);
    return { g, m, rev: i % 2 === 1, d: LEN * (i + .35) / JACKET.length, v: rand(.55, .8), boost: 0, y: 0, vy: 0, tilt: 0 };
  });

  /* Ikan dan burung */
  const fish = Array.from({ length: 3 }, () => { const m = new Mesh(GEO.fish.q, solid()); m.visible = false; m.castShadow = true; city.add(m); return { m, t: 9 }; });
  const wing = new BufferGeometry(); wing.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, -.05, 0, 0, .05, .17, .02, 0]), 3)); wing.computeVertexNormals();
  const birdMat = new MeshBasicMaterial({ color: 0x24424d, side: DoubleSide }), birds = Array.from({ length: 9 }, () => { const g = new Group(), a = new Mesh(wing, birdMat), b = new Mesh(wing, birdMat); b.scale.x = -1; g.add(a, b); g.visible = false; city.add(g); return { g, a, b, t: 9, v: new Vector3() }; });

  /* Partikel: peti, daun, konfeti, kembang api */
  const NP = 260, pm = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: .7 }), NP), parts = Array.from({ length: NP }, () => ({ life: 0, p: new Vector3(), v: new Vector3(), r: new Vector3(), w: new Vector3(), s: 0, sy: 1, g: 6, f: 0 })); let pi = 0;
  pm.instanceMatrix.setUsage(DynamicDrawUsage); pm.castShadow = true; pm.frustumCulled = false; M4.makeScale(0, 0, 0); for (let i = 0; i < NP; i++) { pm.setMatrixAt(i, M4); pm.setColorAt(i, COL.set(0xffffff)); } city.add(pm);
  function burst(x, y, z, n, o) {
    for (let i = 0; i < n; i++) { const k = pi++ % NP, a = parts[k], th = rand(0, 6.28), sp = rand(o.sp * .4, o.sp); a.p.set(x + rand(-o.w, o.w), y, z + rand(-o.w, o.w)); a.v.set(Math.cos(th) * sp, rand(o.up * .6, o.up), Math.sin(th) * sp); a.r.set(rand(0, 6), rand(0, 6), rand(0, 6)); a.w.set(rand(-7, 7), rand(-7, 7), rand(-7, 7)); a.s = rand(o.s * .7, o.s); a.sy = o.flat ? .15 : 1; a.g = o.g == null ? 6 : o.g; a.f = o.f || 0; a.life = rand(o.t * .7, o.t); pm.setColorAt(k, COL.set(pick(o.c))); }
    pm.instanceColor.needsUpdate = true;
  }
  const FUN = [0xc6ff3d, 0x9b85ff, 0xff5fa2, 0xf0a30a, 0xffffff];

  /* Lampu jalan */
  const bulbs = META.lamps.map(l => { const b = new Mesh(headGeo, beamMat); b.position.set(l[0], l[2], -l[1]); b.scale.setScalar(2.1); city.add(b); return b; });
  const glow = [0, 2, 4].map(i => { const l = META.lamps[i], p = new PointLight(0xffb45c, 0, 3.4, 1.6); p.position.set(l[0], l[2] + .15, -l[1]); city.add(p); return p; });

  /* ---------- Antarmuka ---------- */
  let found = new Set(); try { found = new Set(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch (e) {}
  const ui = el("div", "city__ui"), tip = el("div", "city__tip"), tipT = el("p"), tipA = el("a", "city__link", "Buka project"); tip.setAttribute("aria-live", "polite"); tip.append(tipT, tipA); tipA.hidden = true;
  const tools = el("div", "city__tools"), mk = (t, l, f) => { const b = el("button", "city__btn", t); b.type = "button"; b.setAttribute("aria-label", l); b.addEventListener("click", f); tools.appendChild(b); return b; };
  mk("−", "Perkecil", () => { zoomT = clamp(zoomT * 1.2, .5, 1.25); wake(); }); mk("+", "Perbesar", () => { zoomT = clamp(zoomT / 1.2, .5, 1.25); wake(); });
  const bar = el("div", "city__bar"), count = el("p", "city__count"), chips = el("ul", "city__chips"), CH = {};
  FINDS.forEach(f => { const li = el("li"), b = el("button", "city__chip", f.name); b.type = "button"; b.addEventListener("click", () => demo(f.id)); li.appendChild(b); chips.appendChild(li); CH[f.id] = b; });
  bar.append(count, chips); ui.append(tip, tools); view.appendChild(ui);
  function paint() { count.textContent = found.size + " / " + FINDS.length + " ditemukan"; FINDS.forEach(f => CH[f.id].classList.toggle("is-found", found.has(f.id))); CH.night.setAttribute("aria-pressed", nightT ? "true" : "false"); }
  function tell(id, extra) {
    const f = FINDS.find(x => x.id === id); tipT.textContent = extra || f.say; tipA.hidden = !f.url || !!extra; if (f.url) { tipA.href = f.url; tipA.setAttribute("aria-label", "Buka project: " + f.say); }
    tip.classList.add("is-on");
    if (!found.has(id)) { found.add(id); try { localStorage.setItem(STORE, JSON.stringify([...found])); } catch (e) {} if (found.size === FINDS.length) setTimeout(finale, 900); }
    paint();
  }
  tipT.textContent = matchMedia("(pointer:coarse)").matches ? "Ketuk apa saja. Geser ke samping untuk memutar." : "Klik apa saja. Seret untuk memutar."; tip.classList.add("is-on");

  /* ---------- Aksi ---------- */
  let nightT = 0, time = 0, fw = 0;
  const hop = (o, v) => { if (o.userData.y != null && !reduced) o.userData.v = v; };
  const lit = (o, v) => { const l = o.material.userData.lit; l.value = v == null ? (l.value > .5 ? 0 : 1) : v; };
  const picks = META.pick.map(p => ({ n: p.n, k: p.k, x: p.p[0], z: -p.p[1], h: p.s[2], b: new Box3(new Vector3(p.p[0] - p.s[0] / 2, 0, -p.p[1] - p.s[1] / 2), new Vector3(p.p[0] + p.s[0] / 2, p.s[2], -p.p[1] + p.s[1] / 2)) }));
  const flow = META.flow.map(p => new Vector3(p[0], -.1, -p[1])), riverP = META.river.map(p => new Vector3(p[0], -.18, -p[1])).filter(p => Math.abs(p.x) < 5.3 && Math.abs(p.z) < 3.4);
  let drop = 0;
  const splash = (x, z) => { U.drops.value[drop++ % 6].set(x, z, time, 0); };
  const ACT = {
    bike(b) { b.boost = 1; if (!reduced) { b.vy = 2.5; b.tilt = 1; } tell("bike"); bubble("Tin tin!", b.g); },
    river(p) { splash(p.x, p.z); const f = fish.find(f => f.t > 1.2) || fish[0]; f.t = 0; f.x = p.x; f.z = p.z; f.a = rand(0, 6.28); f.m.visible = true; f.hit = false; burst(p.x, -.12, p.z, 10, { sp: .7, up: 1.7, s: .035, w: .04, t: .6, c: [0xd8f3fa, 0x9adcec] }); tell("river"); },
    station(o) { U.flow.value = time; pulse = 0; OBJ.ring0.userData.spin = OBJ.ring1.userData.spin = 9; tell("station"); },
    shop(o) { hop(OBJ[o.n], 2.1); lit(OBJ[o.n], 1); burst(o.x, o.h * .95, o.z + .15, 9, { sp: 1.1, up: 3.6, s: .15, w: .2, t: 1.7, c: [0xa9764a, 0xc08a58, 0xf0a30a] }); tell("shop"); },
    campus(o) { hop(OBJ.campus, 1.8); lit(OBJ.campus, 1); burst(o.x, 1.4, o.z, 46, { sp: 1.7, up: 4.2, s: .075, w: .5, t: 2.4, g: 4, f: 1.2, flat: 1, c: FUN }); tell("campus"); },
    house(o) { hop(OBJ[o.n], 2); lit(OBJ[o.n]); tell("house"); },
    tower(o) { hop(OBJ[o.n], 1.6); lit(OBJ[o.n]); tell("tower"); },
    tree(t) { t.sh = 1; burst(t.x, .45 * t.k, t.z, 12, { sp: .7, up: 1.3, s: .06, w: .14, t: 1.6, g: 2.2, f: 1.6, flat: 1, c: [0x4f8a5b, 0x6fa36a, 0xb8d67a] }); let n = 0; birds.forEach(b => { if (b.t > 3 && n < 3) { n++; b.t = 0; b.g.visible = true; b.g.position.set(t.x, .6 * t.k, t.z); const a = rand(0, 6.28); b.v.set(Math.cos(a), rand(.75, 1.05), Math.sin(a)); b.g.rotation.y = -a - Math.PI / 2; b.ph = rand(0, 6); } }); tell("tree"); },
    night() { nightT = nightT ? 0 : 1; if (nightT) Object.keys(OBJ).forEach(k => { if (/house|shop|campus|tower/.test(k) && Math.random() < .72) lit(OBJ[k], 1); }); else Object.keys(OBJ).forEach(k => { if (OBJ[k] !== OBJ.ground) lit(OBJ[k], 0); }); if (nightT) tell("night"); else { tipT.textContent = "Siang lagi."; tipA.hidden = true; paint(); } }
  };
  let pulse = -1;
  const buoy = new Mesh(new SphereGeometry(.09, 14, 10), new MeshStandardMaterial({ color: 0xf0a30a, roughness: .35, emissive: 0xf0a30a, emissiveIntensity: .35 })); buoy.visible = false; buoy.castShadow = true; city.add(buoy);
  function demo(id) { wake(); if (id === "night") return ACT.night(); if (id === "bike") return ACT.bike(bikes.filter(b => b.g.scale.x > .9).sort((a, b) => a.g.position.distanceTo(cam.position) - b.g.position.distanceTo(cam.position))[0] || bikes[0]); if (id === "river") return ACT.river(pick(riverP)); if (id === "tree") return ACT.tree(pick(trees)); ACT[id](pick(picks.filter(p => p.k === id))); }
  function finale() { nightT = 1; fw = reduced ? 1 : 9; tipT.textContent = "Semua ketemu! Makasih udah main."; tipA.hidden = true; paint(); }
  /* Balon kata */
  const bub = el("span", "city__bub"); bub.setAttribute("aria-hidden", "true"); view.appendChild(bub); let bubO = null, bubT = 0;
  function bubble(t, o) { bub.textContent = t; bubO = o; bubT = 1.4; bub.classList.add("is-on"); }

  /* ---------- Memilih benda ---------- */
  const ray = new Raycaster(), P2 = new Vector2(), hit = new Vector3(), wp = new Plane(new Vector3(0, 1, 0), .2), bb = new Box3(), inv = new Matrix4();
  function probe(px, py) {
    const r = renderer.domElement.getBoundingClientRect(); P2.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height * 2 - 1)); ray.setFromCamera(P2, cam); const R = ray.ray; let best = null, bd = 1e9;
    const test = (b, k, o) => { const h = R.intersectBox(b, hit); if (h) { const d = h.distanceTo(R.origin); if (d < bd) { bd = d; best = { k, o }; } } };
    bikes.forEach(b => { if (b.g.scale.x < .5) return; bb.setFromCenterAndSize(V.copy(b.g.position).setY(b.y + .36), SV.set(.62, .75, .62)); test(bb, "bike", b); });
    picks.forEach(p => test(p.b, p.k, p));
    trees.forEach(t => { const s = .42 * t.k; bb.setFromCenterAndSize(V.set(t.x, .34 * t.k, t.z), SV.set(s, .68 * t.k, s)); test(bb, "tree", t); });
    if (best) return best;
    if (R.intersectPlane(wp, hit) && Math.abs(hit.x) < 5.75 && Math.abs(hit.z) < 3.8) for (const p of riverP) if (Math.hypot(p.x - hit.x, p.z - hit.z) < .52) return { k: "river", o: hit.clone() };
    return null;
  }
  function near(x, y, touch) { let h = probe(x, y); if (h || !touch) return h; for (const r of [10, 20]) for (let a = 0; a < 8; a++) { h = probe(x + Math.cos(a * .785) * r, y + Math.sin(a * .785) * r); if (h) return h; } return null; }

  /* ---------- Kamera & sentuhan ---------- */
  let yaw = .42, yawT = .42, tilt = small ? .72 : .6, tiltT = tilt, zoom = 1.12, zoomT = 1, spin = 0, touched = false; const ptr = new Map(); let moved = 0, pinch = 0;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) moved = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99; } try { cv.setPointerCapture(e.pointerId); } catch (x) {} spin = 0; wake(); });
  cv.addEventListener("pointermove", e => {
    const p = ptr.get(e.pointerId);
    if (!p) { if (e.pointerType === "mouse") cv.style.cursor = probe(e.clientX, e.clientY) ? "pointer" : "grab"; return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoomT = clamp(zoomT * pinch / d, .5, 1.25); pinch = d; return; }
    if (moved > 6) { touched = true; yawT -= dx * .0075; spin = -dx * .0075; if (e.pointerType === "mouse") tiltT = clamp(tiltT + dy * .004, .28, 1.15); cv.style.cursor = "grabbing"; }
  });
  const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0; if (!p) return; cv.style.cursor = "grab"; if (e.type === "pointerup" && moved <= 6) { touched = true; const h = near(e.clientX, e.clientY, e.pointerType !== "mouse"); if (h) ACT[h.k](h.o); } };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  view.addEventListener("keydown", e => { if (e.target !== view) return; const k = e.key; if (k === "ArrowLeft" || k === "ArrowRight") { e.preventDefault(); touched = true; yawT += k === "ArrowLeft" ? -.25 : .25; wake(); } });

  function size() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake(); }
  function place() {
    /* Jarak mengikuti lebar layar supaya kota selalu muat utuh, dari HP sampai monitor */
    const T = Math.tan(cam.fov * Math.PI / 360), cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), hp = view.clientHeight || 1, narrow = view.clientWidth < 640;
    const top = 1 - (narrow ? .1 : .06), bot = -1 + 2 * (narrow ? 84 : 26) / hp, mid = (top + bot) / 2, hn = (top - bot) / 2, wn = narrow ? 1.04 : .95;
    let D = 0, zM = -9, lo = 9, hi = -9;
    for (const x of [-5.83, 5.83]) for (const z of [-3.88, 3.88]) for (const y of [-.85, x < 0 || z > 0 ? 1.5 : 1.1]) { const X = x * cy - z * sy, F = x * sy + z * cy, Y = y * ct - F * st, Z = F * ct + y * st; D = Math.max(D, Math.abs(X) / (T * cam.aspect * wn) + Z); lo = Math.min(lo, Y); hi = Math.max(hi, Y); zM = Math.max(zM, Z); }
    D = Math.max(D, (hi - lo) / 2 / (T * hn) + zM * (narrow ? .6 : .4)) * zoom;
    const o = (hi + lo) / 2 - mid * T * D, tx = -sy * st * o, ty = ct * o, tz = -cy * st * o;   /* geser titik pandang supaya kota ada di tengah ruang kosong */
    cam.position.set(tx + sy * ct * D, ty + st * D, tz + cy * ct * D); cam.lookAt(tx, ty, tz);
  }

  /* ---------- Putaran utama ---------- */
  const dayC = [new Color(0xdfeefa), new Color(0xfff0d8)], nigC = [new Color(0x6d86c4), new Color(0x7f9be0)], dir = new Vector3(), tmp = new Vector3();
  let raf = 0, last = 0, inView = false, night = 0;
  function wake() { if (!raf && inView && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(ts) {
    raf = 0; const dt = last ? Math.min((ts - last) / 1000, .05) : .016; last = ts; time += dt; U.time.value = time;
    /* kamera */
    if (!ptr.size) { if (Math.abs(spin) > .0004) { yawT += spin; spin *= .94; } if (!touched && !reduced) yawT = .42 + Math.sin(time * .22) * .32; }
    const e = 1 - Math.exp(-dt * 10); yaw += (yawT - yaw) * e; tilt += (tiltT - tilt) * e; zoom += (zoomT - zoom) * (1 - Math.exp(-dt * 5)); place();
    /* siang / malam */
    night += (nightT - night) * (1 - Math.exp(-dt * 3.2)); U.night.value = night; hemi.intensity = lerp(2.15, .95, night); sun.intensity = lerp(2.75, .8, night); hemi.color.lerpColors(dayC[0], nigC[0], night); sun.color.lerpColors(dayC[1], nigC[1], night); beamMat.opacity = night; glow.forEach(g => g.intensity = night * 5); waterMat.color.setHex(0x0e7f9c).multiplyScalar(lerp(1, .55, night));
    /* bangunan: lompat + memantul */
    for (const k in OBJ) { const o = OBJ[k], u = o.userData; if (k === "ground") continue; if (k.startsWith("ring")) { u.spin = Math.max(u.spin || 0, reduced ? 0 : .9); o.rotation.y += u.spin * dt; u.spin *= .985; continue; } if (u.v || o.position.y > u.y) { o.position.y += u.v * dt; u.v -= 11 * dt; if (o.position.y <= u.y) { o.position.y = u.y; if (u.v < -.9) { u.v *= -.32; u.s = 1; } else u.v = 0; } } if (u.s > .01) { u.s *= Math.exp(-dt * 7); const q = Math.sin(u.s * 9) * u.s * .12; o.scale.set(1 + q, 1 - q, 1 + q); } else if (u.s) { u.s = 0; o.scale.setScalar(1); } }
    /* motor */
    for (const b of bikes) {
      b.boost *= Math.exp(-dt * .9); b.d += (reduced && b.boost < .05 ? 0 : b.v * (1 + b.boost * 2.6)) * dt * (b.rev ? -1 : 1); if (b.d > LEN) b.d = 0; if (b.d < 0) b.d = LEN;
      along(b.d, b.g.position, dir); if (b.rev) dir.negate(); b.g.position.x -= dir.z * .2; b.g.position.z += dir.x * .2; b.g.rotation.y = Math.atan2(-dir.z, dir.x);
      if (b.vy || b.y > 0) { b.y += b.vy * dt; b.vy -= 9 * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; } } b.tilt *= Math.exp(-dt * 2.4); b.m.position.y = .045 + b.y; b.m.rotation.z = b.tilt * .55; const ed = clamp(Math.min(b.d, LEN - b.d) / .5, 0, 1); b.g.scale.setScalar(ed || .001);
    }
    /* pohon, ikan, burung */
    for (const t of trees) if (t.sh > .01) { t.sh *= Math.exp(-dt * 2.6); if (t.sh <= .01) t.sh = 0; setTree(t, time); }
    for (const f of fish) if (f.m.visible) { f.t += dt; const u = f.t / .85; if (u > 1) { f.m.visible = false; splash(f.x + Math.cos(f.a) * .32, f.z - Math.sin(f.a) * .32); f.t = 9; } else { f.m.position.set(f.x + Math.cos(f.a) * .42 * (u - .25), -.22 + Math.sin(u * Math.PI) * .85, f.z - Math.sin(f.a) * .42 * (u - .25)); f.m.rotation.set(0, f.a, Math.cos(u * Math.PI) * 1.1); f.m.scale.setScalar(1.35); } }
    for (const b of birds) if (b.g.visible) { b.t += dt; if (b.t > 3) b.g.visible = false; else { b.g.position.addScaledVector(b.v, dt * (1 + b.t * .5)); const w = Math.sin(b.t * 17 + b.ph) * .7; b.a.rotation.z = w; b.b.rotation.z = -w; b.g.scale.setScalar(b.t > 2.4 ? (3 - b.t) / .6 : 1); } }
    /* pelampung penelusur di ruas sungai */
    if (pulse >= 0) { pulse += dt / 3.2; if (pulse > 1) { pulse = -1; buoy.visible = false; } else { const x = pulse * (flow.length - 1), i = Math.floor(x); buoy.visible = true; buoy.position.lerpVectors(flow[i], flow[Math.min(i + 1, flow.length - 1)], x - i); buoy.position.y = -.1 + Math.sin(time * 9) * .02; if (Math.floor(pulse * 12) !== buoy.k) { buoy.k = Math.floor(pulse * 12); splash(buoy.position.x, buoy.position.z); } } }
    /* kembang api */
    if (fw > 0 && time > (fw.t || 0) && Math.random() < dt * 2.6) { fw--; burst(rand(-4, 4), rand(2.4, 3.6), rand(-2.4, 2), 26, { sp: 2.6, up: 2.2, s: .08, w: .02, t: 1.5, g: 2, f: 1, c: FUN }); }
    /* partikel */
    let any = false;
    for (let i = 0; i < NP; i++) { const a = parts[i]; if (a.life <= 0) continue; any = true; a.life -= dt; a.v.y -= a.g * dt; if (a.f) { a.v.multiplyScalar(Math.exp(-a.f * dt)); } a.p.addScaledVector(a.v, dt); if (a.p.y < a.s / 2 && Math.abs(a.p.x) < 5.75 && Math.abs(a.p.z) < 3.8 && a.v.y < 0) { a.p.y = a.s / 2; a.v.y *= -.35; a.v.x *= .6; a.v.z *= .6; a.w.multiplyScalar(.5); } a.r.addScaledVector(a.w, dt); const s = a.life <= 0 ? 0 : a.s * clamp(a.life * 4, 0, 1); pm.setMatrixAt(i, M4.compose(a.p, Q.setFromEuler(E.set(a.r.x, a.r.y, a.r.z)), SV.set(s, s * a.sy, s))); }
    if (any) pm.instanceMatrix.needsUpdate = true;
    /* balon kata */
    if (bubO) { bubT -= dt; tmp.copy(bubO.position); tmp.y += 1.15; tmp.project(cam); bub.style.transform = "translate(" + ((tmp.x + 1) / 2 * view.clientWidth).toFixed(1) + "px," + ((1 - tmp.y) / 2 * view.clientHeight).toFixed(1) + "px) translate(-50%,-100%)"; if (bubT <= 0) { bubO = null; bub.classList.remove("is-on"); } }
    renderer.render(scene, cam);
    if (inView && !document.hidden) raf = requestAnimationFrame(tick);
  }

  box.append(view, bar); size(); paint(); yaw = yawT; place(); renderer.render(scene, cam); box.classList.add("is-ready");
  if (window.ResizeObserver) new ResizeObserver(size).observe(view); else addEventListener("resize", size);
  new IntersectionObserver(es => { inView = es[0].isIntersecting; wake(); }, { threshold: .02 }).observe(view);
  document.addEventListener("visibilitychange", wake);
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); box.classList.remove("is-ready"); inView = false; });
  view.__city = { demo, probe, bikes, cam, picks };
};
