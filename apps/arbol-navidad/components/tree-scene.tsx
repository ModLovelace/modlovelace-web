"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import {
  BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, MathUtils, PerspectiveCamera,
  Shape, SRGBColorSpace, TOUCH, Vector2, Vector3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { defaultPieceStyle } from "../lib/piece-styles";
import type { PieceStyle } from "../lib/piece-styles";
import { slots } from "../lib/slots";
import type { Piece } from "./tree-experience";

type Slot = (typeof slots)[number];
type CameraMove = { direction: "up" | "down"; nonce: number };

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

const sackProfile = [
  [0, 0], [0.22, 0], [0.32, 0.065], [0.36, 0.19], [0.345, 0.34],
  [0.30, 0.48], [0.20, 0.57], [0.13, 0.62], [0.23, 0.69], [0, 0.69],
].map(([radius, height]) => new Vector2(radius, height));

function Gift({ color, style }: { color: string; style: PieceStyle }) {
  const bow = "#dfba73";
  if (style === "saco") return <>
    <mesh scale={[1, 1, 0.88]}>
      <latheGeometry args={[sackProfile, 20]} />
      <meshStandardMaterial color={color} roughness={0.91} />
    </mesh>
    <mesh position={[0, 0.611, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.88, 1]}>
      <torusGeometry args={[0.148, 0.023, 8, 20]} />
      <meshStandardMaterial color={bow} roughness={0.65} />
    </mesh>
    <mesh position={[0, 0.607, 0.14]}>
      <sphereGeometry args={[0.044, 10, 8]} />
      <meshStandardMaterial color={bow} roughness={0.65} />
    </mesh>
  </>;

  const [width, height, depth] = style === "paquete" ? [0.88, 0.34, 0.62] : [0.71, 0.6, 0.64];
  return <>
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[width, height, depth]} />
      <meshStandardMaterial color={color} roughness={0.76} />
    </mesh>
    <mesh position={[0, height - 0.052, 0]}>
      <boxGeometry args={[width + 0.036, 0.105, depth + 0.036]} />
      <meshStandardMaterial color={color} roughness={0.68} />
    </mesh>
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[0.111, height + 0.015, depth + 0.045]} />
      <meshStandardMaterial color={bow} roughness={0.55} />
    </mesh>
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[width + 0.045, height + 0.015, 0.105]} />
      <meshStandardMaterial color={bow} roughness={0.55} />
    </mesh>
    {[-1, 1].map((side) => <mesh key={side} position={[side * 0.10, height + 0.058, 0]}
      rotation={[Math.PI / 3, side * Math.PI / 5, side * 0.52]} scale={[1.18, 0.76, 1.18]}>
      <torusGeometry args={[0.066, 0.02, 7, 14]} />
      <meshStandardMaterial color={bow} roughness={0.46} />
    </mesh>)}
  </>;
}

const ornamentStar = makeStar();
const ornamentStarDepth = { depth: 0.09, bevelEnabled: true, bevelSize: 0.017, bevelThickness: 0.015, bevelSegments: 2, steps: 1 };
const bellProfile = [
  [0, -0.145], [0.229, -0.145], [0.205, -0.09], [0.161, -0.035],
  [0.148, 0.081], [0.101, 0.165], [0.045, 0.195], [0, 0.197],
].map(([radius, height]) => new Vector2(radius, height));

function Ornament({ color, style }: { color: string; style: PieceStyle }) {
  return <>
    {style === "estrella" ? <mesh position={[0, 0, -0.04]} scale={[0.83, 0.83, 0.83]}>
      <extrudeGeometry args={[ornamentStar, ornamentStarDepth]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.16} metalness={0.35} roughness={0.32} />
    </mesh> : style === "campana" ? <>
      <mesh>
        <latheGeometry args={[bellProfile, 20]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12} metalness={0.42} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.173, 0]}>
        <sphereGeometry args={[0.060, 12, 10]} />
        <meshStandardMaterial color="#dfba73" metalness={0.5} roughness={0.42} />
      </mesh>
    </> : style === "copo" ? <Snowflake /> : <mesh>
      <sphereGeometry args={[0.21, 20, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12} metalness={0.48} roughness={0.31} />
    </mesh>}
    <mesh position={[0, style === "estrella" ? 0.3 : style === "copo" ? 0.275 : 0.204, 0]}>
      <cylinderGeometry args={[0.058, 0.064, 0.065, 10]} />
      <meshStandardMaterial color="#c7a56c" roughness={0.38} metalness={0.5} />
    </mesh>
  </>;
}

