import * as THREE from "three";

/*
 * One hologram per project: tinted glassy surfaces, clear edges and points, readable in a bright room. Each is
 * about a metre high, stands on y = 0, and builds itself from the ground up when it is switched on.
 */
export interface Hologram {
  group: THREE.Group;
  /** `grow` runs from 0 (off) to 1 (complete). */
  update: (time: number, grow: number) => void;
}

const LILAC = "#7443ff";
const PALE = "#4a1fd0";
const AMBER = "#e07a00";
const RED = "#e8173c";
const TALL = 1.35;

const vertex = /* glsl */ `
  uniform float uSize;
  varying vec3 vNormal2;
  varying vec3 vEye;
  varying float vHigh;
  varying vec3 vTint;
  void main() {
    vec4 p = vec4(position, 1.0);
    vec3 n = normal;
    vTint = vec3(1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
      n = mat3(instanceMatrix) * n;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #endif
    vec4 world = modelMatrix * p;
    vec4 eye = viewMatrix * world;
    vHigh = world.y;
    vNormal2 = normalize(mat3(viewMatrix) * mat3(modelMatrix) * n);
    vEye = -eye.xyz;
    gl_Position = projectionMatrix * eye;
    gl_PointSize = uSize / -eye.z;
  }`;
const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime, uTop, uGrow, uKind, uAlpha;
  varying vec3 vNormal2;
  varying vec3 vEye;
  varying float vHigh;
  varying vec3 vTint;
  void main() {
    float above = vHigh - uTop;
    if (above > 0.0) discard;
    float a = uAlpha;
    if (uKind < 0.5) {
      float rim = 1.0 - abs(dot(normalize(vNormal2), normalize(vEye)));
      a *= 0.24 + 0.7 * pow(rim, 1.8);
      a *= 0.86 + 0.14 * sin(vHigh * 520.0 - uTime * 3.0);
    } else if (uKind > 1.5) {
      a *= smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));
    }
    // A bright line where it is being drawn, and a slow scan once it is complete.
    float edge = exp(above * 40.0) * (1.0 - smoothstep(0.96, 1.0, uGrow));
    float scan = exp(-abs(fract(vHigh * 0.45 - uTime * 0.09) - 0.5) * 60.0);
    gl_FragColor = vec4(uColor * vTint * (1.0 + 2.5 * edge + 0.6 * scan), min(1.0, a * (1.0 + 2.0 * edge)));
  }`;

type Bench = ReturnType<typeof bench>;

/** Tools for one hologram; everything made here shares its growth and clock. */
function bench(keep: <T extends { dispose: () => void }>(x: T) => T, floor: number) {
  const group = new THREE.Group();
  const shared = { uTime: { value: 0 }, uTop: { value: floor }, uGrow: { value: 0 } };
  const paint = (color: string, kind: number, alpha: number, size = 0) =>
    keep(
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uColor: { value: new THREE.Color(color).multiplyScalar(kind ? 1.1 : 1.15) }, uKind: { value: kind }, uAlpha: { value: alpha }, uSize: { value: size } },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
  const put = <T extends THREE.Object3D>(o: T, x = 0, y = 0, z = 0, to: THREE.Object3D = group) => {
    o.position.set(x, y, z);
    to.add(o);
    return o;
  };
  const solid = (g: THREE.BufferGeometry, color = LILAC, alpha = 0.8) => new THREE.Mesh(keep(g), paint(color, 0, alpha));
  const wire = (g: THREE.BufferGeometry, color = PALE, alpha = 0.75, angle = 12) => {
    const edges = keep(new THREE.EdgesGeometry(g, angle));
    edges.setAttribute("normal", edges.attributes.position);
    return new THREE.LineSegments(edges, paint(color, 1, alpha));
  };
  /** A body with glassy sides and bright edges. */
  const both = (g: THREE.BufferGeometry, color = LILAC, alpha = 0.8, angle = 12) => {
    const o = new THREE.Group();
    o.add(solid(g, color, alpha), wire(g, color === LILAC ? PALE : color, 0.7, angle));
    return o;
  };
  const line = (points: number[][], color = PALE, alpha = 0.8) => {
    const g = keep(new THREE.BufferGeometry().setFromPoints(points.map(([x, y, z]) => new THREE.Vector3(x, y, z))));
    g.setAttribute("normal", g.attributes.position);
    return new THREE.Line(g, paint(color, 1, alpha));
  };
  const dots = (points: number[], color = LILAC, size = 16, alpha = 0.9) => {
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    g.setAttribute("normal", g.attributes.position);
    return new THREE.Points(g, paint(color, 2, alpha, size));
  };
  const many = (g: THREE.BufferGeometry, count: number, alpha = 0.8) => {
    const m = new THREE.InstancedMesh(keep(g), paint("#ffffff", 0, alpha), count);
    m.frustumCulled = false;
    return m;
  };
  return { group, shared, put, solid, wire, both, line, dots, many };
}

const spot = new THREE.Object3D();
const ink = new THREE.Color();
const wave = (k: number, t: number) => 0.5 + 0.5 * Math.sin(k * 0.9 + t * 2.1) * Math.sin(k * 0.37 - t * 1.3);

/** A small car with a cabin, nose towards +z. */
function car(b: Bench, color = LILAC) {
  const side = new THREE.Shape([[-0.2, 0.03], [0.2, 0.03], [0.205, 0.075], [0.12, 0.09], [0.06, 0.145], [-0.09, 0.145], [-0.15, 0.092], [-0.205, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(side, { depth: 0.17, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  g.translate(0, 0, -0.085).rotateY(-Math.PI / 2);
  const o = b.both(g, color, 0.9, 25);
  for (const x of [-0.09, 0.09]) for (const z of [-0.125, 0.125]) b.put(b.wire(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 18).rotateZ(Math.PI / 2), PALE, 0.6), x, 0.036, z, o);
  return o;
}
/** The four corners of a detection box. */
function corners(b: Bench, w: number, h: number, color: string) {
  const o = new THREE.Group();
  for (const x of [-1, 1]) for (const y of [0, 1]) {
    const up = y ? -1 : 1;
    o.add(b.line([[(x * w) / 2 - x * 0.06, y * h, 0], [(x * w) / 2, y * h, 0], [(x * w) / 2, y * h + up * 0.06, 0]], color, 1));
  }
  return o;
}

type Build = (b: Bench) => (time: number) => void;

/** Keyed by the cover of the project. */
const BUILDS: Record<string, Build> = {
  // A caller's voice as a ring of sound; the suspicious part burns red.
  call: (b) => {
    const N = 96;
    const bars = b.put(b.many(new THREE.BoxGeometry(0.016, 1, 0.03), N, 1.1), 0, 0.62, 0);
    for (let i = 0; i < N; i++) bars.setColorAt(i, ink.set(i > 14 && i < 34 ? RED : LILAC));
    const phone = b.put(new THREE.Group(), 0, 0.62, 0);
    phone.add(b.both(new THREE.BoxGeometry(0.3, 0.58, 0.035)));
    b.put(b.wire(new THREE.BoxGeometry(0.26, 0.48, 0.002), LILAC), 0, 0, 0.02, phone);
    b.put(b.both(new THREE.SphereGeometry(0.052, 20, 14), LILAC, 1, 30), 0, 0.1, 0.03, phone);
    b.put(b.solid(new THREE.CircleGeometry(0.036, 28), RED, 4), -0.065, -0.15, 0.024, phone);
    b.put(b.solid(new THREE.CircleGeometry(0.036, 28), "#4dffa0", 4), 0.065, -0.15, 0.024, phone);
    return (t) => {
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const loud = 0.03 + 0.2 * wave(i, t) * (i > 14 && i < 34 ? 1.35 : 0.8);
        spot.position.set(Math.sin(a) * (0.5 + loud / 2), Math.cos(a) * (0.5 + loud / 2), 0);
        spot.rotation.set(0, 0, -a);
        spot.scale.set(1, loud, 1);
        spot.updateMatrix();
        bars.setMatrixAt(i, spot.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
      phone.rotation.y = Math.sin(t * 0.5) * 0.5;
    };
  },
  // Traffic under a camera, each vehicle found and boxed.
  road: (b) => {
    for (const x of [-0.5, -0.17, 0.17, 0.5]) b.group.add(b.line([[x, 0.01, -0.75], [x, 0.01, 0.75]], LILAC, Math.abs(x) > 0.3 ? 0.9 : 0.4));
    const cars = [[-0.33, 0, 0.16], [0, 0.55, 0.22], [0.33, 0.2, 0.13], [-0.33, 0.62, 0.16], [0.33, 0.75, 0.13]].map(([x, from, speed], i) => {
      const o = b.put(car(b, i === 1 ? AMBER : LILAC), x, 0.01, 0);
      b.put(corners(b, 0.27, 0.24, i === 1 ? AMBER : "#7dffc0"), 0, -0.02, 0.22, o);
      return { o, from, speed };
    });
    b.put(b.wire(new THREE.CylinderGeometry(0.012, 0.012, 1.05, 8), PALE, 0.5), 0.62, 0.525, -0.55);
    b.put(b.both(new THREE.BoxGeometry(0.09, 0.08, 0.17)), 0.58, 1.06, -0.5).rotation.set(0.6, -0.7, 0);
    const beam = b.put(b.solid(new THREE.ConeGeometry(0.62, 1.15, 4, 1, true), LILAC, 0.28), 0.2, 0.55, -0.1);
    beam.rotation.set(-0.5, 0.6, 0.35);
    return (t) => {
      for (const { o, from, speed } of cars) {
        const k = (from + t * speed) % 1;
        o.position.z = -0.72 + k * 1.44;
        o.scale.setScalar(Math.min(1, k * 9, (1 - k) * 9) + 0.001);
      }
    };
  },
  // Prompts fly at a shield; bad ones break on it, good ones reach the model inside.
  shield: (b) => {
    const dome = b.put(b.both(new THREE.IcosahedronGeometry(0.46, 2), LILAC, 0.75, 1), 0, 0.62, 0);
    const core = b.put(b.both(new THREE.OctahedronGeometry(0.15), PALE, 1.2), 0, 0.62, 0);
    const sent = Array.from({ length: 18 }, (_, i) => {
      const bad = i % 3 !== 0;
      const o = b.put(b.both(new THREE.BoxGeometry(0.1, 0.035, 0.012), bad ? RED : "#7dffc0", 1.4));
      return { o, bad, a: i * 2.4, y: Math.sin(i * 1.7) * 0.55, from: i / 18 };
    });
    return (t) => {
      dome.rotation.y = t * 0.15;
      core.rotation.set(t * 0.5, t * 0.8, 0);
      for (const { o, bad, a, y, from } of sent) {
        const k = (from + t * 0.11) % 1;
        const hit = bad ? 0.5 : 0.12;
        const r = bad && k > 0.62 ? hit + (k - 0.62) * 1.1 : 1.05 - Math.min(1, k / 0.62) * (1.05 - hit);
        o.position.set(Math.cos(a) * Math.cos(y) * r, 0.62 + Math.sin(y) * r * 0.9, Math.sin(a) * Math.cos(y) * r);
        o.rotation.set(bad && k > 0.62 ? k * 14 : 0, -a + Math.PI / 2, 0);
        o.scale.setScalar(Math.max(0.001, Math.min(1, k * 8, (1 - k) * (bad ? 4 : 2.6))));
      }
    };
  },
  // One sensor between two bays: one taken, one free.
  chip: (b) => {
    for (const x of [-0.34, 0.34]) b.group.add(b.line([[x - 0.27, 0.01, 0.42], [x - 0.27, 0.01, -0.42], [x + 0.27, 0.01, -0.42], [x + 0.27, 0.01, 0.42]], x < 0 ? RED : "#7dffc0", 1));
    b.put(car(b), -0.34, 0.01, 0).scale.setScalar(1.75);
    b.put(b.both(new THREE.CylinderGeometry(0.028, 0.034, 0.42, 20), PALE, 1), 0, 0.21, -0.3);
    b.put(b.both(new THREE.BoxGeometry(0.15, 0.1, 0.05), LILAC, 1.2), 0, 0.47, -0.3);
    const arcs = Array.from({ length: 8 }, (_, i) => {
      const s = i % 2 ? 1 : -1;
      const o = b.put(b.line(Array.from({ length: 25 }, (_, k) => [s * Math.cos((k / 24 - 0.5) * 1.5), 0, Math.sin((k / 24 - 0.5) * 1.5)]), s < 0 ? RED : "#7dffc0", 0.8), 0, 0.47, -0.25);
      return { o, from: Math.floor(i / 2) / 4 };
    });
    b.put(b.solid(new THREE.PlaneGeometry(0.5, 0.8).rotateX(-Math.PI / 2), "#7dffc0", 0.7), 0.34, 0.012, 0);
    return (t) => arcs.forEach(({ o, from }) => o.scale.setScalar(0.05 + ((from + t * 0.35) % 1) * 0.5));
  },
  // A cloud of payments with one that does not belong.
  outlier: (b) => {
    const points: number[] = [];
    let seed = 5;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const g = () => (r() + r() + r() - 1.5) * 0.9;
    for (let i = 0; i < 2600; i++) points.push(g() * 0.72 - 0.08, 0.52 + g() * 0.42, g() * 0.72);
    const cloud = b.put(b.dots(points, LILAC, 15));
    const odd = b.put(new THREE.Group(), 0.42, 1.06, 0.12);
    odd.add(b.both(new THREE.SphereGeometry(0.055, 24, 16), RED, 2.4, 30));
    const ring = b.put(b.wire(new THREE.TorusGeometry(0.13, 0.002, 4, 48), RED, 1, 1), 0, 0, 0, odd);
    b.group.add(b.line([[0.42, 1.06, 0.12], [-0.08, 0.52, 0]], RED, 0.6), b.wire(new THREE.BoxGeometry(1.15, 1.2, 1.05).translate(0, 0.62, 0), LILAC, 0.3));
    return (t) => {
      cloud.rotation.y = Math.sin(t * 0.3) * 0.2;
      ring.rotation.set(t * 0.8, t * 1.1, 0);
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12);
    };
  },
  // Speech goes in as a wave and comes out as lines of text.
  voice: (b) => {
    const mic = b.put(new THREE.Group(), -0.42, 0, 0);
    b.put(b.both(new THREE.CapsuleGeometry(0.13, 0.17, 10, 24), LILAC, 1, 8), 0, 0.86, 0, mic);
    b.put(b.wire(new THREE.TorusGeometry(0.19, 0.008, 6, 32, Math.PI), PALE, 0.7, 30), 0, 0.82, 0, mic).rotation.z = Math.PI;
    b.put(b.both(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 10)), 0, 0.33, 0, mic);
    b.put(b.both(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 36)), 0, 0.02, 0, mic);
    const N = 34;
    const bars = b.put(b.many(new THREE.BoxGeometry(0.01, 1, 0.01), N, 1.2), 0, 0.86, 0);
    for (let i = 0; i < N; i++) bars.setColorAt(i, ink.set(LILAC).lerp(new THREE.Color(AMBER), i / N));
    const rows = [0.38, 0.3, 0.41, 0.24, 0.36, 0.28].map((wide, i) => ({ wide, o: b.put(b.solid(new THREE.BoxGeometry(1, 0.026, 0.004).translate(0.5, 0, 0), i > 2 ? AMBER : PALE, 3), 0.18, 1.12 - i * 0.105 - (i > 2 ? 0.08 : 0), 0.02) }));
    b.put(b.wire(new THREE.BoxGeometry(0.54, 0.78, 0.01), LILAC, 0.7), 0.4, 0.84, 0);
    return (t) => {
      for (let i = 0; i < N; i++) {
        spot.position.set(-0.24 + i * 0.0105, 0, 0);
        spot.rotation.set(0, 0, 0);
        spot.scale.set(1, 0.02 + 0.26 * wave(i * 1.6, t * 1.8), 1);
        spot.updateMatrix();
        bars.setMatrixAt(i, spot.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
      rows.forEach(({ o, wide }, i) => (o.scale.x = wide * Math.max(0.02, Math.min(1, ((t * 0.9) % 9) - i))));
    };
  },
  // Parking demand over a city, one hexagon per block.
  hexes: (b) => {
    const cells: [number, number][] = [];
    for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) if (Math.abs(q + r) <= 4) cells.push([(q + r / 2) * 0.136, r * 0.118]);
    const bars = b.put(b.many(new THREE.CylinderGeometry(0.07, 0.07, 1, 6).translate(0, 0.5, 0), cells.length, 1.1));
    return (t) => {
      cells.forEach(([x, z], i) => {
        const busy = 0.5 + 0.5 * Math.sin(x * 5 + t * 0.6) * Math.cos(z * 6 - t * 0.4);
        spot.position.set(x, 0.01, z);
        spot.rotation.set(0, 0, 0);
        spot.scale.set(1, 0.06 + busy ** 2 * 0.85, 1);
        spot.updateMatrix();
        bars.setMatrixAt(i, spot.matrix);
        bars.setColorAt(i, busy < 0.6 ? ink.set(LILAC).lerp(new THREE.Color(AMBER), Math.max(0, busy - 0.25) / 0.35) : ink.set(AMBER).lerp(new THREE.Color(RED), (busy - 0.6) / 0.4));
      });
      bars.instanceMatrix.needsUpdate = true;
      bars.instanceColor!.needsUpdate = true;
    };
  },
  // Windows of an admin panel, pulled apart into layers.
  windows: (b) => {
    const panes = [0, 1, 2, 3].map((i) => {
      const o = b.put(new THREE.Group(), 0, 0.66, 0);
      const color = i === 3 ? AMBER : LILAC;
      o.add(b.both(new THREE.BoxGeometry(0.92, 0.62, 0.008), color, 0.7));
      b.put(b.solid(new THREE.BoxGeometry(0.92, 0.05, 0.01), color, 2), 0, 0.285, 0.004, o);
      if (i % 2) for (let k = 0; k < 7; k++) b.put(b.solid(new THREE.BoxGeometry(0.07, 0.08 + 0.05 * ((k * 3) % 7), 0.01).translate(0, (0.08 + 0.05 * ((k * 3) % 7)) / 2, 0), color, 3), -0.33 + k * 0.11, -0.25, 0.006, o);
      else for (let k = 0; k < 5; k++) b.put(b.solid(new THREE.BoxGeometry(0.72 - ((k * 5) % 4) * 0.12, 0.028, 0.01), PALE, 2.4), -0.05 * ((k * 5) % 4) - 0.02, 0.17 - k * 0.09, 0.006, o);
      return o;
    });
    return (t) =>
      panes.forEach((o, i) => {
        const open = 0.17 + 0.06 * Math.sin(t * 0.5);
        o.position.set((i - 1.5) * 0.09, 0.62 + (i - 1.5) * 0.05, (i - 1.5) * open);
      });
  },
};

/** `name` is the project's cover. `floor` is the height of its base in the world. */
export function createHologram(name: string, floor: number, keep: <T extends { dispose: () => void }>(x: T) => T): Hologram {
  const b = bench(keep, floor);
  const move = (BUILDS[name] ?? BUILDS.windows)(b);
  return {
    group: b.group,
    update: (time, grow) => {
      b.shared.uTime.value = time;
      b.shared.uGrow.value = grow;
      b.shared.uTop.value = floor - 0.02 + grow * (TALL + 0.05);
      b.group.visible = grow > 0.01;
      move(time);
    },
  };
}
