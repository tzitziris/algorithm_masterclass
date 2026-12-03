import type { NextConfig } from "next";
import createMDX from "@next/mdx";

/**
 * Static export: `next build` emits a fully static site in `out/`
 * that runs offline from any simple static file server.
 * Cache Components / Partial Prefetching are not supported with
 * `output: "export"` (see node_modules/next/dist/docs/app/guides/static-exports.md).
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  pageExtensions: ["ts", "tsx", "mdx"],
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({
  options: {
    // Plugin names as strings so the config stays serializable for Turbopack.
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
