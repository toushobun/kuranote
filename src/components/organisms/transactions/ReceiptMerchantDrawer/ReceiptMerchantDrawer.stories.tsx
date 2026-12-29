import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { userEvent, within } from "storybook/test";
import { PickerColumnsProvider } from "providers/PickerColumnsProvider/PickerColumnsProvider";
import { flowFixture } from "test/mocks/transactionStepFlow";
import { ReceiptMerchantDrawer } from "./ReceiptMerchantDrawer";

const meta = {
  title: "Organisms/Transactions/ReceiptMerchantDrawer",
  component: ReceiptMerchantDrawer,
  args: {
    picker: {
      open: true,
      suspended: false,
      openPicker: () => {},
      closePicker: () => {},
      selectMerchant: () => {},
      onAddMerchant: undefined,
    },
    merchants: flowFixture.merchants,
    merchantTags: flowFixture.merchantTags,
    frequentMerchants: flowFixture.frequentMerchants,
  },
} satisfies Meta<typeof ReceiptMerchantDrawer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { name: "选择商家" };
export const WithCreation: Story = {
  name: "有新增商家权限",
  args: { picker: { ...meta.args.picker, onAddMerchant: () => {} } },
};

export const ManyMerchants: Story = {
  name: "多标签和长列表",
  args: {
    selectedMerchantId: "merchant-0",
    merchants: Array.from({ length: 32 }, (_, index) => ({
      ...flowFixture.merchants[index % flowFixture.merchants.length],
      id: `merchant-${index}`,
      name: `商家${index + 1}`,
      tags:
        index % 2 === 0
          ? flowFixture.merchantTags
          : [flowFixture.merchantTags[0]],
    })),
  },
};

export const ThreeColumns: Story = {
  name: "每行 3 个",
  decorators: [
    (Story) => (
      <PickerColumnsProvider initialPreferences={{ merchantPickerColumns: 3 }}>
        <Story />
      </PickerColumnsProvider>
    ),
  ],
};

export const SixColumns: Story = {
  name: "每行 6 个",
  decorators: [
    (Story) => (
      <PickerColumnsProvider initialPreferences={{ merchantPickerColumns: 6 }}>
        <Story />
      </PickerColumnsProvider>
    ),
  ],
};

const realNames = [
  "セブン-イレブン",
  "ファミリーマート",
  "ローソン",
  "Amazon",
  "楽天市場",
  "無印良品",
  "UNIQLO",
  "マツモトキヨシ",
  "JR东日本",
  "東京メトロ",
  "スターバックス",
  "マクドナルド",
  "すき家",
  "サイゼリヤ",
  "イオン",
  "西友",
  "ドン・キホーテ",
  "ヨドバシカメラ",
  "ビックカメラ",
  "ダイソー",
  "Apple",
  "Netflix",
  "东京电力",
  "东京燃气",
  "公司",
  "ニトリ",
  "コストコ",
  "成城石井",
];
const realMerchants = realNames.map((name, index) => ({
  ...flowFixture.merchants[index % flowFixture.merchants.length],
  id: `real-${index}`,
  name,
  icon_url: null,
  tags: [flowFixture.merchantTags[index % flowFixture.merchantTags.length]],
}));

export const SixColumnsManyFrequent: Story = {
  name: "每行 6 个 · 常用 24 个",
  args: {
    merchants: realMerchants,
    frequentMerchants: realMerchants.slice(0, 24).map((merchant, index) => ({
      merchantId: merchant.id,
      recordCount: 100 - index,
    })),
  },
  decorators: [
    (Story) => (
      <PickerColumnsProvider
        initialPreferences={{
          merchantPickerColumns: 6,
          frequentMerchantCount: 24,
        }}
      >
        <Story />
      </PickerColumnsProvider>
    ),
  ],
};

export const SettingsMenu: Story = {
  name: "设置菜单 · 每行 4 个",
  args: {
    picker: { ...meta.args.picker, onAddMerchant: () => {} },
    onAddPresets: () => {},
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("button", {
        name: "设置",
      }),
    );
  },
};
