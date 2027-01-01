import { describe, expect, it } from "vitest";

import { getEntityAvatarPresetGroups } from "./entityAvatarPresets";
import { isKuraItemIconName } from "./kuraItemIcons";

describe("getEntityAvatarPresetGroups", () => {
  it.each(["account", "merchant"] as const)(
    "%s 的预设图标都在图标清单里且不重复",
    (kind) => {
      const icons = getEntityAvatarPresetGroups(kind).flatMap((group) =>
        group.options.map((option) => option.icon),
      );
      expect(icons.every(isKuraItemIconName)).toBe(true);
      expect(new Set(icons).size).toBe(icons.length);
    },
  );

  it("账户把「账户」一组放在最前，商家没有", () => {
    expect(getEntityAvatarPresetGroups("account")[0]?.label).toBe("账户");
    expect(
      getEntityAvatarPresetGroups("merchant").some(
        (group) => group.id === "account",
      ),
    ).toBe(false);
  });
});
