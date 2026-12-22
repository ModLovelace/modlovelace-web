"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import {
  BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, MathUtils, PerspectiveCamera,
  Shape, SRGBColorSpace, TOUCH, Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { slots } from "../lib/slots";
import type { Piece } from "./tree-experience";

type Slot = (typeof slots)[number];

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const pineColors = ["#163b2b", "#24513e", "#2d6649", "#3a7954", "#547e4c"].map((color) => new Color(color));

function noise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function makePine(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const point = new Vector3();
  const joint = new Vector3();

  for (let branch = 0; branch < 240; branch += 1) {
    const layer = Math.floor(branch / 24);
    const height = 0.57 + layer * 0.425 + noise(branch) * 0.34;
    const angle = branch * goldenAngle + noise(branch + 281) * 0.13;
    const length = (1 - height / 5.15) * (1.46 + noise(branch + 64) * 0.69);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);

    for (let n = 0; n < 82; n += 1) {
      const seed = branch * 83 + n;
      const along = (0.12 + noise(seed + 485) * 0.93) * length;
      const rise = height + along * -0.11 + noise(seed + 63) * 0.10;
      const side = (noise(seed + 31) - 0.5) * length * 0.45 * Math.sin(Math.PI * along / (length * 1.15));
      joint.set(dx * along - dz * side, rise, dz * along + dx * side);
      point.set(joint.x + dx * 0.16 + dz * (noise(seed + 125) - 0.5) * 0.25,
        joint.y + (noise(seed + 371) - 0.40) * 0.37,
        joint.z + dz * 0.16 - dx * (noise(seed + 163) - 0.5) * 0.25);
      const shade = pineColors[Math.floor(noise(seed) * pineColors.length)];
      positions.push(joint.x, joint.y, joint.z, point.x, point.y, point.z);
      colors.push(shade.r * 0.55, shade.g * 0.65, shade.b * 0.6, shade.r, shade.g, shade.b);
    }
  }

  return new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(positions, 3))
    .setAttribute("color", new Float32BufferAttribute(colors, 3));
}

function makeLights(): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const shades = ["#edbd64", "#ffe6a3", "#fa9970"].map((color) => new Color(color));

  for (let i = 0; i < 155; i += 1) {
    const height = 0.54 + (i / 155) * 4.1;
    const angle = i * 0.47 + noise(i + 100) * 0.18;
    const radius = (1 - height / 5.25) * (1.55 + noise(i) * 0.47);
    const color = shades[i % shades.length];
    positions.push(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    colors.push(color.r, color.g, color.b);
  }

  return new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(positions, 3))
    .setAttribute("color", new Float32BufferAttribute(colors, 3));
}

function makeStar(): Shape {
  const shape = new Shape();
  for (let i = 0; i < 10; i += 1) {
    const angle = Math.PI / 2 + (Math.PI / 5) * i;
    const radius = i % 2 ? 0.15 : 0.36;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return shape.closePath();
}

function PineTree() {
  const pine = useMemo(() => makePine(), []);
  const lights = useMemo(() => makeLights(), []);
  const star = useMemo(() => makeStar(), []);

  useEffect(() => () => {
    pine.dispose();
    lights.dispose();
  }, [pine, lights]);

  return <>
    <mesh position={[0, 1.86, 0]} onClick={(event) => event.stopPropagation()}>
      <cylinderGeometry args={[0.045, 0.16, 3.72, 10]} />
      <meshStandardMaterial color="#51402d" roughness={1} />
    </mesh>
    <mesh position={[0, 1.85, 0]} onClick={(event) => event.stopPropagation()}>
      <coneGeometry args={[1.33, 3.24, 9]} />
      <meshStandardMaterial color="#122d21" roughness={1} />
    </mesh>
    <lineSegments geometry={pine}>
      <lineBasicMaterial vertexColors opacity={0.88} transparent />
    </lineSegments>
    <points geometry={lights}>
      <pointsMaterial vertexColors size={0.044} transparent opacity={0.94} depthWrite={false} />
    </points>
    <mesh position={[0, 4.88, 0]} rotation={[0, 0.28, 0]}>
      <extrudeGeometry args={[star, { depth: 0.07, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, steps: 1 }]} />
      <meshStandardMaterial color="#f2c467" emissive="#b77b31" emissiveIntensity={0.56} metalness={0.36} roughness={0.48} />
    </mesh>
  </>;
}

function TreeBase() {
  return <>
    <mesh position={[0, -0.14, 0]}>
      <cylinderGeometry args={[2.37, 2.46, 0.23, 80]} />
      <meshStandardMaterial color="#1c392e" roughness={0.82} metalness={0.13} />
    </mesh>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.23, 2.25, 80]} />
      <meshBasicMaterial color="#b7915c" transparent opacity={0.42} />
    </mesh>
    <mesh position={[0, -0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.13, 2.145, 80]} />
      <meshBasicMaterial color="#b7915c" transparent opacity={0.22} />
    </mesh>
  </>;
}

