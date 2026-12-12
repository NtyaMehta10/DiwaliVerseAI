/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/dashboard/greetings",
        destination: "/?module=greetings",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
