/* eslint-disable react-hooks/immutability -- react-three-fiber render loops mutate GPU-side objects imperatively by design */
"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { P3, deckWalls, groundTexture, ribbon, roadTexture, sampleCurve, trailGeometry } from "./road";

const MODE_COLOR: Record<string, string> = { BOT: "#ff8a24", TOT: "#19b9d5", HAM: "#8bd35a" };

function Model({ mode, interacting }: { mode: string; interacting: React.RefObject<{ down: boolean; dx: number }> }) {
  const group = useRef<THREE.Group>(null);
  const cars = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const ctrl: P3[] = [[-30, 0, 10], [-14, 0, 4], [0, 2.4, -2], [14, 3.2, 4], [30, 0, -6]];
  const data = useMemo(() => {
    const a = sampleCurve(ctrl, 3.3, 1), b = sampleCurve(ctrl, -3.3, 1);
    const pill: THREE.Vector3[] = []; for (let i = 0; i < a.pts.length; i += 7) if (a.pts[i].y > 0.8) pill.push(a.pts[i]);
    return { a, b, tex: roadTexture(), ground: groundTexture(), trail: trailGeometry(), pill };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const state = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ s: (i * 37) % 100 / 100, sp: 0.04 + (i % 4) * 0.012, side: i % 2 })), []);
  useEffect(() => {
    state.forEach((v, i) => { cars.current?.setColorAt(i, new THREE.Color(["#e9edf5", "#9aa7bd", "#c23a2e", "#ff8a24"][i % 4])); trails.current?.setColorAt(i, new THREE.Color(v.side ? "#ffe7b0" : "#ff3b22")); });
    if (cars.current?.instanceColor) cars.current.instanceColor.needsUpdate = true;
    if (trails.current?.instanceColor) trails.current.instanceColor.needsUpdate = true;
  }, [state]);
  useFrame((_, dt) => {
    const it = interacting.current!;
    if (group.current) group.current.rotation.y += it.down ? it.dx * 0.01 : dt * 0.15;
    it.dx = 0;
    state.forEach((v, i) => {
      v.s = (v.s + v.sp * Math.min(dt, 0.05) * (v.side ? -1 : 1) + 1) % 1;
      const road = v.side ? data.b : data.a; const dir = v.side ? -1 : 1;
      const f = v.s * (road.pts.length - 1), k = Math.floor(f), p = road.pts[k], t = road.tan[k];
      dummy.rotation.order = "YXZ"; dummy.rotation.set(-Math.asin(t.y * dir), Math.atan2(t.x * dir, t.z * dir), 0);
      dummy.position.set(p.x, p.y + 0.55, p.z); dummy.scale.set(0.7, 0.7, 0.7); dummy.updateMatrix(); cars.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.x - t.x * dir * 1.5, p.y + 0.25, p.z - t.z * dir * 1.5); dummy.scale.set(0.8, 1, 8); dummy.updateMatrix(); trails.current!.setMatrixAt(i, dummy.matrix);
    });
    if (cars.current) cars.current.instanceMatrix.needsUpdate = true;
    if (trails.current) trails.current.instanceMatrix.needsUpdate = true;
  });
  const c = MODE_COLOR[mode] || "#ff8a24";
  return (
    <group ref={group} position={[0, -2, 0]}>
      <mesh position-y={-0.8}><boxGeometry args={[74, 1.6, 40]} /><meshStandardMaterial map={data.ground} color="#a7c4b4" roughness={1} /></mesh>
      <mesh position-y={-1.7}><boxGeometry args={[74.4, 0.2, 40.4]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      {[data.a, data.b].map((s, i) => (
        <group key={i}>
          <mesh geometry={ribbon(s, 3, 0.05, 10)}><meshStandardMaterial map={data.tex} roughness={0.6} /></mesh>
          <mesh geometry={deckWalls(s, 3, 0.8)}><meshStandardMaterial color="#2b3750" side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
      {data.pill.map((p, i) => [-3.3, 3.3].map((o) => <mesh key={`${i}${o}`} position={[p.x, (p.y - 0.8) / 2 - 0.8, p.z + o * 0.0]}><cylinderGeometry args={[0.45, 0.6, p.y + 0.4, 8]} /><meshStandardMaterial color="#3a4660" /></mesh>)).flat().slice(0, 12)}
      <instancedMesh ref={cars} args={[undefined, undefined, state.length]} frustumCulled={false}><boxGeometry args={[1.9, 1.3, 4.2]} /><meshStandardMaterial metalness={0.5} roughness={0.4} /></instancedMesh>
      <instancedMesh ref={trails} args={[data.trail, undefined, state.length]} frustumCulled={false}><meshBasicMaterial vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} /></instancedMesh>
    </group>
  );
}

/** Interactive project model: drag to rotate. Lazy-mounted when scrolled into view. */
export default function ProjectModel({ mode }: { mode: string }) {
  const interacting = useRef({ down: false, dx: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!wrap.current) return;
    const io = new IntersectionObserver(([e]) => setShow(e.isIntersecting), { threshold: 0.1 });
    io.observe(wrap.current);
    return () => io.disconnect();
  }, []);
  const last = useRef(0);
  return (
    <div ref={wrap} className="relative h-[360px] w-full cursor-grab touch-pan-y overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#0b1d33] to-[#071426] active:cursor-grabbing"
      onPointerDown={(e) => { interacting.current.down = true; last.current = e.clientX; (e.target as Element).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => { if (interacting.current.down) { interacting.current.dx += e.clientX - last.current; last.current = e.clientX; } }}
      onPointerUp={() => { interacting.current.down = false; }} onPointerLeave={() => { interacting.current.down = false; }}
      role="img" aria-label={`Interactive 3D model of a ${mode} highway section. Drag to rotate.`}>
      {show && (
        <Canvas dpr={[1, 1.5]} camera={{ fov: 38, position: [0, 34, 62] }} onCreated={({ camera, scene }) => { camera.lookAt(0, 0, 0); scene.fog = new THREE.Fog("#0b1d33", 80, 180); }}>
          <hemisphereLight args={["#9ab8ee", "#143024", 1]} />
          <directionalLight position={[30, 40, 20]} intensity={2.2} color="#ffd2a0" />
          <Model mode={mode} interacting={interacting} />
        </Canvas>
      )}
      <span className="pointer-events-none absolute bottom-3 left-4 text-xs tracking-wide text-white/60">Drag to rotate · schematic model</span>
    </div>
  );
}
