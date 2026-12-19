/*
 * Three Japanese garden trees, grown from a few numbers: a cloud-pruned black pine (kuromatsu),
 * an autumn maple (momiji) and a flowering cherry (sakura). Based on the owner's own tree design;
 * here they are grown a little simpler so dozens can stand in the garden at once.
 *
 * treeKit(THREE, mergeBufferGeometries, opt) -> { plant(list) }
 *   opt: { LOW, uT (shared time uniform), ground(x,z) -> height }
 *   list: [{ kind:'pine'|'maple'|'sakura', x, y, z, s, rot, seed, hero }]
 *   plant(list, parent) adds the trees to parent (or opt.scene) and returns their outline circles [[x,z,r]].
 */
export function treeKit(THREE, mergeGeos, opt) {
  const LOW = !!opt.LOW;
  // ---------- noise ----------
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const P = new Uint8Array(512);
  { const r = mulberry(11), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = t => t * t * (3 - 2 * t);
  function vn2(x, y, px = 256) {
    const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
    const h = (i, j) => P[(P[(((xi + i) % px) + px) % px & 255] + yi + j) & 255] / 255;
    return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v);
  }
  function fbm2(x, y, oct = 4, px = 256) { let s = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { s += a * vn2(x, y, px); n += a; x *= 2; y *= 2; px *= 2; a *= 0.5; } return s / n; }

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, repeat) { const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
  // colour texture + normal map from a function giving [r,g,b,height]
  function pixelTextures(W, H, fn, strength) {
    const cc = canvas(W, H), nc = canvas(W, H), cg = cc.getContext('2d'), ng = nc.getContext('2d');
    const ci = cg.createImageData(W, H), ni = ng.createImageData(W, H), hgt = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x, r = fn(x * 256 / W, y * 512 / H); ci.data[o * 4] = r[0]; ci.data[o * 4 + 1] = r[1]; ci.data[o * 4 + 2] = r[2]; ci.data[o * 4 + 3] = 255; hgt[o] = r[3]; }
    const at = (x, y) => hgt[((y + H) % H) * W + ((x + W) % W)];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), o = (y * W + x) * 4;
      ni.data[o] = (-dx / l * 0.5 + 0.5) * 255; ni.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; ni.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; ni.data[o + 3] = 255;
    }
    cg.putImageData(ci, 0, 0); ng.putImageData(ni, 0, 0);
    return { map: tex(cc, true), normal: tex(nc, true) };
  }

  // ---------- textures ----------
  const cache = {};
  function barkTex(kind) {
    if (cache['b' + kind]) return cache['b' + kind];
    const W = 256, H = 512;
    const fn = {
      pine: (x, y) => { const u = x / W, v = y / H, n = fbm2(u * 6, v * 3, 4, 6), m = fbm2(u * 9, v * 2.2, 3, 9), fis = 1 - sm(Math.min(1, Math.abs(m - 0.5) / 0.07)), plate = fbm2(u * 24, v * 12, 2, 24), k = (0.75 + 0.45 * n) * (1 - 0.6 * fis);
        return [lerp(88, 128, plate) * k, lerp(70, 112, plate) * k, lerp(60, 100, plate) * k, n + plate * 0.4 - fis * 1.2]; },
      maple: (x, y) => { const u = x / W, v = y / H, n = fbm2(u * 8, v * 4, 4, 8), s = fbm2(u * 40, v * 3, 2, 40), l = fbm2(u * 5 + 3, v * 2.5, 3, 5), k = 0.8 + 0.3 * n + 0.12 * s, lic = sm(Math.min(1, Math.max(0, (l - 0.6) * 6)));
        return [lerp(112, 120, lic) * k, lerp(102, 122, lic) * k, lerp(92, 88, lic) * k, n * 0.6 + s * 0.4]; },
      sakura: (x, y) => { const u = x / W, v = y / H, n = fbm2(u * 6, v * 5, 4, 6), d = fbm2(u * 10, v * 90, 2, 10), len = sm(Math.min(1, Math.max(0, (d - 0.64) * 8))), k = 0.8 + 0.35 * n;
        return [lerp(82 * k, 168, len), lerp(52 * k, 140, len), lerp(46 * k, 112, len), n * 0.7 - len * 0.6]; },
    }[kind];
    return cache['b' + kind] = LOW ? pixelTextures(128, 256, fn, 2.2) : pixelTextures(256, 512, fn, 2.2);
  }
  function leafTex(kind) {
    if (cache['l' + kind]) return cache['l' + kind];
    const c = canvas(256, 256), g = c.getContext('2d');
    if (kind === 'maple') {
      const cx = 128, cy = 146, L = [0.6, 0.82, 0.96, 1, 0.96, 0.82, 0.6], A = L.map((_, k) => -Math.PI / 2 + (k - 3) * 0.7);
      g.beginPath();
      for (let i = 0; i <= 720; i++) {
        const th = -Math.PI / 2 + (i / 720) * Math.PI * 2; let r = 0.14;
        A.forEach((a, k) => { const d = Math.abs(Math.atan2(Math.sin(th - a), Math.cos(th - a))); r = Math.max(r, L[k] * 0.84 * Math.exp(-d / 0.12)); });
        r *= 1 + 0.035 * Math.sin(th * 80);
        const px = cx + Math.cos(th) * r * 108, py = cy + Math.sin(th) * r * 108; i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, 110); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#cfcfcf'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(70,40,30,.35)'; g.lineWidth = 2;
      A.forEach((a, k) => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L[k] * 82, cy + Math.sin(a) * L[k] * 82); g.stroke(); });
      g.strokeStyle = '#8a5a40'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 4, 252); g.stroke();
    } else if (kind === 'needle') {
      const r = mulberry(3);
      for (let i = 0; i < 90; i++) {
        const a = -Math.PI / 2 + (r() - 0.5) * 1.5, len = 150 + r() * 95, v = 190 + r() * 65;
        g.strokeStyle = `rgb(${v},${v},${v * 0.92})`; g.lineWidth = 2 + r() * 1.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(128 + (r() - 0.5) * 14, 252); g.quadraticCurveTo(128 + Math.cos(a) * len * 0.5, 252 + Math.sin(a) * len * 0.5 - 10, 128 + Math.cos(a) * len, 252 + Math.sin(a) * len); g.stroke();
      }
    } else {
      g.translate(128, 128);
      for (let i = 0; i < 5; i++) {
        g.save(); g.rotate(i / 5 * Math.PI * 2);
        const gr = g.createLinearGradient(0, 0, 0, -118); gr.addColorStop(0, '#f2a9bf'); gr.addColorStop(0.35, '#fff'); gr.addColorStop(1, '#fff');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-62, -40, -58, -112, -14, -118); g.lineTo(0, -102); g.lineTo(14, -118); g.bezierCurveTo(58, -112, 62, -40, 0, 0); g.fill(); g.restore();
      }
      g.strokeStyle = '#d9667f'; g.lineWidth = 2;
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 36); g.stroke(); g.fillStyle = '#f4d35e'; g.beginPath(); g.arc(Math.cos(a) * 38, Math.sin(a) * 38, 4, 0, 7); g.fill(); }
    }
    return cache['l' + kind] = tex(c, false);
  }

  // leaves sway in the wind and glow a little in their own colour, so they read at night
  const WIND = { value: 0.5 };
  function leafPatch(m, glowK, still) {
    m.onBeforeCompile = s => {
      s.uniforms.uTime = opt.uT; s.uniforms.uWind = WIND;
      if (!still) s.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + s.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition; vec3 ip = instanceMatrix[3].xyz;
        #else
          vec3 ip = vec3(0.0);
        #endif
        float ph = dot(ip, vec3(0.37, 0.21, 0.29));
        float g = sin(uTime*0.9 + ph)*0.6 + sin(uTime*2.1 + ph*1.9)*0.3 + sin(uTime*0.31)*0.5 + 0.4;
        float k = uWind * 0.12;
        mvPosition.x += g * k * 0.22; mvPosition.z += g * k * 0.09;
        mvPosition.y += sin(uTime*7.0 + ph*13.0 + position.x*4.0) * uWind * 0.012;
        mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
      if (glowK) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + glowK.toFixed(2) + ';');
    };
    m.customProgramCacheKey = () => 'leaf' + glowK + (still ? 's' : '');
  }
  function leafMaterials(kind) {
    const map = leafTex(kind), glowK = kind === 'needle' ? 0.12 : kind === 'maple' ? 0.32 : 0.42;
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, alphaToCoverage: !LOW, side: THREE.DoubleSide, roughness: kind === 'needle' ? 0.8 : 0.65 });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.4 });
    leafPatch(mat, glowK); leafPatch(depth, 0);
    const still = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
    leafPatch(still, glowK * 0.5, true);
    return { mat, depth, still };
  }
  function leafGeo(kind) {
    if (kind === 'needle') { const a = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); return mergeGeos([a, a.clone().rotateY(Math.PI / 3), a.clone().rotateY(Math.PI * 2 / 3)]); }
    return new THREE.PlaneGeometry(1, 1);
  }

  // ---------- species ----------
  const SPECIES = {
    pine: { bark: 'pine', leaf: 'needle', depth: 2, trunkLen: 4.3, trunkRad: 0.3, flare: 0.9, lean: [0.42, 0.15],
      seg: [1.5, 2.2, 3], gnarl: [0.34, 0.22, 0.25], tropism: [0.07, -0.01, 0.03], taper: [0.3, 0.35, 0.4],
      kids: [r => 7 + Math.floor(r() * 3), r => 2 + Math.floor(r() * 3)], kidStart: [0.36, 0.35],
      radRatio: [0.45, 0.55], lenRatio: [0.62, 0.42], angle: [1.35, 0.75], lift: [0, 0.25],
      lenProfile: (t, d) => d === 0 ? 1.3 - 0.9 * t : 1, horizontal: [true, false], endTip: [true, true],
      colors: ['#2c4520', '#34512a', '#26401c', '#3e5b2a', '#4c6a2f'] },
    maple: { bark: 'maple', leaf: 'maple', depth: 4, trunkLen: 1.7, trunkRad: 0.24, flare: 0.6, lean: [0.18, 0.06],
      seg: [2.5, 3, 3.5, 4, 5], gnarl: [0.12, 0.18, 0.22, 0.25, 0.3], tropism: [0.05, 0.03, 0.0, -0.035, -0.05], taper: [0.6, 0.5, 0.45, 0.45, 0.5],
      kids: [r => 3 + (r() < 0.5), r => 3 + (r() < 0.5), r => 3, r => 3], kidStart: [0.72, 0.45, 0.4, 0.35],
      radRatio: [0.75, 0.6, 0.6, 0.6], lenRatio: [1.1, 0.68, 0.6, 0.55], angle: [0.6, 0.72, 0.78, 0.8], lift: [0.1, 0.05, 0, 0],
      lenProfile: () => 1, horizontal: [], endTip: [],
      colors: ['#b3121b', '#d42a1a', '#e2471c', '#c41e3a', '#f06a1f', '#9a1420', '#e88a2a'], per: 64, size: [0.3, 0.42] },
    sakura: { bark: 'sakura', leaf: 'blossom', depth: 4, trunkLen: 2.0, trunkRad: 0.3, flare: 0.7, lean: [0.28, -0.1],
      seg: [2.5, 3, 3.5, 4, 5], gnarl: [0.16, 0.2, 0.22, 0.25, 0.28], tropism: [0.04, 0.0, -0.02, -0.025, -0.035], taper: [0.55, 0.5, 0.45, 0.45, 0.5],
      kids: [r => 3 + (r() < 0.5), r => 3, r => 3, r => 3], kidStart: [0.7, 0.4, 0.4, 0.35],
      radRatio: [0.72, 0.6, 0.6, 0.6], lenRatio: [1.3, 0.7, 0.6, 0.55], angle: [0.85, 0.75, 0.75, 0.8], lift: [0, 0, 0, 0],
      lenProfile: () => 1, horizontal: [], endTip: [],
      colors: ['#ffe6ee', '#ffd3e0', '#fbc2d4', '#ffffff', '#f7b6cb'], per: 72, size: [0.17, 0.24] },
  };

  const UP = new THREE.Vector3(0, 1, 0);
  function grow(sp, seed, depthMax) {
    const R = mulberry(seed), rnd = (a, b) => a + (b - a) * R(), segs = [], tips = [];
    function limb(p, dir, len, rad, depth) {
      const n = Math.max(3, Math.ceil(len * sp.seg[depth])), pts = [p.clone()], d = dir.clone(), q = p.clone();
      for (let i = 1; i <= n; i++) { const gn = sp.gnarl[depth]; d.x += rnd(-1, 1) * gn; d.y += rnd(-1, 1) * gn * 0.6 + sp.tropism[depth]; d.z += rnd(-1, 1) * gn; d.normalize(); q.addScaledVector(d, len / n); pts.push(q.clone()); }
      const r1 = Math.max(0.01, rad * sp.taper[depth]);
      segs.push({ pts, r0: rad, r1, depth });
      if (depth >= depthMax) { tips.push({ p: q.clone(), d: d.clone(), depth }); return; }
      if (sp.endTip[depth]) tips.push({ p: q.clone(), d: d.clone(), depth });
      const kids = sp.kids[depth](R), base = rnd(0, 6.28);
      for (let k = 0; k < kids; k++) {
        const t = sp.kidStart[depth] + (1 - sp.kidStart[depth]) * ((k + rnd(0.15, 0.85)) / kids), fi = t * n, a = Math.min(Math.floor(fi), n - 1), f = fi - a;
        const pos = pts[a].clone().lerp(pts[a + 1], f), pd = pts[a + 1].clone().sub(pts[a]).normalize(), az = base + k * 2.399 + rnd(-0.35, 0.35);
        let cd;
        if (sp.horizontal[depth]) cd = new THREE.Vector3(Math.cos(az), rnd(-0.3, 0.12), Math.sin(az)).normalize();
        else {
          const ax = Math.abs(pd.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0), pa = new THREE.Vector3().crossVectors(pd, ax).normalize(), pb = new THREE.Vector3().crossVectors(pd, pa);
          const radial = pa.multiplyScalar(Math.cos(az)).add(pb.multiplyScalar(Math.sin(az))), ang = sp.angle[depth] * rnd(0.8, 1.2);
          cd = pd.clone().multiplyScalar(Math.cos(ang)).add(radial.multiplyScalar(Math.sin(ang))); cd.y += sp.lift[depth]; cd.normalize();
        }
        limb(pos, cd, len * sp.lenRatio[depth] * sp.lenProfile(t, depth) * rnd(0.8, 1.15), Math.max(0.012, lerp(rad, r1, t) * sp.radRatio[depth] * rnd(0.85, 1.1)), depth + 1);
      }
    }
    const dir = new THREE.Vector3(sp.lean[0] * rnd(0.6, 1.2) * (R() < 0.5 ? -1 : 1), 1, sp.lean[1] * rnd(0.5, 1.2)).normalize();
    limb(new THREE.Vector3(0, -0.12, 0), dir, sp.trunkLen, sp.trunkRad, 0);
    return { segs, tips, R, rnd };
  }

  function barkGeometry(segs, sp, fine) {
    const pos = [], nor = [], uv = [], idx = []; let vi = 0;
    for (const s of segs) {
      const curve = new THREE.CatmullRomCurve3(s.pts, false, 'centripetal'), L = curve.getLength();
      const steps = Math.max(3, Math.ceil(L * (s.depth === 0 ? 12 : s.r0 > 0.05 ? 7 : 4) * (fine ? 1 : 0.5)));
      const radial = fine ? (s.r0 > 0.15 ? 18 : s.r0 > 0.06 ? 10 : s.r0 > 0.025 ? 6 : 4) : (s.r0 > 0.15 ? 10 : s.r0 > 0.06 ? 6 : 4);
      const fr = curve.computeFrenetFrames(steps, false), uRep = Math.max(1, Math.round(s.r0 * 14));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, Pt = curve.getPointAt(t);
        let r = lerp(s.r0, s.r1, Math.pow(t, 0.8)); if (s.depth === 0) r *= 1 + sp.flare * Math.exp(-t * L * 3.2);
        const N = fr.normals[i], B = fr.binormals[i];
        for (let j = 0; j <= radial; j++) {
          const a = j / radial * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), nx = c * N.x + sn * B.x, ny = c * N.y + sn * B.y, nz = c * N.z + sn * B.z;
          const bump = s.depth === 0 ? 1 + 0.07 * (vn2(j / radial * 6, t * L * 3, 6) - 0.5) + (t * L < 0.6 ? 0.18 * Math.max(0, Math.cos(a * 4 + 1)) * (1 - t * L / 0.6) : 0) : 1;
          pos.push(Pt.x + nx * r * bump, Pt.y + ny * r * bump, Pt.z + nz * r * bump); nor.push(nx, ny, nz); uv.push(j / radial * uRep, t * L * uRep / (Math.PI * 2 * s.r0) * 0.5);
        }
      }
      for (let i = 0; i < steps; i++) for (let j = 0; j < radial; j++) { const a = vi + i * (radial + 1) + j, b = a + radial + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      vi += (steps + 1) * (radial + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  }

  // ---------- planting ----------
  const dummy = new THREE.Object3D(), col = new THREE.Color(), q = new THREE.Quaternion(), qy = new THREE.Quaternion();
  function plant(list, parent) {
    const out = [], meshes = [], byKind = {};
    list.forEach(t => (byKind[t.kind] = byKind[t.kind] || []).push(t));
    Object.keys(byKind).forEach(kind => {
      const sp = SPECIES[kind], bark = [], leafM = [], leafC = [], fallM = [], fallC = [];
      byKind[kind].forEach(t => {
        const hero = !!t.hero, depthMax = kind === 'pine' ? 2 : hero ? 4 : 3;
        const { segs, tips, R, rnd } = grow(sp, t.seed, depthMax);
        const T = new THREE.Matrix4().compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion().setFromAxisAngle(UP, t.rot || 0), new THREE.Vector3(t.s, t.s, t.s));
        const g = barkGeometry(segs, sp, hero); g.applyMatrix4(T); bark.push(g);
        const pick = () => sp.colors[Math.floor(R() * sp.colors.length)];
        const push = (p, qq, s, c) => { dummy.position.copy(p); dummy.quaternion.copy(qq); dummy.scale.copy(s); dummy.updateMatrix(); leafM.push(new THREE.Matrix4().multiplyMatrices(T, dummy.matrix)); leafC.push(c); };
        if (kind === 'pine') {
          const dens = hero ? 1 : LOW ? 0.22 : 0.42;
          for (const tp of tips) {
            const padR = (tp.depth === 0 ? 0.85 : tp.depth === 1 ? 0.72 : 0.52) * rnd(0.85, 1.15), n = Math.round(330 * padR * dens);
            for (let i = 0; i < n; i++) {
              let x, y, z; do { x = rnd(-1, 1); y = rnd(-1, 1); z = rnd(-1, 1); } while (x * x + y * y + z * z > 1);
              const p = new THREE.Vector3(tp.p.x + x * padR, tp.p.y + (y * 0.5 + 0.12) * padR * 0.75, tp.p.z + z * padR), d = new THREE.Vector3(x * 0.9, y * 0.4 + 1.0, z * 0.9).normalize();
              q.setFromUnitVectors(UP, d); qy.setFromAxisAngle(UP, rnd(0, 6.28)); q.multiply(qy);
              const s = rnd(0.3, 0.44) * (dens < 1 ? 1.25 : 1); push(p, q, new THREE.Vector3(s * 0.9, s, s * 0.9), y > 0.4 && R() < 0.5 ? '#4f6d2e' : pick());
            }
          }
        } else {
          const per = hero ? (LOW ? 40 : sp.per) : LOW ? 26 : 56, sizeK = hero ? 1 : 1.3;
          for (const tp of tips) for (let i = 0; i < per; i++) {
            let x, y, z; do { x = rnd(-1, 1); y = rnd(-1, 1); z = rnd(-1, 1); } while (x * x + y * y + z * z > 1);
            const cr = kind === 'maple' ? 0.55 : 0.45, p = new THREE.Vector3(tp.p.x + x * cr + tp.d.x * 0.1, tp.p.y + y * cr * 0.55 + 0.04, tp.p.z + z * cr + tp.d.z * 0.1);
            dummy.rotation.set(-Math.PI / 2 + rnd(-0.75, 0.75), rnd(0, 6.28), rnd(-0.5, 0.5), 'YXZ'); const s = rnd(sp.size[0], sp.size[1]) * sizeK;
            push(p, dummy.quaternion.clone(), new THREE.Vector3(s, s, s), pick());
          }
          // leaves or petals fallen under the tree
          const nf = hero ? 260 : LOW ? 18 : 40;
          for (let i = 0; i < nf; i++) {
            const a = rnd(0, 6.28), r = (hero ? 4.2 : 2.6) * t.s * Math.pow(R(), 0.7), x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
            dummy.position.set(x, opt.ground(x, z) + 0.02, z); dummy.rotation.set(-Math.PI / 2 + rnd(-0.25, 0.25), rnd(0, 6.28), rnd(-0.25, 0.25), 'YXZ');
            const s = rnd(sp.size[0], sp.size[1]) * 0.9 * sizeK; dummy.scale.set(s, s, s); dummy.updateMatrix(); fallM.push(dummy.matrix.clone());
            fallC.push(col.set(pick()).multiplyScalar(kind === 'maple' ? rnd(0.45, 0.8) : rnd(0.85, 1)).getHex());
          }
        }
        out.push([t.x, t.z, Math.max(0.3, sp.trunkRad * t.s * 1.3)]);
      });
      // one bark mesh and one leaf mesh per kind of tree
      const bt = barkTex(sp.bark), barkMat = new THREE.MeshStandardMaterial({ map: bt.map, normalMap: bt.normal, normalScale: new THREE.Vector2(1.3, 1.3), roughness: kind === 'sakura' ? 0.7 : 0.95 });
      const bm = new THREE.Mesh(mergeGeos(bark), barkMat); bm.castShadow = bm.receiveShadow = true; meshes.push(bm); bark.forEach(g => g.dispose());
      const mats = leafMaterials(sp.leaf), geo = leafGeo(sp.leaf), leaves = new THREE.InstancedMesh(geo, mats.mat, leafM.length);
      leafM.forEach((m, i) => { leaves.setMatrixAt(i, m); leaves.setColorAt(i, col.set(leafC[i])); });
      leaves.customDepthMaterial = mats.depth; leaves.castShadow = !LOW; leaves.receiveShadow = true; leaves.frustumCulled = false; leaves.material.userData.catch = true; meshes.push(leaves);
      if (fallM.length) { const fg = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mats.still, fallM.length); fallM.forEach((m, i) => { fg.setMatrixAt(i, m); fg.setColorAt(i, col.setHex(fallC[i])); }); fg.receiveShadow = true; fg.frustumCulled = false; meshes.push(fg); }
    });
    meshes.forEach(m => (parent || opt.scene).add(m));
    return out;
  }
  return { plant };
}
