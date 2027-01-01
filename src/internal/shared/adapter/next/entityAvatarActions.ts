import { createErrorState } from "internal/shared/adapter/next/actionState";
import { entityAvatarErrorMessages } from "internal/shared/entityAvatar/errors";
import { AppError } from "internal/shared/errors/appError";
import type { FetchedImage } from "internal/shared/websiteIcon/safeImageFetch";
import type { EntityAvatarImageActionState } from "types/actions";
import {
  entityAvatarImageField,
  entityAvatarImageUrlField,
} from "utils/entityAvatarIcon";
import { getFormText } from "utils/formData";

function errorState(
  error: unknown,
  scope: string,
  fallback: string,
): EntityAvatarImageActionState {
  if (error instanceof AppError) return createErrorState(error.message);
  console.error(`[${scope}] avatar image action failed unexpectedly`, {
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return createErrorState(fallback);
}

/** 商家 / 账户共用：读出上传的图片交给 upload，返回保存后的地址。 */
export async function uploadEntityAvatarImage(
  formData: FormData,
  scope: string,
  upload: (image: {
    bytes: Uint8Array;
    contentType: string;
  }) => Promise<string>,
): Promise<EntityAvatarImageActionState> {
  const file = formData.get(entityAvatarImageField);
  if (!(file instanceof Blob)) {
    return createErrorState(entityAvatarErrorMessages.imageInvalid);
  }
  try {
    const iconUrl = await upload({
      bytes: new Uint8Array(await file.arrayBuffer()),
      contentType: file.type,
    });
    return { iconUrl };
  } catch (error) {
    return errorState(error, scope, entityAvatarErrorMessages.storageFailed);
  }
}

/** 商家 / 账户共用：按图片网址下载原图，以 data URL 返回给浏览器压缩。 */
export async function downloadEntityAvatarImage(
  formData: FormData,
  scope: string,
  download: (imageUrl: string) => Promise<FetchedImage>,
): Promise<EntityAvatarImageActionState> {
  const imageUrl = getFormText(formData, entityAvatarImageUrlField);
  if (!imageUrl) {
    return createErrorState(entityAvatarErrorMessages.imageUrlInvalid);
  }
  try {
    const { bytes, contentType } = await download(imageUrl);
    return {
      imageDataUrl: `data:${contentType};base64,${Buffer.from(bytes).toString("base64")}`,
    };
  } catch (error) {
    return errorState(error, scope, entityAvatarErrorMessages.imageFetchFailed);
  }
}
