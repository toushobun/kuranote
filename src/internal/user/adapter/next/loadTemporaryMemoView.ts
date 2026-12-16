import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import type { TemporaryMemoView } from "internal/user/entity/temporaryMemo";

/** 临时备忘录读取：文字与已上传文件，加载失败交给页面错误边界处理。 */
export async function loadTemporaryMemoView(): Promise<TemporaryMemoView> {
  const dependencies = await createServerRequestDependencies();
  return createRequestContainer(
    dependencies,
  ).user.temporaryMemoService.getView();
}
