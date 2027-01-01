"use client";

import { useRef, useState } from "react";

import { translate } from "i18n/translate";
import type { EntityAvatarImageActions } from "types/actions";
import { compressAvatarImage } from "utils/avatarImage";
import {
  entityAvatarImageField,
  entityAvatarImageMaxDimension,
  entityAvatarImageUrlField,
} from "utils/entityAvatarIcon";

export type EntityAvatarImageSource = "file" | "paste" | "url";

/**
 * 更换头像抽屉的「图片」「网址」来源（#1149）：图片先在浏览器缩小、转 WebP，再交给服务端保存；
 * 图片网址由服务端安全下载原图后走同一流程。保存成功后把地址交给 onDone。
 * 处理中锁住所有来源，只采用最后一次的结果。
 */
export function useEntityAvatarImage({
  actions,
  onDone,
}: {
  actions: EntityAvatarImageActions;
  onDone: (iconUrl: string) => void;
}) {
  const [pending, setPending] = useState<EntityAvatarImageSource | null>(null);
  const [error, setError] = useState<string>();
  const request = useRef(0);

  async function run(
    source: EntityAvatarImageSource,
    readImage: () => Promise<Blob | string>,
  ) {
    if (pending) return;
    const current = ++request.current;
    setPending(source);
    setError(undefined);
    try {
      const image = await readImage();
      if (typeof image === "string") throw new AvatarImageError(image);
      let compressed: Blob;
      try {
        compressed = await compressAvatarImage(
          image,
          entityAvatarImageMaxDimension,
        );
      } catch {
        throw new AvatarImageError(translate("entityAvatar.imageUnreadable"));
      }
      const data = new FormData();
      data.set(entityAvatarImageField, compressed);
      const result = await actions.upload({}, data);
      if (current !== request.current) return;
      if (result.error || !result.iconUrl) {
        throw new AvatarImageError(
          result.error ?? translate("entityAvatar.imageUnreadable"),
        );
      }
      onDone(result.iconUrl);
    } catch (caught) {
      if (current !== request.current) return;
      setError(
        caught instanceof AvatarImageError
          ? caught.message
          : translate("entityAvatar.imageUnreadable"),
      );
    } finally {
      if (current === request.current) setPending(null);
    }
  }

  return {
    error,
    pending,
    /** 选择或拖放的图片文件。 */
    submitFile: (file: Blob) => run("file", async () => file),
    /** 读剪贴板里的第一张图片（iPhone 长按图片「复制」后可用）。 */
    paste: () =>
      run("paste", async () => {
        let items: ClipboardItems;
        try {
          items = await navigator.clipboard.read();
        } catch {
          return translate("entityAvatar.pasteUnavailable");
        }
        for (const item of items) {
          const type = item.types.find((value) => value.startsWith("image/"));
          if (type) return item.getType(type);
        }
        return translate("entityAvatar.pasteEmpty");
      }),
    /** 粘贴事件里带的图片（电脑上 Ctrl / ⌘ + V）。 */
    submitPastedFile: (file: Blob) => run("paste", async () => file),
    submitImageUrl: (imageUrl: string) =>
      run("url", async () => {
        const data = new FormData();
        data.set(entityAvatarImageUrlField, imageUrl);
        const result = await actions.download({}, data);
        if (result.error || !result.imageDataUrl) {
          return result.error ?? translate("entityAvatar.imageUnreadable");
        }
        return (await fetch(result.imageDataUrl)).blob();
      }),
  };
}

class AvatarImageError extends Error {}
