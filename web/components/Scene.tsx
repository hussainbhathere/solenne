"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { CameraControls, Html } from "@react-three/drei";
import * as THREE from "three";
import { BALCONY_DEPTH, LIGHTING, PLATE, STATUS_COLOR, TOWERS, toPlate, unitsFor, type Lighting, type Tower } from "@/lib/data";

export type Stage = "hero" | "floors" | "floor" | "plan";
export type SceneProps = {
  stage: Stage; towerId: string; level: number | null; unitId: string | null; light: Lighting; paused: boolean;
  onPickLevel: (towerId: string, level: number) => void;
  onPickUnit: (id: string) => void;
  onHoverUnit: (id: string | null) => void;
  onViewPlan: () => void;
};

const SCALE = 0.35; // metres to scene units
const FLOOR_H = 1.15;
const levelY = (level: number) => 0.8 + (level - 1) * FLOOR_H;

/* Shared geometry and materials keep draw setup cheap. */
const box = new THREE.BoxGeometry(1, 1, 1);
const stone = new THREE.MeshStandardMaterial({ color: "#ded8ca", roughness: 0.85 });
const brass = new THREE.MeshStandardMaterial({ color: "#a8875a", roughness: 0.35, metalness: 0.7 });
const glass = new THREE.MeshStandardMaterial({ color: "#5d8b96", roughness: 0.2, metalness: 0.25 });
const glassHover = new THREE.MeshStandardMaterial({ color: "#8fb8bd", roughness: 0.2, metalness: 0.4 });
const glassPicked = new THREE.MeshStandardMaterial({ color: "#ffd48a", emissive: "#f0a93c", emissiveIntensity: 1.1 });
const windowGlow = new THREE.MeshStandardMaterial({ color: "#3a4a50", emissive: "#ffc778", emissiveIntensity: 0 });

function Box({ p, s, m, cast = true }: { p: [number, number, number]; s: [number, number, number]; m: THREE.Material; cast?: boolean }) {
  return <mesh geometry={box} material={m} position={p} scale={s} castShadow={cast} receiveShadow />;
}

const W = PLATE.width * SCALE;
const D = PLATE.depth * SCALE;

function Floor({ level, selected, label, onPick, onViewPlan }: { level: number; selected: boolean; label: boolean; onPick: () => void; onViewPlan: () => void }) {
  const [hover, setHover] = useState(false);
  const body = selected ? glassPicked : hover ? glassHover : glass;
  // A stable scatter of lit windows per floor.
  const windows = useMemo(
    () => Array.from({ length: 12 }, (_, i) => i).filter((i) => (i * 7 + level * 5) % 11 < 5),
    [level],
  );
  useEffect(() => () => void (document.body.style.cursor = ""), []);
  return (
    <group position={[0, levelY(level), 0]}>
      <group
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onPick(); }}
      >
        <Box p={[0, 0.08, 0]} s={[W - 0.6, FLOOR_H - 0.22, D - 0.6]} m={body} />
        <Box p={[0, -FLOOR_H / 2 + 0.08, 0]} s={[W + 0.5, 0.16, D + 0.5]} m={selected ? brass : stone} />
      </group>
      {!selected && windows.map((i) => {
        const side = i < 6 ? 1 : -1;
        return <Box key={i} cast={false} p={[-W / 2 + 1 + (i % 6) * ((W - 2) / 5), 0.08, side * ((D - 0.6) / 2 + 0.01)]} s={[0.7, 0.62, 0.02]} m={windowGlow} />;
      })}
      {label && (
        <Html position={[W / 2 + 0.6, 0, D / 2]} zIndexRange={[20, 0]}>
          <div className="floor-tag">
            <strong>Level {level}</strong>
            <button onClick={onViewPlan}>View floor plan</button>
          </div>
        </Html>
      )}
    </group>
  );
}

function TowerModel({ tower, props }: { tower: Tower; props: SceneProps }) {
  const { stage, towerId, level, onPickLevel, onViewPlan } = props;
  const inside = stage === "floor" || stage === "plan";
  const active = towerId === tower.id;
  const lifted = useRef<THREE.Group>(null);
  const split = inside && active && level ? level : tower.levels;

  // Floors above the chosen one lift away, opening the building.
  useFrame((_, dt) => {
    const g = lifted.current;
    if (!g) return;
    g.position.y = THREE.MathUtils.damp(g.position.y, inside && active ? 40 : 0, 3, dt);
    g.visible = g.position.y < 30;
  });

  if (inside && !active) return null;

  const floor = (n: number) => (
    <Floor key={n} level={n} selected={active && level === n && !inside} label={active && level === n && stage === "floors"}
      onPick={() => onPickLevel(tower.id, n)} onViewPlan={onViewPlan} />
  );
  const all = Array.from({ length: tower.levels }, (_, i) => i + 1);
  const top = levelY(tower.levels) + FLOOR_H / 2;

  return (
    <group position={tower.position}>
      <Box p={[0, 0.12, 0]} s={[W + 2.4, 0.24, D + 2.4]} m={stone} />
      {all.filter((n) => (inside && active ? n < split : true)).map(floor)}
      {inside && active && level && <FloorPlate props={props} y={levelY(level) - FLOOR_H / 2 + 0.2} />}
      <group ref={lifted}>
        {all.filter((n) => inside && active && n > split).map(floor)}
        <Box p={[0, top + 0.2, 0]} s={[W + 0.7, 0.35, D + 0.7]} m={stone} />
        <Box p={[0, top + 0.9, 0]} s={[W * 0.55, 1.1, D * 0.55]} m={glass} />
        <Box p={[0, top + 1.55, 0]} s={[W * 0.62, 0.18, D * 0.62]} m={brass} />
      </group>
      {!inside && [-1, -0.34, 0.34, 1].flatMap((fx) => [-1, 1].map((fz) => (
        <Box key={`${fx}${fz}`} p={[(fx * (W - 0.3)) / 2, top / 2, (fz * (D - 0.3)) / 2]} s={[0.14, top, 0.14]} m={brass} />
      )))}
    </group>
  );
}

