import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Piece, Place } from "./furniture";

/*
 * Office objects built from simple solids, in metres. A kit collects everything that stands in one
 * room and draws equal parts together, so a room full of small things stays quick to draw.
 */
type Keep = <T extends { dispose: () => void }>(x: T) => T;
type Lit = <T extends THREE.MeshStandardMaterial>(m: T) => T;
export type Spot = [number, number, number];

const S = THREE.MeshStandardMaterial;
const TAU = Math.PI * 2;

/** Shapes and surfaces shared by all rooms. */
export function createSupplies(lit: Lit, keep: Keep, wood: THREE.Texture, sharp: number) {
  const box = (w: number, h: number, d: number, r = 0.01) => keep(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)));
  const lathe = (points: number[][], around = 40) => keep(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), around));
  const round = (r0: number, r1: number, h: number, n = 28) => keep(new THREE.CylinderGeometry(r0, r1, h, n));
  const ring = (r: number, t: number, arc = TAU) => keep(new THREE.TorusGeometry(r, t, 10, 40, arc));
  const paint = (color: string, roughness = 0.45, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => lit(new S({ color, roughness, metalness, envMapIntensity: 0.8, ...more }));
  const drawn = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, color = true) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d")!);
    const t = keep(new THREE.CanvasTexture(canvas));
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = sharp;
    return t;
  };
  const m = {
    white: paint("#f4f1ee", 0.42),
    pearl: paint("#e6e0dd", 0.5),
    blush: paint("#dcb3b0", 0.55),
    sage: paint("#a9b9a0", 0.55),
    oak: lit(new S({ map: wood, color: "#fff2e2", roughness: 0.55, envMapIntensity: 0.6 })),
    ink: paint("#1f2024", 0.4),
    rubber: paint("#2b2c30", 0.75),
    steel: paint("#c9ccd1", 0.28, 0.9, { envMapIntensity: 1.6 }),
    rose: paint("#cfa08c", 0.3, 0.9, { envMapIntensity: 1.6 }),
    fabric: paint("#8b8f99", 0.95),
    soil: paint("#3b2a20", 1),
    stem: paint("#5d7f45", 0.6),
    clay: paint("#c8917a", 0.85),
    coffee: paint("#3a1f12", 0.12),
    light: keep(new THREE.MeshBasicMaterial({ color: new THREE.Color("#8fffd8").multiplyScalar(1.4) })),
    pistil: paint("#f0c64a", 0.6),
    petal: [paint("#fbf7f0", 0.35, 0, { side: THREE.DoubleSide }), paint("#e88fa3", 0.32, 0, { side: THREE.DoubleSide }), paint("#d4475f", 0.3, 0, { side: THREE.DoubleSide })],
  };
  const holes = drawn(
    256,
    256,
    (c) => {
      c.fillStyle = "#f2efec";
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = "#4c4d52";
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          c.beginPath();
          c.arc(x * 16 + (y % 2 ? 12 : 4), y * 16 + 8, 3.6, 0, 7);
          c.fill();
        }
    },
  );
  const mesh = paint("#ffffff", 0.5, 0, { map: holes });
  const readout = keep(
    new THREE.MeshBasicMaterial({
      map: drawn(256, 256, (c) => {
        c.fillStyle = "#17191d";
        c.fillRect(0, 0, 256, 256);
        c.textAlign = "center";
        c.fillStyle = "#9ff5d5";
        c.font = '600 104px "Geist", system-ui, sans-serif';
        c.fillText("08", 128, 150);
        c.font = '500 34px "Geist", system-ui, sans-serif';
        c.fillStyle = "#d9e6e1";
        c.fillText("PM2.5", 128, 200);
      }),
    }),
  );

  /** The hood of a peace lily: a curved leaf shaped like a heart, tip up. */
  const hood = keep(new THREE.PlaneGeometry(1, 1, 10, 14));
  {
    const p = hood.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [u, v] = [p.getX(i) * 2, p.getY(i) + 0.5];
      const wide = 0.36 * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** 0.62) * (1 - v * 0.15);
      p.setXYZ(i, u * wide, v, 0.32 * (u * wide) ** 2 * 3 - 0.22 * v * v + 0.05 * Math.sin(v * 5));
    }
    hood.computeVertexNormals();
  }
  return { box, lathe, round, ring, paint, drawn, m, mesh, readout, hood };
}
export type Supplies = ReturnType<typeof createSupplies>;

export type Flowering = "lily" | "calathea" | "fern" | "shrub";

