import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isGithubPages
    ? {
        output: "export",
        basePath: "/MORDEN-WARFARE",
        images: {
          unoptimized: true,
        },
      }
    : {}),
};

export default nextConfig;
