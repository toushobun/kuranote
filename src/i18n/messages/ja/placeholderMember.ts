import type { LocaleMessages } from "../../localeMessagesType";

export const placeholderMember = {
  pendingLabel: "招待待ち",
  statusLinkPending: "参加待ち",
  statusNoLink: "リンク未作成",
  nameLabel: "名前",
  namePlaceholder: "例：おばあちゃん",
  close: "閉じる",
  detailDialogTitle: "招待待ちメンバー",
  renameLabel: "名前を変更",
  renameSave: "名前を保存",
  rowAriaLabel: "{name}、{status}",
  readOnlyNote: "招待待ちメンバーを管理できるのは管理者かオーナーだけです。",
  notMemberNote: "まだ参加していない家族を、先に口座の名義人にできます",
  generateInvite: "専用の招待リンクを作成",
  viewInvite: "招待リンクを見る",
  inviteSectionTitle: "専用の招待",
  draftTitle: "「{name}」を招待",
  deleteAction: "招待待ちメンバーを削除",
  deleteConfirmTitle: "招待待ちメンバーを削除しますか？",
  deleteConfirmDescription:
    "「{name}」を削除しますか？紐づいた招待リンクも無効になり、元に戻せません。まだ口座の名義人の場合は、先に関連する口座の名義人を別の人か「名義人なし」に変えてください。",
  deleteConfirmLabel: "削除",
  renamedTitle: "名前を変更しました",
  deletedTitle: "招待待ちメンバーを削除しました",
  renameFailureTitle: "名前を変更できませんでした",
  inviteEntryTitle: "メンバーを招待",
  inviteDialogTitle: "メンバーを招待",
  inviteDialogDescription: "リンクを作成して招待します",
  inviteSubmit: "招待リンクを作成",
  revokeConfirmTitle: "招待を取り消しますか？",
  revokeConfirmDescription:
    "取り消すと、送った招待リンクはすぐに無効になり、元に戻せません。",
  revokeConfirmLabel: "取り消す",
  inviteFailureTitles: {
    create: "招待リンクを作成できませんでした",
    invite: "メンバーを招待できませんでした",
    revoke: "招待を取り消せませんでした",
  },
  identityNotice:
    "「{name}」として家計簿に参加するよう招待されています。参加すると、「{name}」の名義の口座と記録はあなたのものになります。",
  inviterIdentityNotice:
    "「{name}」が参加すると、その名義の口座と記録はその人のアカウントに移ります",
  notGeneratedLabel: "未作成",
  accountHolderGroupLabel: "招待待ちメンバー",
  accountHolderOptionLabel: "{name}（招待待ち）",
} as const satisfies LocaleMessages["placeholderMember"];
