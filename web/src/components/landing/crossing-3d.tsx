"use client";
/* eslint-disable react-hooks/immutability -- R3F mutates three.js objects inside useFrame/useEffect by design */
// Hero "The Crossing": Lockbox mascot (Robinhood Chain) -> curved CCIP rail -> six destination vault towers.
// Loop: a TSLA coin drops into the Lockbox, a message capsule glides along the rail, a bvTSLA ticket rises at the vault.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { PAL, chipTex, logoTex, receiptTex } from "./tex";

// muted per-chain accents (palette-friendly, not brand neon)
const TINT: Record<string, string> = {
  base: "#7f9cc4", ethereum: "#a3a6c8", arbitrum: "#7fb0c0", avalanche: "#c98a7e", monad: "#a594c4", hyperevm: "#8fbfa8",
};
const tintOf = (k: string, i: number) => TINT[k] ?? ["#9fb3a6", "#c2a98a", "#94a8c0"][i % 3];

export type CrossingProps = {
  chains: { key: string; label: string }[];
  focus: number | null; // camera target (clicked chip / vault)
  route: number; // active rail
  active: boolean; // in view: run the frameloop
  onPick: (i: number) => void;
  onLoop: () => void; // a full crossing finished
};

const PERIOD = 6.4;
const LOCK = new THREE.Vector3(-3.4, 0, 0.6);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function towers(n: number) {
  // staggered front/back rows so every vault and label reads from the default camera
  return Array.from({ length: n }, (_, i) => {
    const h = 0.9 + ((i * 2) % 3) * 0.32;
    return { pos: new THREE.Vector3(1.3 + i * 1.4, 0, i % 2 === 0 ? 1.0 : -1.2), h };
  });
}

function railCurve(t: { pos: THREE.Vector3; h: number }) {
  const a = new THREE.Vector3(LOCK.x + 0.85, 2.5, LOCK.z);
  const e = new THREE.Vector3(t.pos.x, t.h + 0.32, t.pos.z);
  const lift = 1.5 + (e.x - a.x) * 0.08;
  return new THREE.CubicBezierCurve3(a, a.clone().lerp(e, 0.3).setY(a.y + lift), a.clone().lerp(e, 0.72).setY(e.y + lift), e);
}

/** Camera-facing label drawn on top of all geometry (no depth test), so towers never clip it. */
function Label({ text, position, height = 0.4, color, accent }: { text: string; position: [number, number, number]; height?: number; color?: string; accent?: string }) {
  const { tex, aspect } = useMemo(() => chipTex(text, color, accent), [text, color, accent]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <sprite position={position} scale={[height * aspect, height, 1]} renderOrder={20}>
      <spriteMaterial map={tex} transparent depthWrite={false} depthTest={false} />
    </sprite>
  );
}

