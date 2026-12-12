// One-off: simplify datameet/maps (MIT) states GeoJSON -> compact src/data/india-states.json
// Usage: node scripts/build-india-geo.mjs <states.geojson>
import fs from "node:fs";
const src = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const TOL = 0.045; // degrees
function sqSegDist(p, a, b) {
  let x = a[0], y = a[1], dx = b[0] - x, dy = b[1] - y;
  if (dx || dy) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b[0]; y = b[1]; } else if (t > 0) { x += dx * t; y += dy * t; }
  }
  dx = p[0] - x; dy = p[1] - y; return dx * dx + dy * dy;
}
function dp(pts, tol) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [f, l] = st.pop(); let max = tol * tol, idx = -1;
    for (let i = f + 1; i < l; i++) { const d = sqSegDist(pts[i], pts[f], pts[l]); if (d > max) { max = d; idx = i; } }
    if (idx > -1) { keep[idx] = 1; st.push([f, idx], [idx, l]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + (p[0] * q[1] - q[0] * p[1]); }, 0) / 2);
const round = (r) => r.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]);
const nameMap = { "Arunanchal Pradesh": "Arunachal Pradesh", "Dadara & Nagar Havelli": "Dadra & Nagar Haveli", "Daman & Diu": "Daman & Diu", "Andaman & Nicobar Island": "Andaman & Nicobar Islands", "NCT of Delhi": "Delhi" };
const features = src.features.map((f) => {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const out = [];
  for (const poly of polys) {
    if (area(poly[0]) < 0.02) continue;
    const ring = round(dp(poly[0], TOL));
    if (ring.length >= 4) out.push([ring]);
  }
  const n = f.properties.ST_NM;
  return { type: "Feature", properties: { name: nameMap[n] || n }, geometry: { type: "MultiPolygon", coordinates: out } };
}).filter((f) => f.geometry.coordinates.length);
fs.writeFileSync("src/data/india-states.json", JSON.stringify({ type: "FeatureCollection", features }));
console.log(features.length, fs.statSync("src/data/india-states.json").size);
