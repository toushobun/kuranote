import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerInviteErrors = {
  inviteMemberLinkFailed:
    "{displayNamePresent, select, true {「{displayName}」} other {招待待ちメンバー}}を追加しましたが、招待リンクを作成できませんでした。一覧から作成し直してください。",
  ledgerInviteError: {
    accept_failed:
      "家計簿に参加できませんでした。しばらくしてからもう一度お試しください。",
    auth_required: "続けるにはログインしてください。",
    create_failed:
      "招待リンクを作成できませんでした。しばらくしてからもう一度お試しください。",
    invite_already_revoked: "この招待は取り消されています。",
    invite_already_used: "この招待リンクは使用済みです。",
    invite_invalid: "この招待リンクは無効か、期限が切れています。",
    invite_member_name_conflict:
      "同じ名前の招待待ちメンバーがいます。一覧からその人の招待リンクを作成してください。",
    invite_role_invalid: "正しい招待権限を選んでください。",
    ledger_not_found: "家計簿が存在しないか、削除されています。",
    ledger_required:
      "家計簿が指定されていません。ページを再読み込みしてもう一度お試しください。",
    load_failed:
      "承認待ちの招待を読み込めませんでした。しばらくしてからもう一度お試しください。",
    permission_denied: "招待を管理できるのは家計簿のオーナーか管理者だけです。",
    placeholder_already_claimed:
      "この招待待ちメンバーはすでに引き継がれています。",
    placeholder_claim_account_name_conflict:
      "引き継ぐ口座が、あなたの名義の口座と同じ名前です（口座の種類と通貨も同じ）。家計簿の管理者にどちらかの口座名を変えてもらってから招待を承認してください。",
    placeholder_claim_existing_member:
      "あなたはすでにこの家計簿のメンバーのため、この招待で招待待ちメンバーの口座を引き継ぐことはできません。",
    placeholder_invite_pending:
      "この招待待ちメンバーには有効な招待がすでにあります。取り消してから作成し直してください。",
    placeholder_not_found: "招待待ちメンバーが存在しないか、削除されています。",
    placeholder_required:
      "招待には招待待ちメンバーを 1 人指定する必要があります。",
    revoke_failed:
      "招待を取り消せませんでした。しばらくしてからもう一度お試しください。",
    user_inactive:
      "このアカウントは停止されているため、家計簿に参加できません。",
  },
  ledgerInvitePreviewError: {
    loadFailed:
      "招待の情報を読み込めませんでした。しばらくしてからもう一度お試しください。",
  },
  ledgerInviteSchemaError: {
    tokenInvalid: "招待トークンの形式が正しくありません。",
  },
} as const satisfies LocaleMessages["ledgerInviteErrors"];