function Lockbox({ blinkAt }: { blinkAt: React.RefObject<number> }) {
  const eyes = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const dial = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const sinceGulp = t - (blinkAt.current ?? -9);
    const idle = (t % 3.4) > 3.25;
    const closed = idle || (sinceGulp > 0 && sinceGulp < 0.16);
    if (eyes.current) eyes.current.scale.y = THREE.MathUtils.lerp(eyes.current.scale.y, closed ? 0.08 : 1, 0.45);
    if (body.current) body.current.scale.y = 1 - Math.max(0, 0.035 * Math.sin(Math.min(1, sinceGulp / 0.3) * Math.PI));
    if (dial.current) dial.current.rotation.z = sinceGulp > 0 && sinceGulp < 1.2 ? sinceGulp * 5 : dial.current.rotation.z;
  });
  return (
    <group position={LOCK.toArray()} scale={1.25}>
      <group ref={body}>
        <mesh position={[0, 1.05, 0]}>
          <boxGeometry args={[1.9, 1.75, 1.6]} />
          <meshStandardMaterial color={PAL.body} roughness={0.88} metalness={0.05} />
        </mesh>
        {/* door */}
        <mesh position={[0, 1.02, 0.81]}>
          <boxGeometry args={[1.55, 1.42, 0.04]} />
          <meshStandardMaterial color={PAL.body2} roughness={0.82} />
        </mesh>
        {/* coin slot */}
        <mesh position={[0, 1.93, 0.05]}>
          <boxGeometry args={[0.7, 0.03, 0.12]} />
          <meshStandardMaterial color={PAL.bg} roughness={1} />
        </mesh>
        {/* eyes: the Blink mascot */}
        <group ref={eyes} position={[0, 1.38, 0.84]}>
          {[-0.3, 0.3].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh scale={[1, 1.3, 0.45]}>
                <sphereGeometry args={[0.17, 24, 16]} />
                <meshStandardMaterial color={PAL.hi} roughness={0.6} />
              </mesh>
              <mesh position={[0.02, -0.03, 0.07]} scale={[1, 1.2, 0.5]}>
                <sphereGeometry args={[0.075, 16, 12]} />
                <meshStandardMaterial color={PAL.bg} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
        {/* dial + handle, the only copper on the safe */}
        <mesh ref={dial} position={[0, 0.78, 0.86]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.08, 32]} />
          <meshStandardMaterial color={PAL.copper} roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0.55, 0.78, 0.88]}>
          <boxGeometry args={[0.08, 0.42, 0.08]} />
          <meshStandardMaterial color={PAL.cream} roughness={0.7} />
        </mesh>
      </group>
      {[-0.75, 0.75].flatMap((x) => [-0.6, 0.6].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.09, z]}>
          <boxGeometry args={[0.18, 0.18, 0.18]} />
          <meshStandardMaterial color={PAL.raised} roughness={1} />
        </mesh>
      )))}
      <Label text="Robinhood Chain" position={[0, -0.3, 1.2]} height={0.34} color={PAL.hi} accent={PAL.copper} />
    </group>
  );
}

function Tower({ i, t, label, tint, hot, onPick }: { i: number; t: { pos: THREE.Vector3; h: number }; label: string; tint: string; hot: boolean; onPick: (i: number) => void }) {
  const cap = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    if (cap.current) cap.current.emissiveIntensity = THREE.MathUtils.lerp(cap.current.emissiveIntensity, hot ? 0.55 : 0, 0.08);
  });
  return (
    <group
      position={t.pos.toArray()}
      onClick={(e) => { e.stopPropagation(); onPick(i); }}
      onPointerOver={() => { document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = ""; }}
    >
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.62, 0.66, 0.08, 40]} />
        <meshStandardMaterial color={PAL.raised} roughness={1} />
      </mesh>
      <mesh position={[0, t.h / 2 + 0.08, 0]}>
        <cylinderGeometry args={[0.4, 0.44, t.h, 6]} />
        <meshStandardMaterial color={PAL.body} roughness={0.88} flatShading />
      </mesh>
      {/* chain accent band */}
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.445, 0.445, 0.1, 6]} />
        <meshStandardMaterial color={tint} roughness={0.7} flatShading />
      </mesh>
      {/* vault door ring */}
      <mesh position={[0, t.h * 0.5 + 0.08, 0.39]}>
        <torusGeometry args={[0.14, 0.025, 8, 24]} />
        <meshStandardMaterial color={tint} roughness={0.6} />
      </mesh>
      <mesh position={[0, t.h + 0.12, 0]}>
        <cylinderGeometry args={[0.5, 0.46, 0.08, 6]} />
        <meshStandardMaterial ref={cap} color={PAL.body2} emissive={PAL.copper} emissiveIntensity={0} roughness={0.8} flatShading />
      </mesh>
      {/* thin copper top ring */}
      <mesh position={[0, t.h + 0.165, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.47, 0.018, 6, 48]} />
        <meshStandardMaterial color={PAL.copper} roughness={0.45} metalness={0.45} />
      </mesh>
      <Label text={label} position={[0, t.h + (i % 2 ? 1.25 : 0.62), 0]} height={0.38} color={hot ? PAL.copper : PAL.hi} accent={tint} />
    </group>
  );
}

function Rails({ curves, route }: { curves: THREE.Curve<THREE.Vector3>[]; route: number }) {
  const geos = useMemo(() => curves.map((c) => new THREE.TubeGeometry(c, 140, 0.03, 8, false)), [curves]);
  useEffect(() => () => geos.forEach((g) => g.dispose()), [geos]);
  return (
    <>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={i === route ? PAL.sage : PAL.line2} roughness={0.8} transparent opacity={i === route ? 1 : 0.55} />
        </mesh>
      ))}
    </>
  );
}