function Gift({ color, bow = "#dfba73" }: { color: string; bow?: string }) {
  return <>
    <mesh>
      <boxGeometry args={[0.52, 0.42, 0.48]} />
      <meshStandardMaterial color={color} roughness={0.76} />
    </mesh>
    <mesh position={[0, 0.17, 0]}>
      <boxGeometry args={[0.55, 0.105, 0.51]} />
      <meshStandardMaterial color={color} roughness={0.68} />
    </mesh>
    <mesh position={[0, 0.002, 0]}>
      <boxGeometry args={[0.085, 0.45, 0.52]} />
      <meshStandardMaterial color={bow} roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.002, 0]}>
      <boxGeometry args={[0.56, 0.45, 0.078]} />
      <meshStandardMaterial color={bow} roughness={0.55} />
    </mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.074, 0.26, 0]}
      rotation={[Math.PI / 3, side * Math.PI / 5, side * 0.52]} scale={[1, 0.58, 1]}>
      <torusGeometry args={[0.066, 0.02, 7, 14]} />
      <meshStandardMaterial color={bow} roughness={0.46} />
    </mesh>)}
  </>;
}

function Ball({ color }: { color: string }) {
  return <>
    <mesh>
      <sphereGeometry args={[0.131, 16, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12}
        metalness={0.48} roughness={0.31} />
    </mesh>
    <mesh position={[0, 0.134, 0]}>
      <cylinderGeometry args={[0.045, 0.05, 0.05, 8]} />
      <meshStandardMaterial color="#c7a56c" roughness={0.38} metalness={0.5} />
    </mesh>
  </>;
}

function makePhotoTexture(source: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  const side = Math.min(source.naturalWidth, source.naturalHeight);
  if (!context || !side) return null;

  context.beginPath();
  context.arc(128, 128, 121, 0, Math.PI * 2);
  context.clip();
  context.drawImage(source, (source.naturalWidth - side) / 2,
    (source.naturalHeight - side) / 2, side, side, 0, 0, 256, 256);
  context.lineWidth = 18;
  context.strokeStyle = "#e0bd79";
  context.stroke();

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function PhotoBall({ color, image }: { color: string; image: HTMLImageElement }) {
  const texture = useMemo(() => makePhotoTexture(image), [image]);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return <Ball color={color} />;
  return <sprite scale={[0.39, 0.39, 1]}>
    <spriteMaterial map={texture} transparent depthWrite={false} alphaTest={0.01} toneMapped={false} />
  </sprite>;
}

function SelectionMarker({ gift = false }: { gift?: boolean }) {
  return <mesh position={[0, gift ? -0.224 : 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
    <torusGeometry args={[gift ? 0.4 : 0.19, 0.009, 5, 32]} />
    <meshBasicMaterial color="#ffe4a2" transparent opacity={0.87} depthWrite={false} />
  </mesh>;
}

function SlotObject({ slot, occupied, active, image, onSelect }: {
  slot: Slot; occupied: boolean; active: boolean; image?: HTMLImageElement; onSelect: () => void;
}) {
  const gift = slot.kind === "gift";
  return <group position={slot.position} onClick={(event) => {
    event.stopPropagation();
    if (event.delta < 7) onSelect();
  }}>
    {occupied && gift && <Gift color={slot.color} />}
    {occupied && !gift && (image ? <PhotoBall color={slot.color} image={image} /> : <Ball color={slot.color} />)}
    {!occupied && <mesh>
      <sphereGeometry args={[gift ? 0.13 : 0.079, 10, 8]} />
      <meshBasicMaterial color={active ? "#ffe4a2" : "#ded09f"}
        transparent opacity={active ? 0.8 : 0.35} depthWrite={false} />
    </mesh>}
    <mesh>
      <sphereGeometry args={[gift ? 0.28 : 0.19, 8, 6]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
    {active && <SelectionMarker gift={gift} />}
  </group>;
}

function SampleDecorations() {
  return <>
    {slots.filter((slot, index) => slot.kind === "gift" || index % 3 === 0).map((slot) =>
      <group key={slot.id} position={slot.position}>
        {slot.kind === "gift" ? <Gift color={slot.color} /> : <Ball color={slot.color} />}
      </group>)}
  </>;
}

const treeFrameCenter = new Vector3(0, 2.48, 0);
const treeFrameDirection = new Vector3(5.1, 1.12, 6.45).normalize();
const treeFrameRings = [
  { radius: 2.46, y: -0.255 },
  { radius: 2.37, y: 0 },
  { radius: 2.24, y: 0.56 },
  { radius: 1.85, y: 1.5 },
  { radius: 1.52, y: 2.25 },
  { radius: 1.16, y: 3 },
  { radius: 0.88, y: 3.72 },
  { radius: 0.62, y: 4.36 },
  { radius: 0.37, y: 4.95 },
  { radius: 0.05, y: 5.25 },
];

function frameTree(camera: PerspectiveCamera, orbit: OrbitControls, width: number, height: number) {
  const halfHeight = Math.tan(MathUtils.degToRad(camera.getEffectiveFOV() / 2)) * 0.94;
  const halfWidth = halfHeight * (width / height);
  const side = new Vector3().crossVectors(camera.up, treeFrameDirection).normalize();
  const up = new Vector3().crossVectors(treeFrameDirection, side);
  const point = new Vector3();
  let distance = 0;

  // Fit the tree's widest rings in each direction without treating its narrow top as a box.
  for (const { radius, y } of treeFrameRings) {
    for (let index = 0; index < 24; index += 1) {
      const angle = (index * Math.PI) / 12;
      point.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius).sub(treeFrameCenter);
      const depth = point.dot(treeFrameDirection);
      distance = Math.max(distance, depth + Math.abs(point.dot(side)) / halfWidth,
        depth + Math.abs(point.dot(up)) / halfHeight);
    }
  }

  orbit.target.copy(treeFrameCenter);
  orbit.maxDistance = Math.max(20, distance * 1.65);
  camera.position.copy(treeFrameCenter).addScaledVector(treeFrameDirection, distance);
  orbit.update();
}

function SceneControls({ interactive, frameRequest, onReady, onUnavailable }: {
  interactive: boolean; frameRequest: number; onReady: () => void; onUnavailable: () => void;
}) {
  const { camera, gl, invalidate, size } = useThree();
  const controls = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.target.copy(treeFrameCenter);
    orbit.enableDamping = false;
    orbit.enablePan = true;
    orbit.screenSpacePanning = true;
    orbit.touches.ONE = TOUCH.ROTATE;
    orbit.touches.TWO = TOUCH.DOLLY_PAN;
    orbit.minDistance = 2.1;
    orbit.minPolarAngle = Math.PI * 0.24;
    orbit.maxPolarAngle = Math.PI * 0.53;
    const requestFrame = () => invalidate();
    orbit.addEventListener("change", requestFrame);
    const contextLost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    gl.domElement.addEventListener("webglcontextlost", contextLost);
    controls.current = orbit;
    orbit.update();
    onReady();
    return () => {
      gl.domElement.removeEventListener("webglcontextlost", contextLost);
      orbit.removeEventListener("change", requestFrame);
      orbit.dispose();
      controls.current = null;
    };
  }, [camera, gl, invalidate, onReady, onUnavailable]);

  useEffect(() => {
    if (controls.current) controls.current.enabled = interactive;
  }, [interactive]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || !(camera instanceof PerspectiveCamera) || !size.width || !size.height) return;
    frameTree(camera, orbit, size.width, size.height);
    invalidate();
  }, [camera, frameRequest, invalidate, size.height, size.width]);

  return null;
}

