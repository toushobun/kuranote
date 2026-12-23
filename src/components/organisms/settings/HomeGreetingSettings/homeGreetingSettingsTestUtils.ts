import { homeGreetingHolidayCountries } from "internal/user";
import type { HomeGreetingSettingsAction } from "types/user";

/** 测试与 Storybook 用：把提交的设置原样当作保存成功返回。 */
export const echoHomeGreetingSettingsAction: HomeGreetingSettingsAction =
  async (_state, formData) => {
    const submitted = formData.getAll("holidayCountries");
    return {
      settings: {
        enabled: formData.get("enabled") === "true",
        holidayCountries: homeGreetingHolidayCountries.filter((country) =>
          submitted.includes(country),
        ),
      },
    };
  };
