/*
 * Point clouds for the page headers. Each shape fills `out` with x, y, z in a space about 2 units
 * high, and `tone` with a number from 0 to 1 that picks the colour of the point.
 */
export type ShapeName = "eye" | "network" | "atom" | "stairs" | "medal" | "skyline" | "globe";
type Fill = (put: (x: number, y: number, z: number, tone: number) => void, count: number, random: () => number) => void;

const TAU = Math.PI * 2;

export const SHAPES: Record<ShapeName, Fill> = {
  // Machines that see.
  eye: (put, n, r) => {
    for (let i = 0; i < n; i++) {
      const k = i / n;
      if (k < 0.62) {
        // Iris: fine rays around an open pupil.
        const ray = Math.floor(r() * 150) / 150;
        const d = 0.25 + r() ** 0.8 * 0.4;
        const a = ray * TAU + (r() - 0.5) * 0.015;
        put(Math.cos(a) * d, Math.sin(a) * d, 0.24 - d * d * 0.5 + (r() - 0.5) * 0.02, 0.25 + d * 0.7 + (r() - 0.5) * 0.3);
      } else if (k < 0.72) {
        const a = r() * TAU;
        const d = 0.655 + (r() - 0.5) * 0.02;
        put(Math.cos(a) * d, Math.sin(a) * d, 0.03, 0.95);
      } else {
        // Lids, with lashes on the upper one.
        const x = r() * 2 - 1;
        const up = r() < 0.6;
        const y = (up ? 0.86 : -0.7) * (1 - x * x) ** 0.8;
        const lash = up && r() < 0.5 ? r() ** 1.6 * 0.26 : (r() - 0.5) * 0.03;
        put(x * 1.45 + x * lash * 0.7, y + lash, -0.25 * x * x + lash * 0.4, 0.1 + r() * 0.15);
      }
    }
  },
  network: (put, n, r) => {
    const layers = [4, 6, 7, 6, 3].map((many, l) => Array.from({ length: many }, (_, i) => [(l - 2) * 0.72, (i - (many - 1) / 2) * 0.32, Math.sin(i * 2.4 + l) * 0.32]));
    const nodes = layers.flat();
    for (let i = 0; i < n; i++) {
      if (i < n * 0.42) {
        const [x, y, z] = nodes[Math.floor(r() * nodes.length)];
        const a = r() * TAU;
        const u = r() * 2 - 1;
        const s = Math.sqrt(1 - u * u) * 0.072;
        put(x + Math.cos(a) * s, y + u * 0.072, z + Math.sin(a) * s, 0.75 + r() * 0.25);
      } else {
        const l = Math.floor(r() * 4);
        const a = layers[l][Math.floor(r() * layers[l].length)];
        const b = layers[l + 1][Math.floor(r() * layers[l + 1].length)];
        const k = r();
        put(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, k * 0.6);
      }
    }
  },
  atom: (put, n, r) => {
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const u = r() * 2 - 1;
      const a = r() * TAU;
      if (k < 0.26) {
        const d = 0.27 * r() ** 0.35;
        const s = Math.sqrt(1 - u * u) * d;
        put(Math.cos(a) * s, u * d, Math.sin(a) * s, 0.8 + r() * 0.2);
      } else if (k < 0.42) {
        const s = Math.sqrt(1 - u * u);
        put(Math.cos(a) * s * 1.02, u * 1.02, Math.sin(a) * s * 1.02, 0.15);
      } else {
        const orbit = i % 4;
        const t = (orbit / 4) * Math.PI;
        const w = 0.008 + 0.03 * (Math.floor(a * 3) % 5 === 0 ? 1 : 0);
        const x = Math.cos(a) * 1.35;
        const z = Math.sin(a) * 0.5;
        put(x * Math.cos(t) - (r() - 0.5) * w, x * Math.sin(t) + (r() - 0.5) * w, z + (r() - 0.5) * w, 0.3 + orbit * 0.12);
      }
    }
  },
  stairs: (put, n, r) => {
    // A spiral stair with a handrail, and a bright landing for each place she worked.
    const STEPS = 34;
    const turn = (t: number) => t * Math.PI * 3.3 - 0.6;
    const wide = (t: number) => 1.02 - t * 0.3;
    for (let i = 0; i < n; i++) {
      const kind = r();
      if (kind < 0.62) {
        const step = Math.floor(r() * STEPS) / (STEPS - 1);
        const a = turn(step) + (r() - 0.5) * 0.26;
        const edge = r() < 0.45;
        const d = edge ? 1 : Math.sqrt(0.12 + r() * 0.88);
        put(Math.cos(a) * d * wide(step), step * 2.3 - 1.15 - (edge ? r() * 0.05 : 0), Math.sin(a) * d * wide(step), edge ? 0.75 : 0.1 + step * 0.4);
      } else if (kind < 0.8) {
        const t = r();
        put(Math.cos(turn(t)) * wide(t) * 1.03, t * 2.3 - 0.87 + (r() - 0.5) * 0.012, Math.sin(turn(t)) * wide(t) * 1.03, 0.95);
      } else if (kind < 0.88) {
        const t = Math.floor(r() * STEPS) / (STEPS - 1);
        put(Math.cos(turn(t)) * wide(t) * 1.03, t * 2.3 - 1.15 + r() * 0.28, Math.sin(turn(t)) * wide(t) * 1.03, 0.35);
      } else {
        const t = [0.3, 0.64, 1][Math.floor(r() * 3)];
        const up = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const flat = Math.sqrt(1 - up * up) * 0.12;
        put(Math.cos(turn(t)) * wide(t) + Math.cos(a) * flat, t * 2.3 - 0.76 + up * 0.12, Math.sin(turn(t)) * wide(t) + Math.sin(a) * flat, 1);
      }
    }
  },
  medal: (put, n, r) => {
    for (let i = 0; i < n; i++) {
      const k = i / n;
      const a = r() * TAU;
      if (k < 0.3) {
        const d = 0.6 + 0.055 * Math.cos(a * 24) + (r() - 0.5) * 0.02;
        put(Math.cos(a) * d, Math.sin(a) * d + 0.25, (r() - 0.5) * 0.16, 0.7);
      } else if (k < 0.42) {
        put(Math.cos(a) * 0.49, Math.sin(a) * 0.49 + 0.25, 0.09, 0.95);
      } else if (k < 0.72) {
        // Star.
        const point = Math.floor(r() * 10);
        const corner = (j: number) => {
          const d = j % 2 ? 0.16 : 0.4;
          return [Math.sin((j / 10) * TAU) * d, Math.cos((j / 10) * TAU) * d];
        };
        const [p, q] = [corner(point), corner(point + 1)];
        const u = r();
        const f = Math.sqrt(r());
        put((p[0] + (q[0] - p[0]) * u) * f, (p[1] + (q[1] - p[1]) * u) * f + 0.25, 0.1 + (1 - f) * 0.12, 1 - f * 0.3);
      } else {
        const side = i % 2 ? 1 : -1;
        const y = r();
        const x = r() - 0.5;
        put(side * (0.2 + y * 0.26) + x * 0.3, -0.28 - y * 0.85 + Math.abs(x) * (y > 0.9 ? 0.3 : 0), -0.06 + Math.sin(y * 7 + side) * 0.05, 0.05 + Math.abs(x) * 0.5);
      }
    }
  },
  // Eight rising columns, drawn mostly along their edges.
  skyline: (put, n, r) => {
    for (let i = 0; i < n; i++) {
      const col = Math.floor(r() * 8);
      const tall = 0.3 + (col / 7) ** 1.25 * 1.45 + 0.12 * Math.sin(col * 2.3);
      const sign = () => (r() < 0.5 ? -1 : 1);
      let [x, y, z] = [r() * 2 - 1, r(), r() * 2 - 1];
      const kind = r();
      if (kind < 0.42) [x, z] = [sign(), sign()];
      else if (kind < 0.72) {
        y = r() < 0.75 ? 1 : 0;
        if (r() < 0.5) x = sign();
        else z = sign();
      } else if (kind < 0.86) z = 1;
      else y = 1;
      put((col - 3.5) * 0.34 + x * 0.115, -0.85 + y * tall, z * 0.2, y * (tall / 1.7));
    }
  },
  globe: (put, n, r) => {
    const spot = (lat: number, lon: number) => {
      const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
      return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
    };
    const home = spot(23.2, 14); // Gandhinagar, turned towards the visitor.
    const far = [[51, -62], [37, -112], [-33, 78], [1, 45], [35, 80], [-23, -96], [52, -50]].map(([a, b]) => spot(a, b));
    for (let i = 0; i < n; i++) {
      const k = i / n;
      if (k < 0.62) {
        const lat = Math.asin(r() * 2 - 1);
        const band = Math.round((lat / Math.PI) * 38) / 38 * Math.PI;
        const many = Math.max(1, Math.round(Math.cos(band) * 90));
        const lon = (Math.floor(r() * many) / many) * TAU;
        put(Math.cos(band) * Math.sin(lon), Math.sin(band), Math.cos(band) * Math.cos(lon), 0.12 + r() * 0.2);
      } else if (k < 0.94) {
        const to = far[i % far.length];
        const t = r();
        const p = [0, 1, 2].map((q) => home[q] * (1 - t) + to[q] * t);
        const long = Math.hypot(p[0], p[1], p[2]) || 1;
        const lift = (1.01 + Math.sin(t * Math.PI) * 0.42) / long;
        put(p[0] * lift, p[1] * lift, p[2] * lift, 0.55 + t * 0.2);
      } else {
        const a = r() * TAU;
        const d = 0.03 + Math.floor(r() * 3) * 0.045;
        put(home[0] * 1.03 + Math.cos(a) * d, home[1] * 1.03 + Math.sin(a) * d, home[2] * 1.03, 1);
      }
    }
  },
};
