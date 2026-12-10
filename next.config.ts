import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site's canonical host is www. Send the bare domain there permanently
  // (308) so Google and visitors only ever see one version of each page.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "leadsforliberty.com" }],
        destination: "https://www.leadsforliberty.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
