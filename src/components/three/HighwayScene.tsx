/* eslint-disable react-hooks/immutability -- react-three-fiber render loops mutate GPU-side objects imperatively by design */
"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { P3, Sampled, deckWalls, groundTexture, rand, ribbon, roadTexture, sampleCurve, trailGeometry } from "./road";

/* ----- Road network: three dual carriageways (one at grade, a flyover and a sweeping elevated arc) + loop ramps ----- */
const ROADS: { ctrl: P3[]; half: number }[] = [
  { half: 6.5, ctrl: [[-140, 0, 36], [-80, 0, 20], [-30, 0, 6], [20, 0, -4], [70, 0, -16], [140, 0, -40]] },
  { half: 6.5, ctrl: [[-30, 0, -130], [-18, 0, -70], [-6, 3.5, -34], [2, 7.2, -4], [10, 7.2, 26], [22, 3.5, 60], [36, 0, 100], [52, 0, 150]] },
  { half: 6.5, ctrl: [[-150, 0, 100], [-90, 0, 82], [-40, 0, 62], [8, 4.2, 44], [52, 5.6, 22], [88, 4.4, -6], [118, 1.2, -46], [140, 0, -90]] },
];
const RAMPS: P3[][] = [
  [[-62, 0, 14], [-40, 0, 34], [-20, 2.2, 30], [-8, 5, 14], [-2, 7.2, 2]],
  [[4, 7.2, 4], [16, 5, -14], [30, 2, -30], [26, 0, -10], [14, 0, -3]],
  [[-4, 0, -2], [-22, 0, -22], [-26, 2.5, -46], [-12, 4.2, -42], [-6, 3.5, -34]],
  [[36, 0, 100], [44, 0, 70], [34, 2.5, 52], [22, 4.4, 46], [8, 4.2, 44]],
  [[60, 0, -16], [80, 0, -38], [100, 2, -34], [96, 4, -14], [88, 4.4, -6]],
];

interface Lane { s: Sampled; dir: 1 | -1; lanes: number[]; count: number }
interface World { roads: { s: Sampled; half: number; elevated: boolean }[]; lanes: Lane[]; pillars: { x: number; z: number; y: number }[]; lamps: THREE.Vector3[] }

function buildWorld(): World {
  const roads: World["roads"] = [], lanes: Lane[] = [], pillars: World["pillars"] = [], lamps: THREE.Vector3[] = [];
  const addCarriageway = (ctrl: P3[], off: number, half: number, dir: 1 | -1, laneOffsets: number[], density: number) => {
    const s = sampleCurve(ctrl, off);
    roads.push({ s, half, elevated: s.pts.some((p) => p.y > 1) });
    lanes.push({ s, dir, lanes: laneOffsets, count: Math.round(s.total / density) });
    for (let i = 0; i < s.pts.length; i += 9) {
      const p = s.pts[i];
      if (p.y > 1.2) pillars.push({ x: p.x, z: p.z, y: p.y });
    }
  };
  ROADS.forEach((r) => {
    addCarriageway(r.ctrl, 6.5, 5.3, 1, [-3.4, 0, 3.4], 11);
    addCarriageway(r.ctrl, -6.5, 5.3, -1, [-3.4, 0, 3.4], 11);
    const mid = sampleCurve(r.ctrl, 0);
    for (let i = 0; i < mid.pts.length; i += 7) lamps.push(mid.pts[i].clone());
  });
  RAMPS.forEach((c) => addCarriageway(c, 0, 3.4, 1, [0], 14));
  return { roads, lanes, pillars, lamps };
}

