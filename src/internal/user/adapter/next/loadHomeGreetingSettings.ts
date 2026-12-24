import { createRequestContainer } from "internal/container";
import { createServerRequestDependencies } from "internal/shared/context/createServerRequestDependencies";
import type { HomeGreetingSettings } from "types/user";

/** App 偏好设置页读取问候语设置，加载失败交给页面错误边界处理。 */
export async function loadHomeGreetingSettings(): Promise<HomeGreetingSettings> {
  const dependencies = await createServerRequestDependencies();
  const profile =
    await createRequestContainer(dependencies).user.service.getCurrentProfile();

  return {
    enabled: profile.homeGreetingEnabled,
    holidayCountries: profile.homeGreetingHolidayCountries,
  };
}
