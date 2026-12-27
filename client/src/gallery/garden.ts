import * as THREE from "three";
import { createFurnisher } from "./furniture";
import type { Place } from "./furniture";
import { PETALS } from "./flowers";
import type { Bloom, createFlorist } from "./flowers";
import type { createMosaics } from "./mosaic";

/*
 * The last stop: a park with two curved benches of concrete and polished granite around a paved
 * circle, the greeting on a plain board, and feathery branches overhead. The lawn and
 * the trees behind it are a photographed panorama, projected onto the ground and the sky.
 */
interface Site {
  /** Middle of the paved circle, and the z where the building ends. */
  x: number;
  z: number;
  door: number;
  low: number;
  /** Where the panorama is seen from. */
  eye: THREE.Vector3;
  phone: boolean;
  dark: number;
  renderer: THREE.WebGLRenderer;
  florist: ReturnType<typeof createFlorist>;
  mosaics: ReturnType<typeof createMosaics>;
  lit: <T extends THREE.MeshStandardMaterial>(m: T) => T;
  keep: <T extends { dispose: () => void }>(x: T) => T;
}
/** How far behind the middle of the circle the greeting stands. */
export const BOARD = 4.75;

export function createGarden({ x: cx, z: cz, door, low, eye, phone, dark, renderer, florist, mosaics, lit, keep }: Site) {
  const S = THREE.MeshStandardMaterial;
  const group = new THREE.Group();
  const uDark = { value: dark };
  const uClock = { value: 0 };
  const uReady = { value: 0 };
  const uPark = { value: null as THREE.Texture | null };
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = shadow;
    group.add(o);
    return o;
  };
  const loader = new THREE.TextureLoader();
  const picture = async (file: string) => {
    const t = keep(await loader.loadAsync(`/gallery/garden/${file}`));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /* ---------- Park, seen from the end of the walk ---------- */

  const park = keep(
    new THREE.ShaderMaterial({
      uniforms: { uDark, uReady, uPark, uEye: { value: eye } },
      side: THREE.DoubleSide,
      vertexShader: "varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: /* glsl */ `
        uniform float uDark; uniform float uReady; uniform sampler2D uPark; uniform vec3 uEye; varying vec3 vAt;
        void main() {
          vec3 d = normalize(vAt - uEye);
          float up = asin(clamp(d.y, -1.0, 1.0)) / 0.959931;
          // The seam of the panorama lies behind the visitor.
          vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, clamp(up * 0.5 + 0.5, 0.002, 0.998));
          vec3 day = mix(vec3(0.5, 0.58, 0.62), texture2D(uPark, uv).rgb, uReady);
          float sky = smoothstep(-0.02, 0.3, up);
          day *= mix(vec3(1.2), vec3(1.16, 1.06, 1.1), sky);
          day += vec3(0.12, 0.04, 0.05) * exp(-abs(up) * 5.0) * smoothstep(0.35, 0.7, dot(day, vec3(0.33))) * sky;
          float light = dot(day, vec3(0.3, 0.59, 0.11));
          // Evening: the same park after sunset, with a last band of rose on the horizon.
          vec3 eve = mix(day, vec3(light), 0.25) * vec3(0.44, 0.42, 0.54);
          float open = smoothstep(0.3, 0.75, light) * step(0.0, up);
          eve += open * mix(vec3(0.5, 0.26, 0.3), vec3(0.12, 0.11, 0.26), smoothstep(0.02, 0.5, up));
          gl_FragColor = vec4(mix(day, eve, uDark), 1.0);
        }`,
    }),
  );
  add(keep(new THREE.SphereGeometry(120, 64, 32)), park, eye.x, low, eye.z, false);
  const lawn = add(keep(new THREE.CircleGeometry(118, 96).rotateX(-Math.PI / 2)), park, eye.x, low - 0.03, eye.z, false);
  lawn.renderOrder = -1;
  const shade = keep(new THREE.ShadowMaterial({ color: "#0c1a08", opacity: 0.5 }));
  const under = add(keep(new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2)), shade, cx, low - 0.02, cz, false);
  under.receiveShadow = true;

  /* ---------- Paving ---------- */

  const R = 4.7;
  {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = phone ? 1024 : 2048;
    const c = canvas.getContext("2d")!;
    const s = canvas.width / (R * 2);
    c.translate(canvas.width / 2, canvas.width / 2);
    c.scale(s, s);
    c.fillStyle = "#b9aca3";
    c.fillRect(-R, -R, R * 2, R * 2);
    // Slabs in rings, each a little different.
    const rings = [0, 0.7, 1.7, 2.7, 3.7, R];
    for (let k = 0; k < rings.length - 1; k++) {
      const n = [1, 7, 14, 20, 28][k];
      for (let i = 0; i < n; i++) {
        const [a, b] = [((i + k * 0.3) / n) * Math.PI * 2, ((i + 1 + k * 0.3) / n) * Math.PI * 2];
        const t = 168 + rand() * 26;
        c.fillStyle = `rgb(${t + 8} ${t - 3} ${t - 9})`;
        c.beginPath();
        c.arc(0, 0, rings[k + 1] - 0.008, a + 0.006 / rings[k + 1], b - 0.006 / rings[k + 1]);
        c.arc(0, 0, rings[k] + (k ? 0.008 : 0), b - (k ? 0.006 / rings[k] : 0), a + (k ? 0.006 / rings[k] : 0), true);
        c.fill();
      }
    }
    // Grain and weathering.
    for (let i = 0; i < (phone ? 9000 : 26000); i++) {
      const v = rand();
      c.fillStyle = v < 0.5 ? `rgb(70 58 54 / ${0.05 + rand() * 0.14})` : `rgb(255 246 240 / ${0.05 + rand() * 0.16})`;
      const r = 0.003 + rand() * 0.011;
      c.fillRect((rand() - 0.5) * R * 2, (rand() - 0.5) * R * 2, r, r);
    }
    for (let i = 0; i < 46; i++) {
      const [x, y, r] = [(rand() - 0.5) * R * 2, (rand() - 0.5) * R * 2, 0.3 + rand() * 0.9];
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgb(84 72 62 / ${0.05 + rand() * 0.09})`);
      g.addColorStop(1, "rgb(84 72 62 / 0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    const map = keep(new THREE.CanvasTexture(canvas));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const slabs = lit(new S({ map, color: "#cfc4bd", roughness: 0.82, envMapIntensity: 0.5 }));
    add(keep(new THREE.CylinderGeometry(R, R, 0.06, 96)), slabs, cx, low - 0.03, cz, false).receiveShadow = true;
    const long = door - cz;
    const way = keep(new THREE.BoxGeometry(3.2, 0.06, long));
    const uv = way.attributes.uv;
    const p = way.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (R * 2), 0.5 + (p.getZ(i) / long) * 0.94);
    add(way, slabs, cx, low - 0.034, cz + long / 2, false).receiveShadow = true;
  }

  /* ---------- Benches: curved concrete with a polished granite top ---------- */

  const granite = lit(new THREE.MeshPhysicalMaterial({ color: "#2a2529", roughness: 0.16, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 }));
  const concrete = lit(new S({ color: "#a79b94", roughness: 0.9, envMapIntensity: 0.6 }));
  const curve = (inner: number, outer: number, a0: number, a1: number, h: number, bevel: number) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, outer - bevel, a0, a1, false);
    s.absarc(0, 0, inner + bevel, a1, a0, true);
    s.closePath();
    // Drawn flat, then laid down: the shape's +y becomes the way forward.
    return keep(new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 48 }).rotateX(-Math.PI / 2));
  };
  const reach = [0.2, 1.02];
  const strip = mosaics.band(3.2 * (reach[1] - reach[0]), 0.36);
  // A lotus of tiles in the middle of the circle.
  const lotus = mosaics.medallion(phone ? 1024 : 2048);
  const middle = add(keep(new THREE.CircleGeometry(1.75, 96).rotateX(-Math.PI / 2)), lotus, cx, low + 0.004, cz - 0.3, false);
  middle.receiveShadow = true;
  for (const side of [-1, 1]) {
    const [a0, a1] = side > 0 ? [Math.PI / 2 - reach[1], Math.PI / 2 - reach[0]] : [Math.PI / 2 + reach[0], Math.PI / 2 + reach[1]];
    add(curve(3.2, 3.78, a0 + 0.015, a1 - 0.015, 0.43, 0.012), concrete, cx, low + 0.012, cz);
    // The side towards the visitor is covered with mosaic.
    const span = a1 - a0 - 0.05;
    const front = keep(new THREE.CylinderGeometry(3.194, 3.194, 0.36, 48, 1, true, Math.PI - side * ((reach[0] + reach[1]) / 2) - span / 2, span));
    strip.side = THREE.BackSide;
    add(front, strip, cx, low + 0.235, cz, false).receiveShadow = true;
    add(curve(3.14, 3.84, a0, a1, 0.055, 0.012), granite, cx, low + 0.455, cz);
  }

  const at = new THREE.Vector3();

  /* ---------- Beds: small bushes with roses along the benches and the way ---------- */

  const bed: Bloom[] = [];
  const vinca: Place[] = [];
  const plant = (x: number, z: number) => {
    vinca.push({ x, y: low - 0.02, z, turn: rand() * 6.3, size: 1 + rand() * 0.6 });
    for (let k = 0; k < (phone ? 1 : 2); k++) {
      const a = rand() * 6.3;
      const to = new THREE.Vector3(Math.cos(a) * 0.5, 0.9, Math.sin(a) * 0.5 + 0.35).normalize();
      bed.push({ x: x + Math.cos(a) * 0.2, y: low + 0.16 + rand() * 0.24, z: z + Math.sin(a) * 0.2, to, size: 0.07 + rand() * 0.05, color: PETALS[Math.floor(rand() * PETALS.length)] });
    }
  };
  const PLANTS = phone ? 9 : 17;
  for (const side of [-1, 1]) {
    for (let i = 0; i < PLANTS; i++) {
      const a = 0.36 + (i / (PLANTS - 1)) * 1.05;
      plant(cx + side * Math.sin(a) * (4.25 + rand() * 0.3), cz - Math.cos(a) * (4.25 + rand() * 0.3));
    }
    for (let i = 0; i < PLANTS - 3; i++) plant(cx + side * (3.05 + rand() * 0.35), door - 0.6 - (i / (PLANTS - 4)) * (door - cz - 4.6));
  }
  group.add(florist(bed, 5, true));

  /* ---------- Tree: a trunk beside the circle and branches over it ---------- */

  const bark = lit(new S({ color: "#8d7a6c", roughness: 0.95, envMapIntensity: 0.4 }));
  const V = (x: number, y: number, z: number) => new THREE.Vector3(cx + x, low + y, cz + z);
  const limbs = [
    { r: 0.2, p: [V(-5.7, -0.1, -0.6), V(-5.5, 1.6, -0.7), V(-5.1, 3.4, -0.6), V(-4.2, 4.9, -0.7)] },
    { r: 0.085, p: [V(-5.1, 3.4, -0.6), V(-3.8, 4.5, -0.4), V(-2.5, 4.72, -0.6), V(-1.1, 4.62, -0.9), V(0.4, 4.7, -1)] },
    { r: 0.07, p: [V(-4.6, 4.3, -0.65), V(-3.4, 4.5, -1.7), V(-2.6, 4.3, -2.6), V(-1.9, 3.95, -3.2)] },
    { r: 0.06, p: [V(-4.2, 4.9, -0.7), V(-2.4, 5.2, 0.3), V(0.2, 5.15, 0), V(2.2, 4.85, -0.6), V(3.6, 4.35, -1.2)] },
    { r: 0.045, p: [V(1.6, 4.98, -0.4), V(2.6, 4.7, -1.3), V(3.2, 4.2, -2.2)] },
  ].map(({ r, p }) => ({ r, curve: new THREE.CatmullRomCurve3(p) }));
  for (const { r, curve: line } of limbs) {
    const g = keep(new THREE.TubeGeometry(line, 24, r, 10));
    const p = g.attributes.position;
    // Limbs get thinner towards their end.
    for (let i = 0; i < p.count; i++) {
      const k = Math.floor(i / 11) / 24;
      const c = line.getPointAt(k);
      at.fromBufferAttribute(p, i).sub(c).multiplyScalar(1 - k * 0.72).add(c);
      p.setXYZ(i, at.x, at.y, at.z);
    }
    g.computeVertexNormals();
    add(g, bark);
  }
  const frond = new THREE.PlaneGeometry(1, 0.55, 5, 2).translate(0.5, 0, 0);
  {
    const p = frond.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, -0.24 * p.getX(i) ** 2 + 0.25 * Math.abs(p.getY(i)));
    frond.computeVertexNormals();
    keep(frond);
  }
  const leaf = lit(new S({ color: "#dfe6cf", roughness: 0.7, side: THREE.DoubleSide, alphaTest: 0.42, envMapIntensity: 0.7 }));
  const patched = leaf.onBeforeCompile;
  leaf.onBeforeCompile = (shader, r) => {
    patched.call(leaf, shader, r);
    shader.uniforms.uClock = uClock;
    // A light wind moves the tips.
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uClock;").replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat gust = uClock * 1.1 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z;\ntransformed.z += (sin(gust) + 0.5 * sin(gust * 2.3)) * 0.05 * transformed.x;\n#endif",
    );
  };
  const FRONDS = phone ? 420 : 1100;
  const canopy = new THREE.InstancedMesh(frond, leaf, FRONDS);
  {
    const o = new THREE.Object3D();
    const tone = new THREE.Color();
    for (let i = 0; i < FRONDS; i++) {
      const { curve: line } = limbs[1 + (i % 4)];
      line.getPointAt(0.12 + 0.88 * rand() ** 0.8, at);
      // Sideways twigs carry the leaves out from the limb.
      const spread = 0.62;
      o.position.set(at.x + (rand() - 0.5) * spread * 1.4, at.y + (rand() - 0.62) * spread, at.z + (rand() - 0.5) * spread * 1.6);
      o.rotation.set((rand() - 0.5) * 1.2, rand() * Math.PI * 2, -0.35 - rand() * 1.05, "YZX");
      o.scale.setScalar(0.42 + rand() * 0.36);
      o.updateMatrix();
      canopy.setMatrixAt(i, o.matrix);
      canopy.setColorAt(i, tone.setScalar(0.62 + rand() * 0.45));
    }
  }
  canopy.castShadow = canopy.receiveShadow = true;
  canopy.frustumCulled = false;
  canopy.visible = false;
  group.add(canopy);

  function update(clock: number, night: number) {
    uDark.value = night;
    uClock.value = clock;
  }
  update(0, dark);

  /** Pictures and scans, sent to the graphics card before the visitor gets here. */
  async function load() {
    const [view, light, leaves, trunk] = await Promise.all([picture(phone ? "park-lite.jpg" : "park.jpg"), picture("park-light.jpg"), picture("leaf.webp"), picture("bark.jpg")]);
    view.wrapS = THREE.RepeatWrapping;
    view.generateMipmaps = false;
    view.minFilter = THREE.LinearFilter;
    uPark.value = view;
    uReady.value = 1;
    trunk.wrapS = trunk.wrapT = THREE.RepeatWrapping;
    trunk.repeat.set(2, 5);
    bark.map = trunk;
    leaf.map = leaves;
    light.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = keep(pmrem.fromEquirectangular(light)).texture;
    pmrem.dispose();
    for (const m of [granite, strip, lotus]) m.envMap = env;
    for (const m of [bark, leaf, granite, strip, lotus]) m.needsUpdate = true;
    for (const t of [view, leaves, trunk]) renderer.initTexture(t);
    canopy.visible = true;
    const beds = await createFurnisher((raw) => lit(new S({ map: raw.map, normalMap: raw.normalMap, roughness: 0.65, side: THREE.DoubleSide, envMapIntensity: 0.6 })), keep)("vinca", vinca);
    beds.traverse((b) => {
      b.castShadow = false;
    });
    group.add(beds);
    return { granite };
  }
  return { group, update, load, granite };
}
