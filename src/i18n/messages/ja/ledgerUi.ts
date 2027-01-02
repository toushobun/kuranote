import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerUi = {
  Ledgers: {
    switchFailed: "家計簿を切り替えられませんでした",
    listTitle: "自分の家計簿一覧",
    switchedTo: "「{name}」に切り替えました。",
    switched: "現在の家計簿を切り替えました。",
    switchSucceeded: "切り替えました",
    currentLedger: "現在の家計簿",
    inUse: "使用中",
    members: "メンバー",
    memberCount: "{memberCount} 人",
    baseCurrency: "基本通貨",
    myRole: "自分の役割",
    openSettings: "{name}の設定を開く",
    listMeta: "メンバー {memberCount} 人 · {baseCurrency} ·",
    switchTo: "{ledgerName}に切り替え",
    switchButton: "切り替える",
    admin: "管理者",
    member: "メンバー",
    owner: "オーナー",
    viewer: "閲覧のみ",
  },
  LedgerInvite: {
    invitedBy:
      "{inviterName} さんから、一緒に家計簿をつけようと招待が届いています。",
    defaultInviter: "家計簿の管理者",
    joinedAlt: "家計簿に参加済みのイラスト",
    roleAdmin:
      "参加すると、家計簿・メンバー・基本設定を管理し、一緒に記録できます。",
    roleMember: "参加すると、この家計簿のデータを一緒に見て記録できます。",
    roleViewer:
      "参加すると、この家計簿のデータを見られますが、記録の追加や変更はできません。",
    expiredAlt: "招待の期限切れのイラスト",
    inviteAlt: "家計簿への招待のイラスト",
    networkErrorMessage:
      "家計簿に参加できませんでした。接続を確認してもう一度お試しください。",
    back: "戻る",
    expiredTitle: "招待の期限が切れています",
    joinedTitle: "この家計簿にはすでに参加しています",
    inviteTitle: "家計簿への招待",
    expiredDescription:
      "この招待リンクは無効になっています。管理者に招待の再送を依頼してください。",
    joinedDescription:
      "このアカウントはすでにこの家計簿のメンバーです。もう一度参加する必要はありません。",
    backToHome: "ホームに戻る",
    openLedger: "家計簿を開く",
    cancel: "キャンセル",
    join: "家計簿に参加",
    joinFailed: "家計簿に参加できませんでした",
  },
  LedgerInviteEntry: {
    currentLedger: "現在の家計簿",
    close: "閉じる",
    copyLink: "リンクをコピー",
    detailTitle: "招待の詳細",
    closeDetail: "招待の詳細を閉じる",
    createdAt: "作成日時",
    status: "状態",
    pending: "承認待ち",
    linkUnavailable:
      "招待リンクを読み込めません。ページを再読み込みしてもう一度お試しください。",
    adminOnly: "招待リンクと QR コードを見られるのは管理者かオーナーだけです。",
    qrUnavailable: "招待リンクを読み込めないため QR コードを表示できません",
    revoke: "招待を取り消す",
    copied: "コピーしました",
    created: "招待リンクを作成しました",
    expired: "この招待リンクは無効になっています。",
    revoked: "招待を取り消しました",
    copyFailed: "コピーできませんでした。招待リンクを手動でコピーしてください",
  },
  LedgerSettings: {
    saved: "保存しました",
    memberSettings: "メンバーの設定",
    close: "閉じる",
    memberHint:
      "一般メンバーが変更できるのは、自分のこの家計簿でのニックネームとカラーだけです。",
    displayName: "この家計簿でのニックネーム",
    color: "この家計簿でのカラー",
    role: "メンバーの権限",
    cancel: "キャンセル",
    save: "変更を保存",
  },
  LedgerInviteQrCode: {
    qrAria: "家計簿の招待 QR コード、{ledgerName}",
    qrTitle: "{ledgerName}の招待 QR コード",
    scanHint: "カメラで読み取って参加",
  },
  LedgerSpecialStatusSetting: {
    sectionTitle: "明細の特別な状態",
    switchLabel: "特別な状態を使う",
  },
  LedgerSpecialStatusBadges: {
    pendingRefund: "返金待ち",
    refunded: "返金済み",
  },
  LedgerInviteRoleRow: {
    title: "権限",
    selectRole: "招待の権限を選ぶ（現在：{label}）",
  },
  LedgerInviteLinkField: {
    label: "招待リンク",
    copy: "コピー",
  },
} as const satisfies LocaleMessages["ledgerUi"];
