const nextConfig = {
  // PGlite loads its WASM/data files from node_modules at runtime; ExcelJS is CommonJS-heavy.
  serverExternalPackages: ["@electric-sql/pglite", "exceljs", "web-push"],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
