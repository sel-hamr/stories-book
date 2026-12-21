/** Three tilted brand tiles for the New Story dialog header: a star, a book and a moon. */
export function NewStoryArt() {
  const tile =
    "absolute grid size-14 place-items-center rounded-2xl bg-background shadow-[0_12px_28px_-14px_rgb(0_0_0/0.45)] ring-1 ring-foreground/10";
  const icon = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "size-6",
  } as const;
  return (
    <div className="relative h-[92px] w-[132px]">
      <span className={`${tile} start-0 top-5 -rotate-[10deg] text-coral`}>
        <svg {...icon}>
          <path d="M12 3.5q1.2 5 6.5 6.5-5.3 1.5-6.5 6.5Q10.8 11.5 5.5 10 10.8 8.5 12 3.5Z" />
          <path d="M18.5 16.5v3M17 18h3" />
        </svg>
      </span>
      <span className={`${tile} start-[38px] top-0 rotate-[8deg] bg-sun text-[#14342a]`}>
        <svg {...icon}>
          <path d="M12 7c-2.2-1.4-5-1.8-8-1.4v12c3-.4 5.8 0 8 1.4M12 7c2.2-1.4 5-1.8 8-1.4v12c-3-.4-5.8 0-8 1.4M12 7v12" />
        </svg>
      </span>
      <span className={`${tile} end-0 top-7 rotate-[14deg] text-forest dark:text-sun`}>
        <svg {...icon}>
          <path d="M19 14.5A7.5 7.5 0 1 1 10 5a6 6 0 0 0 9 9.5Z" />
        </svg>
      </span>
    </div>
  );
}
