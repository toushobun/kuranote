import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildStoredWebsiteIconUrl,
  getWebsiteIconObjectKey,
  parseWebsiteUrl,
} from "./websiteIcons";

describe("parseWebsiteUrl", () => {
  it("没写协议时自动补 https://，协议统一小写", () => {
    expect(parseWebsiteUrl("boc.cn")).toBe("https://boc.cn");
    expect(parseWebsiteUrl(" www.boc.cn/zh ")).toBe("https://www.boc.cn/zh");
    expect(parseWebsiteUrl("HTTPS://Example.com")).toBe("https://Example.com");
    expect(parseWebsiteUrl("http://example.com")).toBe("http://example.com");
  });

  it("空值返回 null，不像网址的输入返回 undefined", () => {
    expect(parseWebsiteUrl("")).toBeNull();
    expect(parseWebsiteUrl(null)).toBeNull();
    expect(parseWebsiteUrl("ftp://example.com")).toBeUndefined();
    expect(parseWebsiteUrl("中国银行")).toBeUndefined();
    expect(parseWebsiteUrl("not a url")).toBeUndefined();
    expect(parseWebsiteUrl("https:example.com")).toBeUndefined();
  });
});

describe("getWebsiteIconObjectKey", () => {
  it("取小写主机名，http 与 https 共用，路径与查询参数不影响", () => {
    expect(getWebsiteIconObjectKey("https://Example.com")).toBe("example.com");
    expect(
      getWebsiteIconObjectKey("http://www.skylark.co.jp/gusto/?from=top#menu"),
    ).toBe("www.skylark.co.jp");
  });

  it("默认端口省略，其他端口追加「_端口」", () => {
    expect(getWebsiteIconObjectKey("https://example.com:443/")).toBe(
      "example.com",
    );
    expect(getWebsiteIconObjectKey("http://example.com:80/")).toBe(
      "example.com",
    );
    expect(getWebsiteIconObjectKey("https://example.com:8443")).toBe(
      "example.com_8443",
    );
  });

  it("无官网或官网无效时返回 null", () => {
    expect(getWebsiteIconObjectKey(null)).toBeNull();
    expect(getWebsiteIconObjectKey("")).toBeNull();
    expect(getWebsiteIconObjectKey("ftp://example.com")).toBeNull();
    expect(getWebsiteIconObjectKey("https:example.com")).toBeNull();
    expect(getWebsiteIconObjectKey("not a url")).toBeNull();
  });
});

describe("buildStoredWebsiteIconUrl", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("生成 website-icons bucket 的公开地址", () => {
    expect(buildStoredWebsiteIconUrl("https://www.amazon.co.jp/")).toBe(
      "https://project.supabase.co/storage/v1/object/public/website-icons/www.amazon.co.jp",
    );
  });

  it("无官网时返回 null", () => {
    expect(buildStoredWebsiteIconUrl(null)).toBeNull();
  });

  it("Supabase 地址不是 https（本地开发）时返回 null", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    expect(buildStoredWebsiteIconUrl("https://example.com")).toBeNull();
  });
});
