import { animate, motion, useMotionTemplate, useMotionValue, useTransform } from "motion/react";
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { Reveal, useReducedMotion } from "../../motion-kit/index";
import { Chevron, CONTAINER, cx, LEAD, NotchCard, Picture } from "../../ui/index";

const TOOLS = [
  {
    title: "Three languages",
    body: "Write every Story in French, English or Arabic, right to left included.",
    name: "lake-book",
    icon: (
      <>
        <circle cx="10" cy="10" r="6.5" />
        <path d="M3.5 10h13M10 3.5c-2 2-2.8 4.2-2.8 6.5s.8 4.5 2.8 6.5c2-2 2.8-4.2 2.8-6.5S12 5.5 10 3.5z" />
      </>
    ),
  },
  {
    title: "Narration",
    body: "A warm voice reads the Story aloud, page by page. Included in Pro.",
    name: "narration",
    icon: (
      <>
        <path d="M4 8v4M7 6v8M10 4v12M13 6v8M16 8v4" />
      </>
    ),
  },
  {
    title: "PDF to keep",
    body: "Download a clean PDF to read on any screen or print at home.",
    name: "pdf",
    icon: (
      <>
        <path d="M6 3.5h5.5l3.5 3.5v9.5H6z" />
        <path d="M11.5 3.5V7H15M8.5 11h4M8.5 13.5h4" />
      </>
    ),
  },
  {
    title: "Printed Books",
    body: "Order a real printed copy, delivered to your door anywhere in Morocco.",
    name: "printed",
    icon: (
      <>
        <rect x="3.5" y="7" width="13" height="7" rx="1.5" />
        <path d="M6.5 7V3.5h7V7M6.5 12h7v4.5h-7z" />
      </>
    ),
  },
  {
    title: "Series and Chapters",
    body: "Continue a Story in a new Chapter with the same heroes and style.",
    name: "series",
    icon: (
      <>
        <rect x="3.5" y="4" width="4" height="12" rx="1" />
        <rect x="8.5" y="4" width="4" height="12" rx="1" />
        <path d="M13.8 4.6l3.2.9-3 11-3.2-.9" />
      </>
    ),
  },
  {
    title: "Public Stories and Remix",
    body: "Publish a Story under a Pseudonym, or remix one with your own children.",
    name: "public",
    icon: (
      <>
        <path d="M6 6.5a3 3 0 1 0 0 .1M14 13.5a3 3 0 1 0 0 .1" />
        <path d="M8.5 7.5l3 4.5M9 6h5.5v3M11 14H5.5v-3" />
      </>
    ),
  },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function Tools() {
  const reduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const indexRef = useRef(0);
  const drag = useRef({
    active: false,
    moved: false,
    id: -1,
    origin: 0,
    start: 0,
    last: 0,
    time: 0,
    velocity: 0,
  });
  const x = useMotionValue(0);
  const [rail, setRail] = useState({ min: 0, targets: [0], fadeLeft: 64, fadeRight: 120 });
  const [hovered, setHovered] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const fadeLeft = useTransform(x, (value) => clamp(-(0.6 * value), 0, rail.fadeLeft));
  const fadeRight = useTransform(x, (value) => clamp((value - rail.min) * 0.6, 0, rail.fadeRight));
  const mask = useMotionTemplate`linear-gradient(to right, transparent 0px, black ${fadeLeft}px, black calc(100% - ${fadeRight}px), transparent 100%)`;
  const nearest = useCallback(
    (value: number) => {
      let best = 0;
      rail.targets.forEach((target, index) => {
        if (Math.abs(target - value) < Math.abs((rail.targets[best] ?? 0) - value)) {
          best = index;
        }
      });
      return best;
    },
    [rail],
  );
  const snapTo = useCallback(
    (index: number, velocity = 0) => {
      const next = clamp(index, 0, rail.targets.length - 1);
      indexRef.current = next;
      animate(
        x,
        rail.targets[next] ?? 0,
        reduced
          ? { duration: 0 }
          : { type: "spring", stiffness: 180, damping: 30, velocity: 1000 * velocity },
      );
    },
    [reduced, rail, x],
  );
  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const measure = () => {
      const width = viewport.clientWidth;
      const min = Math.min(0, width - track.offsetWidth);
      const card = track.querySelector<HTMLElement>("[data-tool]");
      const step = (card?.offsetWidth ?? 320) + 12;
      const padding = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const fadeLeft = Math.round(Math.min(96, 0.13 * width));
      const inset = Math.max(0, fadeLeft - padding);
      const targets = [0];
      for (let index = 1; index < TOOLS.length; index += 1) {
        const target = Math.max(min, -index * step + inset);
        if (target < targets[targets.length - 1]) targets.push(target);
        if (target === min) break;
      }
      setRail({ min, targets, fadeLeft, fadeRight: Math.round(Math.min(140, 0.16 * width)) });
      const current = Math.min(indexRef.current, targets.length - 1);
      indexRef.current = current;
      x.set(targets[current] ?? 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    return () => observer.disconnect();
  }, [x]);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let timer = 0;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        event.preventDefault();
        event.stopPropagation();
        x.stop();
        x.set(clamp(x.get() - event.deltaX, rail.min, 0));
        window.clearTimeout(timer);
        timer = window.setTimeout(() => snapTo(nearest(x.get())), 140);
      }
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.clearTimeout(timer);
      viewport.removeEventListener("wheel", onWheel);
    };
  }, [snapTo, nearest, rail, x]);
  const release = (event: PointerEvent) => {
    const state = drag.current;
    if (!state.active) return;
    state.active = false;
    if (!state.moved) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
    const velocity = performance.now() - state.time > 90 ? 0 : state.velocity;
    snapTo(nearest(x.get() + 240 * velocity), velocity);
  };
  const go = (delta: number) => {
    const count = rail.targets.length;
    snapTo((indexRef.current + delta + count) % count);
  };
  return (
    <section id="features" aria-labelledby="features-title" className="relative py-24 sm:py-32">
      <div className={CONTAINER}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 rounded-[40px] bg-muted p-6 sm:p-10 lg:grid-cols-12 lg:gap-8 lg:p-14">
          <div className="flex min-w-0 flex-col lg:col-span-4">
            <Reveal>
              <h2
                id="features-title"
                className="font-display text-[clamp(40px,4.6vw,72px)] leading-[0.98] font-medium tracking-[-0.035em] text-balance"
              >
                A Story that keeps <span className="italic text-gold">growing</span>
              </h2>
            </Reveal>
            <Reveal delay={0.06}>
              <p className={cx(LEAD, "mt-6")}>
                Read it, hear it, hold it,{" "}
                <span className="sm:block">and come back for the next Chapter.</span>
              </p>
            </Reveal>
            <div className="mt-10 flex gap-2 lg:mt-auto">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous feature"
                className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
              >
                <Chevron flip />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next feature"
                className="grid size-14 place-items-center rounded-full bg-foreground text-background transition-[scale] duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-95"
              >
                <Chevron />
              </button>
            </div>
          </div>
          <div className="group/rail relative -mx-6 min-w-0 overflow-x-clip sm:-mx-10 lg:col-span-8 lg:mr-[-3.5rem] lg:ml-[-2rem]">
            <motion.div
              ref={viewportRef}
              role="region"
              aria-label="Features"
              onPointerDown={(event) => {
                if (event.button === 0) {
                  x.stop();
                  drag.current = {
                    active: true,
                    moved: false,
                    id: event.pointerId,
                    origin: event.clientX,
                    start: x.get(),
                    last: event.clientX,
                    time: performance.now(),
                    velocity: 0,
                  };
                }
              }}
              onPointerMove={(event) => {
                const cursor = cursorRef.current;
                const viewport = viewportRef.current;
                if (cursor && viewport) {
                  const rect = viewport.getBoundingClientRect();
                  cursor.style.transform = `translate(${event.clientX - rect.left}px, ${event.clientY - rect.top}px)`;
                }
                const state = drag.current;
                if (!state.active || event.pointerId !== state.id) return;
                const travel = event.clientX - state.origin;
                if (!state.moved) {
                  if (Math.abs(travel) < 5) return;
                  state.moved = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDragging(true);
                  setHovered(null);
                }
                const now = performance.now();
                const elapsed = Math.max(1, now - state.time);
                state.velocity =
                  ((event.clientX - state.last) / elapsed) * 0.7 + 0.3 * state.velocity;
                state.last = event.clientX;
                state.time = now;
                let next = state.start + travel;
                if (next > 0) {
                  next *= 0.32;
                }
                if (next < rail.min) {
                  next = rail.min + (next - rail.min) * 0.32;
                }
                x.set(next);
              }}
              onPointerUp={release}
              onPointerCancel={release}
              onPointerLeave={() => setHovered(null)}
              style={{ maskImage: mask, WebkitMaskImage: mask }}
              className={cx(
                "-my-5 touch-pan-y overflow-x-clip py-5 select-none pointer-fine:cursor-grab",
                dragging && "pointer-fine:cursor-grabbing",
              )}
            >
              <motion.div
                ref={trackRef}
                style={{ x }}
                className="flex w-max gap-3 px-6 sm:px-10 lg:pr-14 lg:pl-8"
              >
                {TOOLS.map((tool, index) => (
                  <article
                    key={tool.title}
                    data-tool
                    onPointerEnter={() => {
                      if (!(drag.current.moved && drag.current.active)) {
                        setHovered(index);
                      }
                    }}
                    className={cx(
                      "group/card relative w-[min(78vw,330px)] shrink-0 transition-[filter,opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      hovered !== null && hovered !== index && "opacity-55 blur-[3px]",
                      hovered === index && "-translate-y-2",
                    )}
                  >
                    <NotchCard
                      radius={30}
                      notch={{ corner: "tl", width: 76, height: 52, radius: 16, inner: 30 }}
                      className="relative aspect-[3/4] bg-[#0b1d16]"
                    >
                      <Picture
                        name={tool.name}
                        sizes="330px"
                        draggable={false}
                        className="pointer-events-none object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-105"
                      />
                      <span className="absolute inset-x-3 bottom-3 rounded-[18px] bg-[#0b1d16]/60 p-4 text-white backdrop-blur-xl">
                        <span className="block font-display text-[19px] font-medium tracking-[-0.01em]">
                          {tool.title}
                        </span>
                        <span className="mt-1 block text-[13px] leading-snug text-white/85">
                          {tool.body}
                        </span>
                      </span>
                    </NotchCard>
                    <span className="absolute top-0 left-0 grid h-[44px] w-[68px] place-items-center rounded-full bg-background text-foreground/75">
                      <svg
                        viewBox="0 0 20 20"
                        aria-hidden
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-[18px]"
                      >
                        {tool.icon}
                      </svg>
                    </span>
                  </article>
                ))}
              </motion.div>
            </motion.div>
            <span
              ref={cursorRef}
              aria-hidden
              className={cx(
                "pointer-events-none absolute top-0 left-0 z-20 -mt-5 -ml-8 hidden rounded-full bg-sun px-3 py-1.5 text-[12px] font-medium text-[#14342a] opacity-0 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.4)] transition-[opacity,scale] duration-300 pointer-fine:block pointer-fine:group-hover/rail:opacity-100",
                dragging && "scale-90",
              )}
            >
              Drag
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