const floorTint = { living: "#cdb391", bed: "#c9bda9", wet: "#9fb7bb", kitchen: "#b9aa92", service: "#aaa79e" };
const wallMat = new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.9 });

/** The cut-open floor: rooms, walls and balconies built from the same data as the 2D plan. */
function FloorPlate({ props, y }: { props: SceneProps; y: number }) {
  const { towerId, level, unitId, onPickUnit, onHoverUnit, stage } = props;
  const [hover, setHover] = useState<string | null>(null);
  const units = unitsFor(towerId, level!);
  const hoverOn = (id: string | null) => { setHover(id); onHoverUnit(id); document.body.style.cursor = id ? "pointer" : ""; };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  return (
    <group position={[0, y, 0]} scale={SCALE}>
      <Box p={[0, -0.25, 0]} s={[PLATE.width + 0.6, 0.4, PLATE.depth + 0.6]} m={stone} />
      <Box p={[0, 1.2, 0]} s={[5, 2.4, PLATE.corridor - 0.4]} m={brass} />
      {units.map((u) => {
        const lit = hover === u.id || unitId === u.id;
        const c = toPlate(u, { x: 0, y: 0, w: u.type.width, d: u.type.depth });
        return (
          <group key={u.id}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); hoverOn(u.id); }}
            onPointerOut={() => hoverOn(null)}
            onClick={(e) => { e.stopPropagation(); if (e.delta < 6) onPickUnit(u.id); }}>
            {u.type.rooms.map((r) => {
              const q = toPlate(u, r);
              return (
                <group key={r.name} position={[q.x, 0, q.z]}>
                  <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                    <planeGeometry args={[q.w, q.d]} />
                    <meshStandardMaterial color={lit ? STATUS_COLOR[u.status] : floorTint[r.kind]} />
                  </mesh>
                  {[-1, 1].map((s) => <Box key={`x${s}`} p={[(s * q.w) / 2, 0.55, 0]} s={[0.14, 1.1, q.d]} m={wallMat} />)}
                  {[-1, 1].map((s) => <Box key={`z${s}`} p={[0, 0.55, (s * q.d) / 2]} s={[q.w, 1.1, 0.14]} m={wallMat} />)}
                  {r.kind === "bed" && <Box p={[0, 0.3, 0]} s={[1.8, 0.5, 2.1]} m={wallMat} />}
                  {r.kind === "living" && <Box p={[-q.w / 4, 0.35, 0]} s={[0.9, 0.6, 2.4]} m={brass} />}
                  {r.kind === "kitchen" && <Box p={[0, 0.45, 0]} s={[q.w - 0.8, 0.9, 0.7]} m={stone} />}
                </group>
              );
            })}
            {u.type.balconies.map((b, i) => {
              const q = toPlate(u, { x: b.x, y: -BALCONY_DEPTH, w: b.w, d: BALCONY_DEPTH });
              return <Box key={i} p={[q.x, -0.05, q.z]} s={[q.w, 0.14, q.d]} m={brass} />;
            })}
            {stage === "floor" && (
              <Html position={[c.x, 1.6, c.z]} center zIndexRange={[10, 0]}>
                <button className="unit-pin" onClick={() => onPickUnit(u.id)} onMouseEnter={() => hoverOn(u.id)} onMouseLeave={() => hoverOn(null)}>
                  <i style={{ background: STATUS_COLOR[u.status] }} />{u.number}
                </button>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

function CameraRig({ stage, towerId, level }: { stage: Stage; towerId: string; level: number | null }) {
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const tower = TOWERS.find((t) => t.id === towerId)!;
    const [tx, , tz] = tower.position;
    // Pull back on tall (phone) screens so the whole subject stays in frame.
    const fit = Math.max(1, 1.1 / (size.width / size.height));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if ((stage === "floor" || stage === "plan") && level) {
      const y = levelY(level);
      c.setLookAt(tx, y + 15 * fit, tz + 7.5 * fit, tx, y, tz, !reduce);
    } else if (stage === "floors") {
      c.setLookAt(tx + 24 * fit, 17, tz + 32 * fit, tx, 10, tz, !reduce);
    } else {
      c.setLookAt(30 * fit, 20 * fit, 44 * fit, 0, 9, 0, !reduce);
    }
  }, [stage, towerId, level, size]);

  return <CameraControls ref={controls} makeDefault minDistance={8} maxDistance={140} maxPolarAngle={Math.PI * 0.49} />;
}

const SKY_FRAGMENT = `
uniform vec3 top;
uniform vec3 bottom;
varying float h;
void main() {
  gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.55, h)), 1.0);
  #include <colorspace_fragment>
}`;

function Sky({ light }: { light: Lighting }) {
  const L = LIGHTING[light];
  const uniforms = useMemo(() => ({ top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } }), []);
  const target = useMemo(() => ({ top: new THREE.Color(), bottom: new THREE.Color() }), []);
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const fog = useRef<THREE.Fog>(null);

  useFrame((_, dt) => {
    const k = 1 - Math.exp(-3 * dt);
    uniforms.top.value.lerp(target.top.set(L.sky), k);
    uniforms.bottom.value.lerp(target.bottom.set(L.horizon), k);
    fog.current?.color.copy(uniforms.bottom.value);
    if (sun.current) {
      sun.current.color.lerp(target.top.set(L.sun), k);
      sun.current.intensity = THREE.MathUtils.lerp(sun.current.intensity, L.sunI, k);
      sun.current.position.lerp(new THREE.Vector3(...L.sunPos), k);
    }
    if (hemi.current) hemi.current.intensity = THREE.MathUtils.lerp(hemi.current.intensity, L.hemi, k);
    windowGlow.emissiveIntensity = THREE.MathUtils.lerp(windowGlow.emissiveIntensity, L.glow, k);
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={[L.horizon, 90, 230]} />
      <mesh>
        <sphereGeometry args={[250, 32, 16]} />
        <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false} uniforms={uniforms}
          vertexShader="varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"
          fragmentShader={SKY_FRAGMENT} />
      </mesh>
      <hemisphereLight ref={hemi} args={["#dfeaf0", "#4a4a3a", L.hemi]} />
      <directionalLight ref={sun} position={L.sunPos} intensity={L.sunI} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}>
        <orthographicCamera attach="shadow-camera" args={[-35, 35, 35, -35, 1, 150]} />
      </directionalLight>
    </>
  );
}

function Landscape({ light }: { light: Lighting }) {
  const L = LIGHTING[light];
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 130; i++) {
      // Golden-angle scatter: even, natural-looking and identical on every load.
      const a = i * 2.39996, r = 17 + ((i * 13) % 23);
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8;
      if (z < 17 && !(Math.abs(x) < 4 && z > 0)) out.push([x, z, 0.7 + ((i * 7) % 5) / 8]);
    }
    return out;
  }, []);

  useEffect(() => {
    const o = new THREE.Object3D();
    trees.forEach(([x, z, s], i) => {
      o.scale.setScalar(s);
      o.position.set(x, 0.5 * s, z); o.updateMatrix(); trunks.current!.setMatrixAt(i, o.matrix);
      o.position.set(x, 1.6 * s, z); o.updateMatrix(); crowns.current!.setMatrixAt(i, o.matrix);
    });
    trunks.current!.instanceMatrix.needsUpdate = true;
    crowns.current!.instanceMatrix.needsUpdate = true;
  }, [trees]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <circleGeometry args={[55, 64]} />
        <meshStandardMaterial color={L.ground} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
        <circleGeometry args={[240, 64]} />
        <meshStandardMaterial color={L.water} roughness={0.45} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 12]} scale={[1.8, 1, 1]}>
        <circleGeometry args={[3.6, 40]} />
        <meshStandardMaterial color="#5fb8c4" roughness={0.1} metalness={0.3} />
      </mesh>
      <Box p={[0, 0, 24]} s={[2.4, 0.08, 18]} m={stone} cast={false} />
      <Box p={[0, 0, 4]} s={[20, 0.08, 1.6]} m={stone} cast={false} />
      <instancedMesh ref={trunks} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 1, 6]} />
        <meshStandardMaterial color="#5b4a37" />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, trees.length]} castShadow>
        <icosahedronGeometry args={[0.95, 1]} />
        <meshStandardMaterial color="#41674a" roughness={1} flatShading />
      </instancedMesh>
    </group>
  );
}

export default function Scene(props: SceneProps) {
  return (
    <Canvas shadows dpr={[1, 1.75]} frameloop={props.paused ? "never" : "always"} camera={{ fov: 38, position: [55, 35, 80], near: 0.5, far: 600 }}>
      <Sky light={props.light} />
      <Landscape light={props.light} />
      {TOWERS.map((t) => <TowerModel key={t.id} tower={t} props={props} />)}
      <CameraRig stage={props.stage} towerId={props.towerId} level={props.level} />
    </Canvas>
  );
}
