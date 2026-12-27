import * as THREE from "three";
import type { CoverName } from "../data";
import type { Kit, Supplies } from "./office";

/*
 * A place of its own behind every project: a street, a car park, a server room, a recording studio.
 * Each is about 5 m wide. The back is on z = 0, the visitor looks along -z, and `u` runs from the
 * aisle (-2.5) to the outer wall (2.5) on both sides of the room.
 */
interface Tools {
  kit: Kit;
  s: Supplies;
  /** 1 for the right side of the room, -1 for the left. */
  side: number;
  /** A screen that shows the picture of a project. */
  screen: (cover: CoverName | "network") => THREE.Material;
  phone: boolean;
}
export type Backdrop = { photo: string; window: boolean };
/** The view behind each project; the others have a built wall. */
export const BACKDROPS: Partial<Record<CoverName, Backdrop>> = {
  call: { photo: "harbour", window: true },
  road: { photo: "street", window: false },
  chip: { photo: "garage", window: false },
  outlier: { photo: "towers", window: true },
  hexes: { photo: "avenue", window: true },
  windows: { photo: "green", window: true },
};

const PI = Math.PI;
export function createBooths(s: Supplies) {
  const { m } = s;
  const lens = ["#ff3b30", "#ffb020", "#2fe07a"].map((c) => ({ on: new THREE.Color(c).multiplyScalar(2.2), off: new THREE.Color(c).multiplyScalar(0.12), m: new THREE.MeshBasicMaterial() }));
  const led = new THREE.MeshBasicMaterial();
  let random = 3;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647;

  /** The front of a full server rack; the lights are a second picture. */
  function rackFront(lights: boolean) {
    random = 11;
    return s.drawn(512, 1664, (c) => {
      c.fillStyle = lights ? "#000" : "#15171b";
      c.fillRect(0, 0, 512, 1664);
      for (let y = 8; y < 1640; ) {
        const tall = [38, 38, 78, 78, 118][Math.floor(rand() * 5)];
        const kind = rand();
        if (!lights) {
          const g = c.createLinearGradient(0, y, 0, y + tall);
          g.addColorStop(0, "#3c4047");
          g.addColorStop(0.12, "#2a2d33");
          g.addColorStop(1, "#1d1f24");
          c.fillStyle = g;
          c.fillRect(6, y, 500, tall - 3);
          c.fillStyle = "#7d828b";
          for (const x of [12, 488]) c.fillRect(x, y + tall / 2 - 8, 12, 14);
        }
        if (kind < 0.55) {
          // Drive bays.
          const [n, rows] = [12, Math.max(1, Math.round(tall / 38))];
          for (let r = 0; r < rows; r++)
            for (let i = 0; i < n; i++) {
              const [x, w, top, h] = [36 + i * 32, 29, y + 4 + r * ((tall - 8) / rows), (tall - 11) / rows];
              const busy = rand();
              if (lights) {
                c.fillStyle = busy < 0.72 ? "#38f59a" : busy < 0.9 ? "#4ab4ff" : "#101010";
                c.fillRect(x + w - 6, top + 4, 3, 3);
              } else {
                c.fillStyle = "#0f1013";
                c.fillRect(x, top, w, h);
                c.fillStyle = "#4a4e56";
                c.fillRect(x + 2, top + 2, w - 4, 2);
                c.fillStyle = "#23262b";
                for (let k = 0; k < 4; k++) c.fillRect(x + 4 + k * 6, top + 9, 3, h - 13);
              }
            }
        } else if (kind < 0.8) {
          // Network ports.
          for (let i = 0; i < 24; i++) {
            const x = 40 + i * 16 + (i > 11 ? 8 : 0);
            const busy = rand();
            c.fillStyle = lights ? (busy < 0.6 ? "#46ffa6" : busy < 0.75 ? "#ffb648" : "#000") : "#060708";
            if (lights) c.fillRect(x + 3, y + 5, 4, 3);
            else c.fillRect(x, y + 10, 12, 14);
          }
        } else if (!lights) {
          c.fillStyle = "#0c0d10";
          for (let x = 36; x < 420; x += 9) for (let k = y + 7; k < y + tall - 9; k += 8) c.fillRect(x, k, 6, 5);
        }
        if (lights) {
          c.fillStyle = "#59a8ff";
          c.fillRect(456, y + tall / 2 - 3, 6, 6);
        }
        y += tall;
      }
    });
  }

  const asphalt = () =>
    s.drawn(1024, 720, (c) => {
      c.fillStyle = "#55565a";
      c.fillRect(0, 0, 1024, 720);
      for (let i = 0; i < 26000; i++) {
        const v = 60 + rand() * 70;
        c.fillStyle = `rgb(${v} ${v} ${v + 3} / 0.5)`;
        c.fillRect(rand() * 1024, rand() * 720, 1 + rand() * 2, 1 + rand() * 2);
      }
      c.fillStyle = "rgb(236 234 226 / 0.92)";
      // A crossing in front, a lane line and an arrow behind it.
      for (let i = 0; i < 9; i++) c.fillRect(30 + i * 112, 500, 62, 170);
      c.fillRect(0, 452, 1024, 14);
      for (let i = 0; i < 4; i++) c.fillRect(506, 20 + i * 108, 12, 62);
      for (const x of [255, 765]) {
        c.fillRect(x - 7, 210, 14, 150);
        c.beginPath();
        c.moveTo(x - 34, 220);
        c.lineTo(x, 140);
        c.lineTo(x + 34, 220);
        c.fill();
      }
    });
  const slab = () =>
    s.drawn(1024, 720, (c) => {
      c.fillStyle = "#a9a8a3";
      c.fillRect(0, 0, 1024, 720);
      for (let i = 0; i < 16000; i++) {
        const v = 130 + rand() * 80;
        c.fillStyle = `rgb(${v} ${v} ${v - 4} / 0.35)`;
        c.fillRect(rand() * 1024, rand() * 720, 1 + rand() * 3, 1 + rand() * 3);
      }
      c.fillStyle = "#f2efe6";
      for (const x of [115, 507, 899]) c.fillRect(x, 40, 12, 600);
      c.fillRect(115, 40, 796, 12);
      c.font = '600 88px "Geist", system-ui, sans-serif';
      c.textAlign = "center";
      c.fillText("A1", 316, 690);
      c.fillText("A2", 708, 690);
    });

  function floor(kit: Kit, map: THREE.Texture) {
    kit.put(kit.shape("lay", () => new THREE.PlaneGeometry(4.9, 3.45)), s.paint("#ffffff", 0.85, 0, { map }), [0, 0.006, 1.74], { turn: [-PI / 2, 0, 0], shadow: false });
  }
  /** A slim stand with a screen. */
  function totem(kit: Kit, screen: THREE.Material) {
    kit.put(kit.block(0.98, 0.03, 0.4, 0.01), m.steel, [0, 0.015, 0]);
    kit.put(kit.block(0.12, 1.05, 0.05, 0.01), m.white, [0, 0.55, -0.02]);
    kit.put(kit.block(1.24, 0.8, 0.04, 0.014), m.ink, [0, 1.36, 0]);
    kit.put(kit.shape("plane", () => new THREE.PlaneGeometry(1, 1)), screen, [0, 1.36, 0.0215], { size: [1.2, 0.755, 1], shadow: false });
  }

  type Scene = (t: Tools) => void;
  const scenes: Partial<Record<CoverName, Scene>> = {
    // The desk of a call centre above the harbour.
    call: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      kit.at(X(0.35), 0, 1.0, side * -0.12, () => {
        kit.desk(1.9);
        kit.at(-0.36, 0.753, -0.12, 0.14, () => kit.monitor(screen("call"), 0.72));
        kit.at(0.42, 0.753, -0.1, -0.2, () => kit.monitor(screen("voice"), 0.6));
        kit.at(-0.2, 0.753, 0.2, 0, () => kit.keyboard(!phone));
        kit.at(0.5, 0.753, 0.2, -0.5, () => kit.headset());
        kit.at(-0.72, 0.753, 0.2, 0.6, () => kit.mug(m.blush));
        kit.scan("lamp", -0.84, 0.84, -0.2, 0.8, 0.62);
        kit.scan("notebook", 0.68, 0.753, 0.16, 0.3);
        kit.scan("pens", 0.8, 0.753, -0.16, 0.4);
        kit.at(-0.15, 0, 0.85, PI - 0.5, () => kit.chair(m.blush));
      });
      kit.at(X(2.02), 0, 0.42, 0, () => kit.purifier());
      kit.at(X(-1.35), 0, 0.42, 0, () => kit.green("lily", { r: 0.2, h: 0.42, size: 1.7 }));
      kit.at(X(1.95), 0, 1.5, 0, () => kit.green("calathea", { r: 0.18, h: 0.34, size: 1.7, pots: m.sage }));
    },
    // A crossing with signals and a camera above the road.
    road: ({ kit, side, screen }) => {
      const X = (u: number) => side * u;
      floor(kit, asphalt());
      kit.put(kit.block(4.9, 0.12, 0.3, 0.02), m.pearl, [0, 0.06, 0.16]);
      const signal = (x: number, z: number, turn: number, high: number) =>
        kit.at(x, 0, z, turn, () => {
          kit.put(kit.tube(0.12, 0.14, 0.05), m.ink, [0, 0.03, 0]);
          kit.put(kit.tube(0.04, 0.05, high), m.ink, [0, high / 2, 0]);
          kit.put(kit.block(0.27, 0.8, 0.2, 0.05), m.ink, [0, high - 0.1, 0.1]);
          kit.put(kit.block(0.35, 0.88, 0.012, 0.01), m.white, [0, high - 0.1, 0.01]);
          lens.forEach((l, i) => {
            const y = high + 0.15 - i * 0.25;
            kit.put(kit.shape("lens", () => new THREE.SphereGeometry(0.09, 28, 14, 0, PI * 2, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.35)), l.m, [0, y, 0.2], { shadow: false });
            kit.put(kit.shape("visor", () => new THREE.CylinderGeometry(0.105, 0.105, 0.16, 24, 1, true, PI / 2 + 0.2, PI - 0.4).rotateX(PI / 2)), s.paint("#17181b", 0.6, 0, { side: THREE.DoubleSide }), [0, y, 0.27]);
          });
          kit.put(kit.block(0.1, 0.16, 0.08, 0.015), m.steel, [0, 1.05, 0.07]);
          kit.put(kit.tube(0.022, 0.022, 0.02), lens[2].m, [0, 1.06, 0.115], { turn: [PI / 2, 0, 0], shadow: false });
        });
      signal(X(1.95), 0.62, side * -0.3, 2.35);
      signal(X(-1.2), 0.42, side * -0.1, 2.05);
      // The camera TrafficEye looks through, on an arm above the lanes.
      kit.put(kit.tube(0.03, 0.03, 1.5), m.steel, [X(1.2), 2.86, 0.6], { turn: [0, 0, PI / 2] });
      kit.put(kit.tube(0.03, 0.035, 0.7), m.ink, [X(1.95), 2.68, 0.6]);
      kit.scan("camera", X(0.6), 2.62, 0.66, side * -0.25, 0.9);
      for (const u of [-0.35, 0.35, 1.05]) {
        kit.put(kit.turned("bollard", [[0, 0], [0.06, 0], [0.055, 0.05], [0.045, 0.08], [0.045, 0.66], [0.056, 0.68], [0.056, 0.73], [0.04, 0.78], [0, 0.81]]), m.ink, [X(u), 0.12, 0.2]);
        kit.put(kit.tube(0.047, 0.047, 0.05), m.white, [X(u), 0.68, 0.2], { shadow: false });
      }
      kit.at(X(0.75), 0, 1.55, side * -0.32, () => totem(kit, screen("road")));
      kit.at(X(2.05), 0.0, 1.7, side * -PI / 2, () => kit.planter(1.2, 1, m.pearl));
    },
    // Four racks, a cable tray and a console.
    shield: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      const front = s.paint("#ffffff", 0.45, 0.2, { map: rackFront(false), emissive: "#ffffff", emissiveMap: rackFront(true), emissiveIntensity: 2.2 });
      const door = new THREE.MeshPhysicalMaterial({ color: "#dfe9f2", transparent: true, opacity: 0.1, roughness: 0.05, envMapIntensity: 0.9, depthWrite: false });
      for (let i = 0; i < 5; i++) {
        const x = X(-1.55 + i * 0.86);
        kit.put(kit.block(0.8, 2.3, 0.8, 0.012), m.white, [x, 1.15, 0.42]);
        kit.put(kit.shape("plane", () => new THREE.PlaneGeometry(1, 1)), front, [x, 1.17, 0.823], { size: [0.66, 2.12, 1], shadow: false });
        kit.put(kit.shape("plane", () => new THREE.PlaneGeometry(1, 1)), door, [x, 1.17, 0.85], { size: [0.7, 2.16, 1], shadow: false });
        for (const k of [-1, 1]) kit.put(kit.block(0.03, 2.2, 0.03, 0.005), m.steel, [x + k * 0.355, 1.17, 0.845]);
        kit.put(kit.block(0.014, 0.3, 0.03, 0.005), m.rose, [x + 0.32, 1.15, 0.875]);
        kit.put(kit.block(0.6, 0.012, 0.008, 0.003), m.light, [x, 2.275, 0.823], { shadow: false });
      }
      // Cables run up into a tray.
      for (const z of [0.25, 0.55]) kit.put(kit.block(4.7, 0.05, 0.015, 0.004), m.steel, [0, 2.78, z]);
      for (let i = 0; i < 16; i++) kit.put(kit.block(0.02, 0.015, 0.3, 0.004), m.steel, [-2.3 + i * 0.305, 2.765, 0.4]);
      [m.blush, m.sage, m.white, m.rubber, m.blush, m.white].forEach((c, i) => {
        kit.put(kit.tube(0.013, 0.013, 4.7, 10), c, [0, 2.79 + (i % 2) * 0.02, 0.29 + i * 0.042], { turn: [0, 0, PI / 2], shadow: false });
        for (let k = 0; k < 5; k++) kit.put(kit.tube(0.013, 0.013, 0.5, 10), c, [X(-1.55 + k * 0.86) + (i - 2.5) * 0.045, 2.54, 0.4], { shadow: false });
      });
      for (let i = 0; i < 6; i++) kit.put(kit.block(0.58, 0.012, 0.58, 0.004), s.mesh, [X(-1.5 + (i % 3) * 1.2), 0.008, 1.5 + Math.floor(i / 3) * 1.2], { shadow: false });
      kit.at(X(0.75), 0, 1.75, side * -0.3, () => {
        kit.desk(1.3, m.white);
        kit.at(-0.05, 0.753, -0.1, 0, () => kit.monitor(screen("shield"), 0.78));
        kit.at(-0.05, 0.753, 0.22, 0, () => kit.keyboard(!phone));
        kit.at(-0.5, 0.753, 0.16, 0.5, () => kit.mug());
      });
      kit.scan("camera", X(2.2), 2.95, 0.5, side * -0.6, 0.8);
      kit.scan("extinguisher", X(2.15), 0, 1.35, side * -0.6, 0.8);
      kit.at(X(1.95), 0, 2.5, 0, () => kit.green("fern", { r: 0.2, h: 0.4, size: 0.8 }));
    },
    // Two cars, and the one sensor that watches both bays.
    chip: ({ kit, side, screen }) => {
      const X = (u: number) => side * u;
      floor(kit, slab());
      const size = 0.7;
      kit.scan("car", -0.95, 0, 1.78, 0, size);
      kit.scan("car", 0.92, 0, 1.72, 0.02, size);
      for (const x of [-0.95, 0.92]) kit.put(kit.block(1.1, 0.09, 0.12, 0.02), m.pistil, [x, 0.05, 0.12]);
      kit.at(0, 0, 3.0, 0, () => {
        kit.put(kit.tube(0.09, 0.11, 0.03), m.ink, [0, 0.02, 0]);
        kit.put(kit.tube(0.018, 0.018, 0.62), m.steel, [0, 0.32, 0]);
        kit.put(kit.block(0.13, 0.2, 0.06, 0.016), m.white, [0, 0.7, 0]);
        kit.put(kit.tube(0.012, 0.012, 0.01), led, [0.035, 0.765, 0.031], { turn: [PI / 2, 0, 0], shadow: false });
        kit.put(kit.tube(0.004, 0.004, 0.14, 8), m.ink, [-0.045, 0.86, 0]);
      });
      kit.at(X(2.08), 0, 2.5, side * -0.65, () => totem(kit, screen("chip")));
      kit.scan("extinguisher", X(2.25), 0, 0.3, side * -0.5, 0.85);
      kit.scan("camera", X(-1.9), 2.7, 0.2, side * 0.4, 0.8);
      kit.at(X(-2.1), 0, 0.45, 0, () => kit.green("shrub", { r: 0.17, h: 0.36, size: 1.5, pots: m.pearl }));
    },
    // A payments desk high above the city.
    outlier: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      kit.scan("cabinet", X(0.9), 0, 0.34, 0, 0.95);
      kit.scan("books", X(0.1), 0.65, 0.3, 0, 1);
      kit.scan("succulent", X(1.75), 0.65, 0.32, 0.4, 1.2);
      kit.at(X(0.3), 0, 1.55, side * -0.18, () => {
        kit.desk(1.9, m.white);
        kit.at(-0.3, 0.753, -0.14, 0.05, () => kit.monitor(screen("outlier"), 0.86));
        kit.at(-0.3, 0.753, 0.2, 0, () => kit.keyboard(!phone));
        kit.scan("register", 0.6, 0.753, -0.02, -0.35, 0.62);
        // Card terminal.
        kit.at(0.2, 0.753, 0.22, -0.25, () => {
          kit.put(kit.block(0.085, 0.035, 0.17, 0.014), m.ink, [0, 0.03, 0], { turn: [0.22, 0, 0] });
          kit.put(kit.block(0.066, 0.004, 0.05, 0.002), m.light, [0, 0.055, -0.045], { turn: [0.22, 0, 0], shadow: false });
          for (let i = 0; i < 12; i++) kit.put(kit.block(0.015, 0.006, 0.012, 0.002), m.pearl, [-0.021 + (i % 3) * 0.021, 0.047 - Math.floor(i / 3) * 0.0042, 0.005 + Math.floor(i / 3) * 0.0185], { turn: [0.22, 0, 0], shadow: false });
          kit.put(kit.block(0.054, 0.0015, 0.086, 0.0007), m.rose, [0, 0.022, 0.115], { turn: [0.1, 0, 0] });
        });
        kit.at(-0.82, 0.753, 0.14, 0.2, () => kit.mug(m.sage));
        kit.at(-0.25, 0, 0.88, PI + 0.4, () => kit.chair(m.sage));
      });
      kit.at(X(-1.3), 0, 0.45, 0, () => kit.green("lily", { r: 0.2, h: 0.42, size: 1.7, color: 1 }));
      kit.at(X(2.1), 0, 1.35, side * -0.4, () => kit.purifier());
    },
    // A treated room for clean recordings.
    voice: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      const foam = kit.shape("foam", () => new THREE.ConeGeometry(0.106, 0.09, 4, 1).rotateY(PI / 4).rotateX(PI / 2));
      const [nx, ny] = [11, 12];
      for (const [cu, c] of [[-1.15, m.blush], [0.55, m.fabric]] as const)
        for (let i = 0; i < nx * ny; i++) kit.put(foam, c, [X(cu) + ((i % nx) - (nx - 1) / 2) * 0.15, 0.95 + Math.floor(i / nx) * 0.15, 0.05], { shadow: false });
      for (let i = 0; i < 12; i++) kit.put(kit.block(0.045, 3.1, 0.05, 0.006), m.oak, [X(1.52 + i * 0.083), 1.6, 0.03], { shadow: false });
      const speaker = () => {
        kit.put(kit.block(0.2, 0.32, 0.22, 0.012), m.ink, [0, 0.16, 0]);
        const horn = (r: number) => kit.turned(`horn${r}`, [[0, 0.012], [r * 0.3, 0.012], [r * 0.34, 0.004], [r * 0.85, 0.02], [r, 0.018], [r * 1.12, 0.0]]);
        kit.put(horn(0.07), m.fabric, [0, 0.11, 0.111], { turn: [PI / 2, 0, 0], shadow: false });
        kit.put(horn(0.034), m.steel, [0, 0.245, 0.111], { turn: [PI / 2, 0, 0], shadow: false });
      };
      kit.at(X(0.3), 0, 1.05, side * -0.12, () => {
        kit.desk(2);
        kit.at(-0.05, 0.753, -0.14, 0, () => kit.monitor(screen("voice"), 0.8));
        kit.at(-0.72, 0.753, -0.14, 0.35, speaker);
        kit.at(0.66, 0.753, -0.14, -0.35, speaker);
        kit.at(-0.1, 0.753, 0.2, 0, () => kit.keyboard(!phone));
        kit.at(0.52, 0.753, 0.22, 0.6, () => kit.headset());
        // Condenser microphone on an arm, with a pop filter.
        const joint = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
          const d = b.clone().sub(a);
          const long = d.length();
          const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), "YXZ");
          kit.put(kit.tube(r, r, 1, 14), m.steel, a.clone().add(b).multiplyScalar(0.5).toArray() as [number, number, number], { turn: [e.x, e.y, e.z], size: [1, long, 1] });
        };
        const [a, b, c] = [new THREE.Vector3(-0.92, 0.75, 0.1), new THREE.Vector3(-0.86, 1.42, 0.16), new THREE.Vector3(-0.42, 1.27, 0.34)];
        joint(a, b, 0.012);
        joint(b, c, 0.01);
        kit.at(-0.42, 1.12, 0.34, 0.5, () => {
          kit.put(kit.tube(0.028, 0.026, 0.12), m.ink, [0, 0.02, 0]);
          kit.put(kit.shape("capsule", () => new THREE.CapsuleGeometry(0.03, 0.05, 8, 24)), s.mesh, [0, 0.115, 0]);
          kit.put(kit.tube(0.031, 0.031, 0.008), m.rose, [0, 0.08, 0]);
          kit.put(kit.loop(0.045, 0.004), m.steel, [0, 0.04, 0], { turn: [PI / 2, 0, 0] });
          kit.put(kit.loop(0.07, 0.004), m.ink, [0, 0.11, 0.12]);
          kit.put(kit.shape("gauze", () => new THREE.CircleGeometry(0.07, 32)), s.paint("#1b1c20", 0.9, 0, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }), [0, 0.11, 0.12], { shadow: false });
        });
        kit.at(0.1, 0, 0.9, PI - 0.4, () => kit.chair(m.fabric));
      });
      kit.at(X(1.95), 0, 0.5, 0, () => kit.green("calathea", { r: 0.2, h: 0.42, size: 1.9, pots: m.blush }));
      kit.at(X(2.05), 0, 1.75, side * -0.4, () => kit.purifier());
    },
    // A model of a city on hexagons; the taller the cell, the busier its parking.
    hexes: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      const R = 0.165;
      const tile = kit.shape("hex", () => new THREE.CylinderGeometry(R * 0.965, R * 0.965, 1, 6));
      const house = kit.block(1, 1, 1, 0.02);
      const facade = s.paint("#ffffff", 0.5, 0, {
        map: s.drawn(128, 256, (c) => {
          c.fillStyle = "#f1ece7";
          c.fillRect(0, 0, 128, 256);
          for (let y = 0; y < 12; y++) for (let x = 0; x < 6; x++) {
            c.fillStyle = rand() < 0.2 ? "#ffd99a" : "#6d8296";
            c.fillRect(8 + x * 20, 8 + y * 21, 13, 13);
          }
        }),
      });
      const tones = [s.paint("#dfe8d8", 0.6), s.paint("#f0d3c6", 0.6), s.paint("#e3a4a6", 0.6), s.paint("#c0687c", 0.6)];
      kit.at(X(0.15), 0, 1.75, 0.2, () => {
        kit.put(kit.turned("drum", [[0, 0], [0.62, 0], [0.66, 0.03], [0.52, 0.74], [1.2, 0.79], [1.22, 0.83], [0, 0.83]]), m.white, [0, 0, 0]);
        for (let q = -3; q <= 3; q++)
          for (let r = Math.max(-3, -q - 3); r <= Math.min(3, -q + 3); r++) {
            const [x, z] = [R * Math.sqrt(3) * (q + r / 2) * 1.02, R * 1.5 * r * 1.02];
            const busy = Math.max(0, 1 - Math.hypot(x - 0.2, z + 0.1) / 0.85) * 0.75 + rand() * 0.25;
            const h = 0.03 + busy * 0.12;
            kit.put(tile, tones[Math.min(3, Math.floor(busy * 4))], [x, 0.83 + h / 2, z], { size: [1, h, 1] });
            const top = 0.83 + h;
            const park = rand() < 0.22;
            for (let i = 0; i < (park ? 6 : phone ? 3 : 5); i++) {
              const a = (i / (park ? 6 : 5)) * PI * 2 + rand();
              const d = i ? 0.075 + rand() * 0.02 : 0;
              const [bx, bz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
              if (park) kit.put(kit.shape("crown", () => new THREE.IcosahedronGeometry(0.024, 1)), m.stem, [bx, top + 0.03, bz], { size: [1, 1.25, 1] });
              else {
                const tall = (0.05 + rand() * 0.1) * (0.6 + busy * 2.1);
                kit.put(house, facade, [bx, top + tall / 2, bz], { size: [0.045, tall, 0.045], turn: [0, a, 0] });
              }
            }
          }
      });
      kit.at(X(1.75), 0, 0.85, side * -0.35, () => totem(kit, screen("hexes")));
      kit.at(X(-1.35), 0, 0.42, 0, () => kit.green("calathea", { r: 0.2, h: 0.42, size: 1.9 }));
      kit.at(X(2.05), 0, 2.2, side * -PI / 2, () => kit.planter(1.1, 0));
    },
    // A developer's desk that looks into a garden.
    windows: ({ kit, side, screen, phone }) => {
      const X = (u: number) => side * u;
      kit.at(X(0.4), 0, 0.95, side * -0.1, () => {
        kit.desk(2.1);
        kit.at(-0.42, 0.753, -0.13, 0.16, () => kit.monitor(screen("windows"), 0.78));
        kit.at(0.42, 0.753, -0.13, -0.16, () => kit.monitor(screen("network"), 0.78));
        kit.at(-0.05, 0.753, 0.2, 0, () => kit.keyboard(!phone));
        kit.at(0.68, 0.753, 0.2, -0.4, () => kit.mug(m.blush));
        kit.scan("succulent", 0.93, 0.753, -0.16, 0.5, 0.9);
        kit.scan("lamp", -0.95, 0.84, -0.18, 0.8, 0.62);
        kit.scan("notebook", -0.72, 0.753, 0.16, -0.3);
        kit.scan("pens", -0.55, 0.753, 0.28, 0.2);
        kit.at(0.05, 0, 0.85, PI + 0.5, () => kit.chair(m.white));
      });
      kit.scan("cabinet", X(1.95), 0, 2.4, side * -PI / 2, 0.72);
      kit.scan("books", X(2.0), 0.49, 2.0, side * -PI / 2, 0.95);
      kit.scan("bust", X(1.98), 0.49, 2.75, side * -PI / 2, 0.6);
      kit.at(X(-1.4), 0, 0.42, 0, () => kit.green("lily", { r: 0.2, h: 0.42, size: 1.7, color: 2 }));
      kit.at(X(2.1), 0, 0.42, 0, () => kit.purifier());
    },
  };

  /** Signals change and small lights blink. */
  function update(clock: number) {
    const t = clock % 12;
    const now = t < 5 ? 2 : t < 6.6 ? 1 : 0;
    lens.forEach((l, i) => l.m.color.copy(i === now ? l.on : l.off));
    led.color.setRGB(0.1, clock % 1.6 < 0.8 ? 2.4 : 0.4, 0.4);
  }
  update(0);
  return { scenes, update, dispose: () => [...lens.map((l) => l.m), led].forEach((x) => x.dispose()) };
}