const TRAIL = 16;

function Traveller({ curves, tw, route, start, onGulp, onLoop }: {
  curves: THREE.Curve<THREE.Vector3>[]; tw: { pos: THREE.Vector3; h: number }[]; route: number; start: React.RefObject<number>;
  onGulp: (t: number) => void; onLoop: () => void;
}) {
  const coin = useRef<THREE.Group>(null);
  const capsule = useRef<THREE.Group>(null);
  const trail = useRef<THREE.InstancedMesh>(null);
  const ticket = useRef<THREE.Group>(null);
  const ticketMat = useRef<THREE.MeshStandardMaterial>(null);
  const logo = useMemo(() => logoTex("TSLA"), []);
  const receipt = useMemo(() => receiptTex("TSLA", false), []);
  const gulped = useRef(false);
  const looped = useRef(false);
  const m = useMemo(() => new THREE.Object3D(), []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const { camera } = useThree();

  useFrame(({ clock }) => {
    const el = clock.elapsedTime - (start.current ?? 0);
    const t = (el % PERIOD) / PERIOD;
    const curve = curves[route];
    const dest = tw[route];
    // 1. coin drops into the slot
    const a = clamp(t / 0.17);
    if (coin.current) {
      coin.current.visible = t < 0.19;
      coin.current.position.set(LOCK.x, THREE.MathUtils.lerp(4.4, 2.35, a * a), LOCK.z + 0.06);
      coin.current.rotation.y = el * 4;
    }
    if (t >= 0.17 && !gulped.current) { gulped.current = true; onGulp(clock.elapsedTime); }
    if (t < 0.1) { gulped.current = false; looped.current = false; }
    // 2. capsule glides the rail with a copper trail
    const u = ease(clamp((t - 0.2) / 0.5));
    const moving = t > 0.19 && t < 0.72;
    if (capsule.current) {
      capsule.current.visible = moving;
      const p = curve.getPointAt(u);
      capsule.current.position.copy(p);
      capsule.current.quaternion.setFromUnitVectors(up, curve.getTangentAt(Math.min(0.999, u)));
    }
    if (trail.current) {
      trail.current.visible = moving;
      for (let k = 0; k < TRAIL; k++) {
        const uu = Math.max(0, u - (k + 1) * 0.012);
        m.position.copy(curve.getPointAt(uu));
        const s = (1 - k / TRAIL) * 0.07 * (u > 0.01 ? 1 : 0);
        m.scale.setScalar(s);
        m.updateMatrix();
        trail.current.setMatrixAt(k, m.matrix);
      }
      trail.current.instanceMatrix.needsUpdate = true;
    }
    // 3. bvTSLA ticket rises at the destination vault
    const v = clamp((t - 0.7) / 0.28);
    if (ticket.current) {
      ticket.current.visible = t > 0.7;
      ticket.current.position.set(dest.pos.x, dest.h + 0.35 + ease(v) * 1.15, dest.pos.z);
      ticket.current.lookAt(camera.position);
    }
    if (ticketMat.current) ticketMat.current.opacity = v < 0.85 ? Math.min(1, v * 4) : (1 - v) / 0.15;
    if (t > 0.985 && !looped.current) { looped.current = true; onLoop(); }
  });

  return (
    <>
      <group ref={coin}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.34, 0.34, 0.07, 40]} />
          <meshStandardMaterial attach="material-0" color="#c98a63" roughness={0.55} metalness={0.3} />
          <meshStandardMaterial attach="material-1" map={logo} roughness={0.7} />
          <meshStandardMaterial attach="material-2" map={logo} roughness={0.7} />
        </mesh>
      </group>
      <group ref={capsule}>
        <mesh>
          <capsuleGeometry args={[0.11, 0.3, 6, 16]} />
          <meshStandardMaterial color={PAL.hi} roughness={0.6} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.116, 0.116, 0.08, 20]} />
          <meshStandardMaterial color={PAL.copper} emissive={PAL.copper} emissiveIntensity={0.35} roughness={0.5} />
        </mesh>
      </group>
      <instancedMesh ref={trail} args={[undefined, undefined, TRAIL]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={PAL.copper} emissive={PAL.hot} emissiveIntensity={0.45} roughness={0.6} />
      </instancedMesh>
      <group ref={ticket}>
        <mesh>
          <planeGeometry args={[1.0, 0.5]} />
          <meshStandardMaterial ref={ticketMat} map={receipt} transparent side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      </group>
    </>
  );
}

