import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, RefObject } from "react";
import { EMAIL, RESUME, pages, papers, profiles, projects } from "../data";
import { navigate } from "../lib/router";
import { toggleNight } from "../lib/settings";

interface Item {
  label: string;
  hint: string;
  run: () => void;
}

const visit = (href: string) => () => {
  window.open(href, "_blank", "noopener,noreferrer");
};

const ITEMS: Item[] = [
  ...pages.map((p) => ({ label: p.label, hint: "Page", run: () => void navigate(p.path) })),
  ...projects.map((p) => ({ label: p.title, hint: "Project", run: () => void navigate(`/projects/${p.slug}`) })),
  ...papers.filter((p) => p.doi).map((p) => ({ label: `${p.title}, paper`, hint: p.venue, run: visit(`https://doi.org/${p.doi}`) })),
  { label: "Try the prompt-injection demo", hint: "Demo", run: () => void navigate("/projects/prompt-injection-guard") },
  { label: "Download resume", hint: "PDF", run: visit(RESUME) },
  { label: "Copy email address", hint: EMAIL, run: () => void navigator.clipboard?.writeText(EMAIL).catch(() => undefined) },
  { label: "Switch light or dark mode", hint: "Setting", run: toggleNight },
  ...profiles.map((p) => ({ label: p.label, hint: "Profile", run: visit(p.href) })),
];

/** Opens with Ctrl or ⌘ K, or the search button. */
export default function CommandMenu({ dialog }: { dialog: RefObject<HTMLDialogElement | null> }) {
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else dialog.current?.showModal();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [dialog]);

  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return ITEMS.filter((i) => words.every((w) => `${i.label} ${i.hint}`.toLowerCase().includes(w)));
  }, [query]);

  function pick(item?: Item) {
    if (!item) return;
    dialog.current?.close();
    item.run();
  }
  function keys(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      pick(found[at]);
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!found.length) return;
    const next = (at + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length;
    setAt(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search the site"
      onClose={() => {
        setQuery("");
        setAt(0);
      }}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="mx-auto mt-[12svh] w-[min(36rem,92vw)] overflow-hidden rounded-2xl bg-paper text-ink shadow-2xl"
    >
      <input
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls="found"
        aria-activedescendant={found[at] ? `found-${at}` : undefined}
        aria-label="Search pages, projects and papers"
        placeholder="Search pages, projects, papers"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setAt(0);
        }}
        onKeyDown={keys}
        className="w-full border-b border-line bg-transparent px-5 py-4 text-lg outline-none placeholder:text-muted"
      />
      <ul ref={list} id="found" role="listbox" aria-label="Results" className="max-h-[50svh] overflow-y-auto p-2">
        {found.map((item, i) => (
          <li
            key={item.label}
            id={`found-${i}`}
            role="option"
            aria-selected={i === at}
            onPointerMove={() => setAt(i)}
            onClick={() => pick(item)}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg px-3 aria-selected:bg-accent aria-selected:text-on-accent"
          >
            <span>{item.label}</span>
            <span className="truncate text-sm opacity-75">{item.hint}</span>
          </li>
        ))}
      </ul>
      {!found.length && <p className="px-5 pb-6 text-muted">Nothing matches. Try a project name or “resume”.</p>}
    </dialog>
  );
}
