// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getLedgerSetupTemplate } from "internal/ledger";
import { buildMerchantChecklist } from "utils/merchantPresets";
import { createMerchantPresetService } from "./merchantPresetService";
import {
  AuthorizationError,
  ConflictError,
  ValidationError,
} from "internal/shared/errors/appError";
import {
  createMerchantAliasRow,
  createMerchantRow,
} from "test/mocks/merchants";

function setup(
  region: "jp" | "cn" | null = "jp",
  existingNames: string[] = [],
) {
  const repository = {
    getRegion: vi.fn().mockResolvedValue(region),
    listExistingNames: vi
      .fn()
      .mockResolvedValue({ names: existingNames, aliases: existingNames }),
    add: vi.fn().mockResolvedValue(1),
    mergeIntoPreset: vi.fn().mockResolvedValue(true),
  };
  const merchantService = {
    assertCanManage: vi.fn(),
    getMerchant: vi.fn().mockResolvedValue(
      createMerchantRow({
        aliases: [createMerchantAliasRow({ alias: "にしまつや" })],
        id: "source",
        name: "西松屋1",
      }),
    ),
    listActiveOptions: vi
      .fn()
      .mockResolvedValue([
        { icon_url: null, id: "created-lawson", name: "ローソン" },
      ]),
    listMergeOptions: vi.fn().mockResolvedValue({
      options: [],
      sourceRecordCount: 12,
    }),
  };
  const service = createMerchantPresetService({
    repository,
    merchantService,
    templateService: { getTemplate: getLedgerSetupTemplate },
  });
  return { service, repository, merchantService };
}
const template = getLedgerSetupTemplate("jp")!;
const preset = template.merchants.find(
  ({ aliases, websiteUrl }) => aliases.length > 0 && websiteUrl,
)!;
const input = {
  regions: ["jp"] as ("jp" | "cn")[],
  templateVersion: template.version,
  selectedKeys: [preset.key],
};

