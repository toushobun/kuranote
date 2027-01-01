import {
  isKuraItemIconName,
  type KuraItemIconName,
} from "config/kuraItemIcons";

/**
 * 商家 / 账户头像（#1149）保存在 icon_url 一列，来源有三种：
 * - 网站图标：website-icons bucket 的公开地址（见 utils/websiteIcons）；
 * - 预设图标：`kura:<KuraNote 图标 key>`；
 * - 自己的图片（上传、粘贴、图片网址）：entity-avatars bucket 里「账本 id/随机名」的公开地址。
 */
const presetAvatarPrefix = "kura:";

/** 自己的图片存放的公开 Storage bucket（数据库 migration 中创建）。 */
export const entityAvatarBucket = "entity-avatars";

/** 上传头像图片、图片网址在表单里的字段名（浏览器与 Server Action 共用）。 */
export const entityAvatarImageField = "image";
export const entityAvatarImageUrlField = "imageUrl";

/** 自己的图片压缩后的最长边（px）：头像最大显示 56px，按 3 倍屏留余量。 */
export const entityAvatarImageMaxDimension = 256;

/** 上传到 entity-avatars 的图片格式与大小上限（与 bucket 设置一致）。 */
export const entityAvatarImageMimeTypes = ["image/webp", "image/jpeg"] as const;
export const entityAvatarImageMaxBytes = 256 * 1024;

export type EntityAvatarImageMimeType =
  (typeof entityAvatarImageMimeTypes)[number];

export function isEntityAvatarImageMimeType(
  value: string,
): value is EntityAvatarImageMimeType {
  return (entityAvatarImageMimeTypes as readonly string[]).includes(value);
}

export function toPresetAvatarIconUrl(name: KuraItemIconName): string {
  return `${presetAvatarPrefix}${name}`;
}

/** 预设图标头像对应的图标 key；不是预设图标（或 key 不在清单里）时返回 null。 */
export function getPresetAvatarIconName(
  iconUrl: string | null | undefined,
): KuraItemIconName | null {
  if (!iconUrl?.startsWith(presetAvatarPrefix)) return null;
  const name = iconUrl.slice(presetAvatarPrefix.length);
  return isKuraItemIconName(name) ? name : null;
}

const objectNamePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:webp|jpg)$/;

/** 自己的图片的对象路径：账本 id 目录下的随机文件名。 */
export function buildEntityAvatarObjectPath(
  ledgerId: string,
  objectName: string,
): string {
  return `${ledgerId}/${objectName}`;
}

/**
 * 自己的图片在本项目 Storage 中的公开地址。Supabase 地址不是 https（本地开发）时返回 null，
 * 因为数据库只接受 https 头像地址。
 */
export function buildEntityAvatarUrl(objectPath: string): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;
  const url = new URL(
    `/storage/v1/object/public/${entityAvatarBucket}/${objectPath}`,
    supabaseUrl,
  );
  return url.protocol === "https:" ? url.toString() : null;
}

/** 是否为本账本 entity-avatars 目录下、由服务端生成文件名的图片地址。 */
export function isLedgerEntityAvatarUrl(
  iconUrl: string | null | undefined,
  ledgerId: string,
): boolean {
  if (!iconUrl) return false;
  const prefix = buildEntityAvatarUrl(
    buildEntityAvatarObjectPath(ledgerId, ""),
  );
  if (!prefix || !iconUrl.startsWith(prefix)) return false;
  return objectNamePattern.test(iconUrl.slice(prefix.length));
}

/** 是否为预设图标或自己的图片（不是网站图标）；改网址时这类头像保留。 */
export function isCustomEntityAvatar(iconUrl: string | null | undefined) {
  if (!iconUrl) return false;
  return (
    getPresetAvatarIconName(iconUrl) !== null ||
    iconUrl.includes(`/storage/v1/object/public/${entityAvatarBucket}/`)
  );
}
