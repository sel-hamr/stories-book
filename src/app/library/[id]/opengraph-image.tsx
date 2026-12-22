import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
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
  const [latin, arabic] = await Promise.all([font("latin"), font("arabic")]);
  const title = story?.title ?? "Stories Book";
  const rtl = story ? directionOf(story.language) === "rtl" : false;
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
      <div
        style={{
          display: "flex",
          fontSize: title.length > 60 ? 56 : 72,
          lineHeight: 1.1,
          direction: rtl ? "rtl" : "ltr",
          textAlign: rtl ? "right" : "left",
        }}
      >
        {title}
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#c9d6cf" }}>
        {story ? LANGUAGE_NAMES[story.language] : ""}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Plex", data: latin, weight: 500, style: "normal" },
        { name: "Plex", data: arabic, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=300" },
    },
  );
}
