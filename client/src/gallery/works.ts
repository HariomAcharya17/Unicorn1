import { awards, education, experience, pages, papers, projects } from "../data";
import type { CoverName, Metric, Paper } from "../data";

type Ctx = CanvasRenderingContext2D;

/** Something hanging on the wall. */
export interface Work {
  title: string;
  /** Small line under the title on the wall label. */
  note: string;
  text: string;
  figure?: string;
  link: { label: string; href: string };
  /** Width divided by height. */
  shape: number;
  /** Projects are shown as a hologram of this kind. */
  hologram?: CoverName;
  /** Research is shown as printed sheets: the pages of one paper, or the first pages of several. */
  papers?: Paper[];
  /** Photos and certificates get a dark frame and a white mount. */
  framed?: boolean;
  /** Draws the picture; the promise settles once it is complete. */
  paint: (c: Ctx, width: number, height: number) => void | Promise<void>;
}

/** A part of the wall: big lettering, then its works. */
export interface Room {
  id: string;
  heading: string;
  lines: string[];
  /** Small gilded lines high on the wall, spread over the room. */
  carved: string[];
  path: string;
  works: Work[];
}

/** A photo that fills its frame. */
const fullPhoto = (name: string) => async (c: Ctx, w: number, h: number) => {
  const image = new Image();
  image.src = `/gallery/works/${name}.jpg`;
  try {
    await image.decode();
  } catch {
    return;
  }
  const scale = Math.max(w / image.width, h / image.height);
  c.drawImage(image, (w - image.width * scale) / 2, (h - image.height * scale) / 2, image.width * scale, image.height * scale);
};

const photo = (src: string) => async (c: Ctx, w: number, h: number) => {
  c.fillStyle = "#fbfaf7";
  c.fillRect(0, 0, w, h);
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
  } catch {
    return; // The mount stays empty if a photo is missing.
  }
  const pad = Math.min(w, h) * 0.05;
  const scale = Math.min((w - pad * 2) / image.width, (h - pad * 2) / image.height);
  c.drawImage(image, (w - image.width * scale) / 2, (h - image.height * scale) / 2, image.width * scale, image.height * scale);
};

/** Her photo in a round opening cut into a cream mount. */
async function portrait(c: Ctx, w: number, h: number) {
  c.fillStyle = "#efe8db";
  c.fillRect(0, 0, w, h);
  const image = new Image();
  image.src = "/charmi.jpg";
  try {
    await image.decode();
  } catch {
    return;
  }
  const r = Math.min(w, h) * 0.43;
  c.save();
  c.beginPath();
  c.arc(w / 2, h / 2, r, 0, 7);
  c.clip();
  c.drawImage(image, w / 2 - r, h / 2 - r, r * 2, r * 2);
  c.restore();
  // The cut edge of the mount.
  c.strokeStyle = "#ffffff";
  c.lineWidth = w * 0.008;
  c.beginPath();
  c.arc(w / 2, h / 2, r, 0, 7);
  c.stroke();
  c.strokeStyle = "rgb(60 40 30 / 0.35)";
  c.lineWidth = w * 0.002;
  c.beginPath();
  c.arc(w / 2, h / 2, r - w * 0.004, 0, 7);
  c.stroke();
}

/** The first page of her resume, set from the same data as the site. */
function resume(c: Ctx, w: number, h: number) {
  const u = w / 100;
  c.fillStyle = "#fdfcf9";
  c.fillRect(0, 0, w, h);
  let y = 13 * u;
  const line = (text: string, size: number, weight = 400, color = "#2a2624", x = 8) => {
    c.fillStyle = color;
    c.font = `${weight} ${size * u}px "Geist", system-ui, sans-serif`;
    c.fillText(text, x * u, y, (92 - x) * u);
  };
  line("Charmi Padh", 8.5, 600);
  y += 5.5 * u;
  line("Machine learning researcher and computer engineering student", 2.9, 400, "#6b625c");
  const part = (title: string, rows: [string, string][]) => {
    y += 8 * u;
    line(title, 3.6, 600, "#8a6124");
    c.fillStyle = "#d8c7a6";
    c.fillRect(8 * u, y + 1.6 * u, 84 * u, 0.25 * u);
    y += 1.4 * u;
    for (const [a, b] of rows) {
      y += 5 * u;
      line(a, 3, 600);
      y += 3.6 * u;
      line(b, 2.5, 400, "#6b625c");
    }
  };
  part("Experience", experience.slice(0, 3).map((e) => [e.org, `${e.role}, ${e.period}`]));
  part("Education", [[education.role, `${education.org}, ${education.period}`]]);
  part("Published papers", papers.filter((p) => p.doi).map((p) => [p.title, p.venue]));
}