function Snowflake() {
  return <>
    {Array.from({ length: 6 }, (_, index) => <group key={index} rotation={[0, 0, index * Math.PI / 3]}>
      <mesh position={[0, 0.132, 0]}>
        <boxGeometry args={[0.039, 0.267, 0.05]} />
        <meshStandardMaterial color="#b9e9ef" metalness={0.28} roughness={0.29} />
      </mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.045, 0.165, 0]}
        rotation={[0, 0, side * -Math.PI / 4]}>
        <boxGeometry args={[0.03, 0.115, 0.05]} />
        <meshStandardMaterial color="#b9e9ef" metalness={0.28} roughness={0.29} />
      </mesh>)}
    </group>)}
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

function PhotoMedallion({ image, gift }: { image: HTMLImageElement; gift: boolean }) {
  const texture = useMemo(() => makePhotoTexture(image), [image]);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return <sprite position={[0, gift ? 0.9 : 0.42, 0]} scale={[0.24, 0.24, 1]}>
    <spriteMaterial map={texture} transparent depthWrite={false} alphaTest={0.01} toneMapped={false} />
  </sprite>;
}

function SelectionMarker({ gift = false }: { gift?: boolean }) {
  return <mesh position={[0, gift ? 0.008 : 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
    <torusGeometry args={[gift ? 0.52 : 0.29, 0.009, 5, 32]} />
    <meshBasicMaterial color="#ffe4a2" transparent opacity={0.87} depthWrite={false} />
  </mesh>;
}

function slotPosition(slot: Slot): [number, number, number] {
  const [x, y, z] = slot.position;
  return slot.kind === "gift" ? [x * 0.94, 0, z * 0.94] : [x, y, z];
}

function SlotObject({ slot, piece, active, image, onSelect }: {
  slot: Slot; piece?: Piece; active: boolean; image?: HTMLImageElement; onSelect: () => void;
}) {
  const gift = slot.kind === "gift";
  const style = piece?.style ?? defaultPieceStyle(slot.kind);
  const [x, y, z] = slotPosition(slot);
  return <group position={[x, y, z]} onClick={(event) => {
    event.stopPropagation();
    if (event.delta < 7) onSelect();
  }}>
    {piece && <group rotation={[0, Math.atan2(x, z), 0]}>
      {gift ? <Gift color={slot.color} style={style} /> : <Ornament color={slot.color} style={style} />}
    </group>}
    {piece && image && <PhotoMedallion image={image} gift={gift} />}
    {!piece && <mesh position={[0, gift ? 0.18 : 0, 0]}>
      <sphereGeometry args={[gift ? 0.16 : 0.102, 10, 8]} />
      <meshBasicMaterial color={active ? "#ffe4a2" : "#ded09f"}
        transparent opacity={active ? 0.8 : 0.35} depthWrite={false} />
    </mesh>}
    <mesh position={[0, gift ? 0.31 : 0, 0]}>
      <sphereGeometry args={[gift ? 0.417 : 0.269, 12, 10]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
    {active && <SelectionMarker gift={gift} />}
  </group>;
}

function SampleDecorations() {
  return <>
    {slots.filter((slot, index) => slot.kind === "gift" || index % 3 === 0).map((slot) =>
      <group key={slot.id} position={slotPosition(slot)} rotation={[0, Math.atan2(slot.position[0], slot.position[2]), 0]}>
        {slot.kind === "gift" ? <Gift color={slot.color} style={defaultPieceStyle(slot.kind)} /> :
          <Ornament color={slot.color} style={defaultPieceStyle(slot.kind)} />}
      </group>)}
  </>;
}

const treeFrameCenter = new Vector3(0, 2.48, 0);
const treeFrameDirection = new Vector3(5.1, 1.12, 6.45).normalize();
const treeFrameRings = [
  { radius: 2.46, y: -0.255 },
  { radius: 2.37, y: 0 },
  { radius: 2.44, y: 0.8 },
  { radius: 2, y: 1.5 },
  { radius: 1.75, y: 2.25 },
  { radius: 1.37, y: 3 },
  { radius: 1.04, y: 3.72 },
  { radius: 0.73, y: 4.36 },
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
  return distance;
}

function moveAlongTree(camera: PerspectiveCamera, orbit: OrbitControls, lift: number) {
  const nextHeight = MathUtils.clamp(orbit.target.y + lift, 0.16, 5.13);
  camera.position.y += nextHeight - orbit.target.y;
  orbit.target.y = nextHeight;
}

function connectTouchDrag(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  orbit: OrbitControls,
  frameDistance: RefObject<number>,
  dragged: RefObject<boolean>,
) {
  const pointers = new Map<number, { x: number; y: number }>();
  let axis: "horizontal" | "vertical" | null = null;

  function down(event: PointerEvent) {
    if (!orbit.enabled) return;
    if (!pointers.size) dragged.current = false;
    if (event.pointerType !== "touch") return;

    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    axis = null;
    if (pointers.size > 1) dragged.current = true;
  }

  function move(event: PointerEvent) {
    const previous = pointers.get(event.pointerId);
    if (!previous || !orbit.enabled) return;
    const next = { x: event.clientX, y: event.clientY };
    if (pointers.size > 1) {
      pointers.set(event.pointerId, next);
      return;
    }
    const dx = next.x - previous.x;
    const dy = next.y - previous.y;
    if (!axis) {
      if (Math.hypot(dx, dy) < 7) return;
      axis = Math.abs(dx) >= Math.abs(dy) ? "horizontal" : "vertical";
      dragged.current = true;
    }
    pointers.set(event.pointerId, next);

    const height = Math.max(1, canvas.clientHeight);
    if (axis === "horizontal") {
      orbit.rotateLeft(2 * Math.PI * dx / height);
    } else if (orbit.getDistance() < frameDistance.current * 0.9) {
      const viewHeight = 2 * orbit.getDistance() * Math.tan(MathUtils.degToRad(camera.getEffectiveFOV() / 2));
      moveAlongTree(camera, orbit, dy * viewHeight / height);
      orbit.update();
    } else {
      orbit.rotateUp(2 * Math.PI * dy / height);
    }
  }

  function end(event: PointerEvent) {
    if (pointers.delete(event.pointerId)) axis = null;
  }

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
  canvas.addEventListener("lostpointercapture", end);
  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", end);
    canvas.removeEventListener("pointercancel", end);
    canvas.removeEventListener("lostpointercapture", end);
  };
}

function SceneControls({ interactive, frameRequest, cameraMove, dragged, onReady, onUnavailable }: {
  interactive: boolean; frameRequest: number; cameraMove?: CameraMove; dragged: RefObject<boolean>;
  onReady: () => void; onUnavailable: () => void;
}) {
  const { camera, gl, invalidate, size } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const frameDistance = useRef(0);
  const appliedMove = useRef(cameraMove?.nonce);

  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.target.copy(treeFrameCenter);
    orbit.enableDamping = false;
    orbit.enablePan = true;
    orbit.screenSpacePanning = true;
    orbit.touches.ONE = null;
    orbit.touches.TWO = TOUCH.DOLLY_PAN;
    orbit.minDistance = 2.1;
    orbit.minPolarAngle = Math.PI * 0.24;
    orbit.maxPolarAngle = Math.PI * 0.53;
    const requestFrame = () => {
      moveAlongTree(camera, orbit, 0);
      invalidate();
    };
    const disconnectTouchDrag = connectTouchDrag(gl.domElement, camera, orbit, frameDistance, dragged);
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
      disconnectTouchDrag();
      gl.domElement.removeEventListener("webglcontextlost", contextLost);
      orbit.removeEventListener("change", requestFrame);
      orbit.dispose();
      controls.current = null;
    };
  }, [camera, dragged, gl, invalidate, onReady, onUnavailable]);

  useEffect(() => {
    if (controls.current) controls.current.enabled = interactive;
  }, [interactive]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || !(camera instanceof PerspectiveCamera) || !size.width || !size.height) return;
    frameDistance.current = frameTree(camera, orbit, size.width, size.height);
    invalidate();
  }, [camera, frameRequest, invalidate, size.height, size.width]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit || !(camera instanceof PerspectiveCamera) || !interactive || !cameraMove ||
        cameraMove.nonce === appliedMove.current) return;
    appliedMove.current = cameraMove.nonce;
    const step = MathUtils.clamp(0.16 * orbit.getDistance(), 0.54, 0.95);
    moveAlongTree(camera, orbit, step * (cameraMove.direction === "up" ? 1 : -1));
    orbit.update();
    invalidate();
  }, [camera, cameraMove, interactive, invalidate]);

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

export function TreeScene({ interactive, pieces, selected, selectedPhoto, frameRequest, cameraMove, onSelect, onReady, onUnavailable }: {
  interactive: boolean;
  pieces: Piece[];
  selected: string;
  selectedPhoto?: HTMLImageElement;
  frameRequest: number;
  cameraMove?: CameraMove;
  onSelect: (id: string) => void;
  onReady: () => void;
  onUnavailable: () => void;
}) {
  const dragged = useRef(false);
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
          piece={pieces.find((piece) => piece.id === slot.id)} active={slot.id === selected}
          image={slot.id === selected ? selectedPhoto : undefined}
          onSelect={() => { if (!dragged.current) onSelect(slot.id); }} />)}
        <SceneControls interactive={interactive} frameRequest={frameRequest} cameraMove={cameraMove}
          dragged={dragged} onReady={onReady} onUnavailable={onUnavailable} />
      </Canvas>
    </SceneBoundary>
  </div>;
}