class SceneBoundary extends Component<{
  children: ReactNode;
  onUnavailable: () => void;
}, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onUnavailable();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function TreeScene({ interactive, pieces, selected, selectedPhoto, frameRequest, onSelect, onReady, onUnavailable }: {
  interactive: boolean;
  pieces: Piece[];
  selected: string;
  selectedPhoto?: HTMLImageElement;
  frameRequest: number;
  onSelect: (id: string) => void;
  onReady: () => void;
  onUnavailable: () => void;
}) {
  return <div className="tree-canvas" aria-hidden="true">
    <SceneBoundary onUnavailable={onUnavailable}>
      <Canvas camera={{ position: [5.1, 3.8, 6.45], fov: 43 }}
        dpr={[1, 1.6]} frameloop="demand" gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={1.36} color="#c5e2d6" />
        <directionalLight position={[2, 5, 6]} intensity={2.9} color="#ffdeb0" />
        <directionalLight position={[-1, 4, -4]} intensity={1.6} color="#83c2aa" />
        <TreeBase />
        <PineTree />
        {!interactive && <SampleDecorations />}
        {interactive && slots.map((slot) => <SlotObject key={slot.id} slot={slot}
          occupied={pieces.some((piece) => piece.id === slot.id)} active={slot.id === selected}
          image={slot.id === selected ? selectedPhoto : undefined}
          onSelect={() => onSelect(slot.id)} />)}
        <SceneControls interactive={interactive} frameRequest={frameRequest} onReady={onReady} onUnavailable={onUnavailable} />
      </Canvas>
    </SceneBoundary>
  </div>;
}
