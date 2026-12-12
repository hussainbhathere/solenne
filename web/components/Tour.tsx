"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { LIGHTING, type Lighting, type Unit } from "@/lib/data";

type V = [number, number, number];
const EYE = 1.55;
const H = 3;

function B({ p, s, c, r = 0.8, glow }: { p: V; s: V; c: string; r?: number; glow?: number }) {
  return (
    <mesh position={p} castShadow receiveShadow>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={r} emissive={glow ? c : "#000"} emissiveIntensity={glow ?? 0} />
    </mesh>
  );
}

/** Lake, far shore and neighbouring towers, seen through the glazing (facade is at -z). */
function View({ light }: { light: Lighting }) {
  const L = LIGHTING[light];
  return (
    <group>
      <mesh><sphereGeometry args={[90, 32, 16]} /><meshBasicMaterial color={L.horizon} side={THREE.BackSide} /></mesh>
      <mesh><sphereGeometry args={[89, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} /><meshBasicMaterial color={L.sky} side={THREE.BackSide} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -18, 0]}><circleGeometry args={[89, 48]} /><meshStandardMaterial color={L.water} roughness={0.2} metalness={0.4} /></mesh>
      {Array.from({ length: 24 }, (_, i) => {
        const h = 6 + ((i * 17) % 13);
        return <B key={i} p={[-55 + i * 4.8, -18 + h / 2, -60 - ((i * 7) % 12)]} s={[3, h, 3]} c={light === "night" ? "#24344c" : "#718a8f"} />;
      })}
    </group>
  );
}

/** Room shell: oak floor, three walls, and full-height glazing on the facade. */
function Shell({ w, d, wall }: { w: number; d: number; wall: string }) {
  return (
    <group>
      <B p={[0, -0.1, 0]} s={[w, 0.2, d]} c="#a9805a" r={0.55} />
      {Array.from({ length: Math.floor(w / 0.35) }, (_, i) => <B key={i} p={[-w / 2 + 0.35 * (i + 1), 0.001, 0]} s={[0.012, 0.004, d]} c="#8a6645" />)}
      <B p={[0, H + 0.1, 0]} s={[w, 0.2, d]} c="#efeae0" />
      <B p={[-w / 2 - 0.1, H / 2, 0]} s={[0.2, H, d]} c={wall} />
      <B p={[w / 2 + 0.1, H / 2, 0]} s={[0.2, H, d]} c={wall} />
      <B p={[0, H / 2, d / 2 + 0.1]} s={[w, H, 0.2]} c={wall} />
      <B p={[0, H - 0.15, -d / 2]} s={[w, 0.3, 0.2]} c={wall} />
      {Array.from({ length: 5 }, (_, i) => <B key={i} p={[-w / 2 + (w / 4) * i, H / 2, -d / 2]} s={[0.07, H, 0.1]} c="#3b3f3e" />)}
      {[-1, 1].map((s) => <B key={s} p={[s * (w / 2 - 0.25), H / 2, -d / 2 + 0.25]} s={[0.45, H, 0.14]} c="#d6cbb6" />)}
    </group>
  );
}

function Plant({ p }: { p: V }) {
  return (
    <group position={p}>
      <B p={[0, 0.25, 0]} s={[0.4, 0.5, 0.4]} c="#8d5f45" />
      <mesh position={[0, 0.95, 0]} castShadow><icosahedronGeometry args={[0.48, 1]} /><meshStandardMaterial color="#3f6b47" flatShading /></mesh>
    </group>
  );
}