export function createKit(s: Supplies) {
  const { m } = s;
  const buckets = new Map<string, { g: THREE.BufferGeometry; m: THREE.Material; shadow: boolean; at: THREE.Matrix4[] }>();
  const places = new Map<Piece, Place[]>();
  const cache = new Map<string, THREE.BufferGeometry>();
  const shape = (key: string, make: () => THREE.BufferGeometry) => {
    if (!cache.has(key)) cache.set(key, make());
    return cache.get(key)!;
  };
  const block = (w: number, h: number, d: number, r = 0.01) => shape(`b${w},${h},${d},${r}`, () => s.box(w, h, d, r));
  const tube = (r0: number, r1: number, h: number, n = 28) => shape(`t${r0},${r1},${h},${n}`, () => s.round(r0, r1, h, n));
  const turned = (key: string, points: number[][]) => shape(`l${key}`, () => s.lathe(points));
  const loop = (r: number, t: number, arc = TAU) => shape(`r${r},${t},${arc}`, () => s.ring(r, t, arc));
  const base = new THREE.Matrix4();
  const spot = new THREE.Object3D();
  spot.rotation.order = "YXZ";
  let seed = 5;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function put(g: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: Spot, { turn = [0, 0, 0], size = [1, 1, 1], shadow = true }: { turn?: Spot; size?: Spot; shadow?: boolean } = {}) {
    const key = `${g.uuid}${material.uuid}${shadow}`;
    if (!buckets.has(key)) buckets.set(key, { g, m: material, shadow, at: [] });
    spot.position.set(x, y, z);
    spot.rotation.set(...turn);
    spot.scale.set(...size);
    spot.updateMatrix();
    buckets.get(key)!.at.push(base.clone().multiply(spot.matrix));
  }
  /** Everything placed by `fill` stands relative to this point. */
  function at(x: number, y: number, z: number, turn: number, fill: () => void) {
    const before = base.clone();
    base.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z));
    fill();
    base.copy(before);
  }
  const point = new THREE.Vector3();
  const way = new THREE.Vector3();
  function scan(piece: Piece, x: number, y: number, z: number, turn = 0, size = 1) {
    point.set(x, y, z).applyMatrix4(base);
    way.set(0, 0, 1).transformDirection(base);
    if (!places.has(piece)) places.set(piece, []);
    places.get(piece)!.push({ x: point.x, y: point.y, z: point.z, turn: turn + Math.atan2(way.x, way.z), size });
  }

  /* ---------- Furniture ---------- */

  function desk(w = 1.7, top: THREE.Material = m.oak) {
    put(block(w, 0.035, 0.78, 0.012), top, [0, 0.735, 0]);
    for (const k of [-1, 1]) {
      const x = k * (w / 2 - 0.09);
      for (const z of [-0.32, 0.32]) put(block(0.045, 0.7, 0.045, 0.006), m.white, [x, 0.36, z]);
      put(block(0.045, 0.045, 0.68, 0.006), m.white, [x, 0.695, 0]);
      put(block(0.06, 0.02, 0.74, 0.006), m.white, [x, 0.01, 0]);
    }
    put(block(w - 0.24, 0.3, 0.02, 0.004), m.pearl, [0, 0.52, -0.3]);
    // Drawers on castors.
    put(block(0.4, 0.52, 0.56, 0.012), m.white, [w / 2 - 0.36, 0.32, 0.02]);
    for (let i = 0; i < 3; i++) {
      put(block(0.385, 0.158, 0.015, 0.005), m.white, [w / 2 - 0.36, 0.15 + i * 0.167, 0.306]);
      put(block(0.12, 0.01, 0.016, 0.004), m.rose, [w / 2 - 0.36, 0.2 + i * 0.167, 0.32]);
    }
  }
  /** A task chair; it looks along +z. */
  function chair(cloth: THREE.Material = m.blush) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      put(block(0.3, 0.028, 0.045, 0.012), m.steel, [Math.cos(a) * 0.16, 0.085, -Math.sin(a) * 0.16], { turn: [0, a, 0.06] });
      put(tube(0.028, 0.028, 0.04, 18), m.rubber, [Math.cos(a) * 0.3, 0.03, -Math.sin(a) * 0.3], { turn: [Math.PI / 2, a + 0.7, 0] });
    }
    put(tube(0.028, 0.028, 0.34, 20), m.steel, [0, 0.26, 0]);
    put(block(0.22, 0.04, 0.24, 0.012), m.rubber, [0, 0.43, 0]);
    put(block(0.5, 0.085, 0.49, 0.04), cloth, [0, 0.485, 0.01]);
    put(block(0.05, 0.42, 0.03, 0.012), m.rubber, [0, 0.62, -0.27], { turn: [-0.12, 0, 0] });
    put(block(0.46, 0.56, 0.055, 0.027), cloth, [0, 0.86, -0.27], { turn: [-0.12, 0, 0] });
    for (const k of [-1, 1]) {
      put(block(0.03, 0.2, 0.04, 0.01), m.rubber, [k * 0.275, 0.57, -0.02]);
      put(block(0.065, 0.026, 0.26, 0.012), m.rubber, [k * 0.275, 0.68, 0.01]);
    }
  }
  function monitor(screen: THREE.Material, w = 0.68) {
    const h = w * 0.6;
    put(block(w, h, 0.022, 0.01), m.ink, [0, 0.16 + h / 2, 0]);
    put(shape("plane", () => new THREE.PlaneGeometry(1, 1)), screen, [0, 0.16 + h / 2, 0.0125], { size: [w - 0.018, h - 0.018, 1], shadow: false });
    put(block(0.05, 0.24, 0.02, 0.006), m.steel, [0, 0.14, -0.03]);
    put(block(0.24, 0.012, 0.18, 0.005), m.steel, [0, 0.006, -0.02]);
  }
  function keyboard(keys = true) {
    put(block(0.42, 0.014, 0.13, 0.006), m.pearl, [0, 0.008, 0], { turn: [0.04, 0, 0] });
    if (keys)
      for (let r = 0; r < 5; r++)
        for (let i = 0; i < 14; i++) if (r < 4 || i < 3 || i > 8) put(block(0.0245, 0.008, 0.0205, 0.003), m.white, [-0.189 + i * 0.029, 0.019 - r * 0.0009, -0.049 + r * 0.0245], { shadow: false });
    if (keys) put(block(0.17, 0.008, 0.0205, 0.003), m.white, [0, 0.0155, 0.049], { shadow: false });
    put(shape("mouse", () => new THREE.SphereGeometry(1, 24, 14)), m.white, [0.29, 0.012, 0.01], { size: [0.03, 0.02, 0.052] });
  }
  function mug(material: THREE.Material = m.white) {
    put(turned("mug", [[0, 0], [0.034, 0], [0.038, 0.006], [0.0385, 0.09], [0.0372, 0.094], [0.0352, 0.09], [0.0345, 0.01], [0, 0.008]]), material, [0, 0, 0]);
    put(tube(0.035, 0.035, 0.002, 28), m.coffee, [0, 0.078, 0], { shadow: false });
    put(loop(0.024, 0.0052, Math.PI), material, [0.037, 0.048, 0], { turn: [0, 0, -Math.PI / 2] });
  }
  function headset() {
    put(loop(0.085, 0.008, Math.PI), m.ink, [0, 0.03, 0], { turn: [-0.9, 0, 0] });
    for (const k of [-1, 1]) {
      put(tube(0.036, 0.036, 0.03, 26), m.rubber, [k * 0.082, 0.036, 0.004], { turn: [0, 0, Math.PI / 2] });
      put(tube(0.03, 0.03, 0.006, 26), m.rose, [k * 0.1, 0.036, 0.004], { turn: [0, 0, Math.PI / 2] });
    }
    put(tube(0.0035, 0.0035, 0.13, 8), m.ink, [-0.07, 0.014, 0.066], { turn: [Math.PI / 2, 0.25, 0] });
    put(shape("mouse", () => new THREE.SphereGeometry(1, 24, 14)), m.rubber, [-0.056, 0.014, 0.13], { size: [0.009, 0.008, 0.014] });
  }
  function shelf(w: number) {
    put(block(w, 0.03, 0.26, 0.006), m.oak, [0, 0, 0.13]);
    for (const k of [-1, 1]) put(block(0.02, 0.12, 0.2, 0.004), m.steel, [k * (w / 2 - 0.12), -0.07, 0.1]);
  }

  /* ---------- Air and green ---------- */

  function purifier() {
    put(block(0.27, 0.6, 0.27, 0.07), m.white, [0, 0.32, 0]);
    put(block(0.25, 0.025, 0.25, 0.012), m.ink, [0, 0.012, 0]);
    const face = shape("grille", () => {
      const g = new THREE.CylinderGeometry(0.137, 0.137, 0.3, 40, 1, true);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 3.2);
      return g;
    });
    put(face, s.mesh, [0, 0.21, 0], { shadow: false });
    put(tube(0.115, 0.115, 0.01, 40), m.ink, [0, 0.622, 0]);
    for (let i = 0; i < 14; i++) put(block(0.2 * Math.sqrt(1 - ((i - 6.5) / 7.2) ** 2), 0.012, 0.004, 0.002), m.pearl, [0, 0.629, -0.091 + i * 0.014], { shadow: false });
    put(loop(0.121, 0.0035), m.light, [0, 0.622, 0], { turn: [Math.PI / 2, 0, 0], shadow: false });
    put(shape("dial", () => new THREE.CircleGeometry(0.036, 32)), s.readout, [0, 0.5, 0.1365], { shadow: false });
  }
  function pot(r: number, h: number, material: THREE.Material = m.white) {
    put(turned(`pot${r},${h}`, [[0, 0], [r * 0.72, 0], [r * 0.78, 0.01], [r, h - 0.02], [r * 1.02, h], [r * 0.95, h], [r * 0.9, h - 0.05], [0, h - 0.05]]), material, [0, 0, 0]);
    put(tube(r * 0.91, r * 0.91, 0.01, 30), m.soil, [0, h - 0.045, 0], { shadow: false });
  }
  /** A potted plant, with flowers for the lilies. */
  function green(kind: Flowering, { r = 0.17, h = 0.32, size = 1.4, blooms = kind === "lily" ? 6 : 0, color = 0, pots = m.white as THREE.Material } = {}) {
    pot(r, h, pots);
    scan(kind, kind === "lily" ? -0.05 : 0, h - 0.05, 0, rand() * TAU, size);
    if (kind === "calathea" || kind === "shrub") scan(kind, 0.02, h - 0.05, 0.02, rand() * TAU, size * 0.85);
    for (let i = 0; i < blooms; i++) {
      const a = (i / blooms) * TAU + rand() * 0.7;
      const lean = 0.12 + rand() * 0.22;
      const long = (0.36 + rand() * 0.16) * size * 0.8;
      const [sx, sz] = [Math.sin(a), Math.cos(a)];
      const from = 0.03;
      put(shape("stalk", () => new THREE.CylinderGeometry(0.0035, 0.005, 1, 8)), m.stem, [sx * (from + Math.sin(lean) * long * 0.5), h - 0.05 + Math.cos(lean) * long * 0.5, sz * (from + Math.sin(lean) * long * 0.5)], { turn: [lean, a, 0], size: [1, long, 1], shadow: false });
      const [x, y, z] = [sx * (from + Math.sin(lean) * long), h - 0.05 + Math.cos(lean) * long, sz * (from + Math.sin(lean) * long)];
      const big = 0.13 + rand() * 0.05;
      put(s.hood, m.petal[color], [x, y - 0.012, z], { turn: [-0.12, a, 0], size: [big, big, big], shadow: false });
      put(shape("pistil", () => new THREE.CapsuleGeometry(0.0055, 0.042, 4, 10)), m.pistil, [x + sx * 0.012, y + 0.04, z + sz * 0.012], { turn: [0.2, a, 0], shadow: false });
    }
  }
  /** A long planter with herbs and shrubs. */
  function planter(w = 1.1, color = 1, pots: THREE.Material = m.white) {
    put(block(w, 0.4, 0.32, 0.02), pots, [0, 0.21, 0]);
    put(block(w - 0.05, 0.02, 0.27, 0.004), m.soil, [0, 0.405, 0], { shadow: false });
    const n = Math.round(w / 0.27);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + ((i + 0.5) / n) * w;
      scan((["shrub", "fern", "calathea", "shrub"] as const)[i % 4], x, 0.39, (rand() - 0.5) * 0.08, rand() * TAU, [1.3, 0.55, 1.1, 1.2][i % 4]);
      for (let k = 0; k < 3; k++) {
        const a = rand() * TAU;
        const tall = 0.24 + rand() * 0.14;
        put(shape("stalk", () => new THREE.CylinderGeometry(0.0035, 0.005, 1, 8)), m.stem, [x + Math.sin(a) * 0.06, 0.39 + tall / 2, Math.cos(a) * 0.05], { size: [0.8, tall, 0.8], shadow: false });
        put(s.hood, m.petal[(color + (k % 2)) % 3], [x + Math.sin(a) * 0.06, 0.385 + tall, Math.cos(a) * 0.05], { turn: [-0.1, a, 0], size: [0.1, 0.1, 0.1], shadow: false });
      }
    }
  }

  /** All equal parts as one mesh each. */
  function build() {
    const group = new THREE.Group();
    for (const { g, m: material, shadow, at: all } of buckets.values()) {
      const mesh = new THREE.InstancedMesh(g, material, all.length);
      all.forEach((x, i) => mesh.setMatrixAt(i, x));
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      group.add(mesh);
    }
    return group;
  }
  const dispose = () => cache.forEach((g) => g.dispose());
  return { put, at, scan, block, tube, turned, loop, shape, rand, desk, chair, monitor, keyboard, mug, headset, shelf, purifier, pot, green, planter, places, build, dispose };
}
export type Kit = ReturnType<typeof createKit>;
