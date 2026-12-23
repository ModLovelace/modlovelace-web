import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "*.trycloudflare.com",
    "localhost:3000",
    "lab.localhost:3000",
  ],
  async redirects() {
    return [
      {
        source: "/lab",
        has: [{ type: "host", value: "modlovelace.com" }],
        destination: "https://lab.modlovelace.com",
        permanent: false,
      },
      {
        source: "/lab",
        has: [{ type: "host", value: "www.modlovelace.com" }],
        destination: "https://lab.modlovelace.com",
        permanent: false,
      },
      {
        source: "/lab",
        has: [{ type: "host", value: "localhost" }],
        destination: "http://lab.localhost:3000",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          has: [{ type: "host", value: "lab.modlovelace.com" }],
          destination: "/lab",
        },
        {
          source: "/",
          has: [{ type: "host", value: "lab.localhost" }],
          destination: "/lab",
        },
      ],
    };
  },
};

export default nextConfig;
