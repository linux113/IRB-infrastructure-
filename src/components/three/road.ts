import * as THREE from "three";

export type P3 = [number, number, number];
export interface Sampled { pts: THREE.Vector3[]; tan: THREE.Vector3[]; nrm: THREE.Vector3[]; cum: number[]; total: number }

/** Resample a centre-line (Catmull-Rom) and optionally offset it laterally (carriageways / lanes). */
export function sampleCurve(ctrl: P3[], offset = 0, step = 1.6): Sampled {
  const curve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const n = Math.max(8, Math.ceil(curve.getLength() / step));
  const base = curve.getSpacedPoints(n);
  const tan: THREE.Vector3[] = [], nrm: THREE.Vector3[] = [], pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = base[Math.max(0, i - 1)], b = base[Math.min(n, i + 1)];
    const t = b.clone().sub(a).normalize();
    const nn = new THREE.Vector3(-t.z, 0, t.x).normalize();
    tan.push(t); nrm.push(nn);
    pts.push(base[i].clone().addScaledVector(nn, offset));
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, tan, nrm, cum, total: cum[cum.length - 1] };
}

export function ribbon(s: Sampled, halfW: number, lift = 0.02, uvScale = 12, centerOffset = 0): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  s.pts.forEach((p, i) => {
    const n = s.nrm[i];
    const c = p.clone().addScaledVector(n, centerOffset);
    const l = c.clone().addScaledVector(n, halfW), r = c.clone().addScaledVector(n, -halfW);
    pos.push(l.x, l.y + lift, l.z, r.x, r.y + lift, r.z);
    uv.push(0, s.cum[i] / uvScale, 1, s.cum[i] / uvScale);
    if (i > 0) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Vertical fascia under both edges of an elevated deck. */
export function deckWalls(s: Sampled, halfW: number, h = 0.9): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  [1, -1].forEach((side, si) => {
    s.pts.forEach((p, i) => {
      const e = p.clone().addScaledVector(s.nrm[i], halfW * side);
      pos.push(e.x, e.y, e.z, e.x, e.y - h, e.z);
      if (i > 0) { const k = si * s.pts.length * 2 + (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function roadTexture(): THREE.CanvasTexture {
  const w = 256, h = 512, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#2b3547"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${120 + Math.random() * 60},${130 + Math.random() * 60},${150 + Math.random() * 60},${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.fillStyle = "#e9edf5"; g.fillRect(w * 0.025, 0, 5, h); g.fillRect(w * 0.975 - 5, 0, 5, h);          // edge lines
  g.fillStyle = "rgba(235,238,245,0.92)";
  for (const x of [w / 3, (2 * w) / 3]) for (let y = 0; y < h; y += 256) g.fillRect(x - 2.5, y, 5, 110);   // dashed lane lines
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function groundTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#1f5a43"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) { const v = Math.random(); g.fillStyle = `rgba(${20 + v * 40},${55 + v * 60},${35 + v * 30},0.35)`; g.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 8, 3 + Math.random() * 8); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40, 40); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Trail geometry: thin strip running from the vehicle (z=0) backwards (z=-1) with an alpha fade. */
export function trailGeometry(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(0.55, 1, 1, 6);
  g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.5);
  const p = g.attributes.position; const col: number[] = [];
  for (let i = 0; i < p.count; i++) { const f = Math.min(1, Math.max(0, -p.getZ(i))); const a = Math.pow(1 - f, 1.8); col.push(1, 1, 1, a); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4));
  return g;
}

export const rand = (() => { let s = 1337; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
