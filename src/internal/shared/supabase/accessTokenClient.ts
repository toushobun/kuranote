import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";

import { getCurrentLocale } from "i18n/translate";
import {
  appLocaleHeader,
  clientRequestIdHeader,
  type AuthenticatedSupabaseClient,
} from "internal/shared/supabase/authenticatedClient";

/**
 * 用服务端签发的用户 JWT 创建 Supabase Client（#1402 API 令牌）。
 * 与网页登录的 Client 一样受 RLS 保护；不读写 Cookie、不持久化 Session。
 */
export function createAccessTokenSupabaseClient({
  accessToken,
  clientRequestId,
}: {
  accessToken: string;
  clientRequestId?: string;
}): AuthenticatedSupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error("Supabase environment variables are missing.");
  }

  return createSupabaseClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        [appLocaleHeader]: getCurrentLocale(),
        ...(clientRequestId
          ? { [clientRequestIdHeader]: clientRequestId }
          : {}),
      },
    },
  });
}