function Living({ w, d, glow }: { w: number; d: number; glow: number }) {
  return (
    <group>
      <Shell w={w} d={d} wall="#e6dfd2" />
      {/* sofa, rug and coffee table */}
      <B p={[-w / 2 + 0.55, 0.28, -0.4]} s={[0.95, 0.4, 2.6]} c="#3e6064" />
      <B p={[-w / 2 + 0.18, 0.7, -0.4]} s={[0.24, 0.55, 2.6]} c="#3e6064" />
      {[-1.6, 0.8].map((z) => <B key={z} p={[-w / 2 + 0.55, 0.55, z]} s={[0.95, 0.35, 0.24]} c="#355357" />)}
      <B p={[-w / 2 + 1.9, 0.02, -0.4]} s={[2.2, 0.02, 3]} c="#d3c5aa" />
      <B p={[-w / 2 + 1.85, 0.36, -0.4]} s={[0.7, 0.06, 1.2]} c="#2c2f2e" r={0.3} />
      <B p={[-w / 2 + 1.85, 0.17, -0.4]} s={[0.5, 0.34, 0.9]} c="#a8875a" />
      {/* media wall */}
      <B p={[w / 2 - 0.25, 0.3, -0.5]} s={[0.45, 0.4, 2.4]} c="#6c4f38" />
      <B p={[w / 2 - 0.04, 1.45, -0.5]} s={[0.05, 0.95, 1.7]} c="#111514" r={0.15} />
      {/* kitchen along the back wall */}
      <B p={[0.3, 0.45, d / 2 - 0.35]} s={[w - 1.6, 0.9, 0.65]} c="#56665a" />
      <B p={[0.3, 0.93, d / 2 - 0.35]} s={[w - 1.5, 0.06, 0.72]} c="#e9e4da" r={0.25} />
      <B p={[0.3, 2.25, d / 2 - 0.2]} s={[w - 1.6, 0.75, 0.36]} c="#d9d0bf" />
      <B p={[0.4, 0.45, d / 2 - 1.55]} s={[2.2, 0.9, 0.75]} c="#e9e4da" r={0.25} />
      {[-0.3, 0.4, 1.1].map((x) => <B key={x} p={[x, 0.35, d / 2 - 2.25]} s={[0.36, 0.7, 0.36]} c="#a8875a" />)}
      {[0, 0.8].map((x) => <B key={x} p={[x, 2.35, d / 2 - 1.55]} s={[0.22, 0.2, 0.22]} c="#ffd59a" glow={0.4 + glow} />)}
      <Plant p={[w / 2 - 0.5, 0, -d / 2 + 0.55]} />
    </group>
  );
}

function Bedroom({ w, d, glow }: { w: number; d: number; glow: number }) {
  return (
    <group>
      <Shell w={w} d={d} wall="#dfd8cc" />
      <B p={[-w / 2 + 1.25, 0.2, 0.3]} s={[2.1, 0.3, 1.8]} c="#6c4f38" />
      <B p={[-w / 2 + 1.25, 0.46, 0.3]} s={[2, 0.25, 1.7]} c="#f1ede4" />
      <B p={[-w / 2 + 1.65, 0.6, 0.3]} s={[1.2, 0.05, 1.72]} c="#7d9391" />
      {[-0.1, 0.7].map((z) => <B key={z} p={[-w / 2 + 0.5, 0.66, z]} s={[0.4, 0.14, 0.6]} c="#fff" />)}
      <B p={[-w / 2 + 0.08, 0.95, 0.3]} s={[0.12, 1.2, 2.2]} c="#3e6064" />
      {[-0.95, 1.55].map((z) => (
        <group key={z}>
          <B p={[-w / 2 + 0.35, 0.28, z]} s={[0.45, 0.5, 0.45]} c="#6c4f38" />
          <B p={[-w / 2 + 0.35, 0.72, z]} s={[0.22, 0.26, 0.22]} c="#ffd59a" glow={0.3 + glow} />
        </group>
      ))}
      <B p={[w / 2 - 0.35, 1.2, d / 2 - 1.3]} s={[0.65, 2.4, 2.2]} c="#8b6a4c" />
      <B p={[w / 2 - 0.68, 1.2, d / 2 - 1.3]} s={[0.02, 2.3, 0.03]} c="#3b3f3e" />
      <B p={[0.2, 0.02, 0.3]} s={[2.6, 0.02, 2.6]} c="#cbbb9d" />
      <Plant p={[w / 2 - 0.55, 0, -d / 2 + 0.55]} />
    </group>
  );
}

