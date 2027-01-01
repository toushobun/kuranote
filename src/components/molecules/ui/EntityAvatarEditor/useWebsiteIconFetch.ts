"use client";

import { useRef, useState } from "react";

import type { WebsiteIconStateAction } from "types/actions";
import { isCustomEntityAvatar } from "utils/entityAvatarIcon";

export type WebsiteIconStatus = "error" | "idle" | "loading" | "success";

/**
 * 商家 / 账户共用：按网址获取网站图标（#1149）。
 * 图标地址由调用方保存（onIconUrlChange），这里只管获取状态；
 * 取到图标时把网址换成服务端补全后的写法（onWebsiteUrlChange，如 boc.cn → https://www.boc.cn）；
 * 连续点击或获取中改网址时，只采用最后一次请求的结果。
 * 预设图标、自己的图片由「更换头像」抽屉经 replace 换上，不显示获取状态，改网址时也保留。
 */
export function useWebsiteIconFetch({
  fetchIconAction,
  iconUrl,
  onIconUrlChange,
  onWebsiteUrlChange,
  websiteUrl,
}: {
  fetchIconAction?: WebsiteIconStateAction;
  iconUrl: string;
  onIconUrlChange: (iconUrl: string) => void;
  /** 只改网址，不要清掉图标。 */
  onWebsiteUrlChange: (websiteUrl: string) => void;
  websiteUrl: string;
}) {
  const [status, setStatus] = useState<WebsiteIconStatus>(
    iconUrl && !isCustomEntityAvatar(iconUrl) ? "success" : "idle",
  );
  const [error, setError] = useState<string>();
  const request = useRef(0);

  function replace(nextIconUrl: string) {
    request.current += 1;
    setStatus("idle");
    setError(undefined);
    onIconUrlChange(nextIconUrl);
  }

  function clear() {
    replace("");
  }

  /** 网址改了：网站图标跟着作废，预设图标与自己的图片保留。 */
  function clearWebsiteIcon() {
    if (!isCustomEntityAvatar(iconUrl)) clear();
  }

  async function fetchIcon() {
    if (!fetchIconAction) return;
    const current = ++request.current;
    setStatus("loading");
    setError(undefined);
    const data = new FormData();
    data.set("websiteUrl", websiteUrl);
    let result: Awaited<ReturnType<WebsiteIconStateAction>>;
    try {
      result = await fetchIconAction({}, data);
    } catch {
      result = {};
    }
    if (current !== request.current) return;

    const nextIconUrl = result.error ? "" : (result.iconUrl ?? "");
    if (nextIconUrl && result.websiteUrl && result.websiteUrl !== websiteUrl) {
      onWebsiteUrlChange(result.websiteUrl);
    }
    onIconUrlChange(nextIconUrl);
    setStatus(nextIconUrl ? "success" : "error");
    setError(result.error);
  }

  return { clear, clearWebsiteIcon, error, fetchIcon, replace, status };
}
