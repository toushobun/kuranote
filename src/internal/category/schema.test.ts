// @vitest-environment node

import { describe, expect, it } from "vitest";

import { categoryErrorCodes } from "internal/category/errors";
import {
  createCategoryRequestSchema,
  parseCreateCategoryForm,
  parseMergeCategoriesForm,
  parseMoveCategoryForm,
  parseReorderCategoriesForm,
  parseUpdateCategoryForm,
  reorderCategoriesRequestSchema,
} from "internal/category/schema";

const categoryId = "00000000-0000-4000-8000-000000000101";
const secondCategoryId = "00000000-0000-4000-8000-000000000102";

function createCategoryFormData() {
  const formData = new FormData();
  formData.set("iconName", "dining");
  formData.set("name", "餐饮");
  formData.set("parentId", "");
  formData.set("type", "expense");
  return formData;
}

describe("category schema", () => {
  it("创建请求会 trim 名称并接受图标库中的图标", () => {
    expect(
      createCategoryRequestSchema.parse({
        iconName: "dining",
        name: "  餐饮  ",
        parentId: null,
        type: "expense",
      }),
    ).toEqual({
      iconName: "dining",
      name: "餐饮",
      parentId: null,
      type: "expense",
    });
  });

  it("名称超过 100 个字符时拒绝", () => {
    const result = createCategoryRequestSchema.safeParse({
      iconName: "dining",
      name: "食".repeat(101),
      parentId: null,
      type: "expense",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe(
        categoryErrorCodes.nameTooLong,
      );
    }
  });

  it("Server Action 创建表单复用同一 Schema 错误码", () => {
    const formData = createCategoryFormData();
    formData.set("iconName", "not-an-icon");

    expect(parseCreateCategoryForm(formData)).toEqual({
      error: categoryErrorCodes.iconInvalid,
      ok: false,
    });
  });

  it("更新表单保留合法 categoryId 供错误回跳定位", () => {
    const formData = createCategoryFormData();
    formData.set("categoryId", categoryId);
    formData.set("name", "");

    expect(parseUpdateCategoryForm(formData)).toEqual({
      categoryId,
      error: categoryErrorCodes.nameRequired,
      ok: false,
    });
  });

  it("更新表单不把非法 categoryId 带回错误 URL", () => {
    const formData = createCategoryFormData();
    formData.set("categoryId", "invalid-category-id");

    expect(parseUpdateCategoryForm(formData)).toEqual({
      error: categoryErrorCodes.categoryInvalid,
      ok: false,
    });
  });

  it("排序拒绝重复、空数组和超过上限的分类 ID", () => {
    expect(
      reorderCategoriesRequestSchema.safeParse({
        categoryIds: [categoryId, categoryId],
        parentId: null,
        type: "expense",
      }).success,
    ).toBe(false);
    expect(
      reorderCategoriesRequestSchema.safeParse({
        categoryIds: [],
        parentId: null,
        type: "expense",
      }).success,
    ).toBe(false);
    expect(
      reorderCategoriesRequestSchema.safeParse({
        categoryIds: Array.from(
          { length: 201 },
          (_, index) =>
            `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        ),
        parentId: null,
        type: "expense",
      }).success,
    ).toBe(false);
  });

  it("排序表单 JSON 损坏或分类 ID 非法时返回 order_invalid", () => {
    const malformedJsonForm = new FormData();
    malformedJsonForm.set("categoryIds", "[");
    malformedJsonForm.set("parentId", "");
    malformedJsonForm.set("type", "expense");

    expect(parseReorderCategoriesForm(malformedJsonForm)).toEqual({
      error: categoryErrorCodes.orderInvalid,
      ok: false,
    });

    const invalidIdForm = new FormData();
    invalidIdForm.set("categoryIds", JSON.stringify(["invalid-category-id"]));
    invalidIdForm.set("parentId", "");
    invalidIdForm.set("type", "expense");

    expect(parseReorderCategoriesForm(invalidIdForm)).toEqual({
      error: categoryErrorCodes.orderInvalid,
      ok: false,
    });
  });

  it("排序表单正常时返回规范化参数", () => {
    const formData = new FormData();
    formData.set("categoryIds", JSON.stringify([categoryId, secondCategoryId]));
    formData.set("parentId", "");
    formData.set("type", "income");

    expect(parseReorderCategoriesForm(formData)).toEqual({
      ok: true,
      value: {
        categoryIds: [categoryId, secondCategoryId],
        parentId: null,
        type: "income",
      },
    });
  });
});

describe("小分类移动与合并表单（#1257）", () => {
  function form(values: Record<string, string>) {
    const formData = new FormData();
    for (const [key, value] of Object.entries(values)) formData.set(key, value);
    return formData;
  }

  it("移动表单返回小分类、目标大分类与完整顺序", () => {
    expect(
      parseMoveCategoryForm(
        form({
          categoryId,
          categoryIds: JSON.stringify([secondCategoryId, categoryId]),
          parentId: secondCategoryId,
        }),
      ),
    ).toEqual({
      ok: true,
      value: {
        categoryId,
        categoryIds: [secondCategoryId, categoryId],
        parentId: secondCategoryId,
      },
    });
  });

  it("移动表单缺少目标大分类或顺序无效时返回对应错误", () => {
    expect(
      parseMoveCategoryForm(
        form({ categoryId, categoryIds: JSON.stringify([categoryId]) }),
      ),
    ).toEqual({ error: categoryErrorCodes.parentInvalid, ok: false });
    expect(
      parseMoveCategoryForm(
        form({ categoryId, categoryIds: "[", parentId: secondCategoryId }),
      ),
    ).toEqual({ error: categoryErrorCodes.orderInvalid, ok: false });
  });

  it("合并表单两边相同时返回合并无效", () => {
    expect(
      parseMergeCategoriesForm(
        form({ keepCategoryId: categoryId, removeCategoryId: categoryId }),
      ),
    ).toEqual({ error: categoryErrorCodes.mergeInvalid, ok: false });
    expect(
      parseMergeCategoriesForm(
        form({
          keepCategoryId: categoryId,
          removeCategoryId: secondCategoryId,
        }),
      ),
    ).toEqual({
      ok: true,
      value: { keepCategoryId: categoryId, removeCategoryId: secondCategoryId },
    });
  });
});
