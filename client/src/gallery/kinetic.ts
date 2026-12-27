import * as THREE from "three";

type Keep = <T extends { dispose: () => void }>(x: T) => T;
type Lit = (m: THREE.MeshStandardMaterial) => THREE.Material;
/** Middle and half height of a form above a point of the grid, or null where the form is not. */
type Form = (x: number, z: number, clock: number) => [number, number] | null;

const { clamp, lerp, smootherstep } = THREE.MathUtils;

/* One form for each place she worked, and a slow wave between them. */
const FORMS: Form[] = [
  (x, z, clock) => [0.34 * Math.sin(x * 1.5 + clock * 0.9) * Math.cos(z * 1.15 - clock * 0.6), 0.16 + 0.07 * Math.sin(x * 2 - z * 2 + clock)],
  // The plasma of a fusion reactor.
  (x, z, clock) => {
    const d = Math.hypot(x, z) - 1.36;
    const a = 0.6 + 0.035 * Math.sin(Math.atan2(z, x) * 6 + clock * 1.6);
    return Math.abs(d) < a ? [0, Math.sqrt(a * a - d * d)] : null;
  },
  // A gasifier: an upright vessel with rounded ends.
  (x, z, clock) => {
    const r = Math.hypot(x, z) / 1.12;
    return r < 1 ? [0.1, 0.8 * (1 - r ** 5) ** 0.5 + 0.03 * Math.sin(r * 9 - clock * 3)] : null;
  },
  // Two halves of a brain, with folds.
  (x, z, clock) => {
    const e = (x / 1.35) ** 2 + (z / 1.7) ** 2;
    if (e >= 1) return null;
    const cleft = 1 - 0.5 * Math.exp(-((x / 0.13) ** 2));
    const fold = 0.075 * Math.sin(x * 8 + 2.2 * Math.sin(z * 3.4) + clock * 0.35);
    const top = (0.84 * Math.sqrt(1 - e) + fold) * cleft;
    const low = -0.5 * Math.sqrt(1 - e);
    return [(top + low) / 2, (top - low) / 2];
  },
];
const HOLD = 4.2;
const CHANGE = 2.6;

/**
 * A kinetic sculpture: spheres in pairs on wires, each pair raised and lowered on its own, so that
 * together they draw a form in the air. Spheres that are not needed wait under the ceiling.
 * The origin is the middle of the forms; `top` is the ceiling above it.
 */
