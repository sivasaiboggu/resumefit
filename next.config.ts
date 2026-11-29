import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ResumeFit is a dynamic single-user tool: every route reads request
  // data or local session files, so no route is statically cached.
  // pdfjs-dist must stay external: bundling it breaks its worker file.
  serverExternalPackages: ["pdfjs-dist"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
