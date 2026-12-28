import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  ConfirmationDialog,
  DeleteConfirmationDialog,
  FailureFeedbackDialog,
  OperationFeedback,
  ProgressFeedbackDialog,
  SuccessFeedbackDialog,
  useFeedbackToasts,
} from "./OperationFeedbackDialogs";

const meta = {
  title: "Molecules/UI/OperationFeedbackDialogs",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  name: "成功反馈",
  render: () => (
    <SuccessFeedbackDialog
      description="这条记录已经保存，可以继续记录生活。"
      onClose={() => undefined}
      open
      title="保存成功"
    />
  ),
};

export const Pending: Story = {
  name: "处理中反馈（后台上传保存中）",
  render: () => (
    <ProgressFeedbackDialog
      description="正在上传到服务器，可以继续操作。"
      onClose={() => undefined}
      open
      title="保存中…"
      tone="pending"
    />
  ),
};

export const Failure: Story = {
  name: "失败反馈",
  render: () => (
    <FailureFeedbackDialog
      description="请稍后再试，或检查网络连接。"
      onClose={() => undefined}
      open
      title="保存失败"
    />
  ),
};

function StackedToastsDemo() {
  const toasts = useFeedbackToasts();

  return (
    <Box sx={{ display: "flex", gap: 1, p: 2 }}>
      <Button
        onClick={() => toasts.showSuccess({ title: "保存成功" })}
        variant="contained"
      >
        保存
      </Button>
      <Button
        color="error"
        onClick={() =>
          toasts.showFailure({
            description: "请稍后再试，或检查网络连接。",
            title: "保存失败",
          })
        }
        variant="outlined"
      >
        失败
      </Button>
      {toasts.element}
    </Box>
  );
}

export const Stacked: Story = {
  name: "连续弹出（新的把旧的往上挤）",
  render: () => <StackedToastsDemo />,
};

export const OperationFailure: Story = {
  name: "操作反馈（按结果切换成功 / 失败）",
  render: () => (
    <OperationFeedback
      feedback={{
        kind: "failure",
        message: "请稍后再试，或检查网络连接。",
        title: "保存失败",
      }}
      onClose={() => undefined}
    />
  ),
};

export const FailureAboveModal: Story = {
  name: "弹窗保持打开时显示失败反馈",
  render: () => (
    <>
      <ConfirmationDialog
        open
        onCancel={() => undefined}
        onConfirm={() => undefined}
        title="编辑账户"
      />
      <FailureFeedbackDialog
        open
        onClose={() => undefined}
        title="账户操作失败"
        description="请修改账户名称后重试。"
      />
    </>
  ),
};

export const DeleteConfirmation: Story = {
  name: "删除确认",
  render: () => (
    <DeleteConfirmationDialog
      description="删除后无法恢复。"
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      title="确认删除这条记录？"
    />
  ),
};

export const DeleteConfirmationPending: Story = {
  name: "删除确认（处理中）",
  render: () => (
    <DeleteConfirmationDialog
      description="删除后无法恢复。"
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      pending
      title="确认删除这条记录？"
    />
  ),
};

export const DeleteConfirmationFailure: Story = {
  name: "删除确认（失败留在弹窗内）",
  render: () => (
    <DeleteConfirmationDialog
      description="删除后无法恢复。"
      error="网络异常，删除失败，请稍后重试。"
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      title="确认删除这条记录？"
    />
  ),
};

export const CustomConfirmation: Story = {
  name: "自定义确认内容",
  render: () => (
    <ConfirmationDialog
      cancelLabel="稍后再说"
      confirmLabel="继续"
      description="确认后会进入下一步。"
      illustration={
        <Box
          aria-hidden="true"
          sx={{
            bgcolor: "var(--user-theme-badge-bg)",
            borderRadius: "50%",
            height: 72,
            width: 72,
          }}
        />
      }
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      title="继续这个操作？"
    />
  ),
};

export const ShortConfirmation: Story = {
  name: "短文案确认（宽度随文字收窄）",
  render: () => (
    <ConfirmationDialog
      confirmLabel="撤回"
      description="账户余额会随之变化。"
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      title="撤回这次删除？"
    />
  ),
};

export const LongDescriptionConfirmation: Story = {
  name: "长文案确认（到上限后折行）",
  render: () => (
    <ConfirmationDialog
      description="选中的 12 笔记录会一起删除，其中 3 笔有退款或报销关联，关联的原支出会恢复成未结清状态，账户余额也会随之变化。"
      onCancel={() => undefined}
      onConfirm={() => undefined}
      open
      title="删除选中的记录？"
    />
  ),
};
