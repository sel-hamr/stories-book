import { type CSSProperties, type PointerEvent, useRef } from "react";
import { cx } from "./cx";
import { Picture } from "./picture";

interface LensPictureProps {
  name: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
  /** Radius of the sharp lens in px. */
  lens?: number;
  /** Blur of the resting image in px. */
  soft?: number;
}

/** A soft image that comes into focus around the mouse. Touch devices get the sharp image. */
export function LensPicture({
  name,
  sizes,
  className,
  imageClassName,
  lens = 150,
  soft = 5,
}: LensPictureProps) {
  const frame = useRef<HTMLDivElement>(null);
  const follow = (event: PointerEvent) => {
    const element = frame.current;
    if (!element || event.pointerType !== "mouse") return;
    const rect = element.getBoundingClientRect();
    element.style.setProperty("--x", `${event.clientX - rect.left}px`);
    element.style.setProperty("--y", `${event.clientY - rect.top}px`);
  };
  return (
    <div
      ref={frame}
      onPointerMove={follow}
      onPointerEnter={(event) => {
        follow(event);
        if (event.pointerType === "mouse") {
          frame.current?.style.setProperty("--lens", `${lens}px`);
        }
      }}
      onPointerLeave={() => frame.current?.style.setProperty("--lens", "0px")}
      style={{ "--soft": `${soft}px`, "--bleed": `${3 * soft}px` } as CSSProperties}
      className={cx(
        "isolate overflow-hidden transition-[--lens] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] [--x:50%] [--y:50%]",
        className,
      )}
    >
      <div className="absolute inset-0 pointer-fine:-inset-(--bleed)">
        <Picture
          name={name}
          sizes={sizes}
          className={cx("object-cover pointer-fine:blur-(--soft)", imageClassName)}
        />
        <Picture
          name={name}
          sizes={sizes}
          className={cx(
            "hidden [mask-image:radial-gradient(circle_var(--lens)_at_calc(var(--x)+var(--bleed))_calc(var(--y)+var(--bleed)),black_45%,transparent_100%)] object-cover pointer-fine:block",
            imageClassName,
          )}
        />
      </div>
    </div>
  );
}
