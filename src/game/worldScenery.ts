import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------------
// World theme scenery: har theme ka apna 3D mahaul (chalti hui cheezein
// ke saath). Engine sirf group ko scene mein lagata hai aur har frame
// update() bulata hai. Kamzor phones ke liye `low` mein cheezein kam hoti hain.
// ---------------------------------------------------------------------

export interface Scenery {
  group: THREE.Group;
  /** 'camera' = group camera ke saath chalta hai (sky ki cheezein hamesha screen mein dikhen) */
  follow?: 'camera';
  update: (t: number, dt: number) => void;
  dispose: () => void;
}

type StdOpts = THREE.MeshStandardMaterialParameters;

const std = (color: number, o: StdOpts = {}): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, ...o });

const basic = (color: number, o: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ color, ...o });

function mesh<G extends THREE.BufferGeometry, M extends THREE.Material>(
  parent: THREE.Object3D,
  geo: G,
  mat: M,
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh<G, M> {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (!mat) return;
    (Array.isArray(mat) ? mat : [mat]).forEach((x) => {
      const mm = x as THREE.MeshStandardMaterial;
      mm.map?.dispose();
      mm.emissiveMap?.dispose();
      x.dispose();
    });
  });
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function blob(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

const wrapSize = (v: number, lim: number): number => (v > lim ? v - 2 * lim : v < -lim ? v + 2 * lim : v);

// Yaw (Y), pitch (Z), roll (X): jahaz / machli ka munh +X ki taraf hota hai.
function headingFromVelocity(vx: number, vz: number): number {
  return -Math.atan2(vz, vx);
}

// =====================================================================
// 1) SPACE ORBIT
// =====================================================================
function makeSatellite(): THREE.Group {
  const g = new THREE.Group();
  const foil = std(0xd6a23a, { metalness: 0.7, roughness: 0.35, emissive: 0x2b1a00 });
  const hull = std(0xdde3ea, { metalness: 0.6, roughness: 0.3, emissive: 0x1a1f2a });
  const panelMat = std(0x2f5fe0, { metalness: 0.6, roughness: 0.25, emissive: 0x0f2a8a, emissiveIntensity: 0.7 });
  mesh(g, new THREE.BoxGeometry(1, 1, 1.5), foil);
  mesh(g, new THREE.BoxGeometry(1.06, 0.6, 1.2), hull);
  for (const sx of [-1, 1]) {
    const arm = mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), hull, sx * 0.95, 0, 0);
    arm.rotation.z = Math.PI / 2;
    mesh(g, new THREE.BoxGeometry(2.4, 0.05, 1.1), panelMat, sx * 2.4, 0, 0);
  }
  const dishMat = hull.clone();
  dishMat.side = THREE.DoubleSide;
  const dish = mesh(g, new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), dishMat, 0, 0.75, 0.2);
  dish.rotation.x = -0.6;
  mesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 5), hull, 0, 1.2, -0.3);
  const blinkMat = basic(0xff3b3b);
  const blink = mesh(g, new THREE.SphereGeometry(0.09, 6, 4), blinkMat, 0, 1.68, -0.3);
  g.userData.blink = blink;
  return g;
}