function Rig({ tw, focus }: { tw: { pos: THREE.Vector3; h: number }[]; focus: number | null }) {
  const reduced = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const look = useRef(new THREE.Vector3(0, 1, 0));
  const pos = useMemo(() => new THREE.Vector3(), []);
  const tgt = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, pointer, size }, dt) => {
    // shift the frame right on wide screens so the headline column stays clear
    const cam = camera as THREE.PerspectiveCamera;
    const off = size.width >= 1024 ? -6.2 : 0;
    if (Math.abs(cam.filmOffset - off) > 0.01) { cam.filmOffset = THREE.MathUtils.lerp(cam.filmOffset, off, 0.2); cam.updateProjectionMatrix(); }
    if (focus === null) {
      const wide = size.width >= 1024, cx = wide ? 1.0 : 2.2;
      pos.set(cx, 5.6, wide ? 22.5 : 17);
      tgt.set(cx, 1.9, 0);
    } else {
      const t = tw[focus];
      pos.set(t.pos.x + 0.4, t.h + 3.4, t.pos.z + 10.5);
      tgt.set(t.pos.x - 0.6, t.h + 0.6, t.pos.z);
    }
    if (!reduced) { pos.x += pointer.x * 0.22; pos.y += pointer.y * 0.12; }
    const k = 1 - Math.exp(-dt * 2.4);
    camera.position.lerp(pos, k);
    look.current.lerp(tgt, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** Switch the render loop on/off with visibility (demand keeps one frame on screen while offscreen). */
function Loop({ active }: { active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { setFrameloop(active ? "always" : "demand"); invalidate(); }, [active, setFrameloop, invalidate]);
  return null;
}

function Scene({ chains, focus, route, onPick, onLoop }: Omit<CrossingProps, "active">) {
  const tw = useMemo(() => towers(chains.length), [chains.length]);
  const curves = useMemo(() => tw.map(railCurve), [tw]);
  const blinkAt = useRef(-9);
  const start = useRef(0);
  const { clock } = useThree();
  // restart the crossing when the route changes by hand
  useEffect(() => { start.current = clock.elapsedTime; }, [focus, clock]);
  return (
    <>
      <color attach="background" args={[PAL.bg]} />
      <fog attach="fog" args={[PAL.bg, 20, 36]} />
      {/* soft fill */}
      <hemisphereLight args={["#f3efe4", "#1c2b23", 1.15]} />
      <ambientLight intensity={0.25} color={PAL.hi} />
      {/* key light, front-left high */}
      <directionalLight position={[-3, 10, 9]} intensity={2.4} color="#fff4e8" />
      {/* copper rim from behind-right */}
      <directionalLight position={[7, 5, -8]} intensity={1.6} color={PAL.copper} />
      <pointLight position={[4, 3.5, 4]} intensity={3.5} distance={14} decay={1.6} color="#e9e4d8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color={PAL.floor} roughness={1} />
      </mesh>
      <Lockbox blinkAt={blinkAt} />
      <Rails curves={curves} route={route} />
      {tw.map((t, i) => <Tower key={chains[i].key} i={i} t={t} label={chains[i].label} tint={tintOf(chains[i].key, i)} hot={i === route} onPick={onPick} />)}
      <Traveller curves={curves} tw={tw} route={route} start={start} onGulp={(t) => { blinkAt.current = t; }} onLoop={onLoop} />
      <Label text="CCIP rail" position={[-0.6, 4.75, 0]} height={0.3} color={PAL.sage} />
      <Rig tw={tw} focus={focus} />
    </>
  );
}

export default function Crossing3D(p: CrossingProps) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 1.75]}
      frameloop="demand"
      camera={{ position: [1.3, 5.6, 20.5], fov: 34, near: 0.1, far: 60 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onPointerMissed={() => { document.body.style.cursor = ""; }}
    >
      <Loop active={p.active} />
      <Scene chains={p.chains} focus={p.focus} route={p.route} onPick={p.onPick} onLoop={p.onLoop} />
    </Canvas>
  );
}
