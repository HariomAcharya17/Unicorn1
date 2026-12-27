import * as THREE from "three";
import type { Paper } from "../data";

/*
 * Research papers as large printed sheets. They lie in a stack on their stand, and rise into an open
 * fan when the visitor comes near.
 */
type Keep = <T extends { dispose: () => void }>(x: T) => T;
export const SHEET = { w: 1.2, h: 1.56 };
const [W, H] = [1000, 1300];
const SERIF = '"Times New Roman", Times, serif';

function lines(c: CanvasRenderingContext2D, text: string, width: number) {
  const out = [""];
  for (const word of text.split(" ")) {
    const next = `${out[out.length - 1]} ${word}`.trim();
    if (c.measureText(next).width > width && out[out.length - 1]) out.push(word);
    else out[out.length - 1] = next;
  }
  return out;
}
/** Body text too small to read, as grey lines. */
function body(c: CanvasRenderingContext2D, x: number, y: number, w: number, bottom: number, seed: number) {
  c.fillStyle = "#b9b6b2";
  for (let k = 0; y < bottom; k++, y += 17) c.fillRect(x + (k % 9 === 0 ? 18 : 0), y, (k % 9 === 8 ? 0.35 + ((seed * 37 + k * 13) % 50) / 100 : 1) * w - (k % 9 === 0 ? 18 : 0), 6);
}
async function figure(c: CanvasRenderingContext2D, cover: string, x: number, y: number, w: number, h: number) {
  const image = new Image();
  image.src = `/gallery/works/${cover}.jpg`;
  try {
    await image.decode();
  } catch {
    return;
  }
  const k = Math.max(w / image.width, h / image.height);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(image, x + (w - image.width * k) / 2, y + (h - image.height * k) / 2, image.width * k, image.height * k);
  c.restore();
  c.strokeStyle = "#8a8580";
  c.lineWidth = 1.5;
  c.strokeRect(x, y, w, h);
}
function blank(c: CanvasRenderingContext2D) {
  c.fillStyle = "#fdfcfa";
  c.fillRect(0, 0, W, H);
  c.textAlign = "left";
}

/** The first page, set from what is known about the paper; the rest of the text is only hinted at. */
export async function firstPage(c: CanvasRenderingContext2D, p: Paper) {
  blank(c);
  c.fillStyle = "#6a6560";
  c.font = `italic 25px ${SERIF}`;
  c.fillText(p.venue, 70, 66);
  c.fillRect(70, 82, W - 140, 1.5);
  c.fillStyle = "#17151a";
  c.textAlign = "center";
  c.font = `600 64px ${SERIF}`;
  c.fillText(p.title, W / 2, 168, W - 140);
  c.font = `35px ${SERIF}`;
  let y = 218;
  for (const t of lines(c, p.full, W - 190)) {
    c.fillText(t, W / 2, y);
    y += 41;
  }
  if (p.authors) {
    c.font = `italic 27px ${SERIF}`;
    c.fillStyle = "#4c474c";
    for (const t of lines(c, p.authors.join(", "), W - 200)) {
      c.fillText(t, W / 2, y + 14);
      y += 34;
    }
  }
  y += 48;
  c.textAlign = "left";
  c.fillStyle = "#17151a";
  c.font = `600 30px ${SERIF}`;
  c.fillText("Summary", 70, y);
  c.font = `30px ${SERIF}`;
  y += 40;
  for (const t of lines(c, p.summary, W - 140)) {
    c.fillText(t, 70, y);
    y += 37;
  }
  y += 14;
  for (const f of p.findings) {
    for (const [k, t] of lines(c, f, W - 190).entries()) {
      if (!k) c.fillText("•", 78, y);
      c.fillText(t, 108, y);
      y += 37;
    }
  }
  y += 12;
  const tall = Math.min(330, H - y - 190);
  await figure(c, p.cover, 70, y, W - 140, tall);
  y += tall + 26;
  body(c, 70, y, 412, H - 70, 3);
  body(c, 518, y, 412, H - 70, 5);
}
/** An inner page: two columns, with the figure in one of them. */
export async function innerPage(c: CanvasRenderingContext2D, p: Paper, page: number) {
  blank(c);
  c.fillStyle = "#6a6560";
  c.font = `italic 24px ${SERIF}`;
  c.fillText(p.title, 70, 60);
  c.textAlign = "right";
  c.fillText(String(page), W - 70, 60);
  c.fillRect(70, 76, W - 140, 1.5);
  const left = page % 2 === 0;
  await figure(c, p.cover, left ? 70 : 518, 110, 412, 290);
  body(c, left ? 70 : 518, 440, 412, H - 70, page);
  body(c, left ? 518 : 70, 112, 412, H - 70, page + 4);
}

const FAN = [
  { x: 0, y: 0, z: 0, turn: 0, roll: 0 },
  { x: 0.62, y: -0.02, z: -0.16, turn: -0.3, roll: -0.035 },
  { x: -0.62, y: -0.02, z: -0.17, turn: 0.3, roll: 0.035 },
  { x: 1.02, y: -0.06, z: -0.46, turn: -0.62, roll: -0.07 },
  { x: -1.02, y: -0.06, z: -0.47, turn: 0.62, roll: 0.07 },
];
const ease = (k: number) => 1 - (1 - k) ** 3;

/** Up to five sheets; `rest` is the height of the stand below the middle of the front page. */
export function createManuscript(pages: { map: THREE.Texture }[], rest: number, lit: <T extends THREE.MeshStandardMaterial>(m: T) => T, keep: Keep) {
  const group = new THREE.Group();
  const g = keep(new THREE.PlaneGeometry(SHEET.w, SHEET.h, 14, 10));
  const p = g.attributes.position;
  // Paper is never quite flat.
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * (p.getX(i) / SHEET.w) ** 2 + 0.03 * Math.max(0, -p.getX(i) / SHEET.w - 0.2) * (0.5 - p.getY(i) / SHEET.h));
  g.computeVertexNormals();
  const backs = lit(new THREE.MeshStandardMaterial({ color: "#f3f0ec", roughness: 0.9, side: THREE.BackSide }));
  const sheets = pages.map(({ map }) => {
    const o = new THREE.Mesh(g, lit(new THREE.MeshStandardMaterial({ map, roughness: 0.85, envMapIntensity: 0.6 })));
    o.castShadow = o.receiveShadow = true;
    o.add(new THREE.Mesh(g, backs));
    group.add(o);
    return o;
  });
  const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const open = new THREE.Quaternion();
  const turn = new THREE.Euler();
  function update(grow: number, clock: number) {
    sheets.forEach((o, i) => {
      const f = FAN[i];
      const k = ease(THREE.MathUtils.clamp(grow * 1.7 - i * 0.16, 0, 1));
      const air = Math.sin(clock * 0.9 + i * 1.7) * 0.012;
      turn.set(Math.sin(clock * 0.7 + i) * 0.008, f.turn + air, f.roll);
      o.quaternion.copy(lying).slerp(open.setFromEuler(turn), k);
      const lift = Math.sin(k * Math.PI) * 0.22;
      o.position.set(f.x * k, THREE.MathUtils.lerp(-rest + 0.02 + (5 - i) * 0.008, f.y + air * 0.8, k) + lift * 0.4, THREE.MathUtils.lerp(0.02 * i, f.z, k) + lift);
      o.scale.setScalar(THREE.MathUtils.lerp(0.56, 1, k));
    });
  }
  update(0, 0);
  return { group, front: sheets[0], update };
}
export type Manuscript = ReturnType<typeof createManuscript>;
