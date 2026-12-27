import Marquee from "../components/Marquee";
import PageHead from "../components/PageHead";
import Portrait from "../components/Portrait";
import Reveal from "../components/Reveal";
import { tools } from "../data";

const FOCUS = [
  { title: "Vision", text: "Vehicle detection on Indian roads, and where deepfake detectors fail." },
  { title: "Speech", text: "Catching phone fraud from the voice and the words together." },
  { title: "Edge and IoT", text: "Smart parking that runs on one sensor and an ESP32." },
  { title: "AI safety", text: "A guard that stops prompt injection before it reaches the model." },
];

export default function About() {
  return (
    <>
      <PageHead shape="eye" title="About">
        <p>Machine learning researcher and computer engineering student.</p>
      </PageHead>
      <section className="grid gap-6 px-5 md:px-10 lg:grid-cols-[1fr_1.450fr]">
        <Reveal fx="left">
          <div className="panel flex h-full items-center p-6">
            <Portrait />
          </div>
        </Reveal>
        <Reveal fx="fold">
          <div className="panel flex h-full flex-col justify-center p-6 md:p-10">
            <h2 className="display text-3xl leading-tight md:text-4xl">A model is only useful if it works outside the lab.</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              I’m a Computer Engineering student at LDRP-ITR. I care less about a high score on familiar data and more about what happens on new data. That question runs through my work on traffic, fraud calls and deepfakes.
            </p>
            <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {FOCUS.map((f) => (
                <div key={f.title} className="border-t-2 border-accent pt-3">
                  <dt className="text-lg font-semibold">{f.title}</dt>
                  <dd className="mt-1 text-muted">{f.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </section>

      <div className="pt-16">
        <Marquee />
      </div>
      <section className="px-5 pt-16 md:px-10">
        <h2 className="display text-3xl md:text-4xl">Skills</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {tools.map((t, i) => (
            <Reveal key={t.group} fx="snap" delay={(i % 2) * 80}>
              <section className="panel h-full p-6 md:p-8">
                <h3 className="text-xl font-semibold">{t.group}</h3>
                <ul className="mt-4 flex flex-wrap gap-2.5 text-lg">
                  {t.items.map((item) => (
                    <li key={item} className="tag">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
