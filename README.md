<p align="center"><a href="https://charmipadh.me"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/banner-dark.svg"><img src=".github/readme/banner-light.svg" width="100%" alt="Charmi Padh, machine learning researcher and engineer. Computer vision, speech and edge AI, tested on data the models have never seen."></picture></a></p>

<p align="center">
<a href="https://charmipadh.me"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/btn-visit-site-dark.svg"><img src=".github/readme/btn-visit-site-light.svg" width="124" alt="Visit site"></picture></a>
<a href="https://charmipadh.me/resume"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/btn-resume-dark.svg"><img src=".github/readme/btn-resume-light.svg" width="105" alt="Resume"></picture></a>
<a href="https://scholar.google.com/citations?user=v6bOJ5wAAAAJ"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/btn-google-scholar-dark.svg"><img src=".github/readme/btn-google-scholar-light.svg" width="144" alt="Google Scholar"></picture></a>
<a href="https://www.linkedin.com/in/charmi-padh"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/btn-linkedin-dark.svg"><img src=".github/readme/btn-linkedin-light.svg" width="108" alt="LinkedIn"></picture></a>
<a href="mailto:charmi.padh030206@gmail.com"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/btn-email-dark.svg"><img src=".github/readme/btn-email-light.svg" width="88" alt="Email"></picture></a>
</p>

