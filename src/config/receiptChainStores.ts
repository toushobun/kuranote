/**
 * 拍照记账：常见连锁店（#1420 验收）。
 *
 * 用户的商家名常写成中文或简称（如「711」「牛头店」），小票店名对不上；
 * 这时按小票全文里的连锁店名（或登録番号）找到连锁店，再按商家头像的官网域名对应到商家。
 * names 写小票上的常见写法（比较时统一全半角、片/平假名、浊点、长音），4 个字以上才在全文里找。
 */
export type ReceiptChainStore = {
  domain: string;
  names: readonly string[];
  /** 小票上印的适格请求书登録番号（只收实际小票上见过的）。 */
  registrationNumbers?: readonly string[];
};

export const receiptChainStores: readonly ReceiptChainStore[] = [
  {
    domain: "sej.co.jp",
    names: ["セブン-イレブン", "セブンイレブン", "SEVEN-ELEVEN", "7-ELEVEN"],
    registrationNumbers: ["T3010001033375"],
  },
  { domain: "lawson.co.jp", names: ["ローソン", "LAWSON"] },
  { domain: "family.co.jp", names: ["ファミリーマート", "FamilyMart"] },
  { domain: "ministop.co.jp", names: ["ミニストップ", "MINISTOP"] },
  { domain: "hanamasa.co.jp", names: ["肉のハナマサ", "ハナマサ"] },
  { domain: "gyomusuper.jp", names: ["業務スーパー"] },
  { domain: "kohyo.co.jp", names: ["KOHYO", "コーヨー"] },
  {
    domain: "lifecorp.jp",
    // セントラルスクエア 是 LIFE 的高端店牌。
    names: [
      "スーパーライフ",
      "ライフコーポレーション",
      "セントラルスクエア",
      "CENTRAL SQUARE",
    ],
    registrationNumbers: ["T9010001060208"],
  },
  { domain: "mandai-net.co.jp", names: ["スーパー万代", "万代百貨店"] },
  { domain: "supertamade.co.jp", names: ["スーパー玉出"] },
  { domain: "seiyu.co.jp", names: ["西友", "SEIYU"] },
  { domain: "aeon.com", names: ["イオンリテール", "AEON", "マックスバリュ"] },
  { domain: "itoyokado.co.jp", names: ["イトーヨーカドー"] },
  { domain: "ok-corporation.jp", names: ["オーケーストア"] },
  { domain: "cando-web.co.jp", names: ["Can★Do", "キャンドゥ", "CanDo"] },
  { domain: "daiso-sangyo.co.jp", names: ["ダイソー", "DAISO"] },
  { domain: "seria-group.com", names: ["セリア", "Seria"] },
  { domain: "matsukiyo.co.jp", names: ["マツモトキヨシ", "マツキヨ"] },
  { domain: "matsukiyococokara.com", names: ["ココカラファイン"] },
  { domain: "welcia.co.jp", names: ["ウエルシア"] },
  { domain: "sugi-net.jp", names: ["スギ薬局"] },
  { domain: "tsuruha.co.jp", names: ["ツルハドラッグ"] },
  { domain: "sundrug.co.jp", names: ["サンドラッグ"] },
  { domain: "daikokudrug.com", names: ["ダイコクドラッグ"] },
  { domain: "uniqlo.com", names: ["ユニクロ", "UNIQLO"] },
  { domain: "gu-global.com", names: ["ジーユー"] },
  { domain: "nitori.co.jp", names: ["ニトリ", "NITORI"] },
  { domain: "muji.com", names: ["無印良品"] },
  { domain: "yodobashi.com", names: ["ヨドバシカメラ"] },
  { domain: "biccamera.com", names: ["ビックカメラ"] },
  { domain: "mcdonalds.co.jp", names: ["マクドナルド"] },
  { domain: "mos.jp", names: ["モスバーガー"] },
  { domain: "kfc.co.jp", names: ["ケンタッキー"] },
  { domain: "sukiya.jp", names: ["すき家"] },
  { domain: "yoshinoya.com", names: ["吉野家"] },
  { domain: "matsuyafoods.co.jp", names: ["松屋フーズ"] },
  { domain: "starbucks.co.jp", names: ["スターバックス", "STARBUCKS"] },
  { domain: "doutor.co.jp", names: ["ドトールコーヒー"] },
  { domain: "saizeriya.co.jp", names: ["サイゼリヤ"] },
  { domain: "skylark.co.jp", names: ["すかいらーく", "ガスト"] },
];