function buildSpace(low: boolean): Scenery {
  const group = new THREE.Group();
  const R = rng(7);
  const seg = low ? [14, 10] : [28, 20];

  // Chand
  const moonTex = canvasTex(256, 128, (g) => {
    g.fillStyle = '#d9dbe3';
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(120,125,140,${0.06 + R() * 0.12})`;
      blob(g, R() * 256, R() * 128, 6 + R() * 22, 4 + R() * 14);
    }
    for (let i = 0; i < 30; i++) {
      const x = R() * 256;
      const y = 8 + R() * 112;
      const r = 3 + R() * 13;
      g.fillStyle = 'rgba(105,110,128,0.6)';
      blob(g, x, y, r, r);
      g.fillStyle = 'rgba(238,240,248,0.7)';
      blob(g, x - r * 0.18, y - r * 0.18, r * 0.78, r * 0.78);
    }
  });
  const moon = mesh(
    group,
    new THREE.SphereGeometry(6.2, seg[0], seg[1]),
    new THREE.MeshStandardMaterial({ map: moonTex, emissiveMap: moonTex, emissive: 0x555566, roughness: 1, fog: false }),
    -5.5, 9, -52
  );

  // Zameen jaisa neela sayara
  const earthTex = canvasTex(256, 128, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#2a7de1');
    grad.addColorStop(1, '#1556b8');
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#4aa65a';
    for (let i = 0; i < 16; i++) blob(g, R() * 256, 15 + R() * 98, 10 + R() * 26, 6 + R() * 15);
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 20; i++) blob(g, R() * 256, R() * 128, 14 + R() * 26, 3 + R() * 6);
  });
  const earth = mesh(
    group,
    new THREE.SphereGeometry(5.2, seg[0], seg[1]),
    new THREE.MeshStandardMaterial({ map: earthTex, emissiveMap: earthTex, emissive: 0x333344, roughness: 0.9, fog: false }),
    6.4, 6.5, -48
  );
  mesh(
    group,
    new THREE.SphereGeometry(5.6, 16, 12),
    basic(0x6ab7ff, { transparent: true, opacity: 0.2, side: THREE.BackSide, depthWrite: false, fog: false }),
    6.4, 6.5, -48
  );

  // Chhalle wala sayara
  const ringedGroup = new THREE.Group();
  ringedGroup.position.set(1.5, 13.5, -78);
  ringedGroup.scale.setScalar(1.25);
  ringedGroup.rotation.set(0.35, 0, 0.25);
  group.add(ringedGroup);
  const bandTex = canvasTex(64, 128, (g) => {
    for (let y = 0; y < 128; y += 8) {
      g.fillStyle = y % 16 === 0 ? '#e7b784' : '#c98f58';
      g.fillRect(0, y, 64, 8);
    }
  });
  mesh(
    ringedGroup,
    new THREE.SphereGeometry(3.6, seg[0], seg[1]),
    new THREE.MeshStandardMaterial({ map: bandTex, emissiveMap: bandTex, emissive: 0x2a1c10, roughness: 1, fog: false }),
  );
  const ring = mesh(
    ringedGroup,
    new THREE.RingGeometry(4.9, 7.8, low ? 32 : 56),
    basic(0xd8b98c, { side: THREE.DoubleSide, transparent: true, opacity: 0.72, fog: false })
  );
  ring.rotation.x = -Math.PI / 2;

  // Satellites jo zameen ke gird ghoomte hain
  const satCfg = [
    { r: 24, y: 9, sp: 0.16, ph: 0, sc: 1.3 },
    { r: 31, y: 15, sp: -0.11, ph: 2, sc: 1.6 },
    { r: 20, y: 5, sp: 0.22, ph: 4, sc: 1.1 },
  ].slice(0, low ? 2 : 3);
  const sats = satCfg.map((c) => {
    const s = makeSatellite();
    s.scale.setScalar(c.sc * 2.2);
    group.add(s);
    return { s, ...c };
  });

  // Asteroids
  const astCount = low ? 10 : 20;
  const astGroup = new THREE.Group();
  group.add(astGroup);
  const asteroids = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.6, 0),
    std(0x8b8178, { flatShading: true, roughness: 1 }),
    astCount
  );
  const dummy = new THREE.Object3D();
  for (let i = 0; i < astCount; i++) {
    const a = R() * Math.PI * 2;
    const rad = 28 + R() * 16;
    void a;
    void rad;
    dummy.position.set((R() - 0.5) * 32, 1 + R() * 12, -30 - R() * 30);
    dummy.rotation.set(R() * 6, R() * 6, R() * 6);
    dummy.scale.setScalar(0.5 + R() * 1.4);
    dummy.updateMatrix();
    asteroids.setMatrixAt(i, dummy.matrix);
  }
  astGroup.add(asteroids);

  // Dumdaar tara (comet)
  const comet = new THREE.Group();
  mesh(comet, new THREE.SphereGeometry(0.4, 8, 6), basic(0xffffff, { fog: false }));
  const tail = mesh(
    comet,
    new THREE.ConeGeometry(0.3, 8, 8),
    basic(0xbfe3ff, { transparent: true, opacity: 0.45, depthWrite: false, fog: false }),
    -4, 0, 0
  );
  tail.rotation.z = Math.PI / 2;
  group.add(comet);
  const cStart = new THREE.Vector3(-22, 16, -40);
  const cEnd = new THREE.Vector3(22, 5, -58);
  comet.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), cEnd.clone().sub(cStart).normalize());

  return {
    group,
    follow: 'camera',
    update(t) {
      moon.rotation.y = t * 0.02;
      earth.rotation.y = t * 0.035;
      ringedGroup.rotation.y = t * 0.03;
      astGroup.position.x = Math.sin(t * 0.05) * 2;
      for (const c of sats) {
        const a = c.ph + t * c.sp;
        c.s.position.set(Math.cos(a) * c.r * 0.5, 5 + c.y * 0.25 + Math.sin(a * 1.7) * 1.0, -36 + Math.sin(a) * c.r * 0.28);
        c.s.rotation.y = -a + (c.sp > 0 ? -Math.PI / 2 : Math.PI / 2);
        c.s.rotation.z = Math.sin(t * 0.5 + c.ph) * 0.15;
        const blink = c.s.userData.blink as THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
        blink.material.color.setHex(Math.sin(t * 4 + c.ph) > 0.55 ? 0xff3b3b : 0x4a0f0f);
      }
      const u = ((t + 3) % 11) / 11;
      if (u < 0.35) {
        comet.visible = true;
        comet.position.lerpVectors(cStart, cEnd, u / 0.35);
      } else {
        comet.visible = false;
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// =====================================================================
// 2) OCEAN DEEP
// =====================================================================
function makeFish(bodyColor: number, scale: number, eyes: boolean): { g: THREE.Group; tail: THREE.Group } {
  const g = new THREE.Group();
  g.rotation.order = 'YZX';
  const mat = std(bodyColor, { roughness: 0.4, metalness: 0.2, emissive: bodyColor, emissiveIntensity: 0.28 });
  const fin = std(0xffffff, { roughness: 0.5, emissive: bodyColor, emissiveIntensity: 0.15 });
  const body = mesh(g, new THREE.SphereGeometry(0.5, 10, 8), mat);
  body.scale.set(1.7, 0.85, 0.55);
  const tail = new THREE.Group();
  tail.position.set(-0.8, 0, 0);
  g.add(tail);
  const tailCone = mesh(tail, new THREE.ConeGeometry(0.36, 0.7, 8), fin, -0.3, 0, 0);
  tailCone.rotation.z = -Math.PI / 2;
  tailCone.scale.z = 0.25;
  const dorsal = mesh(g, new THREE.ConeGeometry(0.22, 0.5, 6), fin, 0, 0.42, 0);
  dorsal.rotation.z = 0.5;
  dorsal.scale.z = 0.3;
  if (eyes) {
    const eye = new THREE.SphereGeometry(0.08, 6, 4);
    const em = basic(0x0b1020);
    for (const s of [-1, 1]) mesh(g, eye, em, 0.6, 0.14, s * 0.22);
  }
  g.scale.setScalar(scale);
  return { g, tail };
}

function buildOcean(low: boolean): Scenery {
  const group = new THREE.Group();
  const R = rng(21);
  const SURF = -3.2;

  // Behta paani: tilo ki tarah hilti hui sathh
  const seg = low ? 26 : 52;
  const waterGeo = new THREE.PlaneGeometry(130, 130, seg, seg);
  waterGeo.rotateX(-Math.PI / 2);
  const wpos = waterGeo.attributes.position as THREE.BufferAttribute;
  const baseXZ = new Float32Array(wpos.count * 2);
  for (let i = 0; i < wpos.count; i++) {
    baseXZ[i * 2] = wpos.getX(i);
    baseXZ[i * 2 + 1] = wpos.getZ(i);
  }
  const water = mesh(
    group,
    waterGeo,
    std(0x12a9c9, {
      transparent: true,
      opacity: 0.58,
      roughness: 0.2,
      metalness: 0.1,
      flatShading: true,
      emissive: 0x06506e,
      emissiveIntensity: 0.6,
    }),
    0, SURF, 0
  );
  water.frustumCulled = false;

  // Samundar ka farsh + marjaan
  mesh(group, new THREE.PlaneGeometry(130, 130).rotateX(-Math.PI / 2), std(0xcdb987, { roughness: 1 }), 0, -11, 0);
  const coralN = low ? 10 : 20;
  const coral = new THREE.InstancedMesh(new THREE.ConeGeometry(0.7, 2.4, 6), std(0xffffff, { roughness: 0.8 }), coralN);
  const coralCols = [0xfb7185, 0xf59e0b, 0xa78bfa, 0x34d399, 0xf472b6];
  const d = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < coralN; i++) {
    const a = R() * Math.PI * 2;
    const rad = 9 + R() * 30;
    const s = 0.8 + R() * 1.6;
    d.position.set(Math.cos(a) * rad, -11 + 1.2 * s, Math.sin(a) * rad);
    d.scale.set(s, s * (0.9 + R()), s);
    d.rotation.set(0, R() * 3, 0);
    d.updateMatrix();
    coral.setMatrixAt(i, d.matrix);
    coral.setColorAt(i, col.setHex(coralCols[i % coralCols.length]));
  }
  group.add(coral);

  // Machliyan
  const palette = [0xff8a3d, 0xffd23f, 0x4ade80, 0xf472b6, 0x60a5fa, 0xfb7185, 0xa78bfa];
  const fishN = low ? 8 : 15;
  const school = Array.from({ length: fishN }, (_, i) => {
    const f = makeFish(palette[i % palette.length], 0.9 + R() * 0.9, !low);
    group.add(f.g);
    return {
      ...f,
      r: 6 + R() * 18,
      y: -4.6 - R() * 3.6,
      sp: (0.1 + R() * 0.12) * (i % 2 === 0 ? 1 : -1),
      ph: R() * 6.28,
      wig: 7 + R() * 4,
    };
  });

  // Paani se bahar kudne wali machliyan
  const jumpers = Array.from({ length: low ? 1 : 3 }, (_, i) => {
    const f = makeFish(i === 1 ? 0x38bdf8 : 0xffa94d, 1.7, true);
    f.g.visible = false;
    group.add(f.g);
    const a = R() * 6.28;
    return { ...f, ax: Math.cos(a) * 14, az: Math.sin(a) * 14, dir: R() * 6.28, off: i * 2.7 };
  });

  // Bulbule
  const bubN = low ? 36 : 90;
  const bpos = new Float32Array(bubN * 3);
  const bspd = new Float32Array(bubN);
  for (let i = 0; i < bubN; i++) {
    const a = R() * 6.28;
    const rad = R() * 28;
    bpos[i * 3] = Math.cos(a) * rad;
    bpos[i * 3 + 1] = -10.5 + R() * 7;
    bpos[i * 3 + 2] = Math.sin(a) * rad;
    bspd[i] = 0.6 + R() * 1.2;
  }
  const bubGeo = new THREE.BufferGeometry();
  bubGeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3));
  group.add(
    new THREE.Points(
      bubGeo,
      new THREE.PointsMaterial({ color: 0xe0faff, size: 0.34, transparent: true, opacity: 0.65, depthWrite: false })
    )
  );

  const wave = (x: number, z: number, t: number): number =>
    Math.sin(x * 0.32 + t * 1.4) * 0.32 + Math.cos(z * 0.28 + t * 1.1) * 0.28 + Math.sin((x + z) * 0.17 + t * 0.7) * 0.24;

  return {
    group,
    update(t, dt) {
      const arr = wpos.array as Float32Array;
      for (let i = 0; i < wpos.count; i++) {
        arr[i * 3 + 1] = wave(baseXZ[i * 2], baseXZ[i * 2 + 1], t);
      }
      wpos.needsUpdate = true;

      for (const f of school) {
        const a = f.ph + t * f.sp;
        const dir = f.sp > 0 ? 1 : -1;
        f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * 0.8 + f.ph) * 0.4, Math.sin(a) * f.r);
        f.g.rotation.y = headingFromVelocity(-Math.sin(a) * dir, Math.cos(a) * dir);
        f.tail.rotation.y = Math.sin(t * f.wig + f.ph) * 0.55;
      }

      for (const j of jumpers) {
        const period = 7;
        const u = ((t + j.off) % period) / period;
        if (u < 0.3) {
          const s = u / 0.3;
          j.g.visible = true;
          const run = (s - 0.5) * 9;
          j.g.position.set(j.ax + Math.cos(j.dir) * run, SURF - 1.2 + Math.sin(s * Math.PI) * 5.2, j.az - Math.sin(j.dir) * run);
          j.g.rotation.y = j.dir;
          j.g.rotation.z = Math.cos(s * Math.PI) * 0.95;
          j.tail.rotation.y = Math.sin(t * 14) * 0.5;
        } else {
          j.g.visible = false;
        }
      }

      const ba = bubGeo.attributes.position as THREE.BufferAttribute;
      const barr = ba.array as Float32Array;
      for (let i = 0; i < bubN; i++) {
        barr[i * 3 + 1] += bspd[i] * dt;
        barr[i * 3] += Math.sin(t * 2 + i) * 0.15 * dt;
        if (barr[i * 3 + 1] > SURF - 0.2) barr[i * 3 + 1] = -10.5;
      }
      ba.needsUpdate = true;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// =====================================================================
// 3) AIRPORT
// =====================================================================
function makePlane(bodyColor: number, accent: number, scale: number): THREE.Group {
  const g = new THREE.Group();
  g.rotation.order = 'YZX';
  const white = std(bodyColor, { roughness: 0.35, metalness: 0.2 });
  const acc = std(accent, { roughness: 0.5 });
  const dark = std(0x1e293b, { roughness: 0.3, metalness: 0.3 });

  const fus = mesh(g, new THREE.CylinderGeometry(0.55, 0.55, 5.2, 14), white);
  fus.rotation.z = Math.PI / 2;
  const nose = mesh(g, new THREE.ConeGeometry(0.55, 1.3, 14), white, 3.25, 0, 0);
  nose.rotation.z = -Math.PI / 2;
  const tailCone = mesh(g, new THREE.ConeGeometry(0.55, 2.0, 14), white, -3.6, 0.12, 0);
  tailCone.rotation.z = Math.PI / 2;
  mesh(g, new THREE.BoxGeometry(3.2, 0.1, 1.12), dark, 0, 0.15, 0);
  mesh(g, new THREE.BoxGeometry(4.6, 0.12, 1.06), acc, 0, -0.2, 0);
  mesh(g, new THREE.BoxGeometry(0.5, 0.12, 1.0), dark, 2.55, 0.33, 0);

  const wingGeo = new THREE.BoxGeometry(1.5, 0.1, 3.4);
  const engGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.0, 10);
  const stabGeo = new THREE.BoxGeometry(0.9, 0.07, 1.5);
  for (const s of [-1, 1]) {
    const wing = mesh(g, wingGeo, white, 0.1, -0.15, s * 2.0);
    wing.rotation.y = -s * 0.4;
    const eng = mesh(g, engGeo, dark, 0.8, -0.5, s * 1.6);
    eng.rotation.z = Math.PI / 2;
    mesh(g, new THREE.SphereGeometry(0.1, 6, 4), basic(s > 0 ? 0x22ff66 : 0xff3355), -0.5, -0.1, s * 3.5);
    const stab = mesh(g, stabGeo, white, -4.0, 0.3, s * 0.9);
    stab.rotation.y = -s * 0.35;
  }
  const fin = mesh(g, new THREE.BoxGeometry(1.3, 1.4, 0.1), acc, -3.7, 0.95, 0);
  fin.rotation.z = 0.45;

  g.scale.setScalar(scale);
  return g;
}

function addGear(plane: THREE.Group): void {
  const dark = std(0x111827);
  const strut = new THREE.CylinderGeometry(0.05, 0.05, 0.75, 5);
  const wheel = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10);
  for (const [x, z] of [[1.9, 0], [-0.3, 0.85], [-0.3, -0.85]] as const) {
    mesh(plane, strut, dark, x, -0.62, z);
    const w = mesh(plane, wheel, dark, x, -1.0, z);
    w.rotation.x = Math.PI / 2;
  }
}

function buildAirport(low: boolean): Scenery {
  const group = new THREE.Group();
  const R = rng(33);
  const GROUND = -4;
  const rwZ = [-14, -26];
  const RW_LEN = 120;

  mesh(group, new THREE.CircleGeometry(95, low ? 32 : 56).rotateX(-Math.PI / 2), std(0x4d7a50, { roughness: 1 }), 0, GROUND, 0);

  // Runways
  const asphalt = std(0x2b2f3a, { roughness: 0.95 });
  const paint = basic(0xf1f5f9);
  for (const z of rwZ) {
    mesh(group, new THREE.BoxGeometry(RW_LEN, 0.04, 6.4), asphalt, 0, GROUND + 0.02, z);
    for (const e of [-3, 3]) mesh(group, new THREE.BoxGeometry(RW_LEN, 0.05, 0.16), paint, 0, GROUND + 0.05, z + e);
  }
  const dashes = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 0.05, 0.24), paint, 22 * rwZ.length);
  const d = new THREE.Object3D();
  let di = 0;
  for (const z of rwZ) {
    for (let i = 0; i < 22; i++) {
      d.position.set(-52 + i * 5, GROUND + 0.06, z);
      d.updateMatrix();
      dashes.setMatrixAt(di++, d.matrix);
    }
  }
  group.add(dashes);

  // Runway kinare ki batiyan
  const lightN = 26 * 2 * rwZ.length;
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 6, 4), basic(0xffd27a), lightN);
  let li = 0;
  for (const z of rwZ) {
    for (const e of [-3.5, 3.5]) {
      for (let i = 0; i < 26; i++) {
        d.position.set(-58 + i * 4.6, GROUND + 0.14, z + e);
        d.updateMatrix();
        lights.setMatrixAt(li++, d.matrix);
      }
    }
  }
  group.add(lights);

  // Taxiway + apron
  const taxi = std(0x3a404c, { roughness: 0.95 });
  mesh(group, new THREE.BoxGeometry(4, 0.04, 54), taxi, -38, GROUND + 0.02, 0);
  mesh(group, new THREE.BoxGeometry(70, 0.04, 20), taxi, 0, GROUND + 0.02, 27);

  // Terminal
  const winTex = canvasTex(512, 64, (g) => {
    g.fillStyle = '#16213a';
    g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 32; i++) {
      g.fillStyle = R() > 0.2 ? '#ffd98a' : '#5a7aa8';
      g.fillRect(i * 16 + 2, 10, 12, 44);
    }
  });
  const term = new THREE.Group();
  term.position.set(0, GROUND, 40);
  group.add(term);
  mesh(term, new THREE.BoxGeometry(36, 4, 8), std(0xc9d3e0), 0, 2, 0);
  mesh(term, new THREE.BoxGeometry(37, 0.4, 9), std(0x64748b), 0, 4.2, 0);
  const win = mesh(
    term,
    new THREE.PlaneGeometry(34, 2),
    new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, emissive: 0xffffff, emissiveIntensity: 0.7 }),
    0, 2.4, -4.03
  );
  win.rotation.y = Math.PI;
  for (const x of [-11, 0, 11]) mesh(term, new THREE.BoxGeometry(1.6, 1.4, 7), std(0x94a3b8), x, 2.4, -7.5);

  // Control tower
  const tower = new THREE.Group();
  tower.position.set(-26, GROUND, 32);
  group.add(tower);
  mesh(tower, new THREE.CylinderGeometry(0.8, 1.1, 11, 12), std(0xd1d5db), 0, 5.5, 0);
  mesh(
    tower,
    new THREE.CylinderGeometry(2.2, 1.6, 2.2, 12),
    std(0x7dd3fc, { transparent: true, opacity: 0.85, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.2 }),
    0, 12, 0
  );
  mesh(tower, new THREE.ConeGeometry(2.5, 1.0, 12), std(0x334155), 0, 13.6, 0);
  mesh(tower, new THREE.CylinderGeometry(0.05, 0.05, 2, 5), std(0x94a3b8), 0, 15, 0);
  const beacon = mesh(tower, new THREE.SphereGeometry(0.28, 8, 6), basic(0xff3030), 0, 16.1, 0);

  // Khade huye jahaz (apron par)
  for (const [x, c1, c2] of [[-12, 0xf8fafc, 0xef4444], [12, 0xf8fafc, 0x2563eb]] as const) {
    const p = makePlane(c1, c2, 1.5);
    p.rotation.y = Math.PI / 2;
    p.position.set(x, GROUND + 1.95, 29);
    addGear(p);
    group.add(p);
  }

  // Chalte huye jahaz
  const takeoff = makePlane(0xf8fafc, 0x16a34a, 1.5);
  addGear(takeoff);
  group.add(takeoff);
  const landing = makePlane(0xf1f5f9, 0xf59e0b, 1.5);
  addGear(landing);
  landing.rotation.y = Math.PI;
  group.add(landing);
  const flyer1 = makePlane(0xffffff, 0x7c3aed, 1.3);
  const flyer2 = makePlane(0xe2e8f0, 0x0ea5e9, 1.1);
  group.add(flyer1, flyer2);
  const lowY = GROUND + 1.95;
  const smooth = (e0: number, e1: number, x: number): number => THREE.MathUtils.smoothstep(x, e0, e1);

  // Suraj + badal
  const sun = mesh(group, new THREE.CircleGeometry(6, 32), basic(0xfff2c2, { fog: false }), 46, 9, -68);
  sun.lookAt(0, 9, 0);
  const sunGlow = mesh(
    group,
    new THREE.CircleGeometry(12, 32),
    basic(0xffb347, { transparent: true, opacity: 0.32, depthWrite: false, fog: false }),
    46, 9, -68.5
  );
  sunGlow.lookAt(0, 9, 0);

  const cloudMat = std(0xffffff, { emissive: 0x7a84a0, emissiveIntensity: 0.5, roughness: 1, fog: false, transparent: true, opacity: 0.92 });
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const clouds = Array.from({ length: low ? 5 : 9 }, () => {
    const c = new THREE.Group();
    const n = 4 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) {
      const m = mesh(c, cloudGeo, cloudMat, (i - n / 2) * 2.2, R() * 0.8, R() * 1.5);
      m.scale.set(2 + R() * 1.6, 1.1 + R() * 0.5, 1.8 + R());
    }
    const a = R() * Math.PI * 2;
    const rad = 38 + R() * 32;
    c.position.set(Math.cos(a) * rad, 16 + R() * 16, Math.sin(a) * rad);
    c.userData.speed = 0.6 + R() * 0.8;
    group.add(c);
    return c;
  });

  return {
    group,
    update(t, dt) {
      // Takeoff: runway par daud kar upar uthna
      {
        const P = 18;
        const u = (t % P) / P;
        takeoff.visible = u > 0.02 && u < 0.97;
        takeoff.position.x = -52 + 118 * (0.3 * u + 0.7 * u * u);
        takeoff.position.z = rwZ[0];
        const k = Math.max(0, (u - 0.5) / 0.5);
        takeoff.position.y = lowY + Math.pow(k, 1.6) * 20;
        takeoff.rotation.z = u < 0.42 ? 0 : u < 0.5 ? ((u - 0.42) / 0.08) * 0.15 : 0.15 + Math.min(0.15, (u - 0.5) * 1.2);
      }
      // Landing: utarna aur ruk jana
      {
        const P = 18;
        const u = ((t + 9) % P) / P;
        landing.visible = u > 0.02 && u < 0.97;
        landing.position.x = 62 - 118 * (u * (2 - u));
        landing.position.z = rwZ[1];
        const k = Math.max(0, 1 - u / 0.3);
        landing.position.y = lowY + Math.pow(k, 1.5) * 18;
        landing.rotation.z = u >= 0.3 ? 0 : k > 0.15 ? -0.1 : 0.08;
      }
      // Aasman mein chakkar lagane wale jahaz
      const a1 = t * 0.06;
      flyer1.position.set(Math.cos(a1) * 46, 19 + Math.sin(a1 * 3), Math.sin(a1) * 46);
      flyer1.rotation.y = headingFromVelocity(-Math.sin(a1), Math.cos(a1));
      flyer1.rotation.x = 0.22;
      const a2 = 2 - t * 0.04;
      flyer2.position.set(Math.cos(a2) * 62, 30, Math.sin(a2) * 62);
      flyer2.rotation.y = headingFromVelocity(Math.sin(a2), -Math.cos(a2));
      flyer2.rotation.x = -0.18;

      beacon.material.color.setHex(Math.sin(t * 3.2) > 0.3 ? 0xff3030 : 0x401010);
      sunGlow.scale.setScalar(1 + Math.sin(t * 0.6) * 0.04);
      for (const c of clouds) {
        c.position.x = wrapSize(c.position.x + c.userData.speed * dt, 80);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// =====================================================================
// 4) GOLDEN SAND
// =====================================================================
const duneH = (x: number, z: number): number => {
  const r = Math.hypot(x, z);
  const k = THREE.MathUtils.smoothstep(r, 8, 34);
  return (
    k * (Math.sin(x * 0.085 + 1.3) * Math.cos(z * 0.07) * 3.0 + Math.sin(x * 0.16 + z * 0.12) * 1.0 + Math.sin(z * 0.045 - 0.6) * 2.2 + 2.0) -
    5.2
  );
};

function makeCamel(): { g: THREE.Group; legs: THREE.Group[] } {
  const g = new THREE.Group();
  g.rotation.order = 'YZX';
  const fur = std(0xc89a5b, { flatShading: true });
  const dark = std(0x7a5a33, { flatShading: true });
  mesh(g, new THREE.BoxGeometry(2.0, 0.85, 0.8), fur, 0, 1.5, 0);
  const hump = new THREE.SphereGeometry(0.38, 8, 6);
  const h1 = mesh(g, hump, fur, 0.25, 2.05, 0);
  h1.scale.y = 1.15;
  const h2 = mesh(g, hump, fur, -0.55, 2.0, 0);
  h2.scale.y = 1.1;
  const neck = mesh(g, new THREE.CylinderGeometry(0.15, 0.22, 1.2, 7), fur, 1.15, 2.1, 0);
  neck.rotation.z = -0.55;
  const head = mesh(g, new THREE.BoxGeometry(0.6, 0.3, 0.28), dark, 1.72, 2.65, 0);
  head.rotation.z = -0.15;
  const tail = mesh(g, new THREE.CylinderGeometry(0.04, 0.04, 0.7, 5), dark, -1.05, 1.5, 0);
  tail.rotation.z = 0.3;
  const legGeo = new THREE.BoxGeometry(0.16, 1.1, 0.16);
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[0.75, 0.28], [0.75, -0.28], [-0.75, 0.28], [-0.75, -0.28]] as const) {
    const p = new THREE.Group();
    p.position.set(x, 1.1, z);
    mesh(p, legGeo, fur, 0, -0.55, 0);
    g.add(p);
    legs.push(p);
  }
  return { g, legs };
}

function buildDesert(low: boolean): Scenery {
  const group = new THREE.Group();
  const R = rng(55);

  // Reet ke tile (dunes)
  const seg = low ? 40 : 66;
  const dGeo = new THREE.PlaneGeometry(170, 170, seg, seg);
  dGeo.rotateX(-Math.PI / 2);
  const dp = dGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(dp.count * 3);
  const cLo = new THREE.Color(0xc9923f);
  const cHi = new THREE.Color(0xf3d58f);
  const tmp = new THREE.Color();
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i);
    const z = dp.getZ(i);
    const h = duneH(x, z) + Math.sin(x * 0.9 + z * 0.55) * 0.05;
    dp.setY(i, h);
    tmp.copy(cLo).lerp(cHi, THREE.MathUtils.clamp((h + 5.4) / 9, 0, 1));
    colors.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  dGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  dGeo.computeVertexNormals();
  mesh(group, dGeo, std(0xffffff, { vertexColors: true, roughness: 1, flatShading: true }));

  // Suraj
  const sun = mesh(group, new THREE.CircleGeometry(7.5, 36), basic(0xffe9a8, { fog: false }), -36, 14, -64);
  sun.lookAt(0, 14, 0);
  const glow = mesh(
    group,
    new THREE.CircleGeometry(15, 36),
    basic(0xffc866, { transparent: true, opacity: 0.3, depthWrite: false, fog: false }),
    -36, 14, -64.5
  );
  glow.lookAt(0, 14, 0);

  // Ahram
  const pyMat = std(0xd8a64a, { flatShading: true, roughness: 1 });
  for (const [x, z, r, h] of [[24, -30, 11, 10], [40, -24, 7.5, 6.6], [-8, -44, 8, 7.5]] as const) {
    const py = mesh(group, new THREE.ConeGeometry(r, h, 4, 1), pyMat, x, duneH(x, z) + h / 2 - 0.8, z);
    py.rotation.y = Math.PI / 4;
  }

  // Cactus (ek hi merged geometry, instances)
  const trunk = new THREE.CylinderGeometry(0.3, 0.34, 3.4, 8);
  trunk.translate(0, 1.7, 0);
  const parts: THREE.BufferGeometry[] = [trunk];
  for (const s of [-1, 1]) {
    const h = new THREE.CylinderGeometry(0.2, 0.2, 0.9, 7);
    h.rotateZ(Math.PI / 2);
    h.translate(s * 0.55, 1.5 + (s > 0 ? 0 : 0.4), 0);
    const v = new THREE.CylinderGeometry(0.2, 0.2, 1.2, 7);
    v.translate(s * 1.0, 2.1 + (s > 0 ? 0 : 0.4), 0);
    parts.push(h, v);
  }
  const cactusGeo = mergeGeometries(parts) ?? trunk;
  const cactusN = low ? 6 : 12;
  const cacti = new THREE.InstancedMesh(cactusGeo, std(0x3f8f4a, { flatShading: true }), cactusN);
  const d = new THREE.Object3D();
  for (let i = 0; i < cactusN; i++) {
    const a = R() * Math.PI * 2;
    const rad = 17 + R() * 22;
    const x = Math.cos(a) * rad;
    const z = Math.sin(a) * rad;
    d.position.set(x, duneH(x, z) - 0.1, z);
    d.rotation.set(0, R() * 6, 0);
    d.scale.setScalar(0.8 + R() * 0.9);
    d.updateMatrix();
    cacti.setMatrixAt(i, d.matrix);
  }
  group.add(cacti);

  // Khajoor ke darakht (hawa mein hilte hain)
  const palmTrunk = new THREE.CylinderGeometry(0.18, 0.3, 5, 7);
  const trunkMat = std(0x7a5a33, { flatShading: true });
  const frondGeo = new THREE.BoxGeometry(3.0, 0.06, 0.7);
  const frondMat = std(0x2f9e4f, { flatShading: true });
  const palms = [[-21, 22], [-25, 27], [-17, 28]].slice(0, low ? 2 : 3).map(([x, z], i) => {
    const p = new THREE.Group();
    p.position.set(x, duneH(x, z) - 0.2, z);
    p.rotation.z = 0.1 - i * 0.07;
    group.add(p);
    mesh(p, palmTrunk, trunkMat, 0, 2.5, 0);
    const top = new THREE.Group();
    top.position.y = 5;
    p.add(top);
    for (let k = 0; k < 7; k++) {
      const yaw = new THREE.Group();
      yaw.rotation.y = (k / 7) * Math.PI * 2;
      const droop = new THREE.Group();
      droop.rotation.z = -0.38;
      yaw.add(droop);
      mesh(droop, frondGeo, frondMat, 1.5, 0, 0);
      top.add(yaw);
    }
    return { top, ph: i * 1.7 };
  });

  // Oonton ka qafila
  const camels = Array.from({ length: low ? 2 : 3 }, (_, i) => {
    const c = makeCamel();
    c.g.scale.setScalar(1.7);
    group.add(c.g);
    return { ...c, a0: i * 0.13 };
  });

  // Reet ki aandhi (udti hui reet)
  const sandN = low ? 60 : 140;
  const spos = new Float32Array(sandN * 3);
  const sspd = new Float32Array(sandN);
  for (let i = 0; i < sandN; i++) {
    spos[i * 3] = (R() - 0.5) * 90;
    spos[i * 3 + 1] = -3 + R() * 11;
    spos[i * 3 + 2] = (R() - 0.5) * 90;
    sspd[i] = 2 + R() * 3;
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  group.add(
    new THREE.Points(
      sandGeo,
      new THREE.PointsMaterial({ color: 0xf4d58d, size: 0.2, transparent: true, opacity: 0.5, depthWrite: false })
    )
  );

  // Aasman mein ghoomte parinde
  const birdBody = std(0x2a2118);
  const wingGeo = new THREE.BoxGeometry(0.5, 0.04, 1.7);
  const birds = [{ r: 22, y: 17, sp: 0.2, ph: 0 }, { r: 30, y: 21, sp: -0.15, ph: 3 }].slice(0, low ? 1 : 2).map((c) => {
    const g = new THREE.Group();
    g.rotation.order = 'YZX';
    mesh(g, new THREE.BoxGeometry(0.8, 0.2, 0.3), birdBody);
    const wl = new THREE.Group();
    const wr = new THREE.Group();
    mesh(wl, wingGeo, birdBody, 0, 0, 0.85);
    mesh(wr, wingGeo, birdBody, 0, 0, -0.85);
    g.add(wl, wr);
    g.scale.setScalar(1.4);
    group.add(g);
    return { g, wl, wr, ...c };
  });

  return {
    group,
    update(t, dt) {
      glow.scale.setScalar(1 + Math.sin(t * 0.7) * 0.05);

      for (const c of camels) {
        const a = t * 0.045 + c.a0;
        const x = Math.cos(a) * 19;
        const z = Math.sin(a) * 19;
        c.g.position.set(x, duneH(x, z) + 0.05 + Math.abs(Math.sin(t * 3.2 + c.a0)) * 0.05, z);
        c.g.rotation.y = headingFromVelocity(-Math.sin(a), Math.cos(a));
        const ph = t * 3.2 + c.a0 * 10;
        c.legs.forEach((leg, i) => {
          leg.rotation.z = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45;
        });
      }

      for (const p of palms) {
        p.top.rotation.z = Math.sin(t * 1.1 + p.ph) * 0.06;
        p.top.rotation.x = Math.cos(t * 0.9 + p.ph) * 0.05;
      }

      const sp = sandGeo.attributes.position as THREE.BufferAttribute;
      const arr = sp.array as Float32Array;
      for (let i = 0; i < sandN; i++) {
        arr[i * 3] += sspd[i] * dt;
        arr[i * 3 + 1] += Math.sin(t * 1.5 + i) * 0.25 * dt;
        if (arr[i * 3] > 45) arr[i * 3] = -45;
      }
      sp.needsUpdate = true;

      for (const b of birds) {
        const a = b.ph + t * b.sp;
        const dir = b.sp > 0 ? 1 : -1;
        b.g.position.set(Math.cos(a) * b.r, b.y + Math.sin(t * 0.6 + b.ph) * 0.8, Math.sin(a) * b.r);
        b.g.rotation.y = headingFromVelocity(-Math.sin(a) * dir, Math.cos(a) * dir);
        b.g.rotation.x = 0.28 * dir;
        const flap = Math.sin(t * 2.4 + b.ph) * 0.35;
        b.wl.rotation.x = flap;
        b.wr.rotation.x = -flap;
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

export function buildScenery(id: string, lowEnd: boolean): Scenery | null {
  switch (id) {
    case 'space':
      return buildSpace(lowEnd);
    case 'ocean':
      return buildOcean(lowEnd);
    case 'airport':
      return buildAirport(lowEnd);
    case 'desert':
      return buildDesert(lowEnd);
    default:
      return null;
  }
}