const figure = (m?: Metric) => m && `${m.prefix ?? ""}${m.label.startsWith("Research grant") ? m.value.toLocaleString("en-IN") : m.value}${m.suffix ?? ""} ${m.label}`;
const paper = (title: string, name: CoverName): Work => {
  const p = papers.find((x) => x.title === title)!;
  return {
    title,
    note: p.venue,
    text: p.summary,
    link: p.doi ? { label: "Read the paper", href: `https://doi.org/${p.doi}` } : { label: "See all research", href: "/research" },
    shape: 1.2 / 1.56,
    papers: [p],
    paint: fullPhoto(name),
  };
};
const published = papers.filter((p) => p.doi);
const blurb = (id: string) => pages.find((p) => p.id === id)!.blurb;

export const rooms: Room[] = [
  {
    id: "about",
    heading: "Charmi Padh",
    carved: ["Created by Charmi Padh", "Vision, speech and AI safety"],
    lines: ["Machine learning researcher.", "Builds AI that sees, learns and protects."],
    path: "/about",
    works: [
      {
        title: "Charmi",
        note: "Computer engineering, LDRP-ITR",
        text: "Machine learning researcher in Gandhinagar, India. I work on vision, speech, edge devices and AI safety.",
        link: { label: "About me", href: "/about" },
        shape: 1,
        framed: true,
        paint: portrait,
      },
      {
        title: "Machines that see",
        note: "Computer vision",
        text: "Does the model still work on data it has never seen? That question runs through all of my research.",
        link: { label: "See my research", href: "/research" },
        shape: 1.3,
        paint: fullPhoto("eye"),
      },
    ],
  },
  {
    id: "projects",
    heading: "Projects",
    carved: ["Created by Charmi Padh", "Tested on data it has never seen", "Vision, speech and the edge", "Created by Charmi Padh"],
    lines: [blurb("projects")],
    path: "/projects",
    works: projects.map((p) => ({
      title: p.title,
      note: p.kind,
      text: p.summary,
      figure: figure(p.metrics[0]),
      link: { label: "Read the case study", href: `/projects/${p.slug}` },
      shape: 1.62,
      hologram: p.cover,
      paint: fullPhoto(p.cover),
    })),
  },
  {
    id: "research",
    heading: "Research",
    carved: ["Written by Charmi Padh", "One question, many papers", "Does it still work outside the lab?"],
    lines: [blurb("research")],
    path: "/research",
    works: [
      paper("Quantum Simulation Tools", "atom"),
      paper("Deepfake Detection", "face"),
      paper("PharmaADR-AI", "pill"),
      {
        title: "Published papers",
        note: `${published.length} so far, with IEEE and Springer`,
        text: `Published so far: ${published.map((p) => `${p.title} (${p.venue})`).join("; ")}.`,
        link: { label: "See all research", href: "/research" },
        shape: 1.2 / 1.56,
        papers: published,
        paint: fullPhoto("network"),
      },
    ],
  },
  {
    id: "experience",
    heading: "Experience",
    carved: ["From gasifier data to plasma"],
    lines: [blurb("experience")],
    path: "/experience",
    works: experience
      .filter((e) => e.photo || e.org.includes("Plasma"))
      .map((e) => ({
        title: e.org,
        note: `${e.role}, ${e.period}`,
        text: e.detail[0],
        link: { label: "See my experience", href: "/experience" },
        shape: 1.42,
        framed: Boolean(e.photo),
        paint: e.photo ? photo(e.photo.src) : fullPhoto("plasma"),
      })),
  },
  {
    id: "certificates",
    heading: "Certificates",
    carved: ["Earned by Charmi Padh", "Talks, grants and hackathons"],
    lines: [blurb("certificates")],
    path: "/certificates",
    works: awards.flatMap((a) => {
      const shot = a.photos?.find((p) => /certificate/i.test(p.src)) ?? a.photos?.[0];
      return shot ? [{ title: a.title, note: a.detail.split(/[,.]/)[0], text: a.detail, link: { label: "See certificates", href: "/certificates" }, shape: 1.42, framed: true, paint: photo(shot.src) }] : [];
    }),
  },
  {
    id: "contact",
    heading: "Say hello",
    carved: ["Created by Charmi Padh"],
    lines: [blurb("contact")],
    path: "/contact",
    works: [
      {
        title: "Resume",
        note: blurb("resume"),
        text: "Experience, education, papers and skills on one page, with a PDF to download.",
        link: { label: "Open my resume", href: "/resume" },
        shape: 0.75,
        paint: resume,
      },
    ],
  },
];

export interface Stop {
  room: number;
  work?: Work;
  number: number;
  /** On the way to the next room: what the visitor is doing. */
  passage?: string;
}

/** The whole walk in order: each room's lettering, its works, then the way to the next room. */
export const stops: Stop[] = rooms.flatMap((room, r) => {
  const next = rooms[r + 1];
  const on = `To ${next?.heading}`;
  const ways: Record<string, string[]> = { about: ["To the stairs", "Down the stairs", on], research: ["Behind the books", "Through the passage", on], contact: [room.heading, "Charmi, working outside"] };
  const way = ways[room.id] ?? [on];
  return [{ room: r, number: 0 }, ...room.works.map((work) => ({ room: r, work, number: 0 })), ...way.map((passage) => ({ room: r, number: 0, passage }))];
});
let count = 0;
for (const s of stops) if (s.work) s.number = ++count;
export const workCount = count;
