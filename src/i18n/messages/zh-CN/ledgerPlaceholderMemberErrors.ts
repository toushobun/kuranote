export const ledgerPlaceholderMemberErrors = {
  ledgerPlaceholderMemberError: {
    permission_denied: "只有账本所有者或管理员可以管理待邀请成员。",
    placeholder_create_failed: "待邀请成员添加失败，请稍后重试。",
    placeholder_delete_failed: "待邀请成员删除失败，请稍后重试。",
    placeholder_in_use:
      "该待邀请成员仍是账户持有人，请先把相关账户的持有人改为其他人或无持有人后再删除。",
    placeholder_load_failed: "待邀请成员加载失败，请稍后重试。",
    placeholder_name_conflict: "当前账本已有同名的待邀请成员，请换一个名字。",
    placeholder_name_invalid: "请输入待邀请成员的名字。",
    placeholder_name_member_conflict: "当前账本已有同名成员，请换一个名字。",
    placeholder_name_too_long: "待邀请成员的名字不能超过 100 个字符。",
    placeholder_rename_failed: "待邀请成员改名失败，请稍后重试。",
  },
} as const;
