import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    workerThreads: false,
    cpus: 1,
    optimizePackageImports: ["lucide-react"],
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "yuitility.app",
          },
        ],
        destination: "https://www.yuitility.app/:path*",
        permanent: true,
      },
      // Retired guides consolidated into their matching working tools.
      { source: "/blog/extracting-zip-files-directly-in-browser", destination: "/tools/zip-extractor", permanent: true },
      { source: "/blog/editing-pdf-metadata-for-privacy", destination: "/tools/pdf-metadata", permanent: true },
      { source: "/blog/creating-classic-image-memes-free", destination: "/tools/meme-maker", permanent: true },
      { source: "/blog/resizing-images-without-quality-loss", destination: "/tools/image-resizer", permanent: true },
      { source: "/blog/generating-realistic-mock-datasets-for-testing", destination: "/tools/fake-data-generator", permanent: true },
      { source: "/blog/converting-measurement-units-accurately", destination: "/tools/unit-converter", permanent: true },
      { source: "/blog/calculating-retirement-corpus-inflation-impact", destination: "/tools/retirement-calculator", permanent: true },
      {
        source: "/html-sitemap",
        destination: "/sitemap",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/((?!embed(?:/|$)).*)", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }] },
      { source: "/embed/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }, { key: "X-Robots-Tag", value: "noindex, follow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
