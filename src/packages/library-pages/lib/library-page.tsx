"use client";

import { useLocale, useMessages } from "../../i18n/client";
import { format, LANGUAGE_NAMES } from "../../i18n/index";
import type { LibraryQuery, PublicCard } from "../../library/index";
import { type CatalogueChoice, READING_LEVELS, STORY_LANGUAGES } from "../../stories/index";
import { cx } from "../../ui/index";
import { PublicFrame } from "./public-frame";
import { FIELD, FOCUS, GHOST_SMALL, PRIMARY } from "./styles";

export interface LibraryPageProps {
  signedIn: boolean;
  admin?: boolean;
  query: LibraryQuery;
  cards: PublicCard[];
  more: boolean;
  themes: CatalogueChoice[];
  tones: CatalogueChoice[];
}

/** The public library: filters and search (a GET form, so every view has its own URL), then the cards. */
export function LibraryPage({
  signedIn,
  admin,
  query,
  cards,
  more,
  themes,
  tones,
}: LibraryPageProps) {
  const messages = useMessages();
  const text = messages.library;
  const { locale } = useLocale();
  const labelOf = (items: CatalogueChoice[], id: string | null) =>
    items.find((item) => item.id === id)?.labels[locale] ?? "";
  const next = new URLSearchParams(
    Object.entries({ ...query, page: String((query.page ?? 1) + 1) }).flatMap(([key, value]) =>
      value ? [[key, String(value)]] : [],
    ),
  );
  const select = (
    name: keyof LibraryQuery,
    label: string,
    options: { value: string; label: string }[],
  ) => (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-muted-foreground">{label}</span>
      <select name={name} defaultValue={String(query[name] ?? "")} className={FIELD}>
        <option value="">{text.filters.any}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <PublicFrame signedIn={signedIn} admin={admin} title={text.title} lead={text.lead}>
      <form
        method="get"
        role="search"
        className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_repeat(5,1fr)_auto]"
      >
        <label className="block sm:col-span-2 lg:col-span-1">
          <span className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
            {text.filters.search}
          </span>
          <input
            type="search"
            name="q"
            defaultValue={query.q ?? ""}
            maxLength={100}
            className={FIELD}
          />
        </label>
        {select(
          "language",
          text.filters.language,
          STORY_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] })),
        )}
        {select(
          "theme",
          text.filters.theme,
          themes.map((item) => ({ value: item.id, label: item.labels[locale] })),
        )}
        {select(
          "tone",
          text.filters.tone,
          tones.map((item) => ({ value: item.id, label: item.labels[locale] })),
        )}
        {select(
          "readingLevel",
          text.filters.readingLevel,
          READING_LEVELS.map((value) => ({
            value,
            label: messages.stories.create.readingLevels[value],
          })),
        )}
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
            {text.filters.sort}
          </span>
          <select name="sort" defaultValue={query.sort ?? "newest"} className={FIELD}>
            <option value="newest">{text.filters.newest}</option>
            <option value="remixed">{text.filters.remixed}</option>
          </select>
        </label>
        <button type="submit" className={cx(PRIMARY, "h-11")}>
          {text.filters.apply}
        </button>
      </form>
      {cards.length === 0 ? (
        <p className="text-muted-foreground">{text.empty}</p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((card) => (
            <li key={card.seriesId}>
              <a
                href={`/library/${card.seriesId}`}
                className={cx("group block rounded-3xl", FOCUS)}
              >
                <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
                  {/* biome-ignore lint/performance/noImgElement: streamed by a route handler that hides it at once when moderated */}
                  <img
                    src={`/library/${card.seriesId}/pages/${card.coverStoryId}/1`}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <p
                  className="mt-4 text-[17px] font-medium text-balance"
                  dir="auto"
                  lang={card.language}
                >
                  {card.title}
                </p>
                <p className="mt-1 text-[14px] text-muted-foreground">
                  {format(text.starring, { names: card.starring.join(", ") })}
                </p>
                <p className="mt-2 flex flex-wrap gap-x-3 text-[13px] text-muted-foreground">
                  <span>{LANGUAGE_NAMES[card.language]}</span>
                  {card.theme && <span>{labelOf(themes, card.theme)}</span>}
                  <span>{labelOf(tones, card.tone)}</span>
                  {card.chapters > 1 && (
                    <span>{format(text.chapters, { count: card.chapters })}</span>
                  )}
                  {card.remixes > 0 && <span>{format(text.remixes, { count: card.remixes })}</span>}
                </p>
              </a>
            </li>
          ))}
        </ul>
      )}
      {more && (
        <a href={`/library?${next}`} className={GHOST_SMALL}>
          {text.more}
        </a>
      )}
    </PublicFrame>
  );
}
