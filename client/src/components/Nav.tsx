import { useCallback, useEffect, useRef, useState } from "react";
import { pages } from "../data";
import { pageIdOf, usePath } from "../lib/router";
import { toggleNight, useNight } from "../lib/settings";
import Link from "./Link";

const icon = { viewBox: "0 0 24 24", className: "size-5", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export default function Nav({ onSearch }: { onSearch: () => void }) {
  const [open, setOpen] = useState(false);
  const current = pageIdOf(usePath());
  const night = useNight();

  // The pill lies under the current page and slides to the link under the pointer.
  const track = useRef<HTMLDivElement>(null);
  const slide = useCallback((to?: Element | null) => {
    const el = track.current;
    const link = to ?? el?.querySelector("[aria-current]");
    if (!el) return;
    el.dataset.on = String(link instanceof HTMLElement);
    if (!(link instanceof HTMLElement)) return;
    el.style.setProperty("--x", `${link.offsetLeft}px`);
    el.style.setProperty("--w", `${link.offsetWidth}px`);
    el.querySelectorAll(".nav-link").forEach((a) => a.toggleAttribute("data-lit", a === link));
  }, []);
  useEffect(() => {
    slide();
    // Widths change when the font arrives and when the bar appears on wide screens.
    const watch = new ResizeObserver(() => slide());
    if (track.current) for (const a of track.current.children) watch.observe(a);
    return () => watch.disconnect();
  }, [current, slide]);

  const links = pages.map((p) => (
    <Link key={p.id} href={p.path} onClick={() => setOpen(false)} aria-current={current === p.id ? "page" : undefined} className="nav-link">
      {p.label}
    </Link>
  ));

  return (
    <header className="site-nav sticky top-0 z-40">
      <nav aria-label="Main" className="flex h-16 items-center gap-1 px-5 md:px-10">
        <Link href="/" onClick={() => setOpen(false)} className="brand mr-auto">
          <span aria-hidden="true" className="brand-mark">
            CP
          </span>
          Charmi Padh
        </Link>
        <div
          ref={track}
          className="nav-track mr-3 hidden xl:flex"
          onPointerOver={(e) => slide((e.target as Element).closest(".nav-link"))}
          onPointerLeave={() => slide()}
          onFocus={(e) => slide(e.target)}
          onBlur={() => slide()}
        >
          {links}
        </div>
        <button type="button" onClick={onSearch} aria-label="Search the site" title="Search (Ctrl or ⌘ K)" className="icon-btn">
          <svg {...icon}>
            <circle cx="11" cy="11" r="6.500" />
            <path d="M16 16l4.500 4.500" />
          </svg>
        </button>
        <button type="button" onClick={toggleNight} aria-label={night ? "Switch to light mode" : "Switch to dark mode"} title={night ? "Light mode" : "Dark mode"} className="icon-btn">
          <svg {...icon}>
            {night ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400" />
              </>
            ) : (
              <path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z" />
            )}
          </svg>
        </button>
        <button type="button" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)} className="menu-btn xl:hidden">
          <span aria-hidden="true" />
          {open ? "Close" : "Menu"}
        </button>
      </nav>
      {open && (
        <div id="menu" className="nav-sheet xl:hidden">
          {links}
        </div>
      )}
    </header>
  );
}