function Balcony({ w }: { w: number }) {
  return (
    <group>
      <B p={[0, -0.1, -0.2]} s={[w, 0.2, 2.6]} c="#9a7453" />
      <B p={[0, H / 2, 1.2]} s={[w, H, 0.2]} c="#d8d2c4" />
      <B p={[0, H / 2, 1.08]} s={[w - 1.2, 2.5, 0.05]} c="#2f5560" r={0.1} />
      <B p={[0, 1.05, -1.5]} s={[w, 0.06, 0.1]} c="#a8875a" r={0.3} />
      {Array.from({ length: Math.floor(w / 0.25) + 1 }, (_, i) => <B key={i} p={[-w / 2 + i * 0.25, 0.52, -1.5]} s={[0.025, 1.04, 0.025]} c="#3b3f3e" />)}
      <B p={[1.3, 0.32, -0.5]} s={[0.7, 0.1, 0.7]} c="#d6cbb6" />
      <B p={[1.3, 0.62, -0.18]} s={[0.7, 0.6, 0.08]} c="#d6cbb6" />
      <B p={[0.45, 0.45, -0.55]} s={[0.5, 0.05, 0.5]} c="#2c2f2e" />
      <Plant p={[-w / 2 + 0.4, 0, -1]} />
      <Plant p={[w / 2 - 0.4, 0, 0.6]} />
    </group>
  );
}

/** Put the camera at eye height and face the windows each time the room changes. */
function Eye({ room }: { room: string }) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  useEffect(() => {
    // Balcony opens facing the view; rooms open on a diagonal so furniture is visible straight away.
    camera.position.set(room === "Balcony" ? 0 : 0.038, EYE, room === "Balcony" ? 0.05 : 0.033);
    controls.current?.target.set(0, EYE, 0);
    controls.current?.update();
  }, [room, camera]);
  // Negative rotate speed: dragging pulls the view, like a photo panorama.
  return <OrbitControls ref={controls} target={[0, EYE, 0]} enableZoom={false} enablePan={false} rotateSpeed={-0.4} enableDamping />;
}

const ROOMS = ["Living and kitchen", "Bedroom", "Balcony"] as const;

export default function Tour({ unit, light, onClose }: { unit: Unit; light: Lighting; onClose: () => void }) {
  const [room, setRoom] = useState<(typeof ROOMS)[number]>(ROOMS[0]);
  const living = unit.type.rooms.find((r) => r.kind === "living")!;
  const bed = unit.type.rooms.find((r) => r.kind === "bed")!;
  const L = LIGHTING[light];

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={`360 degree tour of apartment ${unit.number}`}>
      <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 75, near: 0.01, far: 200, position: [0, EYE, 0.05] }}>
        <View light={light} />
        <hemisphereLight args={["#fff6e8", "#6b5a48", light === "night" ? 0.45 : 1.1]} />
        <directionalLight position={[2, 6, -9]} color={L.sun} intensity={L.sunI * 0.7} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} />
        <pointLight position={[0, 2.6, 0.4]} distance={9} color="#ffd9a8" intensity={light === "day" ? 4 : 12} />
        {room === "Living and kitchen" && <Living w={living.w} d={living.d + 1.5} glow={L.glow} />}
        {room === "Bedroom" && <Bedroom w={bed.w} d={bed.d} glow={L.glow} />}
        {room === "Balcony" && <Balcony w={unit.type.balconies[unit.type.balconies.length - 1].w} />}
        <Eye room={room} />
      </Canvas>
      <div className="tour-top">
        <p>{unit.number}. Drag to look around.</p>
        <button className="btn ghost" onClick={onClose}>Close tour</button>
      </div>
      <div className="tabs" role="tablist" aria-label="Rooms">
        {ROOMS.map((r) => <button key={r} role="tab" aria-selected={room === r} onClick={() => setRoom(r)}>{r}</button>)}
      </div>
    </div>
  );
}
