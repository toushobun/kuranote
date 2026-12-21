import { describe, expect, it, vi } from "vitest";

import { createMerchantImportService } from "internal/merchant/service/merchantImportService";
import type { MerchantService } from "internal/merchant/service/merchantService";

function merchant(overrides: Record<string, unknown> = {}) {
  return {
    aliases: [],
    display_name: "业务超市",
    id: "merchant-1",
    name: "业务超市",
    note: null,
    tags: [{ id: "tag-1" }],
    website_url: null,
    ...overrides,
  };
}

function createService(
  overrides: Partial<MerchantService> = {},
  presetNames: string[] | null = null,
) {
  const addByName = vi.fn(async () => presetNames);
  const list = vi.fn(async () => ({
    merchants: [merchant()],
    tags: [{ id: "tag-1", name: "超市" }],
  }));
  const getMerchant = vi.fn(async () => merchant());
  const updateMerchant = vi.fn(async () => true);
  const createMerchant = vi.fn(async () => "merchant-new");
  const createTag = vi.fn(async () => "tag-new");
  const service = {
    createMerchant,
    createTag,
    getMerchant,
    list,
    updateMerchant,
    ...overrides,
  } as unknown as MerchantService;

  return {
    addByName,
    createMerchant,
    createTag,
    getMerchant,
    importService: createMerchantImportService(service, { addByName }),
    list,
    updateMerchant,
  };
}

describe("MerchantImportService", () => {
  it("loadContext 将商家别名与显示名合并为去重后的匹配名列表", async () => {
    const { importService } = createService();

    const context = await importService.loadContext({ ledgerId: "ledger-1" });

    expect(context).toEqual({
      merchants: [
        { id: "merchant-1", matchNames: ["业务超市"], tagIds: ["tag-1"] },
      ],
      tags: [{ id: "tag-1", name: "超市" }],
    });
  });

  it("loadContext 合并商家名、显示名与别名，去除重复项", async () => {
    const { importService } = createService({
      list: vi.fn(async () => ({
        merchants: [
          merchant({
            aliases: [{ alias: "业务超市" }, { alias: "業務スーパー" }],
            display_name: "業務スーパー",
          }),
        ],
        tags: [],
      })),
    } as never);

    const context = await importService.loadContext({ ledgerId: "ledger-1" });

    expect(context.merchants[0].matchNames).toEqual([
      "业务超市",
      "業務スーパー",
    ]);
  });

  it("createMerchant 委托 Service 写入并直接返回新商家 id，不重新查询", async () => {
    const { createMerchant, importService, list } = createService();

    const result = await importService.createMerchant({
      ledgerId: "ledger-1",
      name: "新商家",
      tagIds: ["tag-1"],
    });

    expect(createMerchant).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      name: "新商家",
      note: null,
      previewIconUrl: null,
      siteUrl: null,
      tagIds: ["tag-1"],
    });
    expect(result).toEqual({ merchantId: "merchant-new" });
    expect(list).not.toHaveBeenCalled();
  });

  it("createTag 委托 Service 写入并直接返回新标签 id，不重新查询", async () => {
    const { createTag, importService, list } = createService();

    const result = await importService.createTag({
      ledgerId: "ledger-1",
      name: "便利店",
    });

    expect(createTag).toHaveBeenCalledWith(
      expect.objectContaining({ ledgerId: "ledger-1", name: "便利店" }),
    );
    expect(result).toEqual({ tagId: "tag-new" });
    expect(list).not.toHaveBeenCalled();
  });

  it("createTag 按商家分类名称匹配图标，找不到时用默认分类图标", async () => {
    const { createTag, importService } = createService();

    await importService.createTag({ ledgerId: "ledger-1", name: "便利店" });
    await importService.createTag({ ledgerId: "ledger-1", name: "其他店铺" });

    expect(createTag).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ icon: "convenience-store" }),
    );
    expect(createTag).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ icon: "tag-default" }),
    );
  });

  it("addTag 已挂载该标签时不重复写入", async () => {
    const { getMerchant, importService, updateMerchant } = createService();

    await importService.addTag({
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
      tagId: "tag-1",
    });

    expect(getMerchant).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
    });
    expect(updateMerchant).not.toHaveBeenCalled();
  });

  it("addTag 追加新标签时保留既有标签并写入", async () => {
    const { importService, updateMerchant } = createService();

    await importService.addTag({
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
      tagId: "tag-2",
    });

    expect(updateMerchant).toHaveBeenCalledWith({
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
      name: "业务超市",
      note: null,
      previewIconUrl: null,
      siteUrl: null,
      tagIds: ["tag-1", "tag-2"],
      addedAliases: [],
      archivedAliasIds: [],
      preferredAlias: null,
    });
  });

  it("导入新增分类时保持原来选中的显示名", async () => {
    const { importService, updateMerchant } = createService({
      getMerchant: vi.fn(async () =>
        merchant({
          aliases: [
            { alias: "来福", is_preferred: true },
            { alias: "LIFE", is_preferred: false },
          ],
        }),
      ),
    } as never);

    await importService.addTag({
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
      tagId: "tag-2",
    });

    expect(updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        addedAliases: [],
        archivedAliasIds: [],
        preferredAlias: "来福",
      }),
    );
  });

  it("addAliases 只追加还没有的写法（不区分大小写），保留分类与显示名", async () => {
    const { importService, updateMerchant } = createService({
      getMerchant: vi.fn(async () =>
        merchant({ aliases: [{ alias: "来福", is_preferred: true }] }),
      ),
    } as never);

    await importService.addAliases({
      aliases: ["业务超市", "来福", "業務スーパー", "業務スーパー"],
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
    });

    expect(updateMerchant).toHaveBeenCalledWith(
      expect.objectContaining({
        addedAliases: ["業務スーパー"],
        preferredAlias: "来福",
        tagIds: ["tag-1"],
      }),
    );
  });

  it("addAliases 没有新写法时不写入", async () => {
    const { importService, updateMerchant } = createService();
    await importService.addAliases({
      aliases: ["业务超市"],
      ledgerId: "ledger-1",
      merchantId: "merchant-1",
    });
    expect(updateMerchant).not.toHaveBeenCalled();
  });

  it("addPresetMerchant 对上预设商家时返回账本里按预设添加的那家与最新商家分类", async () => {
    const preset = merchant({
      aliases: [{ alias: "業務スーパー" }],
      id: "merchant-preset",
      name: "業務スーパー",
    });
    const { addByName, importService } = createService(
      {
        list: vi.fn(async () => ({
          merchants: [
            merchant({
              display_name: "其他",
              id: "merchant-other",
              name: "其他",
            }),
            preset,
          ],
          tags: [{ id: "tag-2", name: "超市" }],
        })),
      } as never,
      ["業務スーパー", "业务超市"],
    );

    expect(
      await importService.addPresetMerchant({
        ledgerId: "ledger-1",
        name: "业务超市",
      }),
    ).toEqual({
      merchant: expect.objectContaining({ id: "merchant-preset" }),
      tags: [{ id: "tag-2", name: "超市" }],
    });
    expect(addByName).toHaveBeenCalledWith("ledger-1", "业务超市");
  });

  it("addPresetMerchant 没对上预设商家时返回 null，不读取商家", async () => {
    const { importService, list } = createService();

    expect(
      await importService.addPresetMerchant({
        ledgerId: "ledger-1",
        name: "街角小店",
      }),
    ).toBeNull();
    expect(list).not.toHaveBeenCalled();
  });
});
