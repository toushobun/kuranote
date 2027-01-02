import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";

export type SettingsMenuProfile = {
  avatarUrl: string | null;
  displayName: string;
};

/** 「我的」顶部个人卡片读取头像与昵称，加载失败交给页面错误边界处理。 */
export async function loadSettingsMenuProfile(): Promise<SettingsMenuProfile> {
  const dependencies = await createServerRequestDependencies();
  const profile =
    await createRequestContainer(dependencies).user.service.getCurrentProfile();

  return { avatarUrl: profile.avatarUrl, displayName: profile.displayName };
}
