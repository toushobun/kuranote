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
      <PickerColumnsProvider initialMerchantColumns={3}>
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
