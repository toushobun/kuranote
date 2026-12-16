import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // 30 秒内来回切换页面直接用客户端路由缓存；写操作经 Server Action 的
    // revalidatePath 或客户端 router.refresh() 清空缓存，保存后的页面一定是最新的（#1171）。
    staleTimes: { dynamic: 30 },
  },
  turbopack: {
    // 本地开发时显式指定 root，减少自动探测带来的卡顿。
    root: process.cwd(),
  },
};

export default nextConfig;
