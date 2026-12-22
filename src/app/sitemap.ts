import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getLibrary } from "../packages/library/server";

// The home, the library and every visible Public Story. Read per request: a hidden Story leaves
// it at once (ADR 0005).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const stories = await getLibrary().listed();
  return [
    { url: origin, changeFrequency: "monthly", priority: 1 },
    { url: `${origin}/library`, changeFrequency: "daily", priority: 0.8 },
    ...stories.map((story) => ({
      url: `${origin}/library/${story.seriesId}`,
      lastModified: story.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
