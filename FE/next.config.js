/** @type {import('next').NextConfig} */
const backendUrl = (process.env.BACKEND_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const rawAiUrl = (process.env.AI_SERVICE_URL || "http://127.0.0.1:8001").replace(/\/+$/, "");
const aiDestinationBase = rawAiUrl.includes(".hf.space")
  ? `${rawAiUrl}/gradio_api/moft`
  : rawAiUrl;

const nextConfig = {
  reactStrictMode: true,
  experimental: {
    proxyTimeout: 300000,
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
      {
        source: "/ai-api/:path*",
        destination: `${aiDestinationBase}/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
};

module.exports = nextConfig;