function Sky() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sun: { value: new THREE.Vector3(-0.72, 0.1, -0.68).normalize() } },
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
    fragmentShader: `varying vec3 vP; uniform vec3 sun;
      void main(){
        float h = clamp(vP.y, -0.1, 1.0);
        vec3 top = vec3(0.027,0.078,0.18), mid = vec3(0.09,0.21,0.40), low = vec3(0.98,0.52,0.18);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.28, h)); c = mix(c, top, smoothstep(0.22, 0.85, h));
        float s = max(dot(normalize(vP), sun), 0.0);
        c += vec3(1.0,0.56,0.2) * pow(s, 18.0) * 0.9 + vec3(1.0,0.8,0.5) * pow(s, 220.0) * 1.6;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }), []);
  return <mesh material={mat} renderOrder={-1}><sphereGeometry args={[900, 32, 16]} /></mesh>;
}

function Terrain() {
  const tex = useMemo(() => groundTexture(), []);
  const hills = useMemo(() => Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.2, r = 330 + rand() * 140;
    const x = Math.cos(a) * r, z = Math.sin(a) * r - 40;
    return { x, z, s: 40 + rand() * 80, h: 10 + rand() * 30, c: rand() };
  }), []);
  const city = useMemo(() => Array.from({ length: 90 }, () => ({ x: -300 + rand() * 600, z: -520 - rand() * 60, w: 6 + rand() * 12, h: 6 + rand() * 30 })), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.35}><planeGeometry args={[1400, 1400]} /><meshStandardMaterial map={tex} roughness={1} color="#c9e0d2" /></mesh>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, h.h * 0.25 - 1, h.z]} scale={[h.s, h.h, h.s]}>
          <coneGeometry args={[1, 1, 7, 1]} /><meshStandardMaterial color={h.c > 0.5 ? "#12324a" : "#10382f"} flatShading roughness={1} />
        </mesh>
      ))}
      {city.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]}><boxGeometry args={[b.w, b.h, b.w]} /><meshBasicMaterial color={i % 7 === 0 ? "#3a4d6b" : "#14253d"} /></mesh>
      ))}
    </group>
  );
}

function Roads({ world }: { world: World }) {
  const tex = useMemo(() => roadTexture(), []);
  const geos = useMemo(() => world.roads.map((r) => ({
    deck: ribbon(r.s, r.half, 0.05, 14), glowL: ribbon(r.s, 0.14, 0.09, 1, r.half + 0.25), glowR: ribbon(r.s, 0.14, 0.09, 1, -r.half - 0.25),
    walls: r.elevated ? deckWalls(r.s, r.half, 1.0) : null, elevated: r.elevated,
  })), [world]);
  const pillarRef = useRef<THREE.InstancedMesh>(null);
  const lampRef = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const m = new THREE.Object3D();
    world.pillars.forEach((p, i) => { m.position.set(p.x, (p.y - 1) / 2 - 0.3, p.z); m.scale.set(1, p.y - 0.4, 1); m.updateMatrix(); pillarRef.current?.setMatrixAt(i, m.matrix); });
    if (pillarRef.current) pillarRef.current.instanceMatrix.needsUpdate = true;
    world.lamps.forEach((p, i) => { m.position.set(p.x, p.y + 1.6, p.z); m.scale.set(1, 1, 1); m.updateMatrix(); lampRef.current?.setMatrixAt(i, m.matrix); });
    if (lampRef.current) lampRef.current.instanceMatrix.needsUpdate = true;
  }, [world]);
  return (
    <group>
      {geos.map((g, i) => (
        <group key={i}>
          <mesh geometry={g.deck}><meshStandardMaterial map={tex} roughness={0.55} metalness={0.15} /></mesh>
          <mesh geometry={g.glowL}><meshBasicMaterial color="#ff8a24" toneMapped={false} /></mesh>
          <mesh geometry={g.glowR}><meshBasicMaterial color="#19b9d5" toneMapped={false} /></mesh>
          {g.walls && <mesh geometry={g.walls}><meshStandardMaterial color="#27324a" side={THREE.DoubleSide} roughness={0.8} /></mesh>}
        </group>
      ))}
      <instancedMesh ref={pillarRef} args={[undefined, undefined, world.pillars.length]}><cylinderGeometry args={[0.9, 1.15, 1, 10]} /><meshStandardMaterial color="#3a4660" roughness={0.9} /></instancedMesh>
      <instancedMesh ref={lampRef} args={[undefined, undefined, world.lamps.length]}><sphereGeometry args={[0.38, 8, 6]} /><meshBasicMaterial color="#ffc98a" toneMapped={false} /></instancedMesh>
    </group>
  );
}

const CAR_COLORS = ["#e9edf5", "#9aa7bd", "#1c2c4a", "#c23a2e", "#d8d8d8", "#2a2f3a", "#ff8a24", "#4a6fa5"].map((c) => new THREE.Color(c));

function Traffic({ world, paused }: { world: World; paused: boolean }) {
  const vehicles = useMemo(() => {
    const v: { lane: Lane; s: number; speed: number; off: number; truck: boolean }[] = [];
    world.lanes.forEach((lane) => {
      for (let i = 0; i < lane.count; i++) {
        const off = lane.lanes[Math.floor(rand() * lane.lanes.length)];
        v.push({ lane, s: rand() * lane.s.total, speed: 9 + rand() * 9 + (off > 2 ? 5 : 0), off, truck: rand() < 0.14 });
      }
    });
    return v;
  }, [world]);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const trail = useMemo(() => trailGeometry(), []);
  useEffect(() => {
    vehicles.forEach((v, i) => {
      bodies.current?.setColorAt(i, v.truck ? new THREE.Color("#c9d2e3") : CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)]);
      trails.current?.setColorAt(i, new THREE.Color(v.lane.dir === 1 ? "#ff3b22" : "#ffe7b0"));
    });
    if (bodies.current?.instanceColor) bodies.current.instanceColor.needsUpdate = true;
    if (trails.current?.instanceColor) trails.current.instanceColor.needsUpdate = true;
  }, [vehicles]);

  useFrame((_, dtRaw) => {
    if (paused || !bodies.current || !trails.current) return;
    const dt = Math.min(dtRaw, 0.05);
    vehicles.forEach((v, i) => {
      const { s, dir } = v.lane;
      v.s = (v.s + v.speed * dt * dir + s.total) % s.total;
      const f = (v.s / s.total) * (s.pts.length - 1), a = Math.floor(f), b = Math.min(a + 1, s.pts.length - 1), k = f - a;
      const px = s.pts[a].x + (s.pts[b].x - s.pts[a].x) * k, py = s.pts[a].y + (s.pts[b].y - s.pts[a].y) * k, pz = s.pts[a].z + (s.pts[b].z - s.pts[a].z) * k;
      const nx = s.nrm[a].x, nz = s.nrm[a].z;
      const tx = s.tan[a].x * dir, ty = s.tan[a].y * dir, tz = s.tan[a].z * dir;
      const x = px + nx * v.off, z = pz + nz * v.off;
      dummy.rotation.order = "YXZ";
      dummy.rotation.set(-Math.asin(Math.max(-1, Math.min(1, ty))), Math.atan2(tx, tz), 0);
      dummy.position.set(x, py + (v.truck ? 1.7 : 0.75), z);
      dummy.scale.set(v.truck ? 1.25 : 0.9, v.truck ? 2 : 0.9, v.truck ? 2.2 : 0.95);
      dummy.updateMatrix(); bodies.current!.setMatrixAt(i, dummy.matrix);
      const len = v.truck ? 10 : 16 + v.speed;
      dummy.position.set(x - tx * (v.truck ? 5.2 : 2.1), py + 0.32, z - tz * (v.truck ? 5.2 : 2.1));
      dummy.scale.set(v.truck ? 1.6 : 1, 1, len);
      dummy.updateMatrix(); trails.current!.setMatrixAt(i, dummy.matrix);
    });
    bodies.current.instanceMatrix.needsUpdate = true; trails.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={bodies} args={[undefined, undefined, vehicles.length]} frustumCulled={false}>
        <boxGeometry args={[1.9, 1.3, 4.2]} /><meshStandardMaterial metalness={0.55} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={trails} args={[trail, undefined, vehicles.length]} frustumCulled={false}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

function CameraRig({ paused }: { paused: boolean }) {
  const { camera, pointer } = useThree();
  const t = useRef(0);
  useFrame((_, dt) => {
    if (!paused) t.current += Math.min(dt, 0.05);
    const k = t.current;
    camera.position.x += ((-92 + Math.sin(k * 0.09) * 14 + pointer.x * 6) - camera.position.x) * 0.04;
    camera.position.y += ((66 + Math.sin(k * 0.06) * 4 + pointer.y * 3) - camera.position.y) * 0.04;
    camera.position.z += ((128 + Math.cos(k * 0.07) * 6) - camera.position.z) * 0.04;
    camera.lookAt(-38, 0, -14);
  });
  return null;
}

export default function HighwayScene({ visible, paused, onReady }: { visible: boolean; paused: boolean; onReady: () => void }) {
  const world = useMemo(() => buildWorld(), []);
  return (
    <Canvas
      dpr={[1, 1.6]} frameloop={visible ? "always" : "never"} camera={{ fov: 36, near: 1, far: 2000, position: [-92, 66, 128] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ scene, gl }) => { scene.fog = new THREE.FogExp2("#3a4f7c", 0.0026); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.5; onReady(); }}
      aria-hidden="true"
    >
      <Sky />
      <hemisphereLight args={["#8fb2ee", "#1f4a34", 1.1]} />
      <directionalLight position={[-120, 50, -140]} intensity={3} color="#ffae5e" /><ambientLight intensity={0.5} color="#8fa8d8" />
      <Terrain />
      <Roads world={world} />
      <Traffic world={world} paused={paused} />
      <CameraRig paused={paused} />
    </Canvas>
  );
}