This is the source of **[charmipadh.me](https://charmipadh.me)**, the portfolio of Charmi Padh, a computer engineering student at LDRP-ITR in Gandhinagar, India. The home page is a building you walk through by scrolling. Each part of her work has its own 3D room, and each room has a full page behind it.

<p align="center"><a href="https://charmipadh.me"><img src=".github/readme/walk.webp" width="100%" alt="A walk through the site: the entrance hall, project holograms, the research library, the experience hall, certificates and the garden"></a></p>

## The rooms

<table>
<tr>
<td width="33%" valign="top"><a href="https://charmipadh.me/about"><img src=".github/readme/room-about.webp" width="100%" alt="The About room"></a><br><b><a href="https://charmipadh.me/about">About</a></b><br><sub>A sunlit hall with her photo and Charmi at work.</sub></td>
<td width="33%" valign="top"><a href="https://charmipadh.me/projects"><img src=".github/readme/room-projects.webp" width="100%" alt="The Projects room"></a><br><b><a href="https://charmipadh.me/projects">Projects</a></b><br><sub>Eight holograms, each in front of its own scene.</sub></td>
<td width="33%" valign="top"><a href="https://charmipadh.me/research"><img src=".github/readme/room-research.webp" width="100%" alt="The Research room"></a><br><b><a href="https://charmipadh.me/research">Research</a></b><br><sub>A library where papers open like a fan.</sub></td>
</tr>
<tr>
<td width="33%" valign="top"><a href="https://charmipadh.me/experience"><img src=".github/readme/room-experience.webp" width="100%" alt="The Experience room"></a><br><b><a href="https://charmipadh.me/experience">Experience</a></b><br><sub>A moving sculpture of hanging spheres.</sub></td>
<td width="33%" valign="top"><a href="https://charmipadh.me/certificates"><img src=".github/readme/room-certificates.webp" width="100%" alt="The Certificates room"></a><br><b><a href="https://charmipadh.me/certificates">Certificates</a></b><br><sub>Small tiles fly in and form each certificate.</sub></td>
<td width="33%" valign="top"><a href="https://charmipadh.me/contact"><img src=".github/readme/room-contact.webp" width="100%" alt="The Contact room"></a><br><b><a href="https://charmipadh.me/contact">Contact</a></b><br><sub>A garden, a laptop and a cup of coffee.</sub></td>
</tr>
</table>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/line-dark.svg"><img src=".github/readme/line-light.svg" width="100%" alt=""></picture></p>

## Results

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/results-dark.svg"><img src=".github/readme/results-light.svg" width="100%" alt="Reported accuracy. SecureSamvaad 96.09 percent. Prompt-Injection Guard 98.32 percent. SecurePark about 80 percent. TrafficEye 71 percent."></picture></p>

<sub>Each figure comes from a different dataset, so they cannot be compared with each other. The method and data behind each one are in the <a href="https://charmipadh.me/projects">case studies</a>.</sub>

## Publications

| Paper | About | Published in |
| :-- | :-- | :-- |
| [**SecureSamvaad**](https://doi.org/10.1109/CICON71191.2026.11822839) | Detects telecom fraud during the call, from voice and words together | IEEE CICON, 2026 |
| [**SecurePark**](https://doi.org/10.1109/CICON71191.2026.11823076) | Watches two parking slots with one magnetic sensor | IEEE CICON, 2026 |
| [**Quantum Simulation Tools**](https://doi.org/10.1007/978-981-95-6276-3_7) | Surveys platforms such as Qiskit, Cirq and Azure Quantum | Springer, 2026 |
| [**TrafficEye**](https://doi.org/10.1109/AIMV66517.2025.11203522) | Compares four YOLO models on Indian road footage | IEEE AIMV, 2025 |
| **Deepfake Detection** | Tests face-swap detectors case by case | Under review |
| **PharmaADR-AI** | Predicts adverse reactions to opioids and explains each prediction | Under review |

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/line-dark.svg"><img src=".github/readme/line-light.svg" width="100%" alt=""></picture></p>

## How it is built

**React 19**, **TypeScript 6**, **Vite 7**, **Tailwind CSS 4** and **three.js**. There is no backend: all content comes from one typed file.

```mermaid
flowchart LR
    data["data.ts<br/>all content"] --> pages["Pages<br/>and case studies"]
    data --> works["works.ts<br/>what hangs where"]
    works --> rooms["3D rooms<br/>three.js"]
    rooms --> home["Home page"]
    story["Footer story<br/>canvas"] --> pages
    story --> home
```

- **Adapts to the device.** The 3D rooms lower their sharpness on slow devices, and phones load lighter scenes.
- **Works without 3D.** Browsers without WebGL get a plain list of the same work.
- **Respects the visitor.** Light and dark mode, keyboard search with <kbd>Ctrl</kbd> or <kbd>⌘</kbd> <kbd>K</kbd>, and still pages for people who ask their system for less motion.

### Run it locally

```bash
cd client
npm install
npm run dev
```

<details>
<summary><b>All scripts</b></summary>
<br>

| Script | Does |
| :-- | :-- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types, then builds for production |
| `npm run typecheck` | Checks types only |
| `npm run lint` | Runs ESLint |
| `npm run preview` | Serves the production build locally |

</details>

<details>
<summary><b>Project structure</b></summary>
<br>

```
client/
├── public/            photos, certificates, resume, 3D models and textures
└── src/
    ├── data.ts        all site content
    ├── index.css      colours, layout and scroll effects
    ├── pages/         one file per page, plus the case studies
    ├── components/    menu, footer, search and shared parts
    ├── gallery/       the 3D rooms on the home page
    ├── hero/          the moving shapes in the page headers
    ├── story/         the animated day in the footer
    └── lib/           router and settings
```

In `gallery/`, `room.ts` builds the rooms, `works.ts` decides what is shown where, `holograms.ts` and `booths.ts` make the project scenes, `kinetic.ts` the moving sculpture, and `sitter.ts` the figure on the bench.

The artwork of this README is in `.github/readme`.

</details>

<details>
<summary><b>Editing the content</b></summary>
<br>

Edit `client/src/data.ts` and every page updates.

- A paper with a `doi` shows as published. Without one it shows as under review.
- Each project becomes a case study at `/projects/<slug>`.
- Leave out `dataset`, `metrics` or `chart` until there are real numbers. The page hides those parts.
- Photo paths are relative to `client/public/`.

</details>

<details>
<summary><b>Picture credits</b></summary>
<br>

The pictures in `client/public/gallery` illustrate the topics; they are not output of the projects.

- Oak, plaster, walnut, wool and jersey surfaces, the plants, and the scanned objects in `gallery/furniture` (books, lamp, clock, cabinet, camera, covered car, microscope, laboratory glass, circuit board, bust, cash register, extinguisher, notebook, pens), the views in `gallery/scenes` (panoramas `urban_street_01`, `parking_garage`, `canary_wharf`, `docklands_01`, `roof_garden`, `wide_street_01`), the park behind the garden (panorama `lilienstein`), the leaves and bark of its tree, and the camera in `eye`: [Poly Haven](https://polyhaven.com), CC0. The other 3D objects, the mosaics and all screens were made for this site.
- `road`: rawpixel, CC0. `voice`: rafabendo, Wikimedia Commons, CC0.
- `windows` also shows a night photo by D Coetzee, Flickr, CC0.
- `plasma`: U.S. Department of Energy, public domain.

</details>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/readme/line-dark.svg"><img src=".github/readme/line-light.svg" width="100%" alt=""></picture></p>

<p align="center"><sub>Open to research collaboration, internships and project work.</sub><br><a href="https://charmipadh.me/contact"><b>Say hello</b></a></p>
