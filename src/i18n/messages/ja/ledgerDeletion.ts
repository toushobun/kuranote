import type { LocaleMessages } from "../../localeMessagesType";

export const ledgerDeletion = {
  title: "家計簿を削除",
  impactTitle: "「{name}」を削除しますか？",
  counts: "{parts}を完全に削除します",
  items: "明細 {count, number} 件",
  accounts: "口座 {count, number} 件",
  merchants: "お店 {count, number} 件",
  members:
    "メンバー {namesCount} 人（{names}）が外され、この家計簿のデータをすべて見られなくなります",
  unnamedMember: "名前のないユーザー",
  placeholders: "招待待ちメンバー {namesCount} 人（{names}）も削除されます",
  impactLoading: "削除の影響を確認中…",
  impactUnavailable:
    "削除の影響を確認できませんでした。しばらくしてからもう一度お試しください。",
  invitations: "未承認の招待リンクは無効になります",
  irreversible: "この操作は取り消せません",
  backup: "削除する前にデータを書き出してバックアップすることをおすすめします",
  export: "書き出しへ",
  switchBeforeExport:
    "書き出しは現在の家計簿だけが対象です。この家計簿に切り替えてから、設定のデータ書き出しに進んでください。",
  continue: "削除を続ける",
  cancel: "キャンセル",
  confirmationTitle: "家計簿の名前を入力して削除を確定",
  confirmationDescription:
    "<strong>「{name}」</strong>と入力すると、この家計簿を完全に削除します。",
  nameLabel: "家計簿の名前",
  matched: "家計簿の名前が一致しました",
  permanentDelete: "完全に削除",
  back: "戻る",
  pendingHint: "家計簿を削除しています。しばらくお待ちください…",
  failure: "家計簿を削除できませんでした",
} as const satisfies LocaleMessages["ledgerDeletion"];
