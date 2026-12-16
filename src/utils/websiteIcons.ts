export function parseWebsiteUrl(value: unknown): string | null | undefined {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmedValue = value.trim();
  if (trimmedValue.length === 0) {
    return null;
  }

  // 与数据库的 HTTP(S) 前缀约束一致。
  if (!/^https?:\/\//.test(trimmedValue)) return undefined;

  try {
    const url = new URL(trimmedValue);

    if (!["http:", "https:"].includes(url.protocol) || !url.hostname) {
      return undefined;
    }

    return trimmedValue;
  } catch {
    return undefined;
  }
}

/** 网站头像存放的公开 Storage bucket（数据库 migration 中创建）。 */
export const websiteIconBucket = "website-icons";

/**
 * 官网 → 头像对象键：小写主机名，非默认端口追加「_端口」，http 与 https 共用一份。
 * 数据库侧 public.website_icon_object_key 与此保持一致。无官网或官网无效时返回 null。
 */
export function getWebsiteIconObjectKey(websiteUrl: string | null) {
  const parsedWebsiteUrl = parseWebsiteUrl(websiteUrl);
  if (!parsedWebsiteUrl) return null;

  const { hostname, port } = new URL(parsedWebsiteUrl);
  return port ? `${hostname}_${port}` : hostname;
}

/**
 * 官网头像在本项目 Storage 中的公开地址（同步计算，浏览器与服务端共用）。
 * 账户、商家与创建账本向导的预设商家都用它；对象由服务端 ensure 后才存在，
 * 不存在时头像组件按加载失败显示文字头像。Supabase 地址不是 https（本地开发）时返回 null，
 * 因为数据库只接受 https 头像地址。
 */
export function buildStoredWebsiteIconUrl(websiteUrl: string | null) {
  const objectKey = getWebsiteIconObjectKey(websiteUrl);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!objectKey || !supabaseUrl) return null;

  const url = new URL(
    `/storage/v1/object/public/${websiteIconBucket}/${objectKey}`,
    supabaseUrl,
  );
  return url.protocol === "https:" ? url.toString() : null;
}
