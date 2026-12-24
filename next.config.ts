import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // chinese-days 的 ES 版本被标成 CommonJS，Turbopack 打包会报错；只在服务端用，交给 Node 直接加载（#1352）。
  serverExternalPackages: ["chinese-days"],
  experimental: {
    // 30 秒内来回切换页面直接用客户端路由缓存；写操作经 Server Action 的
    // revalidatePath 或客户端 router.refresh() 清空缓存，保存后的页面一定是最新的（#1171）。
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    return [
      {
        // KuraNote 物件图标与账户类型图标：路径带版本参数（kuraItemIconRegistry / AccountTypeIcon），浏览器长期缓存，不再每次向服务器确认（#1150）。
        source: "/assets/kura-icons/:dir(items|accounts)/:file*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  turbopack: {
    // 本地开发时显式指定 root，减少自动探测带来的卡顿。
    root: process.cwd(),
  },
};

export default nextConfig;
