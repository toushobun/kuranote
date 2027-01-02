import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerPlaceholderMemberErrors = {
  ledgerPlaceholderMemberError: {
    permission_denied:
      "招待待ちメンバーを管理できるのは家計簿のオーナーか管理者だけです。",
    placeholder_create_failed:
      "招待待ちメンバーを追加できませんでした。しばらくしてからもう一度お試しください。",
    placeholder_delete_failed:
      "招待待ちメンバーを削除できませんでした。しばらくしてからもう一度お試しください。",
    placeholder_in_use:
      "この招待待ちメンバーはまだ口座の名義人です。関連する口座の名義人を別の人か「名義人なし」に変えてから削除してください。",
    placeholder_load_failed:
      "招待待ちメンバーを読み込めませんでした。しばらくしてからもう一度お試しください。",
    placeholder_name_conflict:
      "この家計簿には同じ名前の招待待ちメンバーがいます。別の名前にしてください。",
    placeholder_name_invalid: "招待待ちメンバーの名前を入力してください。",
    placeholder_name_member_conflict:
      "この家計簿には同じ名前のメンバーがいます。別の名前にしてください。",
    placeholder_name_too_long:
      "招待待ちメンバーの名前は 100 文字以内で入力してください。",
    placeholder_rename_failed:
      "招待待ちメンバーの名前を変更できませんでした。しばらくしてからもう一度お試しください。",
  },
} as const satisfies LocaleMessages["ledgerPlaceholderMemberErrors"];
