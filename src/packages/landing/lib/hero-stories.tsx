import { type MotionValue, motion } from "motion/react";
import { useMessages } from "../../i18n/client";
import { format } from "../../i18n/index";
import { cx, Picture } from "../../ui/index";
import { STORY_IMAGES } from "./hero-rotation";

export function StoryImage({
  index,
  sizes,
  className,
  position,
}: {
  index: number;
  sizes: string;
  className?: string;
  /** CSS object-position, to frame the child on a crop. */
  position?: string;
}) {
  const { name } = STORY_IMAGES[index];
  return (
    <>
      <Picture
        name={`${name}-light`}
        sizes={sizes}
        draggable={false}
        className={cx("dark:hidden", className)}
        position={position}
      />
      <Picture
        name={`${name}-dark`}
        sizes={sizes}
        draggable={false}
        className={cx("hidden dark:block", className)}
        position={position}
      />
    </>
  );
}

/** One sample Story as a card in the hero stack, its caption fading in at the front. */
export function StoryCard({ index, caption }: { index: number; caption: MotionValue<number> }) {
  const { hero } = useMessages();
  const story = hero.stories[index];
  return (
    <>
      <StoryImage
        index={index}
        sizes="(min-width: 768px) 320px, 60vw"
        position={STORY_IMAGES[index].crop}
        className="object-cover select-none"
      />
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(8_26_19/0.55),transparent_45%)]" />
      <motion.span
        style={{ opacity: caption }}
        className="absolute end-3 top-3 z-10 rounded-full bg-black/35 px-2.5 py-1 text-[12px] font-medium text-white backdrop-blur-xl"
      >
        {story.chapter}
      </motion.span>
      <motion.span
        style={{ opacity: caption }}
        className="absolute inset-x-3 bottom-3 z-10 rounded-[18px] bg-black/35 px-4 py-3 text-white backdrop-blur-xl"
      >
        <span className="block font-display text-[17px] leading-tight font-medium">
          {story.title}
        </span>
        <span className="mt-0.5 block text-[12px] text-white/80">{story.meta}</span>
      </motion.span>
    </>
  );
}

function Segment({ fill }: { fill: MotionValue<number> | number }) {
  return (
    <span className="relative block h-[3px] w-full overflow-hidden rounded-full bg-current/25">
      <motion.span
        style={{ scaleX: fill }}
        className="absolute inset-0 origin-left rounded-full bg-current rtl:origin-right"
      />
    </span>
  );
}

interface StoryDotsProps {
  titles: string[];
  index: number;
  progress: MotionValue<number>;
  auto: boolean;
  label: string;
  showStory: string;
  onSelect: (index: number) => void;
  className?: string;
}

/** One segment per Story: the front one filling toward the next change, each one a jump button. */
export function StoryDots({
  titles,
  index,
  progress,
  auto,
  label,
  showStory,
  onSelect,
  className,
}: StoryDotsProps) {
  return (
    <div role="group" aria-label={label} className={cx("flex gap-1", className)}>
      {titles.map((title, at) => (
        <button
          key={title}
          type="button"
          aria-label={format(showStory, { title })}
          aria-current={at === index || undefined}
          onClick={() => onSelect(at)}
          className="grid h-6 w-7 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        >
          <Segment fill={at === index ? (auto ? progress : 1) : 0} />
        </button>
      ))}
    </div>
  );
}
