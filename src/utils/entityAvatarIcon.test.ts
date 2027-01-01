import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityAvatarUrl,
  getPresetAvatarIconName,
  isCustomEntityAvatar,
  isEntityAvatarImageMimeType,
  isLedgerEntityAvatarUrl,
  toPresetAvatarIconUrl,
} from "./entityAvatarIcon";

const ledgerId = "00000000-0000-4000-8000-000000000032";
const objectName = "0f8fad5b-d9cb-469f-a165-70867728950e.webp";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("预设图标", () => {
  it("kura: 前缀加图标 key，清单外的 key 不认", () => {
    expect(toPresetAvatarIconUrl("bank")).toBe("kura:bank");
    expect(getPresetAvatarIconName("kura:bank")).toBe("bank");
    expect(getPresetAvatarIconName("kura:not-an-icon")).toBeNull();
    expect(getPresetAvatarIconName("https://example.com/bank")).toBeNull();
    expect(getPresetAvatarIconName(null)).toBeNull();
  });
});

describe("自己的图片", () => {
  it("公开地址按 entity-avatars bucket 生成，本地 http 地址返回 null", () => {
    expect(buildEntityAvatarUrl(`${ledgerId}/${objectName}`)).toBe(
      `https://project.supabase.co/storage/v1/object/public/entity-avatars/${ledgerId}/${objectName}`,
    );
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    expect(buildEntityAvatarUrl(`${ledgerId}/${objectName}`)).toBeNull();
  });

  it("只认本账本目录下服务端生成的文件名", () => {
    const url = buildEntityAvatarUrl(`${ledgerId}/${objectName}`);
    expect(isLedgerEntityAvatarUrl(url, ledgerId)).toBe(true);
    expect(isLedgerEntityAvatarUrl(url, "other-ledger")).toBe(false);
    expect(
      isLedgerEntityAvatarUrl(
        buildEntityAvatarUrl(`${ledgerId}/../secret.webp`),
        ledgerId,
      ),
    ).toBe(false);
    expect(isLedgerEntityAvatarUrl("", ledgerId)).toBe(false);
  });

  it("只接受 WebP 与 JPEG", () => {
    expect(isEntityAvatarImageMimeType("image/webp")).toBe(true);
    expect(isEntityAvatarImageMimeType("image/jpeg")).toBe(true);
    expect(isEntityAvatarImageMimeType("image/png")).toBe(false);
  });
});

describe("isCustomEntityAvatar", () => {
  it("预设图标与自己的图片算，网站图标与空值不算", () => {
    expect(isCustomEntityAvatar("kura:coffee")).toBe(true);
    expect(
      isCustomEntityAvatar(buildEntityAvatarUrl(`${ledgerId}/${objectName}`)),
    ).toBe(true);
    expect(
      isCustomEntityAvatar(
        "https://project.supabase.co/storage/v1/object/public/website-icons/example.com",
      ),
    ).toBe(false);
    expect(isCustomEntityAvatar("")).toBe(false);
  });
});
