import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getCurrentLocale } from "i18n/translate";

/** 记账后台上传（#1270）：数据库触发器按这个请求头登记请求 ID，防止重发重复写入。 */
export const clientRequestIdHeader = "x-client-request-id";

/** 界面语言（#1148）：数据库按它决定新建账本的默认分类、商家标签用哪种语言。 */
export const appLocaleHeader = "x-app-locale";

/**
 * 创建携带当前用户 Session、受 RLS 保护的认证 Supabase Client。
 * 默认应使用此工厂；只有确有必要的后台操作才使用 service-role Client。
 */
export async function createAuthenticatedSupabaseClient({
  clientRequestId,
}: { clientRequestId?: string } = {}) {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: {
        headers: {
          [appLocaleHeader]: getCurrentLocale(),
          ...(clientRequestId
            ? { [clientRequestIdHeader]: clientRequestId }
            : {}),
        },
      },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components 无法始终写入 cookie。
            // Proxy 会刷新 Session 并写入更新后的 cookie。
          }
        },
      },
    },
  );
}

export type AuthenticatedSupabaseClient = Awaited<
  ReturnType<typeof createAuthenticatedSupabaseClient>
>;
