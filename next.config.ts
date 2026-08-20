import type { NextConfig } from "next";

const isDesktopBuild = process.env.CHECKLIST_DESKTOP === "1";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  // Caminhos relativos para o Electron carregar via file://
  ...(isDesktopBuild ? { assetPrefix: "./" } : {}),
  trailingSlash: true,
};

export default nextConfig;
