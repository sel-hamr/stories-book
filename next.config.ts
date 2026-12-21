import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray lockfile in the home folder would otherwise be taken as the workspace root.
  turbopack: { root: import.meta.dirname },
  experimental: {
    // A new Story uploads one photo (up to 5 MB) per starring child, up to the Pro cap of 4.
    serverActions: { bodySizeLimit: "21mb" },
  },
};

export default nextConfig;
