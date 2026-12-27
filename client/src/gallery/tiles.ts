import * as THREE from "three";

/*
 * A picture made of small tiles. Apart, they drift overhead as a twisting ribbon; when the visitor
 * comes near they pour down and close into the picture.
 */
export function createTiles(map: THREE.Texture, w: number, h: number, nx: number, ny: number, keep: <T extends { dispose: () => void }>(x: T) => T) {
  const g = keep(new THREE.InstancedBufferGeometry());
  const plane = new THREE.PlaneGeometry(1, 1);
  g.index = plane.index;
  g.setAttribute("position", plane.attributes.position);
  g.setAttribute("uv", plane.attributes.uv);
  const cells: number[] = [];
  let seed = 7;
  for (let i = 0; i < nx * ny; i++) cells.push(i % nx, Math.floor(i / nx), (seed = (seed * 16807) % 2147483647) / 2147483647);
  g.setAttribute("cell", new THREE.InstancedBufferAttribute(new Float32Array(cells), 3));
  g.instanceCount = nx * ny;
  const uniforms = { uMap: { value: map }, uSize: { value: new THREE.Vector2(w, h) }, uGrid: { value: new THREE.Vector2(nx, ny) }, uTime: { value: 0 }, uGrow: { value: 0 }, uLight: { value: 1 } };
  const material = keep(
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec3 cell;
        uniform vec2 uSize, uGrid; uniform float uTime, uGrow;
        varying vec2 vUv; varying vec3 vN; varying float vHome;
        mat3 spin(vec3 k, float a) {
          float c = cos(a), s = sin(a); vec3 t = k * (1.0 - c);
          return mat3(t.x * k + vec3(c, s * k.z, -s * k.y), t.y * k + vec3(-s * k.z, c, s * k.x), t.z * k + vec3(s * k.y, -s * k.x, c));
        }
        void main() {
          vec2 at = (cell.xy + 0.5) / uGrid;
          // The picture closes from the middle outwards.
          float wait = length(at - 0.5) * 0.55 + cell.z * 0.3;
          float go = clamp(uGrow * 1.75 - wait, 0.0, 1.0);
          go = go * go * (3.0 - 2.0 * go);
          vHome = go;
          float along = fract(cell.z + uTime * 0.018);
          float lane = (fract(cell.z * 57.0) - 0.5) * 0.75;
          float twist = along * 9.0 + uTime * 0.35;
          vec3 away = vec3((along - 0.5) * 5.6, 2.25 + sin(along * 6.283 + uTime * 0.4) * 0.22 + lane * sin(twist), -0.5 + lane * cos(twist));
          vec3 home = vec3((at - 0.5) * uSize, 0.0);
          float arc = sin(go * 3.14159);
          vec3 middle = mix(away, home, go) + arc * vec3(sin(cell.z * 40.0) * 0.55, 0.12 * cos(cell.z * 23.0), 0.65 + 0.4 * sin(cell.z * 71.0));
          vec3 axis = normalize(vec3(sin(cell.z * 90.0), 1.2, cos(cell.z * 60.0)));
          mat3 r = spin(axis, (1.0 - go) * (cell.z * 6.0 + uTime * 0.7 + 3.0));
          float ends = smoothstep(0.0, 0.08, along) * smoothstep(1.0, 0.92, along);
          vec2 tile = uSize / uGrid * mix(0.8 * ends, 1.004, go);
          vN = normalMatrix * (r * vec3(0.0, 0.0, 1.0));
          vUv = (cell.xy + uv) / uGrid;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(middle + r * vec3(position.xy * tile, 0.0), 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap; uniform float uLight; varying vec2 vUv; varying vec3 vN; varying float vHome;
        void main() {
          vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
          float shine = pow(max(dot(n, normalize(vec3(0.3, 0.75, 0.6))), 0.0), 14.0);
          vec3 pearl = mix(vec3(0.8, 0.36, 0.52), vec3(0.4, 0.3, 0.82), 0.5 + 0.5 * n.x);
          pearl = mix(pearl, vec3(0.95, 0.66, 0.3), 0.35 + 0.35 * n.y);
          vec3 loose = pearl * (0.6 + 0.4 * abs(n.z)) + shine * 1.1;
          vec3 c = gl_FrontFacing ? texture2D(uMap, vUv).rgb * 0.92 : pearl * 0.8;
          gl_FragColor = vec4(mix(loose, c, smoothstep(0.55, 0.97, vHome)) * uLight, 1.0);
        }`,
    }),
  );
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    update: (clock: number, grow: number, light: number) => {
      uniforms.uTime.value = clock;
      uniforms.uGrow.value = grow;
      uniforms.uLight.value = light;
    },
  };
}
