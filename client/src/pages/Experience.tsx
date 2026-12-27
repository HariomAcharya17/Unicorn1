import { useEffect, useRef } from "react";
import PageHead from "../components/PageHead";
import Reveal from "../components/Reveal";
import { education, experience } from "../data";

export default function Experience() {
  const list = useRef<HTMLOListElement>(null);

  // The line fills as far as the visitor has read.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = list.current;
        if (!el) return;
        const box = el.getBoundingClientRect();
        const run = Math.max(0, Math.min(1, (innerHeight * 0.62 - box.top) / box.height));
        el.style.setProperty("--run", String(run));
      });
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);

  return (
    <>
      <PageHead shape="stairs" title="Experience">
        <p>From gasifier data at Reliance to reinforcement learning at the Institute for Plasma Research.</p>
      </PageHead>
      <ol ref={list} className="line px-5 md:px-10">
        {experience.map((e, i) => (
          <li key={e.org}>
            <span aria-hidden="true" className="line-dot" />
            <Reveal fx={i % 2 ? "right" : "melt"}>
              <article className={`panel grid gap-x-10 gap-y-6 overflow-hidden p-6 md:p-8 ${e.photo ? "lg:grid-cols-[1fr_1.350fr_1fr]" : "lg:grid-cols-[1fr_2.350fr]"}`}>
                <div>
                  <p className="font-semibold text-accent">{e.period}</p>
                  <h2 className="display mt-2 text-2xl md:text-3xl">{e.org}</h2>
                  <p className="mt-2 text-lg">{e.role}</p>
                </div>
                <div className="flex flex-col gap-3">
                  {e.detail.map((d) => (
                    <p key={d} className="text-lg text-muted">
                      {d}
                    </p>
                  ))}
                  <ul className="mt-auto flex flex-wrap gap-2 pt-3">
                    {e.tags.map((t) => (
                      <li key={t} className="tag">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
                {e.photo && <img src={e.photo.src} alt={e.photo.alt} loading="lazy" className="unveil aspect-[3/2] h-full w-full rounded-lg object-cover object-[50%_30%]" />}
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
      <Reveal fx="brush" className="px-5 pt-2 md:px-10">
        <section className="band grid gap-x-10 gap-y-3 lg:grid-cols-[1fr_2.350fr]">
          <h2 className="display text-3xl">Education</h2>
          <div>
            <p className="text-xl font-semibold">{education.role}</p>
            <p className="mt-1 text-lg">
              {education.org}, {education.period}
            </p>
            <p className="mt-1 text-lg">{education.detail}</p>
          </div>
        </section>
      </Reveal>
    </>
  );
}
