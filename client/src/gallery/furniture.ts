import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/*
 * Scanned objects and plants, from Poly Haven (CC0): see README.md.
 * Every piece is loaded once and drawn at all its places together.
 */
export type Piece =
  | "plant" | "vinca" | "lily" | "calathea" | "fern" | "shrub" | "succulent"
  | "books" | "notebook" | "lamp" | "clock" | "pens" | "cabinet" | "extinguisher" | "camera"
  | "car" | "microscope" | "lab" | "circuit" | "bust" | "register";

export interface Place {
  x: number;
  y: number;
  z: number;
  turn: number;
  size?: number;
}

type Keep = <T extends { dispose: () => void }>(x: T) => T;

export function createFurnisher(finish: (m: THREE.MeshStandardMaterial) => THREE.Material, keep: Keep) {
  const loader = new GLTFLoader();
  const loaded = new Map<Piece, Promise<THREE.Group>>();
  const finished = new Map<THREE.Material, THREE.Material>();
  return async (piece: Piece, places: Place[]) => {
    if (!loaded.has(piece)) loaded.set(piece, loader.loadAsync(`/gallery/furniture/${piece}.gltf`).then(({ scene }) => scene));
    const scene = await loaded.get(piece)!;
    scene.updateMatrixWorld(true);
    const group = new THREE.Group();
    const spot = new THREE.Object3D();
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const raw = o.material as THREE.MeshStandardMaterial;
      if (!finished.has(raw)) {
        for (const map of [raw.map, raw.normalMap, raw.roughnessMap, raw.metalnessMap]) if (map) keep(map);
        finished.set(raw, finish(raw));
      }
      const all = new THREE.InstancedMesh(keep(o.geometry as THREE.BufferGeometry), finished.get(raw)!, places.length);
      places.forEach((p, k) => {
        spot.position.set(p.x, p.y, p.z);
        spot.rotation.set(0, p.turn, 0);
        spot.scale.setScalar(p.size ?? 1);
        spot.updateMatrix();
        all.setMatrixAt(k, spot.matrix.clone().multiply(o.matrixWorld));
      });
      all.castShadow = !raw.transparent;
      all.receiveShadow = true;
      all.frustumCulled = false;
      group.add(all);
    });
    return group;
  };
}
