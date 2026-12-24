import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 專案位於使用者家目錄下，明確指定 root 避免 Turbopack 往上層尋找
  turbopack: {
    root: __dirname,
  },
  // 簡化成「待辦／專案／每日」之後，舊書籤與舊連結轉到對應的新頁面
  async redirects() {
    return [
      { source: "/dashboard", destination: "/tasks", permanent: false },
      { source: "/results", destination: "/projects", permanent: false },
      { source: "/results/:id", destination: "/projects/:id", permanent: false },
      { source: "/today", destination: "/daily", permanent: false },
    ];
  },
};

export default nextConfig;
