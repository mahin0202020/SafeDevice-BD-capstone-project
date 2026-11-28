/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Demo mode: the new prototype (public/demo/index.html) replaces the old home page and IMEI checker page.
  // To go back to the old pages, delete this redirects() block.
  async redirects() {
    return [
      { source: "/", destination: "/demo/index.html", permanent: false },
      { source: "/dashboard/imei", destination: "/demo/index.html", permanent: false },
    ];
  },
};
export default nextConfig;
