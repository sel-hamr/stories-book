import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { CSSProperties } from "react";
import { getCatalogue } from "../../../packages/catalogue/server";
import { directionOf, LANGUAGE_NAMES } from "../../../packages/i18n/index";
import { getLibrary } from "../../../packages/library/server";

// The share preview: a branded card with the title and language, never an illustration or an
// Avatar, so nothing of a child stays in a social network's cache once a Story is hidden (ADR 0005).
export const alt = "Stories Book";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FONTS = join(process.cwd(), "node_modules/@fontsource/ibm-plex-sans-arabic/files");
const font = (script: "latin" | "arabic") =>
  readFile(join(FONTS, `ibm-plex-sans-arabic-${script}-500-normal.woff`));

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const story = await getLibrary().read(id);
  // The Theme in the Story's own language, like the title.
  const theme = story?.theme ? await getCatalogue().find("theme", story.theme) : null;
  const details = story
    ? [LANGUAGE_NAMES[story.language], theme?.labels[story.language]].filter(Boolean).join(" · ")
    : "";
  const title = story?.title ?? "Stories Book";
  const rtl = story ? directionOf(story.language) === "rtl" : false;
  // One font file per card: Satori can't read both at once (the Latin file's GSUB breaks Arabic
  // shaping). The Arabic file also draws the Latin "Stories Book".
  const data = await font(rtl ? "arabic" : "latin");
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#14342a",
        color: "#f8f4ec",
        fontFamily: "Plex",
      }}
    >
      <div style={{ display: "flex", fontSize: 32, color: "#f2c14e" }}>Stories Book</div>
      <Line
        text={title}
        rtl={rtl}
        style={{ fontSize: title.length > 60 ? 56 : 72, lineHeight: 1.2 }}
      />
      <Line text={details} rtl={rtl} style={{ fontSize: 28, color: "#c9d6cf" }} />
    </div>,
    {
      ...size,
      fonts: [{ name: "Plex", data, weight: 500, style: "normal" }],
      headers: { "Cache-Control": "public, max-age=300" },
    },
  );
}

/**
 * One line of the card. Satori lays words out left to right whatever the direction, so an RTL line
 * gets its words one by one, wrapping from the right edge.
 */
function Line({ text, rtl, style }: { text: string; rtl: boolean; style: CSSProperties }) {
  if (!rtl) return <div style={{ display: "flex", ...style }}>{text}</div>;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row-reverse",
        flexWrap: "wrap",
        columnGap: "0.3em",
        ...style,
      }}
    >
      {text.split(/\s+/).map((word, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: words repeat; their order is their identity
        <span key={index}>{word}</span>
      ))}
    </div>
  );
}
