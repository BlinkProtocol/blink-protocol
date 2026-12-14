"use client";
/* eslint-disable react-hooks/immutability -- R3F mutates three.js objects inside useFrame/useEffect by design */
// Stock coins: the live tickers as slowly spinning coins with their real logos. Hover flips a coin to its bvTICKER receipt face.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { PAL, logoTex, receiptTex } from "./tex";

export type CoinsProps = { tickers: string[]; flipped: number | null; active: boolean; onFlip: (i: number | null) => void };
const GAP = 1.25;

function Coin({ i, n, ticker, flipped, onFlip }: { i: number; n: number; ticker: string; flipped: boolean; onFlip: (i: number | null) => void }) {
  const g = useRef<THREE.Group>(null);
  const ang = useRef(i * 0.9);
  const front = useMemo(() => {
    const t = logoTex(ticker);
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2; // cylinder cap UVs are quarter-turned once the coin faces the camera
    return t;
  }, [ticker]);
  const back = useMemo(() => {
    const t = receiptTex(ticker);
    t.center.set(0.5, 0.5);
    t.rotation = Math.PI / 2;
    return t;
  }, [ticker]);
  useFrame((_, dt) => {
    if (flipped) {
      const tgt = Math.round((ang.current - Math.PI) / (Math.PI * 2)) * Math.PI * 2 + Math.PI;
      ang.current += (tgt - ang.current) * Math.min(1, dt * 4);
    } else {
      ang.current += dt * 0.35;
    }
    if (g.current) {
      g.current.rotation.y = ang.current;
      g.current.position.y = Math.sin(ang.current * 0.7 + i) * 0.02;
    }
  });
  return (
    <group position={[(i - (n - 1) / 2) * GAP, 0, 0]}>
      <group ref={g}>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          onPointerOver={(e) => { e.stopPropagation(); onFlip(i); }}
          onPointerOut={() => onFlip(null)}
          onClick={(e) => { e.stopPropagation(); onFlip(i); }}
        >
          <cylinderGeometry args={[0.46, 0.46, 0.1, 64]} />
          <meshStandardMaterial attach="material-0" color="#c98a63" roughness={0.5} metalness={0.35} />
          <meshStandardMaterial attach="material-1" map={front} roughness={0.75} />
          <meshStandardMaterial attach="material-2" map={back} roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function Fit({ n }: { n: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.OrthographicCamera;
    cam.zoom = size.width / (n * GAP);
    cam.updateProjectionMatrix();
  }, [camera, size.width, n]);
  return null;
}

function Loop({ active }: { active: boolean }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { setFrameloop(active ? "always" : "demand"); invalidate(); }, [active, setFrameloop, invalidate]);
  return null;
}

export default function Coins3D({ tickers, flipped, active, onFlip }: CoinsProps) {
  return (
    <Canvas aria-hidden orthographic dpr={[1, 1.75]} frameloop="demand" camera={{ position: [0, 0.6, 8], zoom: 100 }}>
      <Loop active={active} />
      <Fit n={tickers.length} />
      <ambientLight intensity={0.55} color={PAL.hi} />
      <directionalLight position={[2, 4, 6]} intensity={1.7} color="#fff3e6" />
      <directionalLight position={[-4, -1, 2]} intensity={0.35} color={PAL.copper} />
      {tickers.map((t, i) => <Coin key={t} i={i} n={tickers.length} ticker={t} flipped={flipped === i} onFlip={onFlip} />)}
    </Canvas>
  );
}