describe("merchantPresetService", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("中国地区可添加中国独有商家和共用商家，与账本币种无关", async () => {
    const { service, repository } = setup("cn");
    await service.add("ledger", {
      regions: ["cn"],
      templateVersion: template.version,
      selectedKeys: ["hema", "starbucks"],
    });
    expect(repository.add).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          merchants: expect.arrayContaining([
            expect.objectContaining({ name: "盒马" }),
            expect.objectContaining({ name: "星巴克" }),
          ]),
        }),
      }),
    );
  });
  it("歧义别名不误判另一地区商家已添加", async () => {
    const { service, repository } = setup("jp", ["邮局"]);
    await service.add("ledger", {
      regions: ["cn"],
      templateVersion: template.version,
      selectedKeys: ["china_post"],
    });
    expect(repository.add).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          merchants: [
            expect.objectContaining({
              name: "中国邮政",
              matchNames: expect.not.arrayContaining(["邮局"]),
            }),
          ],
        }),
      }),
    );
  });
  it.each([
    { ...input, regions: ["cn"] as ("jp" | "cn")[], selectedKeys: ["aeon"] },
    { ...input, selectedKeys: ["not-a-key"] },
    { ...input, templateVersion: -1 },
    { ...input, templateVersion: 999 },
    { ...input, selectedKeys: [] },
    { ...input, name: "客户端伪造名称" },
  ])("拒绝非法 key、币种、版本与额外商家资料：%j", async (value) => {
    const { service, repository } = setup();
    await expect(service.add("ledger", value)).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(repository.add).not.toHaveBeenCalled();
  });
  it("未知历史地区可以显式选择地区添加，不依赖币种", async () => {
    const { service } = setup(null);
    await expect(service.add("ledger", input)).resolves.toBe(1);
  });
  it.each([preset.name.toUpperCase(), preset.aliases[0]!.alias.toUpperCase()])(
    "名称或别名忽略大小写匹配后跳过，不补现有资料：%s",
    async (name) => {
      const { service, repository } = setup("jp", [name]);
      await service.add("ledger", input);
      expect(repository.add).toHaveBeenCalledWith({
        ledgerId: "ledger",
        payload: { merchants: [], merchantTags: [] },
      });
    },
  );
  it("去重 key 后仅用模板构建官网、别名、头像与全部标签", async () => {
    const { service, repository } = setup();
    await service.add("ledger", {
      ...input,
      selectedKeys: [preset.key, preset.key],
    });
    const payload = repository.add.mock.calls[0]![0].payload;
    expect(payload.merchants).toHaveLength(1);
    expect(payload.merchants[0]).toMatchObject({
      name: preset.name,
      websiteUrl: preset.websiteUrl,
      aliases: preset.aliases,
      tagKeys: preset.tagKeys,
      iconUrl: expect.stringContaining(
        "/storage/v1/object/public/website-icons/",
      ),
    });
    expect(
      payload.merchantTags.map((tag: { key: string }) => tag.key).sort(),
    ).toEqual([...preset.tagKeys].sort());
  });
  it("权限拒绝时不读取模板上下文，也不写入", async () => {
    const { service, repository, merchantService } = setup();
    merchantService.assertCanManage.mockRejectedValue(
      new AuthorizationError("permission_denied", "没有管理商家的权限"),
    );
    await expect(service.add("ledger", input)).rejects.toBeInstanceOf(
      AuthorizationError,
    );
    expect(repository.getRegion).not.toHaveBeenCalled();
    expect(repository.add).not.toHaveBeenCalled();
  });
  it("加载仅返回币种、版本、勾选列表与已添加 key，不返回写入资料", async () => {
    const { service, merchantService } = setup("jp", [
      preset.aliases[0]!.alias.toUpperCase(),
    ]);
    const options = await service.load("ledger");
    expect(options).toEqual({
      region: "jp",
      templateVersion: template.version,
      ...buildMerchantChecklist(template),
      addedKeys: expect.arrayContaining([preset.key]),
    });
    expect(Object.keys(options).sort()).toEqual([
      "addedKeys",
      "groups",
      "items",
      "region",
      "templateVersion",
    ]);
    expect(JSON.stringify(options)).not.toContain('"aliases"');
    expect(merchantService.assertCanManage).toHaveBeenCalledWith({
      ledgerId: "ledger",
    });
  });
  it("加载同样校验管理权限，拒绝后不读取数据", async () => {
    const { service, repository, merchantService } = setup();
    merchantService.assertCanManage.mockRejectedValue(
      new AuthorizationError("permission_denied", "没有管理商家的权限"),
    );
    await expect(service.load("ledger")).rejects.toBeInstanceOf(
      AuthorizationError,
    );
    expect(repository.getRegion).not.toHaveBeenCalled();
    expect(repository.listExistingNames).not.toHaveBeenCalled();
  });
  it("历史地区未知时提供完整目录并要求先选择地区", async () => {
    const options = await setup(null).service.load("ledger");
    expect(options.region).toBeNull();
    expect(options.items).toHaveLength(428);
    expect(options.templateVersion).toBe(template.version);
  });

  describe("addByName", () => {
    const alias = preset.aliases[0].alias;

    it("名称对上预设商家的别名（不区分大小写）时按预设添加，返回预设的全部名称", async () => {
      const { service, repository } = setup();

      const names = await service.addByName(
        "ledger",
        ` ${alias.toUpperCase()} `,
      );

      expect(names).toContain(preset.name);
      expect(names).toContain(alias);
      expect(repository.add).toHaveBeenCalledWith({
        ledgerId: "ledger",
        payload: expect.objectContaining({
          merchants: [expect.objectContaining({ name: preset.name })],
        }),
      });
    });

    it("没对上预设商家时不写入，返回 null", async () => {
      const { service, repository } = setup();

      expect(await service.addByName("ledger", "街角的无名小店")).toBeNull();
      expect(repository.add).not.toHaveBeenCalled();
    });

    it("没有管理权限时不读取模板，也不写入", async () => {
      const { service, repository, merchantService } = setup();
      merchantService.assertCanManage.mockRejectedValue(
        new AuthorizationError("permission_denied", "denied"),
      );

      await expect(service.addByName("ledger", alias)).rejects.toBeInstanceOf(
        AuthorizationError,
      );
      expect(repository.getRegion).not.toHaveBeenCalled();
      expect(repository.add).not.toHaveBeenCalled();
    });
  });

  describe("新增商家时名称对上预设 #1505", () => {
    it("中文别名对上日本预设时返回日文正式名、别名、分类与图标", async () => {
      const check = await setup().service.matchByName("ledger", " 罗森 ");
      const match = check.preset;

      expect(check.exists).toBe(false);
      expect(match).toMatchObject({
        key: "lawson",
        name: "ローソン",
        tagNames: ["便利店"],
        websiteUrl: "https://www.lawson.co.jp/",
      });
      expect(match?.aliases).toContain("罗森");
      expect(match?.iconUrl).toContain("lawson.co.jp");
    });

    it("中国地区账本对上同一品牌时优先中国版", async () => {
      expect(
        (await setup("cn").service.matchByName("ledger", "罗森")).preset?.key,
      ).toBe("lawson_cn");
    });

    it("账本里已有这家预设商家、或没对上时 preset 为 null", async () => {
      expect(
        await setup("jp", ["ローソン"]).service.matchByName("ledger", "罗森"),
      ).toEqual({ exists: false, preset: null });
      expect(
        await setup().service.matchByName("ledger", "街角的无名小店"),
      ).toEqual({ exists: false, preset: null });
    });

    it("账本里已有同名商家（正式名或别名，不区分大小写）时 exists 为 true", async () => {
      const { service, repository } = setup();
      repository.listExistingNames.mockResolvedValue({
        names: ["罗森"],
        aliases: ["LAWSON"],
      });

      expect(await service.matchByName("ledger", " 罗森 ")).toEqual({
        exists: true,
        preset: null,
      });
      expect(await service.matchByName("ledger", "lawson")).toEqual({
        exists: true,
        preset: null,
      });
    });

    it("直接添加按预设写入并返回新商家 ID", async () => {
      const { service, repository } = setup();

      await expect(service.addByKey("ledger", "lawson")).resolves.toBe(
        "created-lawson",
      );
      expect(repository.add).toHaveBeenCalledWith({
        ledgerId: "ledger",
        payload: expect.objectContaining({
          merchants: [expect.objectContaining({ name: "ローソン" })],
        }),
      });
    });

    it("已添加或不存在的预设拒绝写入", async () => {
      const added = setup("jp", ["ローソン"]);
      await expect(
        added.service.addByKey("ledger", "lawson"),
      ).rejects.toBeInstanceOf(ValidationError);
      const unknown = setup();
      await expect(
        unknown.service.addByKey("ledger", "no_such_preset"),
      ).rejects.toBeInstanceOf(ValidationError);
      expect(added.repository.add).not.toHaveBeenCalled();
      expect(unknown.repository.add).not.toHaveBeenCalled();
    });
  });

  describe("合并到预设商家 #1250", () => {
    it("候选只列没添加的预设，写法相近的排前面，带分类名与地区", async () => {
      const { service } = setup("jp", ["优衣库"]);

      const result = await service.loadMergeOptions({
        ledgerId: "ledger",
        merchantId: "source",
      });

      expect(result.sourceRecordCount).toBe(12);
      expect(result.presets[0]).toEqual(
        expect.objectContaining({
          key: "nishimatsuya",
          name: "西松屋",
          regions: ["jp"],
          similar: true,
          tagNames: ["购物订阅"],
        }),
      );
      expect(result.presets.some(({ key }) => key === "uniqlo")).toBe(false);
      expect(result.presets.filter(({ similar }) => similar)).toHaveLength(1);
    });

    it("按预设资料调用同事务的合并 RPC", async () => {
      const { service, repository } = setup();

      await service.mergeIntoPreset({
        ledgerId: "ledger",
        name: "西松屋",
        presetKey: "nishimatsuya",
        sourceMerchantId: "source",
      });

      expect(repository.mergeIntoPreset).toHaveBeenCalledWith({
        ledgerId: "ledger",
        name: "西松屋",
        payload: expect.objectContaining({
          merchants: [expect.objectContaining({ name: "西松屋" })],
        }),
        sourceMerchantId: "source",
      });
    });

    it.each([
      ["不存在的预设", "no_such_preset", []],
      ["已添加到账本的预设", "nishimatsuya", ["西松屋"]],
    ])("%s不能合并", async (_label, presetKey, existing) => {
      const { service, repository } = setup("jp", existing);

      await expect(
        service.mergeIntoPreset({
          ledgerId: "ledger",
          name: "西松屋",
          presetKey,
          sourceMerchantId: "source",
        }),
      ).rejects.toBeInstanceOf(ValidationError);
      expect(repository.mergeIntoPreset).not.toHaveBeenCalled();
    });

    it("RPC 发现预设已被添加（返回 false）时提示刷新后重试", async () => {
      const { service, repository } = setup();
      repository.mergeIntoPreset.mockResolvedValue(false);

      await expect(
        service.mergeIntoPreset({
          ledgerId: "ledger",
          name: "西松屋",
          presetKey: "nishimatsuya",
          sourceMerchantId: "source",
        }),
      ).rejects.toBeInstanceOf(ConflictError);
    });
  });
});
