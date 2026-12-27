import * as THREE from "three";
import { SHAPES } from "./shapes";
import type { ShapeName } from "./shapes";

/** Three colours per shape, from its quiet parts to its bright ones. */
const COLORS: Record<ShapeName, [string, string, string]> = {
  eye: ["#ff93a4", "#ffc9b0", "#fff0ea"],
  network: ["#d08cf0", "#ffb0d0", "#fff0f8"],
  atom: ["#9d8cff", "#e0a6ff", "#ffd3ea"],
  stairs: ["#ff6f7d", "#ffb08a", "#ffeedd"],
  medal: ["#c792ff", "#ffb3c8", "#fff0d8"],
  skyline: ["#f08fb0", "#ffc4b4", "#fff2ee"],
  globe: ["#8fd49a", "#ffb4cc", "#ffffff"],
};
/** A resting tilt, so flat and deep shapes both read well. */
const TILT: Record<ShapeName, [number, number]> = { eye: [0, -0.22], network: [0.1, -0.45], atom: [0.15, -0.3], stairs: [0.24, 0], medal: [0, -0.35], skyline: [0.2, -0.45], globe: [0.2, 0] };

export interface Field {
  resize: () => void;
  /** Pointer inside the header, from -1 to 1. */
  point: (x: number, y: number) => void;
  /** 0 when the header fills the screen, 1 when it has scrolled away. */
  leave: (amount: number) => void;
  frame: (dt: number) => void;
  dispose: () => void;
}

/** Thousands of points that fly in and settle into a shape. Throws when the browser has no WebGL. */
export function createField(canvas: HTMLCanvasElement, name: ShapeName, moving: boolean): Field {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  const small = canvas.clientWidth < 700;
  const count = small ? 7000 : 17000;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.z = 5.4;

  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const goal = new Float32Array(count * 3);
  const start = new Float32Array(count * 3);
  const extra = new Float32Array(count * 3);
  let n = 0;
  SHAPES[name](
    (x, y, z, tone) => {
      goal.set([x, y, z], n * 3);
      const a = random() * Math.PI * 2;
      const far = 2 + random() * 3;
      start.set([Math.cos(a) * far * 1.5, Math.sin(a) * far, (random() - 0.5) * 5], n * 3);
      extra.set([Math.max(0, Math.min(1, tone)), random(), random()], n * 3);
      n++;
    },
    count,
    random,
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(goal, 3));
  geometry.setAttribute("aStart", new THREE.BufferAttribute(start, 3));
  geometry.setAttribute("aExtra", new THREE.BufferAttribute(extra, 3));
  const u = {
    uTime: { value: 0 },
    uIn: { value: moving ? 0 : 1 },
    uOut: { value: 0 },
    uSize: { value: 1 },
    uAspect: { value: 1 },
    uPointer: { value: new THREE.Vector2(9, 9) },
    uA: { value: new THREE.Color(COLORS[name][0]).convertLinearToSRGB() },
    uB: { value: new THREE.Color(COLORS[name][1]).convertLinearToSRGB() },
    uC: { value: new THREE.Color(COLORS[name][2]).convertLinearToSRGB() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aStart;
      attribute vec3 aExtra; // Tone, and two random numbers.
      uniform float uTime, uIn, uOut, uSize, uAspect;
      uniform vec2 uPointer;
      uniform vec3 uA, uB, uC;
      varying vec3 vColor;
      varying float vLight;
      void main() {
        float k = clamp(uIn * 1.7 - aExtra.y * 0.7, 0.0, 1.0);
        k = 1.0 - pow(1.0 - k, 4.0);
        float gone = uOut * uOut * (0.4 + aExtra.z);
        vec3 p = mix(aStart, position, k);
        p += 0.012 * sin(uTime * (0.6 + aExtra.y) + aExtra.z * 40.0 + position.yzx * 5.0);
        p += (aStart * 0.35 + vec3(0.0, 1.2, 0.0)) * gone;
        vec4 eye = modelViewMatrix * vec4(p, 1.0);
        vec4 at = projectionMatrix * eye;
        // Points step aside for the pointer.
        vec2 away = at.xy / at.w - uPointer;
        away.x *= uAspect;
        float push = exp(-dot(away, away) * 16.0);
        at.xy += normalize(away + 0.0001) * vec2(1.0 / uAspect, 1.0) * push * 0.16 * at.w;
        gl_Position = at;
        float twinkle = 0.75 + 0.25 * sin(uTime * (1.0 + aExtra.z * 2.0) + aExtra.y * 60.0);
        gl_PointSize = uSize * (0.55 + aExtra.z * 0.9 + push * 1.6) * (5.4 / -eye.z);
        vColor = aExtra.x < 0.5 ? mix(uA, uB, aExtra.x * 2.0) : mix(uB, uC, aExtra.x * 2.0 - 1.0);
        vLight = twinkle * (0.3 + 0.7 * k) * (1.0 - uOut) * smoothstep(-7.4, -4.2, eye.z);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vLight;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vColor, smoothstep(0.5, 0.12, d) * vLight * 0.85);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  const holder = new THREE.Group();
  holder.add(points);
  scene.add(holder);

  let time = 20;
  let out = 0;
  let dirty = true;
  const to = { x: 0, y: 0 };
  const eye = { x: 0, y: 0 };
  return {
    resize: () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = u.uAspect.value = w / h;
      camera.updateProjectionMatrix();
      u.uSize.value = ratio * Math.max(1.7, h / 290);
      // Right of the title on wide screens, above it on phones.
      const half = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const wide = camera.aspect > 1.1;
      holder.position.set(wide ? half * camera.aspect * 0.42 : 0, wide ? 0 : half * 0.34, 0);
      holder.scale.setScalar(wide ? Math.min(1.05, (half * camera.aspect) / 2.9) : Math.min(0.62, (half * camera.aspect) / 1.5));
      dirty = true;
    },
    point: (x, y) => {
      to.x = x;
      to.y = y;
      u.uPointer.value.set(x, -y);
    },
    leave: (amount) => {
      out = amount;
      dirty = true;
    },
    frame: (dt) => {
      if (!moving && !dirty) return;
      dirty = false;
      if (moving) {
        time += dt;
        u.uIn.value = Math.min(1, u.uIn.value + dt / 2.1);
        eye.x += (to.x - eye.x) * Math.min(1, dt * 3);
        eye.y += (to.y - eye.y) * Math.min(1, dt * 3);
      }
      u.uTime.value = time;
      u.uOut.value = out;
      const [x, y] = TILT[name];
      points.rotation.y = name === "stairs" ? time * 0.16 : y + Math.sin(time * 0.25) * 0.2;
      holder.rotation.set(x + eye.y * 0.18, eye.x * 0.35, 0);
      renderer.render(scene, camera);
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