export function createSculpture(n: number, top: number, lit: Lit, keep: Keep) {
  const group = new THREE.Group();
  const SPAN = 4.3;
  const gap = SPAN / (n - 1);
  const count = n * n;
  const ball = keep(new THREE.IcosahedronGeometry(gap * 0.29, 3));
  const metal = lit(keep(new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.35, roughness: 0.24, envMapIntensity: 1.1 })));
  const balls = keep(new THREE.InstancedMesh(ball, metal, count * 2));
  balls.frustumCulled = false;
  const threads = new Float32Array(count * 6);
  const lines = keep(new THREE.BufferGeometry());
  lines.setAttribute("position", new THREE.BufferAttribute(threads, 3));
  const wires = new THREE.LineSegments(lines, keep(new THREE.LineBasicMaterial({ color: "#7d6a68", transparent: true, opacity: 0.2, depthWrite: false })));
  wires.frustumCulled = false;
  group.add(balls, wires);

  const [berry, rose, gold, tone] = ["#8f2f5b", "#d98a92", "#dba45c", "#fff"].map((c) => new THREE.Color(c));
  const place = new THREE.Matrix4();
  const spots: { x: number; z: number; wait: number }[] = [];
  for (let i = 0; i < count; i++) {
    const x = ((i % n) / (n - 1) - 0.5) * SPAN;
    const z = (Math.floor(i / n) / (n - 1) - 0.5) * SPAN;
    spots.push({ x, z, wait: Math.hypot(x, z) / 3.1 });
    const k = clamp((x + z * 0.45) / 5.4 + 0.5, 0, 1);
    tone.copy(berry).lerp(rose, Math.min(1, k * 2)).lerp(gold, Math.max(0, k * 2 - 1));
    for (const d of [0, 1]) {
      balls.setMatrixAt(i * 2 + d, place.makeTranslation(x, 0, z));
      balls.setColorAt(i * 2 + d, tone);
    }
    threads.set([x, top, z, x, 0, z], i * 6);
  }
  const at = balls.instanceMatrix.array;
  const rest = top - 0.42;
  const heights = (form: Form, x: number, z: number, clock: number): [number, number] => {
    const f = form(x, z, clock);
    if (f) return [f[0] + f[1], f[0] - f[1]];
    const y = rest + 0.05 * Math.sin(x * 2.2 + clock) * Math.sin(z * 2.2 - clock * 0.7);
    return [y + gap * 0.32, y - gap * 0.32];
  };
  return {
    group,
    /** `x` and `z` are where the visitor stands, from the middle: the spheres above rise a little. */
    update(clock: number, x: number, z: number) {
      const turn = clock / (HOLD + CHANGE);
      const now = FORMS[Math.floor(turn) % FORMS.length];
      const next = FORMS[(Math.floor(turn) + 1) % FORMS.length];
      const change = ((turn % 1) * (HOLD + CHANGE) - HOLD) / CHANGE;
      spots.forEach((s, i) => {
        // A change runs through the grid from the middle outwards.
        const go = change > 0 ? smootherstep(change * 1.6 - s.wait * 0.6, 0, 1) : 0;
        let [a, b] = heights(now, s.x, s.z, clock);
        if (go > 0) {
          const [c, d] = heights(next, s.x, s.z, clock);
          a = lerp(a, c, go);
          b = lerp(b, d, go);
        }
        const lift = 0.35 * Math.exp(-((s.x - x) ** 2 + (s.z - z) ** 2) / 0.7);
        a = Math.min(a + lift, top - 0.1);
        b = Math.min(b + lift, top - 0.1);
        at[i * 32 + 13] = a;
        at[i * 32 + 29] = b;
        threads[i * 6 + 4] = b;
      });
      balls.instanceMatrix.needsUpdate = true;
      lines.attributes.position.needsUpdate = true;
    },
  };
}

/**
 * A picture on upright three-sided slats, like a turning billboard: stone, then metal lines, then the
 * picture. The mesh has three materials in that order: picture, stone, lines.
 */
export function createSlats(count: number, w: number, h: number, keep: Keep) {
  const g = keep(new THREE.BufferGeometry());
  const step = w / count;
  const deep = step / (2 * Math.sqrt(3));
  const total = count * 12;
  const [position, normal] = [new Float32Array(total * 3), new Float32Array(total * 3)];
  const uv = new Float32Array(total * 2);
  const index: number[] = [];
  for (let f = 0; f < 3; f++) {
    for (let i = 0; i < count; i++) {
      const v = (f * count + i) * 4;
      uv.set([i / count, 0, (i + 1) / count, 0, (i + 1) / count, 1, i / count, 1], v * 2);
      index.push(v, v + 1, v + 2, v, v + 2, v + 3);
    }
    g.addGroup(f * count * 6, count * 6, f);
  }
  g.setIndex(index);
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(w, h) / 2 + step);
  let last = -1;
  /** Turns the slats: 0 shows stone, 1 the picture. Returns whether anything moved. */
  function turn(grow: number) {
    if (grow === last) return false;
    last = grow;
    for (let i = 0; i < count; i++) {
      const go = smootherstep(grow * 1.9 - (i / (count - 1)) * 0.9, 0, 1);
      const x = (i + 0.5) * step - w / 2;
      for (let f = 0; f < 3; f++) {
        // Faces 1 and 2 pass the front before the picture arrives.
        const a = ((go - 1) * 2 + [0, 2, 1][f]) * ((Math.PI * 2) / 3);
        const [s, c] = [Math.sin(a), Math.cos(a)];
        const v = (f * count + i) * 4;
        for (let k = 0; k < 4; k++) {
          const e = (k === 1 || k === 2 ? 0.5 : -0.5) * step * 1.004;
          position.set([x + c * e + s * deep, k > 1 ? h / 2 : -h / 2, c * deep - s * e], (v + k) * 3);
          normal.set([s, 0, c], (v + k) * 3);
        }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    return true;
  }
  turn(0);
  return { geometry: g, turn };
}
