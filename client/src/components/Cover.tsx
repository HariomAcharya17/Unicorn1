import type { CoverName } from "../data";

/** The picture of a project. It moves closer on hover; `moving` is false when the visitor asks for less movement. */
export default function Cover({ name, moving }: { name: CoverName; moving: boolean }) {
  return (
    <span className="block h-full w-full overflow-hidden">
      <img
        src={`/gallery/works/${name}.jpg`}
        alt=""
        width={1280}
        height={790}
        className={`h-full w-full object-cover ${moving ? "transition-transform duration-[1400ms] ease-out hover:scale-105 group-hover:scale-105" : ""}`}
      />
    </span>
  );
}
