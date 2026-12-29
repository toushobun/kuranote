import type { LedgerSetupMerchantTemplate } from "./ledgerSetupTemplate";

// 商家只定义一次；regions 与 tagKeys 分别表示地区和分类。
// 日本商家正式名用日文，中文名放别名；中日都有的日本品牌拆成日本版和中国版两条。
export const ledgerSetupMerchants = [
  {
    key: "aeon",
    name: "イオン",
    aliases: [
      {
        alias: "永旺",
        locale: "zh",
      },
      {
        alias: "AEON",
        locale: "en",
      },
      {
        alias: "イオンスタイル",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.aeon.com/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "ito_yokado",
    name: "イトーヨーカドー",
    aliases: [
      {
        alias: "伊藤洋华堂",
        locale: "zh",
      },
      {
        alias: "Ito-Yokado",
        locale: "en",
      },
      {
        alias: "ヨーカドー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.itoyokado.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "seiyu",
    name: "西友",
    aliases: [
      {
        alias: "SEIYU",
        locale: "en",
      },
      {
        alias: "せいゆう",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.seiyu.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "life",
    name: "ライフ",
    aliases: [
      {
        alias: "LIFE",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lifecorp.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "gyomu_super",
    name: "業務スーパー",
    aliases: [
      {
        alias: "业务超市",
        locale: "zh",
      },
      {
        alias: "業スー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.gyomusuper.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "costco",
    name: "好市多",
    aliases: [
      {
        alias: "コストコ",
        locale: "ja",
      },
      {
        alias: "Costco",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.costco.co.jp/",
    regions: ["jp", "cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "maxvalu",
    name: "マックスバリュ",
    aliases: [
      {
        alias: "MaxValu",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mv-tokai.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "coop",
    name: "コープ",
    aliases: [
      {
        alias: "生協",
        locale: "ja",
      },
      {
        alias: "CO-OP",
        locale: "en",
      },
      {
        alias: "コープこうべ",
        locale: "ja",
      },
      {
        alias: "パルシステム",
        locale: "ja",
      },
    ],
    websiteUrl: "https://jccu.coop/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "hanamasa",
    name: "肉のハナマサ",
    aliases: [
      {
        alias: "花正",
        locale: "zh",
      },
      {
        alias: "ハナマサ",
        locale: "ja",
      },
      {
        alias: "牛头店",
        locale: "zh",
      },
      {
        alias: "Hanamasa",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hanamasa.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "kohyo",
    name: "光洋",
    aliases: [
      {
        alias: "KOHYO",
        locale: "en",
      },
      {
        alias: "コーヨー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kohyo.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "konomiya",
    name: "コノミヤ",
    aliases: [
      {
        alias: "Konomiya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.konomiya.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "mandai",
    name: "万代",
    aliases: [
      {
        alias: "万代超市",
        locale: "zh",
      },
      {
        alias: "Mandai",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mandai-net.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "tamade",
    name: "スーパー玉出",
    aliases: [
      {
        alias: "玉出",
        locale: "ja",
      },
      {
        alias: "玉出超市",
        locale: "zh",
      },
    ],
    websiteUrl: "https://supertamade.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "ok_store",
    name: "オーケー",
    aliases: [
      {
        alias: "OK超市",
        locale: "zh",
      },
      {
        alias: "OK",
        locale: "en",
      },
      {
        alias: "OKストア",
        locale: "ja",
      },
    ],
    websiteUrl: "https://ok-corporation.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "lopia",
    name: "ロピア",
    aliases: [
      {
        alias: "LOPIA",
        locale: "en",
      },
    ],
    websiteUrl: "https://lopia.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "seijo_ishii",
    name: "成城石井",
    aliases: [
      {
        alias: "Seijo Ishii",
        locale: "en",
      },
    ],
    websiteUrl: "https://corporate.seijoishii.com/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "trial",
    name: "トライアル",
    aliases: [
      {
        alias: "TRIAL",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.trial-net.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "daiei",
    name: "ダイエー",
    aliases: [
      {
        alias: "大荣",
        locale: "zh",
      },
      {
        alias: "DAIEI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.daiei.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "hankyu_oasis",
    name: "阪急オアシス",
    aliases: [
      {
        alias: "阪急绿洲",
        locale: "zh",
      },
      {
        alias: "オアシス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hankyu-oasis.com/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "kansai_super",
    name: "関西スーパー",
    aliases: [
      {
        alias: "关西超市",
        locale: "zh",
      },
      {
        alias: "関スー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kansaisuper.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "yaoko",
    name: "ヤオコー",
    aliases: [
      {
        alias: "YAOKO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.yaoko-net.com/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "summit",
    name: "サミット",
    aliases: [
      {
        alias: "SUMMIT",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.summitstore.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "maruetsu",
    name: "マルエツ",
    aliases: [
      {
        alias: "maruetsu",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.maruetsu.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "inageya",
    name: "いなげや",
    aliases: [
      {
        alias: "INAGEYA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.inageya.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "belc",
    name: "ベルク",
    aliases: [
      {
        alias: "BELC",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.belc.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "tokyu_store",
    name: "東急ストア",
    aliases: [
      {
        alias: "东急超市",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.tokyu-store.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "heiwado",
    name: "平和堂",
    aliases: [
      {
        alias: "HEIWADO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.heiwado.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "youme_town",
    name: "ゆめタウン",
    aliases: [
      {
        alias: "イズミ",
        locale: "ja",
      },
      {
        alias: "ゆめマート",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.izumi.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "valor",
    name: "バロー",
    aliases: [
      {
        alias: "Valor",
        locale: "en",
      },
    ],
    websiteUrl: "https://valor.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "la_mu",
    name: "ラ・ムー",
    aliases: [
      {
        alias: "ラムー",
        locale: "ja",
      },
      {
        alias: "大黒天物産",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.e-dkt.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "kaldi",
    name: "カルディ",
    aliases: [
      {
        alias: "KALDI",
        locale: "en",
      },
      {
        alias: "カルディコーヒーファーム",
        locale: "ja",
      },
      {
        alias: "进口食品",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.kaldi.co.jp/",
    regions: ["jp"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "seven_eleven",
    name: "セブン-イレブン",
    aliases: [
      {
        alias: "711",
        locale: "zh",
      },
      {
        alias: "7-Eleven",
        locale: "en",
      },
      {
        alias: "セブン",
        locale: "ja",
      },
      {
        alias: "セブンイレブン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.sej.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "familymart",
    name: "ファミリーマート",
    aliases: [
      {
        alias: "全家",
        locale: "zh",
      },
      {
        alias: "FamilyMart",
        locale: "en",
      },
      {
        alias: "ファミマ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.family.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "lawson",
    name: "ローソン",
    aliases: [
      {
        alias: "罗森",
        locale: "zh",
      },
      {
        alias: "LAWSON",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lawson.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "ministop",
    name: "ミニストップ",
    aliases: [
      {
        alias: "MINISTOP",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ministop.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "daily_yamazaki",
    name: "デイリーヤマザキ",
    aliases: [
      {
        alias: "Daily Yamazaki",
        locale: "en",
      },
      {
        alias: "デイリー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.daily-yamazaki.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "seicomart",
    name: "セイコーマート",
    aliases: [
      {
        alias: "Seicomart",
        locale: "en",
      },
      {
        alias: "セコマ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.seicomart.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "poplar",
    name: "ポプラ",
    aliases: [
      {
        alias: "Poplar",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.poplar-cvs.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "newdays",
    name: "NewDays",
    aliases: [
      {
        alias: "ニューデイズ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://retail.jr-cross.co.jp/newdays/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "lawson_store100",
    name: "ローソンストア100",
    aliases: [
      {
        alias: "LAWSON STORE100",
        locale: "en",
      },
      {
        alias: "罗森100",
        locale: "zh",
      },
    ],
    websiteUrl: "https://store100.lawson.co.jp/",
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "vending_machine",
    name: "自動販売機",
    aliases: [
      {
        alias: "自动贩卖机",
        locale: "zh",
      },
      {
        alias: "自贩机",
        locale: "zh",
      },
      {
        alias: "自販機",
        locale: "ja",
      },
      {
        alias: "DyDo",
        locale: "en",
      },
      {
        alias: "サントリー",
        locale: "ja",
      },
      {
        alias: "伊藤園",
        locale: "ja",
      },
      {
        alias: "コカ・コーラ",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["convenience_store"],
    generic: true,
  },
  {
    key: "mcdonalds",
    name: "麦当劳",
    aliases: [
      {
        alias: "マクドナルド",
        locale: "ja",
      },
      {
        alias: "McDonald's",
        locale: "en",
      },
      {
        alias: "マック",
        locale: "ja",
      },
      {
        alias: "マクド",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.mcdonalds.co.jp/",
    regions: ["jp", "cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "yoshinoya",
    name: "吉野家",
    aliases: [
      {
        alias: "Yoshinoya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.yoshinoya.com/",
    regions: ["jp", "cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "sukiya",
    name: "すき家",
    aliases: [
      {
        alias: "Sukiya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sukiya.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "matsuya",
    name: "松屋",
    aliases: [
      {
        alias: "Matsuya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.matsuyafoods.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "saizeriya",
    name: "サイゼリヤ",
    aliases: [
      {
        alias: "萨莉亚",
        locale: "zh",
      },
      {
        alias: "Saizeriya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.saizeriya.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "gusto",
    name: "ガスト",
    aliases: [
      {
        alias: "Gusto",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.skylark.co.jp/gusto/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "sushiro",
    name: "スシロー",
    aliases: [
      {
        alias: "寿司郎",
        locale: "zh",
      },
      {
        alias: "Sushiro",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.akindo-sushiro.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kura_sushi",
    name: "くら寿司",
    aliases: [
      {
        alias: "藏寿司",
        locale: "zh",
      },
      {
        alias: "Kura Sushi",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.kurasushi.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "hama_sushi",
    name: "はま寿司",
    aliases: [
      {
        alias: "滨寿司",
        locale: "zh",
      },
      {
        alias: "Hama Sushi",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hama-sushi.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "marugame",
    name: "丸亀製麺",
    aliases: [
      {
        alias: "丸龟制面",
        locale: "zh",
      },
      {
        alias: "Marugame",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.marugame.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "coco_ichibanya",
    name: "CoCo壱番屋",
    aliases: [
      {
        alias: "CoCo壹番屋",
        locale: "zh",
      },
      {
        alias: "ココイチ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.ichibanya.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kfc",
    name: "肯德基",
    aliases: [
      {
        alias: "ケンタッキーフライドチキン",
        locale: "ja",
      },
      {
        alias: "KFC",
        locale: "en",
      },
      {
        alias: "ケンタッキー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kfc.co.jp/",
    regions: ["jp", "cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "mos_burger",
    name: "モスバーガー",
    aliases: [
      {
        alias: "摩斯汉堡",
        locale: "zh",
      },
      {
        alias: "MOS BURGER",
        locale: "en",
      },
      {
        alias: "モス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.mos.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "uber_eats",
    name: "Uber Eats",
    aliases: [
      {
        alias: "ウーバーイーツ",
        locale: "ja",
      },
      {
        alias: "优步外卖",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.ubereats.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "demaecan",
    name: "出前館",
    aliases: [
      {
        alias: "でまえかん",
        locale: "ja",
      },
      {
        alias: "Demaecan",
        locale: "en",
      },
    ],
    websiteUrl: "https://demae-can.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "wolt",
    name: "Wolt",
    aliases: [
      {
        alias: "ウォルト",
        locale: "ja",
      },
    ],
    websiteUrl: "https://wolt.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "menu",
    name: "menu",
    aliases: [
      {
        alias: "メニュー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://menu.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "starbucks",
    name: "星巴克",
    aliases: [
      {
        alias: "スターバックス",
        locale: "ja",
      },
      {
        alias: "Starbucks",
        locale: "en",
      },
      {
        alias: "スタバ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.starbucks.co.jp/",
    regions: ["jp", "cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "doutor",
    name: "ドトールコーヒー",
    aliases: [
      {
        alias: "罗多伦",
        locale: "zh",
      },
      {
        alias: "DOUTOR",
        locale: "en",
      },
      {
        alias: "ドトール",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.doutor.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "komeda",
    name: "コメダ珈琲店",
    aliases: [
      {
        alias: "客美多",
        locale: "zh",
      },
      {
        alias: "Komeda",
        locale: "en",
      },
      {
        alias: "コメダ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.komeda.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "tullys",
    name: "タリーズコーヒー",
    aliases: [
      {
        alias: "Tully's",
        locale: "en",
      },
      {
        alias: "タリーズ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tullys.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "mister_donut",
    name: "ミスタードーナツ",
    aliases: [
      {
        alias: "美仕唐纳滋",
        locale: "zh",
      },
      {
        alias: "Mister Donut",
        locale: "en",
      },
      {
        alias: "ミスド",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.misterdonut.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "ohsho",
    name: "餃子の王将",
    aliases: [
      {
        alias: "王将饺子",
        locale: "zh",
      },
      {
        alias: "王将",
        locale: "ja",
      },
      {
        alias: "Gyoza no Ohsho",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ohsho.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "zundouya",
    name: "ずんどう屋",
    aliases: [
      {
        alias: "ずんどう",
        locale: "ja",
      },
      {
        alias: "Zundouya",
        locale: "en",
      },
    ],
    websiteUrl: "https://zundouya.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kinryu_ramen",
    name: "金龍ラーメン",
    aliases: [
      {
        alias: "金龙拉面",
        locale: "zh",
      },
      {
        alias: "金龍",
        locale: "ja",
      },
    ],
    websiteUrl: "https://kinryuramen.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "osaka_ohsho",
    name: "大阪王将",
    aliases: [
      {
        alias: "Osaka Ohsho",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.osaka-ohsho.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "nakau",
    name: "なか卯",
    aliases: [
      {
        alias: "Nakau",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.nakau.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "tenya",
    name: "てんや",
    aliases: [
      {
        alias: "天丼てんや",
        locale: "ja",
      },
      {
        alias: "天丼",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.tenya.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "hidakaya",
    name: "日高屋",
    aliases: [
      {
        alias: "Hidakaya",
        locale: "en",
      },
    ],
    websiteUrl: "https://hidakaya.hiday.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kourakuen",
    name: "幸楽苑",
    aliases: [
      {
        alias: "幸乐苑",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.kourakuen.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "ichiran",
    name: "一蘭",
    aliases: [
      {
        alias: "一兰拉面",
        locale: "zh",
      },
      {
        alias: "一兰",
        locale: "zh",
      },
      {
        alias: "ICHIRAN",
        locale: "en",
      },
    ],
    websiteUrl: "https://ichiran.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "tenkaippin",
    name: "天下一品",
    aliases: [
      {
        alias: "天一",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tenkaippin.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "ippudo",
    name: "一風堂",
    aliases: [
      {
        alias: "一风堂",
        locale: "zh",
      },
      {
        alias: "IPPUDO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ippudo.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "rairaitei",
    name: "来来亭",
    aliases: [
      {
        alias: "来来亭拉面",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.rairaitei.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "ootoya",
    name: "大戸屋",
    aliases: [
      {
        alias: "大户屋",
        locale: "zh",
      },
      {
        alias: "OOTOYA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ootoya.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "yayoiken",
    name: "やよい軒",
    aliases: [
      {
        alias: "弥生轩",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.yayoiken.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "gindaco",
    name: "築地銀だこ",
    aliases: [
      {
        alias: "銀だこ",
        locale: "ja",
      },
      {
        alias: "章鱼烧",
        locale: "zh",
      },
      {
        alias: "银章鱼",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.gindaco.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "hotto_motto",
    name: "ほっともっと",
    aliases: [
      {
        alias: "Hotto Motto",
        locale: "en",
      },
      {
        alias: "便当",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hottomotto.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "origin_bento",
    name: "オリジン弁当",
    aliases: [
      {
        alias: "オリジン",
        locale: "ja",
      },
      {
        alias: "Origin",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.toshu.co.jp/origin_bento/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "ringer_hut",
    name: "リンガーハット",
    aliases: [
      {
        alias: "Ringer Hut",
        locale: "en",
      },
      {
        alias: "长崎强棒面",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.ringerhut.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "hanamaru_udon",
    name: "はなまるうどん",
    aliases: [
      {
        alias: "はなまる",
        locale: "ja",
      },
      {
        alias: "花丸乌冬",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hanamaruudon.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "fuji_soba",
    name: "名代 富士そば",
    aliases: [
      {
        alias: "富士そば",
        locale: "ja",
      },
      {
        alias: "富士荞麦面",
        locale: "zh",
      },
    ],
    websiteUrl: "https://fujisoba.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kappa_sushi",
    name: "かっぱ寿司",
    aliases: [
      {
        alias: "河童寿司",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.kappasushi.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "uobei",
    name: "魚べい",
    aliases: [
      {
        alias: "鱼べい",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.uobei.info/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "bamiyan",
    name: "バーミヤン",
    aliases: [
      {
        alias: "Bamiyan",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.skylark.co.jp/bamiyan/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "jonathan",
    name: "ジョナサン",
    aliases: [
      {
        alias: "Jonathan's",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.skylark.co.jp/jonathan/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "dennys",
    name: "デニーズ",
    aliases: [
      {
        alias: "Denny's",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.dennys.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "royal_host",
    name: "ロイヤルホスト",
    aliases: [
      {
        alias: "Royal Host",
        locale: "en",
      },
      {
        alias: "ロイホ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.royalhost.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "cocos",
    name: "ココス",
    aliases: [
      {
        alias: "COCO'S",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cocos-jpn.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "joyfull",
    name: "ジョイフル",
    aliases: [
      {
        alias: "Joyfull",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.joyfull.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "bikkuri_donkey",
    name: "びっくりドンキー",
    aliases: [
      {
        alias: "びくドン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.bikkuri-donkey.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "torikizoku",
    name: "鳥貴族",
    aliases: [
      {
        alias: "鸟贵族",
        locale: "zh",
      },
      {
        alias: "トリキ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://torikizoku.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "gyukaku",
    name: "牛角",
    aliases: [
      {
        alias: "牛角烤肉",
        locale: "zh",
      },
      {
        alias: "Gyu-Kaku",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.gyukaku.ne.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "yakiniku_like",
    name: "焼肉ライク",
    aliases: [
      {
        alias: "烧肉LIKE",
        locale: "zh",
      },
      {
        alias: "Yakiniku Like",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.yakiniku-like.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "isomaru",
    name: "磯丸水産",
    aliases: [
      {
        alias: "矶丸水产",
        locale: "zh",
      },
    ],
    websiteUrl: "https://isomaru.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "lotteria",
    name: "ロッテリア",
    aliases: [
      {
        alias: "乐天利",
        locale: "zh",
      },
      {
        alias: "LOTTERIA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lotteria.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "burger_king",
    name: "バーガーキング",
    aliases: [
      {
        alias: "汉堡王",
        locale: "zh",
      },
      {
        alias: "Burger King",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.burgerkingjapan.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "freshness_burger",
    name: "フレッシュネスバーガー",
    aliases: [
      {
        alias: "フレッシュネス",
        locale: "ja",
      },
      {
        alias: "Freshness Burger",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.freshnessburger.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "subway",
    name: "サブウェイ",
    aliases: [
      {
        alias: "赛百味",
        locale: "zh",
      },
      {
        alias: "Subway",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.subway.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "dominos",
    name: "ドミノ・ピザ",
    aliases: [
      {
        alias: "达美乐",
        locale: "zh",
      },
      {
        alias: "Domino's",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.dominos.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "pizza_la",
    name: "ピザーラ",
    aliases: [
      {
        alias: "PIZZA-LA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pizza-la.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "pizza_hut_jp",
    name: "ピザハット",
    aliases: [
      {
        alias: "必胜客",
        locale: "zh",
      },
      {
        alias: "Pizza Hut",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pizzahut.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "fujiya",
    name: "不二家",
    aliases: [
      {
        alias: "FUJIYA",
        locale: "en",
      },
      {
        alias: "ペコちゃん",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.fujiya-peko.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "saint_marc_cafe",
    name: "サンマルクカフェ",
    aliases: [
      {
        alias: "圣马克咖啡",
        locale: "zh",
      },
      {
        alias: "St.Marc Café",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.saint-marc-hd.com/saintmarccafe/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "excelsior_caffe",
    name: "エクセルシオール カフェ",
    aliases: [
      {
        alias: "エクセルシオール",
        locale: "ja",
      },
      {
        alias: "EXCELSIOR CAFFÉ",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.doutor.co.jp/exc/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "hoshino_coffee",
    name: "星乃珈琲店",
    aliases: [
      {
        alias: "星乃咖啡",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hoshinocoffee.com/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "pronto",
    name: "プロント",
    aliases: [
      {
        alias: "PRONTO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pronto.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "gongcha",
    name: "ゴンチャ",
    aliases: [
      {
        alias: "贡茶",
        locale: "zh",
      },
      {
        alias: "Gong cha",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.gongcha.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "cozy_corner",
    name: "銀座コージーコーナー",
    aliases: [
      {
        alias: "コージーコーナー",
        locale: "ja",
      },
      {
        alias: "Cozy Corner",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cozycorner.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "baskin_robbins",
    name: "サーティワン",
    aliases: [
      {
        alias: "31冰淇淋",
        locale: "zh",
      },
      {
        alias: "サーティワンアイスクリーム",
        locale: "ja",
      },
      {
        alias: "Baskin-Robbins",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.31ice.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "chateraise",
    name: "シャトレーゼ",
    aliases: [
      {
        alias: "Chateraise",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.chateraise.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "horai_551",
    name: "551蓬莱",
    aliases: [
      {
        alias: "551",
        locale: "en",
      },
      {
        alias: "蓬莱肉包",
        locale: "zh",
      },
      {
        alias: "豚まん",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.551horai.co.jp/",
    regions: ["jp"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "matsumoto_kiyoshi",
    name: "マツモトキヨシ",
    aliases: [
      {
        alias: "松本清",
        locale: "zh",
      },
      {
        alias: "マツキヨ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.matsukiyo.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "cocokara_fine",
    name: "ココカラファイン",
    aliases: [
      {
        alias: "ココカラ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.matsukiyococokara.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "welcia",
    name: "ウエルシア",
    aliases: [
      {
        alias: "威尔洗",
        locale: "zh",
      },
      {
        alias: "Welcia",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.welcia.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tsuruha",
    name: "ツルハドラッグ",
    aliases: [
      {
        alias: "鹤羽药妆",
        locale: "zh",
      },
      {
        alias: "ツルハ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tsuruha.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "sugi",
    name: "スギ薬局",
    aliases: [
      {
        alias: "杉药局",
        locale: "zh",
      },
      {
        alias: "スギ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.sugi-net.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "sundrug",
    name: "サンドラッグ",
    aliases: [
      {
        alias: "SUNDRUG",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sundrug.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "cosmos",
    name: "ドラッグストアコスモス",
    aliases: [
      {
        alias: "コスモス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.cosmospc.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "daiso",
    name: "ダイソー",
    aliases: [
      {
        alias: "大创",
        locale: "zh",
      },
      {
        alias: "DAISO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.daiso-sangyo.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "seria",
    name: "セリア",
    aliases: [
      {
        alias: "Seria",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.seria-group.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "cando",
    name: "キャンドゥ",
    aliases: [
      {
        alias: "Can★Do",
        locale: "en",
      },
      {
        alias: "Can Do",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cando-web.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "nitori",
    name: "ニトリ",
    aliases: [
      {
        alias: "宜得利",
        locale: "zh",
      },
      {
        alias: "NITORI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.nitori.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "muji",
    name: "無印良品",
    aliases: [
      {
        alias: "无印良品",
        locale: "zh",
      },
      {
        alias: "MUJI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.muji.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "don_quijote",
    name: "ドン・キホーテ",
    aliases: [
      {
        alias: "堂吉诃德",
        locale: "zh",
      },
      {
        alias: "ドンキ",
        locale: "ja",
      },
      {
        alias: "Don Quijote",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.donki.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "loft",
    name: "ロフト",
    aliases: [
      {
        alias: "LoFt",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.loft.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "hands",
    name: "ハンズ",
    aliases: [
      {
        alias: "东急手创",
        locale: "zh",
      },
      {
        alias: "東急ハンズ",
        locale: "ja",
      },
      {
        alias: "HANDS",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hands.net/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "ikea",
    name: "宜家",
    aliases: [
      {
        alias: "IKEA",
        locale: "en",
      },
      {
        alias: "イケア",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.ikea.com/",
    regions: ["jp", "cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "uniqlo",
    name: "ユニクロ",
    aliases: [
      {
        alias: "优衣库",
        locale: "zh",
      },
      {
        alias: "UNIQLO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.uniqlo.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "gu",
    name: "GU",
    aliases: [
      {
        alias: "ジーユー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.gu-global.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "shimamura",
    name: "しまむら",
    aliases: [
      {
        alias: "岛村",
        locale: "zh",
      },
      {
        alias: "Shimamura",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.shimamura.gr.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "workman",
    name: "ワークマン",
    aliases: [
      {
        alias: "WORKMAN",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.workman.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "zara",
    name: "ZARA",
    aliases: [
      {
        alias: "ザラ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.zara.com/jp/",
    regions: ["jp", "cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "nishimatsuya",
    name: "西松屋",
    aliases: [
      {
        alias: "Nishimatsuya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.24028.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "hm",
    name: "H&M",
    aliases: [
      {
        alias: "エイチ・アンド・エム",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hm.com/",
    regions: ["jp", "cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "yodobashi",
    name: "ヨドバシカメラ",
    aliases: [
      {
        alias: "友都八喜",
        locale: "zh",
      },
      {
        alias: "ヨドバシ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.yodobashi.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "bic_camera",
    name: "ビックカメラ",
    aliases: [
      {
        alias: "必酷",
        locale: "zh",
      },
      {
        alias: "ビック",
        locale: "ja",
      },
      {
        alias: "BicCamera",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.biccamera.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "yamada_denki",
    name: "ヤマダデンキ",
    aliases: [
      {
        alias: "山田电机",
        locale: "zh",
      },
      {
        alias: "ヤマダ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.yamada-denki.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "edion",
    name: "エディオン",
    aliases: [
      {
        alias: "爱电王",
        locale: "zh",
      },
      {
        alias: "EDION",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.edion.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "ks_denki",
    name: "ケーズデンキ",
    aliases: [
      {
        alias: "K's",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ksdenki.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "apple",
    name: "苹果",
    aliases: [
      {
        alias: "Apple",
        locale: "en",
      },
      {
        alias: "アップル",
        locale: "ja",
      },
      {
        alias: "App Store",
        locale: "en",
      },
      {
        alias: "iCloud",
        locale: "en",
      },
      {
        alias: "Apple Music",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.apple.com/jp/",
    regions: ["jp", "cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "amazon",
    name: "亚马逊",
    aliases: [
      {
        alias: "Amazon",
        locale: "en",
      },
      {
        alias: "アマゾン",
        locale: "ja",
      },
      {
        alias: "Amazonプライム",
        locale: "ja",
      },
      {
        alias: "Prime Video",
        locale: "en",
      },
      {
        alias: "亚马逊Prime",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.amazon.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "rakuten",
    name: "楽天",
    aliases: [
      {
        alias: "乐天",
        locale: "zh",
      },
      {
        alias: "Rakuten",
        locale: "en",
      },
      {
        alias: "楽天市場",
        locale: "ja",
      },
      {
        alias: "楽天モバイル",
        locale: "ja",
      },
      {
        alias: "楽天トラベル",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.rakuten.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping", "living_expenses"],
    generic: false,
  },
  {
    key: "yahoo_shopping",
    name: "Yahoo!ショッピング",
    aliases: [
      {
        alias: "雅虎购物",
        locale: "zh",
      },
      {
        alias: "ヤフショ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://shopping.yahoo.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "mercari",
    name: "メルカリ",
    aliases: [
      {
        alias: "煤炉",
        locale: "zh",
      },
      {
        alias: "Mercari",
        locale: "en",
      },
    ],
    websiteUrl: "https://jp.mercari.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "zozotown",
    name: "ZOZOTOWN",
    aliases: [
      {
        alias: "ゾゾタウン",
        locale: "ja",
      },
      {
        alias: "ZOZO",
        locale: "en",
      },
    ],
    websiteUrl: "https://zozo.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "netflix",
    name: "网飞",
    aliases: [
      {
        alias: "Netflix",
        locale: "en",
      },
      {
        alias: "ネットフリックス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.netflix.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "spotify",
    name: "Spotify",
    aliases: [
      {
        alias: "スポティファイ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.spotify.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "google",
    name: "谷歌",
    aliases: [
      {
        alias: "Google",
        locale: "en",
      },
      {
        alias: "YouTube Premium",
        locale: "en",
      },
      {
        alias: "YouTube",
        locale: "en",
      },
      {
        alias: "Google Play",
        locale: "en",
      },
      {
        alias: "Google One",
        locale: "en",
      },
      {
        alias: "油管会员",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.google.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "disney_plus",
    name: "Disney+",
    aliases: [
      {
        alias: "ディズニープラス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.disneyplus.com/ja-jp",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "u_next",
    name: "U-NEXT",
    aliases: [
      {
        alias: "ユーネクスト",
        locale: "ja",
      },
    ],
    websiteUrl: "https://video.unext.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "sakura_pharmacy",
    name: "さくら薬局",
    aliases: [
      {
        alias: "樱花药局",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.kraft-net.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "kusuri_aoki",
    name: "クスリのアオキ",
    aliases: [
      {
        alias: "アオキ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kusuri-aoki.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "daikoku_drug",
    name: "ダイコクドラッグ",
    aliases: [
      {
        alias: "大国药妆",
        locale: "zh",
      },
      {
        alias: "ダイコク",
        locale: "ja",
      },
    ],
    websiteUrl: "https://daikokudrug.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "kirindo",
    name: "キリン堂",
    aliases: [
      {
        alias: "麒麟堂",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.kirindo.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "create_sd",
    name: "クリエイトSD",
    aliases: [
      {
        alias: "クリエイト",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.create-sd.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tomods",
    name: "トモズ",
    aliases: [
      {
        alias: "Tomod's",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tomods.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "three_coins",
    name: "3COINS",
    aliases: [
      {
        alias: "三枚硬币",
        locale: "zh",
      },
      {
        alias: "スリーコインズ",
        locale: "ja",
      },
      {
        alias: "スリコ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.palcloset.jp/3coins/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "watts",
    name: "ワッツ",
    aliases: [
      {
        alias: "Watts",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.watts-jp.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "royal_home_center",
    name: "ロイヤルホームセンター",
    aliases: [
      {
        alias: "HOMECENTER",
        locale: "en",
      },
      {
        alias: "ロイヤル",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.royal-hc.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "cainz",
    name: "カインズ",
    aliases: [
      {
        alias: "CAINZ",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cainz.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "kohnan",
    name: "コーナン",
    aliases: [
      {
        alias: "Kohnan",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hc-kohnan.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "dcm",
    name: "DCM",
    aliases: [
      {
        alias: "DCMホーマック",
        locale: "ja",
      },
      {
        alias: "DCMカーマ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.dcm-hc.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "komeri",
    name: "コメリ",
    aliases: [
      {
        alias: "KOMERI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.komeri.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "viva_home",
    name: "ビバホーム",
    aliases: [
      {
        alias: "VIVA HOME",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.vivahome.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "joyful_honda",
    name: "ジョイフル本田",
    aliases: [
      {
        alias: "Joyful Honda",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.joyfulhonda.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "abc_mart",
    name: "ABC-MART",
    aliases: [
      {
        alias: "ABCマート",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.abc-mart.net/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "the_north_face",
    name: "ザ・ノース・フェイス",
    aliases: [
      {
        alias: "THE NORTH FACE",
        locale: "en",
      },
      {
        alias: "北面",
        locale: "zh",
      },
      {
        alias: "ノースフェイス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.goldwin.co.jp/tnf/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "nike",
    name: "ナイキ",
    aliases: [
      {
        alias: "Nike",
        locale: "en",
      },
      {
        alias: "耐克",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.nike.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "adidas",
    name: "アディダス",
    aliases: [
      {
        alias: "adidas",
        locale: "en",
      },
      {
        alias: "阿迪达斯",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.adidas.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "right_on",
    name: "ライトオン",
    aliases: [
      {
        alias: "Right-on",
        locale: "en",
      },
    ],
    websiteUrl: "https://right-on.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "wego",
    name: "WEGO",
    aliases: [
      {
        alias: "ウィゴー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://wego.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "akachan_honpo",
    name: "アカチャンホンポ",
    aliases: [
      {
        alias: "阿卡将",
        locale: "zh",
      },
      {
        alias: "アカホン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.akachan.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "toysrus",
    name: "トイザらス",
    aliases: [
      {
        alias: "玩具反斗城",
        locale: "zh",
      },
      {
        alias: 'Toys"R"Us',
        locale: "en",
      },
    ],
    websiteUrl: "https://www.toysrus.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "joshin",
    name: "ジョーシン",
    aliases: [
      {
        alias: "上新电机",
        locale: "zh",
      },
      {
        alias: "Joshin",
        locale: "en",
      },
      {
        alias: "上新電機",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.joshin.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "nojima",
    name: "ノジマ",
    aliases: [
      {
        alias: "Nojima",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.nojima.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "kojima",
    name: "コジマ",
    aliases: [
      {
        alias: "Kojima",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.kojima.net/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tackleberry",
    name: "タックルベリー",
    aliases: [
      {
        alias: "二手渔具",
        locale: "zh",
      },
      {
        alias: "Tackleberry",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tackleberry.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tsutaya",
    name: "TSUTAYA",
    aliases: [
      {
        alias: "茑屋",
        locale: "zh",
      },
      {
        alias: "ツタヤ",
        locale: "ja",
      },
      {
        alias: "蔦屋書店",
        locale: "ja",
      },
    ],
    websiteUrl: "https://store.tsite.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "kinokuniya",
    name: "紀伊國屋書店",
    aliases: [
      {
        alias: "纪伊国屋",
        locale: "zh",
      },
      {
        alias: "紀伊國屋",
        locale: "ja",
      },
      {
        alias: "Kinokuniya",
        locale: "en",
      },
    ],
    websiteUrl: "https://store.kinokuniya.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "bookoff",
    name: "ブックオフ",
    aliases: [
      {
        alias: "BOOKOFF",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.bookoff.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "animate",
    name: "アニメイト",
    aliases: [
      {
        alias: "animate",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.animate.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "geo",
    name: "ゲオ",
    aliases: [
      {
        alias: "GEO",
        locale: "en",
      },
    ],
    websiteUrl: "https://geo-online.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "second_street",
    name: "セカンドストリート",
    aliases: [
      {
        alias: "2nd STREET",
        locale: "en",
      },
      {
        alias: "セカスト",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.2ndstreet.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "hard_off",
    name: "ハードオフ",
    aliases: [
      {
        alias: "HARD OFF",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hardoff.co.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "temu",
    name: "Temu",
    aliases: [
      {
        alias: "テム",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.temu.com/jp",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "shein",
    name: "SHEIN",
    aliases: [
      {
        alias: "希音",
        locale: "zh",
      },
      {
        alias: "シーイン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://jp.shein.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "qoo10",
    name: "Qoo10",
    aliases: [
      {
        alias: "キューテン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.qoo10.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "au_pay_market",
    name: "au PAY マーケット",
    aliases: [
      {
        alias: "au PAY",
        locale: "en",
      },
      {
        alias: "Wowma",
        locale: "en",
      },
    ],
    websiteUrl: "https://wowma.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "chatgpt",
    name: "ChatGPT",
    aliases: [
      {
        alias: "OpenAI",
        locale: "en",
      },
    ],
    websiteUrl: "https://chatgpt.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "claude",
    name: "Claude",
    aliases: [
      {
        alias: "Anthropic",
        locale: "en",
      },
    ],
    websiteUrl: "https://claude.ai/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "nintendo",
    name: "任天堂",
    aliases: [
      {
        alias: "Nintendo",
        locale: "en",
      },
      {
        alias: "Switch",
        locale: "en",
      },
      {
        alias: "ニンテンドー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.nintendo.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tiktok",
    name: "TikTok",
    aliases: [
      {
        alias: "抖音国际版",
        locale: "zh",
      },
      {
        alias: "ティックトック",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tiktok.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "microsoft_365",
    name: "Microsoft 365",
    aliases: [
      {
        alias: "微软",
        locale: "zh",
      },
      {
        alias: "Office",
        locale: "en",
      },
      {
        alias: "Microsoft",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.microsoft.com/ja-jp/microsoft-365",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "adobe",
    name: "Adobe",
    aliases: [
      {
        alias: "アドビ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.adobe.com/jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "line",
    name: "LINE",
    aliases: [
      {
        alias: "LINEスタンプ",
        locale: "ja",
      },
      {
        alias: "ライン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://line.me/ja/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "dazn",
    name: "DAZN",
    aliases: [
      {
        alias: "ダゾーン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.dazn.com/ja-JP/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "hulu",
    name: "Hulu",
    aliases: [
      {
        alias: "フールー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hulu.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "abema",
    name: "ABEMA",
    aliases: [
      {
        alias: "アベマ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://abema.tv/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "d_anime_store",
    name: "dアニメストア",
    aliases: [
      {
        alias: "dアニメ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://animestore.docomo.ne.jp/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "playstation_store",
    name: "PlayStation Store",
    aliases: [
      {
        alias: "PS",
        locale: "en",
      },
      {
        alias: "PlayStation",
        locale: "en",
      },
      {
        alias: "索尼",
        locale: "zh",
      },
    ],
    websiteUrl: "https://store.playstation.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "steam",
    name: "Steam",
    aliases: [
      {
        alias: "スチーム",
        locale: "ja",
      },
    ],
    websiteUrl: "https://store.steampowered.com/",
    regions: ["jp"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "jr",
    name: "JR",
    aliases: [
      {
        alias: "JR東日本",
        locale: "ja",
      },
      {
        alias: "JR東海",
        locale: "ja",
      },
      {
        alias: "JR西日本",
        locale: "ja",
      },
      {
        alias: "JR九州",
        locale: "ja",
      },
      {
        alias: "JR北海道",
        locale: "ja",
      },
      {
        alias: "JR四国",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.jreast.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "go_taxi",
    name: "タクシー",
    aliases: [
      {
        alias: "打车",
        locale: "zh",
      },
      {
        alias: "GO",
        locale: "en",
      },
      {
        alias: "GOタクシー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://go.goinc.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "eneos",
    name: "ENEOS",
    aliases: [
      {
        alias: "加油站",
        locale: "zh",
      },
      {
        alias: "エネオス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.eneos.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "idemitsu",
    name: "出光",
    aliases: [
      {
        alias: "出光興産",
        locale: "ja",
      },
      {
        alias: "apollostation",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.idemitsu.com/jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "tokyo_metro",
    name: "東京メトロ",
    aliases: [
      {
        alias: "东京地铁",
        locale: "zh",
      },
      {
        alias: "Tokyo Metro",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tokyometro.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "toei",
    name: "都営交通",
    aliases: [
      {
        alias: "都营地铁",
        locale: "zh",
      },
      {
        alias: "都営地下鉄",
        locale: "ja",
      },
      {
        alias: "都バス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kotsu.metro.tokyo.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "osaka_metro",
    name: "Osaka Metro",
    aliases: [
      {
        alias: "大阪地铁",
        locale: "zh",
      },
      {
        alias: "大阪メトロ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://subway.osakametro.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "hankyu",
    name: "阪急電鉄",
    aliases: [
      {
        alias: "阪急",
        locale: "ja",
      },
      {
        alias: "阪急电铁",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hankyu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "hanshin",
    name: "阪神電車",
    aliases: [
      {
        alias: "阪神",
        locale: "ja",
      },
      {
        alias: "阪神电车",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hanshin.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "keihan",
    name: "京阪電車",
    aliases: [
      {
        alias: "京阪",
        locale: "ja",
      },
      {
        alias: "京阪电车",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.keihan.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "kintetsu",
    name: "近鉄",
    aliases: [
      {
        alias: "近铁",
        locale: "zh",
      },
      {
        alias: "近畿日本鉄道",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kintetsu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "nankai",
    name: "南海電鉄",
    aliases: [
      {
        alias: "南海",
        locale: "ja",
      },
      {
        alias: "南海电铁",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.nankai.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "tokyu",
    name: "東急電鉄",
    aliases: [
      {
        alias: "东急",
        locale: "zh",
      },
      {
        alias: "東急",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tokyu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "odakyu",
    name: "小田急",
    aliases: [
      {
        alias: "小田急电铁",
        locale: "zh",
      },
      {
        alias: "小田急電鉄",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.odakyu.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "keio",
    name: "京王",
    aliases: [
      {
        alias: "京王电铁",
        locale: "zh",
      },
      {
        alias: "京王電鉄",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.keio.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "seibu_railway",
    name: "西武鉄道",
    aliases: [
      {
        alias: "西武铁道",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.seiburailway.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "tobu",
    name: "東武鉄道",
    aliases: [
      {
        alias: "东武铁道",
        locale: "zh",
      },
      {
        alias: "東武",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tobu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "keikyu",
    name: "京急",
    aliases: [
      {
        alias: "京急电铁",
        locale: "zh",
      },
      {
        alias: "京急電鉄",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.keikyu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "keisei",
    name: "京成",
    aliases: [
      {
        alias: "京成电铁",
        locale: "zh",
      },
      {
        alias: "京成電鉄",
        locale: "ja",
      },
      {
        alias: "スカイライナー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.keisei.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "meitetsu",
    name: "名鉄",
    aliases: [
      {
        alias: "名铁",
        locale: "zh",
      },
      {
        alias: "名古屋鉄道",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.meitetsu.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "nishitetsu",
    name: "西鉄",
    aliases: [
      {
        alias: "西铁",
        locale: "zh",
      },
      {
        alias: "西日本鉄道",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.nishitetsu.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "kansai_airport",
    name: "関西国際空港",
    aliases: [
      {
        alias: "关西机场",
        locale: "zh",
      },
      {
        alias: "関空",
        locale: "ja",
      },
      {
        alias: "KIX",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.kansai-airport.or.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "ana",
    name: "ANA",
    aliases: [
      {
        alias: "全日空",
        locale: "zh",
      },
      {
        alias: "全日本空輸",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.ana.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "jal",
    name: "JAL",
    aliases: [
      {
        alias: "日本航空",
        locale: "ja",
      },
      {
        alias: "日航",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.jal.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "peach",
    name: "Peach",
    aliases: [
      {
        alias: "乐桃航空",
        locale: "zh",
      },
      {
        alias: "ピーチ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.flypeach.com/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "jetstar",
    name: "ジェットスター",
    aliases: [
      {
        alias: "捷星",
        locale: "zh",
      },
      {
        alias: "Jetstar",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.jetstar.com/jp/ja/home",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "skymark",
    name: "スカイマーク",
    aliases: [
      {
        alias: "天马航空",
        locale: "zh",
      },
      {
        alias: "Skymark",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.skymark.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "jaf",
    name: "JAF",
    aliases: [
      {
        alias: "日本自动车联盟",
        locale: "zh",
      },
      {
        alias: "日本自動車連盟",
        locale: "ja",
      },
    ],
    websiteUrl: "https://jaf.or.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "docomo_bike_share",
    name: "ドコモ・バイクシェア",
    aliases: [
      {
        alias: "BIKE SHARE",
        locale: "en",
      },
      {
        alias: "共享单车",
        locale: "zh",
      },
      {
        alias: "シェアサイクル",
        locale: "ja",
      },
    ],
    websiteUrl: "https://docomo-cycle.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "luup",
    name: "LUUP",
    aliases: [
      {
        alias: "电动滑板车",
        locale: "zh",
      },
      {
        alias: "ループ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://luup.sc/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "nexco",
    name: "NEXCO",
    aliases: [
      {
        alias: "高速费",
        locale: "zh",
      },
      {
        alias: "ETC",
        locale: "en",
      },
      {
        alias: "高速道路",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.driveplaza.com/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "times_parking",
    name: "タイムズ",
    aliases: [
      {
        alias: "Times",
        locale: "en",
      },
      {
        alias: "Times停车场",
        locale: "zh",
      },
      {
        alias: "駐車場",
        locale: "ja",
      },
    ],
    websiteUrl: "https://times-info.net/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "repark",
    name: "三井のリパーク",
    aliases: [
      {
        alias: "リパーク",
        locale: "ja",
      },
      {
        alias: "停车场",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.repark.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "cosmo_oil",
    name: "コスモ石油",
    aliases: [
      {
        alias: "Cosmo",
        locale: "en",
      },
      {
        alias: "コスモ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.cosmo-energy.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "times_car",
    name: "タイムズカー",
    aliases: [
      {
        alias: "Times Car",
        locale: "en",
      },
      {
        alias: "租车",
        locale: "zh",
      },
      {
        alias: "カーシェア",
        locale: "ja",
      },
    ],
    websiteUrl: "https://share.timescar.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "toyota_rent_a_car",
    name: "トヨタレンタカー",
    aliases: [
      {
        alias: "丰田租车",
        locale: "zh",
      },
      {
        alias: "トヨレン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://rent.toyota.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "nippon_rent_a_car",
    name: "ニッポンレンタカー",
    aliases: [
      {
        alias: "日本租车",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.nipponrentacar.co.jp/",
    regions: ["jp"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "docomo",
    name: "docomo",
    aliases: [
      {
        alias: "ドコモ",
        locale: "ja",
      },
      {
        alias: "NTTドコモ",
        locale: "ja",
      },
      {
        alias: "ahamo",
        locale: "en",
      },
      {
        alias: "アハモ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.docomo.ne.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "au",
    name: "au",
    aliases: [
      {
        alias: "エーユー",
        locale: "ja",
      },
      {
        alias: "KDDI",
        locale: "en",
      },
      {
        alias: "UQ mobile",
        locale: "en",
      },
      {
        alias: "UQモバイル",
        locale: "ja",
      },
      {
        alias: "povo",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.au.com/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "softbank",
    name: "ソフトバンク",
    aliases: [
      {
        alias: "软银",
        locale: "zh",
      },
      {
        alias: "SoftBank",
        locale: "en",
      },
      {
        alias: "Y!mobile",
        locale: "en",
      },
      {
        alias: "ワイモバイル",
        locale: "ja",
      },
      {
        alias: "LINEMO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.softbank.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "tepco",
    name: "東京電力",
    aliases: [
      {
        alias: "东京电力",
        locale: "zh",
      },
      {
        alias: "TEPCO",
        locale: "en",
      },
      {
        alias: "東京電力エナジーパートナー",
        locale: "ja",
      },
      {
        alias: "電気代",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tepco.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "kepco",
    name: "関西電力",
    aliases: [
      {
        alias: "关西电力",
        locale: "zh",
      },
      {
        alias: "KEPCO",
        locale: "en",
      },
      {
        alias: "関電",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kepco.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "chuden",
    name: "中部電力",
    aliases: [
      {
        alias: "中部电力",
        locale: "zh",
      },
      {
        alias: "中部電力ミライズ",
        locale: "ja",
      },
      {
        alias: "中電",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.chuden.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "kyuden",
    name: "九州電力",
    aliases: [
      {
        alias: "九州电力",
        locale: "zh",
      },
      {
        alias: "九電",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kyuden.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "tohoku_epco",
    name: "東北電力",
    aliases: [
      {
        alias: "东北电力",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.tohoku-epco.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "tokyo_gas",
    name: "東京ガス",
    aliases: [
      {
        alias: "东京燃气",
        locale: "zh",
      },
      {
        alias: "Tokyo Gas",
        locale: "en",
      },
      {
        alias: "ガス代",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.tokyo-gas.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "osaka_gas",
    name: "大阪ガス",
    aliases: [
      {
        alias: "大阪燃气",
        locale: "zh",
      },
      {
        alias: "Osaka Gas",
        locale: "en",
      },
      {
        alias: "大ガス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.osakagas.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "toho_gas",
    name: "東邦ガス",
    aliases: [
      {
        alias: "东邦燃气",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.tohogas.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "water_bureau",
    name: "水道局",
    aliases: [
      {
        alias: "自来水",
        locale: "zh",
      },
      {
        alias: "水道代",
        locale: "ja",
      },
      {
        alias: "上下水道",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: true,
  },
  {
    key: "nhk",
    name: "NHK",
    aliases: [
      {
        alias: "日本放送协会",
        locale: "zh",
      },
      {
        alias: "受信料",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.nhk.or.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "nippon_life",
    name: "日本生命",
    aliases: [
      {
        alias: "ニッセイ",
        locale: "ja",
      },
      {
        alias: "Nippon Life",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.nissay.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "dai_ichi_life",
    name: "第一生命",
    aliases: [
      {
        alias: "Dai-ichi Life",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.dai-ichi-life.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "sumitomo_life",
    name: "住友生命",
    aliases: [
      {
        alias: "スミセイ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.sumitomolife.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "meiji_yasuda",
    name: "明治安田生命",
    aliases: [
      {
        alias: "Meiji Yasuda",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.meijiyasuda.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "tokio_marine",
    name: "東京海上日動",
    aliases: [
      {
        alias: "东京海上",
        locale: "zh",
      },
      {
        alias: "Tokio Marine",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tokiomarine-nichido.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "sompo_japan",
    name: "損保ジャパン",
    aliases: [
      {
        alias: "损保日本",
        locale: "zh",
      },
      {
        alias: "Sompo",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sompo-japan.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "mitsui_sumitomo_insurance",
    name: "三井住友海上",
    aliases: [
      {
        alias: "MS&AD",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ms-ins.com/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "prefectural_mutual_aid",
    name: "都道府県民共済",
    aliases: [
      {
        alias: "県民共済",
        locale: "ja",
      },
      {
        alias: "都民共済",
        locale: "ja",
      },
      {
        alias: "府民共済",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kyosai-cc.or.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "coop_insurance",
    name: "コープ共済",
    aliases: [
      {
        alias: "CO-OP共済",
        locale: "ja",
      },
      {
        alias: "生協の共済",
        locale: "ja",
      },
    ],
    websiteUrl: "https://coopkyosai.coop/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "ja_insurance",
    name: "JA共済",
    aliases: [
      {
        alias: "農協共済",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.ja-kyosai.or.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "property_management",
    name: "管理会社",
    aliases: [
      {
        alias: "家賃",
        locale: "ja",
      },
      {
        alias: "管理費",
        locale: "ja",
      },
      {
        alias: "大家",
        locale: "ja",
      },
      {
        alias: "房租",
        locale: "zh",
      },
      {
        alias: "物业",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["jp", "cn"],
    tagKeys: ["living_expenses"],
    generic: true,
  },
  {
    key: "hepco",
    name: "北海道電力",
    aliases: [
      {
        alias: "北海道电力",
        locale: "zh",
      },
      {
        alias: "ほくでん",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hepco.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "rikuden",
    name: "北陸電力",
    aliases: [
      {
        alias: "北陆电力",
        locale: "zh",
      },
      {
        alias: "ほくりく",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.rikuden.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "energia",
    name: "中国電力",
    aliases: [
      {
        alias: "中国电力",
        locale: "zh",
      },
      {
        alias: "エネルギア",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.energia.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "yonden",
    name: "四国電力",
    aliases: [
      {
        alias: "四国电力",
        locale: "zh",
      },
      {
        alias: "よんでん",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.yonden.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "okiden",
    name: "沖縄電力",
    aliases: [
      {
        alias: "冲绳电力",
        locale: "zh",
      },
      {
        alias: "沖電",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.okiden.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "saibu_gas",
    name: "西部ガス",
    aliases: [
      {
        alias: "西部燃气",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.saibugas.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "hokkaido_gas",
    name: "北海道ガス",
    aliases: [
      {
        alias: "北海道燃气",
        locale: "zh",
      },
      {
        alias: "北ガス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hokkaido-gas.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "iijmio",
    name: "IIJmio",
    aliases: [
      {
        alias: "IIJ",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.iijmio.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "mineo",
    name: "mineo",
    aliases: [
      {
        alias: "マイネオ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://mineo.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "ntt_east",
    name: "NTT東日本",
    aliases: [
      {
        alias: "フレッツ光",
        locale: "ja",
      },
      {
        alias: "NTT东日本",
        locale: "zh",
      },
      {
        alias: "光回線",
        locale: "ja",
      },
    ],
    websiteUrl: "https://flets.com/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "ntt_west",
    name: "NTT西日本",
    aliases: [
      {
        alias: "NTT西日本フレッツ光",
        locale: "ja",
      },
      {
        alias: "NTT西日本光",
        locale: "zh",
      },
    ],
    websiteUrl: "https://flets-w.com/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "jcom",
    name: "J:COM",
    aliases: [
      {
        alias: "ジェイコム",
        locale: "ja",
      },
      {
        alias: "JCOM",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.jcom.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "ur_housing",
    name: "UR賃貸住宅",
    aliases: [
      {
        alias: "UR团地",
        locale: "zh",
      },
      {
        alias: "UR",
        locale: "en",
      },
      {
        alias: "UR都市機構",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.ur-net.go.jp/chintai/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "aflac",
    name: "アフラック",
    aliases: [
      {
        alias: "Aflac",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.aflac.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "sony_sonpo",
    name: "ソニー損保",
    aliases: [
      {
        alias: "索尼财险",
        locale: "zh",
      },
      {
        alias: "Sony Sonpo",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sonysonpo.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "kampo_life",
    name: "かんぽ生命",
    aliases: [
      {
        alias: "かんぽ",
        locale: "ja",
      },
      {
        alias: "邮政保险",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.jp-life.japanpost.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "yamato",
    name: "ヤマト運輸",
    aliases: [
      {
        alias: "黑猫宅急便",
        locale: "zh",
      },
      {
        alias: "宅急便",
        locale: "ja",
      },
      {
        alias: "クロネコヤマト",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kuronekoyamato.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "sagawa",
    name: "佐川急便",
    aliases: [
      {
        alias: "佐川",
        locale: "ja",
      },
      {
        alias: "Sagawa",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sagawa-exp.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "qb_house",
    name: "QBハウス",
    aliases: [
      {
        alias: "QB HOUSE",
        locale: "en",
      },
      {
        alias: "快剪",
        locale: "zh",
      },
      {
        alias: "理发",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.qbhouse.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "hakuyosha",
    name: "白洋舎",
    aliases: [
      {
        alias: "干洗",
        locale: "zh",
      },
      {
        alias: "クリーニング",
        locale: "ja",
      },
      {
        alias: "白洋舍",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hakuyosha.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "mufg_bank",
    name: "三菱UFJ銀行",
    aliases: [
      {
        alias: "MUFG",
        locale: "en",
      },
      {
        alias: "三菱",
        locale: "zh",
      },
      {
        alias: "三菱UFJ银行",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.bk.mufg.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "smbc",
    name: "三井住友銀行",
    aliases: [
      {
        alias: "SMBC",
        locale: "en",
      },
      {
        alias: "三井住友银行",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.smbc.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "mizuho_bank",
    name: "みずほ銀行",
    aliases: [
      {
        alias: "瑞穗",
        locale: "zh",
      },
      {
        alias: "瑞穗银行",
        locale: "zh",
      },
      {
        alias: "Mizuho",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mizuhobank.co.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "yucho_bank",
    name: "ゆうちょ銀行",
    aliases: [
      {
        alias: "邮储",
        locale: "zh",
      },
      {
        alias: "ゆうちょ",
        locale: "ja",
      },
      {
        alias: "邮储银行",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.jp-bank.japanpost.jp/",
    regions: ["jp"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "hospital",
    name: "医院",
    aliases: [
      {
        alias: "病院",
        locale: "ja",
      },
      {
        alias: "クリニック",
        locale: "ja",
      },
      {
        alias: "診療所",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp", "cn"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "pharmacy",
    name: "薬局",
    aliases: [
      {
        alias: "药局",
        locale: "zh",
      },
      {
        alias: "調剤薬局",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "school",
    name: "学校",
    aliases: [
      {
        alias: "学費",
        locale: "ja",
      },
      {
        alias: "给食费",
        locale: "zh",
      },
      {
        alias: "学费",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["jp", "cn"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "nursery",
    name: "保育園",
    aliases: [
      {
        alias: "保育园",
        locale: "zh",
      },
      {
        alias: "幼稚園",
        locale: "ja",
      },
      {
        alias: "幼儿园",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "cram_school",
    name: "学習塾",
    aliases: [
      {
        alias: "塾",
        locale: "ja",
      },
      {
        alias: "补习班",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "kumon",
    name: "公文式",
    aliases: [
      {
        alias: "KUMON",
        locale: "en",
      },
      {
        alias: "くもん",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.kumon.ne.jp/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "city_office",
    name: "市役所",
    aliases: [
      {
        alias: "市政府",
        locale: "zh",
      },
      {
        alias: "市区町村役所",
        locale: "ja",
      },
      {
        alias: "区役所",
        locale: "ja",
      },
      {
        alias: "町役場",
        locale: "ja",
      },
      {
        alias: "住民税",
        locale: "ja",
      },
      {
        alias: "国民健康保険",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "prefectural_tax_office",
    name: "都道府県税事務所",
    aliases: [
      {
        alias: "府政府",
        locale: "zh",
      },
      {
        alias: "県税事務所",
        locale: "ja",
      },
      {
        alias: "都税事務所",
        locale: "ja",
      },
      {
        alias: "自動車税",
        locale: "ja",
      },
      {
        alias: "县政府",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "tax_office",
    name: "税務署",
    aliases: [
      {
        alias: "确定申报",
        locale: "zh",
      },
      {
        alias: "国税庁",
        locale: "ja",
      },
      {
        alias: "所得税",
        locale: "ja",
      },
      {
        alias: "確定申告",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.nta.go.jp/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "japan_pension_service",
    name: "日本年金機構",
    aliases: [
      {
        alias: "养老金",
        locale: "zh",
      },
      {
        alias: "年金",
        locale: "ja",
      },
      {
        alias: "国民年金",
        locale: "ja",
      },
      {
        alias: "厚生年金",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.nenkin.go.jp/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "immigration_services_agency",
    name: "出入国在留管理庁",
    aliases: [
      {
        alias: "出入国管理局",
        locale: "zh",
      },
      {
        alias: "入管",
        locale: "ja",
      },
      {
        alias: "入国管理局",
        locale: "ja",
      },
      {
        alias: "签证",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.moj.go.jp/isa/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "post_office",
    name: "郵便局",
    aliases: [
      {
        alias: "邮局",
        locale: "zh",
      },
      {
        alias: "日本郵便",
        locale: "ja",
      },
      {
        alias: "Japan Post",
        locale: "en",
      },
      {
        alias: "ゆうパック",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.post.japanpost.jp/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "hello_work",
    name: "ハローワーク",
    aliases: [
      {
        alias: "公共職業安定所",
        locale: "ja",
      },
      {
        alias: "劳动局",
        locale: "zh",
      },
      {
        alias: "Hello Work",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hellowork.mhlw.go.jp/",
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "chinese_embassy_jp",
    name: "中国大使館・総領事館",
    aliases: [
      {
        alias: "中国驻日大使馆",
        locale: "zh",
      },
      {
        alias: "领事馆",
        locale: "zh",
      },
      {
        alias: "総領事館",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "dental_clinic",
    name: "歯科",
    aliases: [
      {
        alias: "牙科",
        locale: "zh",
      },
      {
        alias: "歯医者",
        locale: "ja",
      },
      {
        alias: "歯科医院",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "driving_license_center",
    name: "運転免許センター",
    aliases: [
      {
        alias: "驾照中心",
        locale: "zh",
      },
      {
        alias: "免許センター",
        locale: "ja",
      },
    ],
    websiteUrl: null,
    regions: ["jp"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "daimaru",
    name: "大丸",
    aliases: [
      {
        alias: "大丸百货",
        locale: "zh",
      },
      {
        alias: "DAIMARU",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.daimaru.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "lucua",
    name: "ルクア",
    aliases: [
      {
        alias: "LUCUA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lucua.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "takashimaya",
    name: "高島屋",
    aliases: [
      {
        alias: "高岛屋",
        locale: "zh",
      },
      {
        alias: "Takashimaya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.takashimaya.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "hankyu_department_store",
    name: "阪急百貨店",
    aliases: [
      {
        alias: "阪急百货",
        locale: "zh",
      },
      {
        alias: "阪急うめだ本店",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.hankyu-dept.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "mitsukoshi_isetan",
    name: "三越伊勢丹",
    aliases: [
      {
        alias: "伊勢丹",
        locale: "ja",
      },
      {
        alias: "伊势丹",
        locale: "zh",
      },
      {
        alias: "三越",
        locale: "ja",
      },
      {
        alias: "ISETAN",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mistore.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "sogo_seibu",
    name: "西武・そごう",
    aliases: [
      {
        alias: "西武",
        locale: "ja",
      },
      {
        alias: "そごう",
        locale: "ja",
      },
      {
        alias: "崇光",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.sogo-seibu.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "kintetsu_department_store",
    name: "近鉄百貨店",
    aliases: [
      {
        alias: "近铁百货",
        locale: "zh",
      },
      {
        alias: "あべのハルカス",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.d-kintetsu.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "matsuzakaya",
    name: "松坂屋",
    aliases: [
      {
        alias: "Matsuzakaya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.matsuzakaya.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "lalaport",
    name: "ららぽーと",
    aliases: [
      {
        alias: "LaLaport",
        locale: "en",
      },
      {
        alias: "三井ショッピングパーク",
        locale: "ja",
      },
    ],
    websiteUrl: "https://mitsui-shopping-park.com/lalaport/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "aeon_mall",
    name: "イオンモール",
    aliases: [
      {
        alias: "永旺梦乐城",
        locale: "zh",
      },
      {
        alias: "AEON MALL",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.aeonmall.com/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "parco",
    name: "パルコ",
    aliases: [
      {
        alias: "PARCO",
        locale: "en",
      },
    ],
    websiteUrl: "https://parco.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "lumine",
    name: "ルミネ",
    aliases: [
      {
        alias: "LUMINE",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lumine.ne.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "atre",
    name: "アトレ",
    aliases: [
      {
        alias: "atré",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.atre.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "mitsui_outlet_park",
    name: "三井アウトレットパーク",
    aliases: [
      {
        alias: "奥特莱斯",
        locale: "zh",
      },
      {
        alias: "三井奥特莱斯",
        locale: "zh",
      },
    ],
    websiteUrl: "https://mitsui-shopping-park.com/mop/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "premium_outlets",
    name: "プレミアム・アウトレット",
    aliases: [
      {
        alias: "Premium Outlets",
        locale: "en",
      },
      {
        alias: "プレミアムアウトレット",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.premiumoutlets.co.jp/",
    regions: ["jp"],
    tagKeys: ["department_store"],
    generic: false,
  },
  {
    key: "jalan",
    name: "じゃらん",
    aliases: [
      {
        alias: "jalan",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.jalan.net/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "booking_com",
    name: "Booking.com",
    aliases: [
      {
        alias: "ブッキングドットコム",
        locale: "ja",
      },
      {
        alias: "缤客",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.booking.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "agoda",
    name: "Agoda",
    aliases: [
      {
        alias: "アゴダ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.agoda.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "trip_com",
    name: "Trip.com",
    aliases: [
      {
        alias: "携程",
        locale: "zh",
      },
      {
        alias: "トリップドットコム",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.trip.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "airbnb",
    name: "Airbnb",
    aliases: [
      {
        alias: "爱彼迎",
        locale: "zh",
      },
      {
        alias: "エアビー",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.airbnb.jp/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "toyoko_inn",
    name: "東横イン",
    aliases: [
      {
        alias: "东横INN",
        locale: "zh",
      },
      {
        alias: "Toyoko Inn",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.toyoko-inn.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "apa_hotel",
    name: "アパホテル",
    aliases: [
      {
        alias: "APA",
        locale: "en",
      },
      {
        alias: "APA酒店",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.apahotel.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "hoshino_resorts",
    name: "星野リゾート",
    aliases: [
      {
        alias: "星野",
        locale: "zh",
      },
      {
        alias: "Hoshino Resorts",
        locale: "en",
      },
    ],
    websiteUrl: "https://hoshinoresorts.com/",
    regions: ["jp"],
    tagKeys: ["travel"],
    generic: false,
  },
  {
    key: "usj",
    name: "ユニバーサル・スタジオ・ジャパン",
    aliases: [
      {
        alias: "USJ",
        locale: "en",
      },
      {
        alias: "环球影城",
        locale: "zh",
      },
      {
        alias: "ユニバ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.usj.co.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "tokyo_disney_resort",
    name: "東京ディズニーリゾート",
    aliases: [
      {
        alias: "迪士尼",
        locale: "zh",
      },
      {
        alias: "ディズニー",
        locale: "ja",
      },
      {
        alias: "TDR",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tokyodisneyresort.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "toho_cinemas",
    name: "TOHOシネマズ",
    aliases: [
      {
        alias: "电影院",
        locale: "zh",
      },
      {
        alias: "TOHO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tohotheater.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "aeon_cinema",
    name: "イオンシネマ",
    aliases: [
      {
        alias: "AEON CINEMA",
        locale: "en",
      },
      {
        alias: "永旺影城",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.aeoncinema.com/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "big_echo",
    name: "ビッグエコー",
    aliases: [
      {
        alias: "卡拉OK",
        locale: "zh",
      },
      {
        alias: "BIG ECHO",
        locale: "en",
      },
    ],
    websiteUrl: "https://big-echo.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "karaoke_manekineko",
    name: "カラオケまねきねこ",
    aliases: [
      {
        alias: "まねきねこ",
        locale: "ja",
      },
      {
        alias: "招财猫卡拉OK",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.karaokemanekineko.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "jankara",
    name: "ジャンカラ",
    aliases: [
      {
        alias: "ジャンボカラオケ広場",
        locale: "ja",
      },
    ],
    websiteUrl: "https://jankara.ne.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "round1",
    name: "ラウンドワン",
    aliases: [
      {
        alias: "Round1",
        locale: "en",
      },
      {
        alias: "ラウワン",
        locale: "ja",
      },
    ],
    websiteUrl: "https://www.round1.co.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "anytime_fitness",
    name: "エニタイムフィットネス",
    aliases: [
      {
        alias: "健身房",
        locale: "zh",
      },
      {
        alias: "エニタイム",
        locale: "ja",
      },
      {
        alias: "Anytime Fitness",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.anytimefitness.co.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "chocozap",
    name: "chocoZAP",
    aliases: [
      {
        alias: "チョコザップ",
        locale: "ja",
      },
    ],
    websiteUrl: "https://chocozap.jp/",
    regions: ["jp"],
    tagKeys: ["entertainment"],
    generic: false,
  },
  {
    key: "hema",
    name: "盒马",
    aliases: [
      {
        alias: "盒马鲜生",
        locale: "zh",
      },
      {
        alias: "Freshippo",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.freshippo.com/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "yonghui",
    name: "永辉超市",
    aliases: [
      {
        alias: "永辉",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.yonghui.com.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "walmart",
    name: "沃尔玛",
    aliases: [
      {
        alias: "Walmart",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.walmart.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "rt_mart",
    name: "大润发",
    aliases: [
      {
        alias: "RT-Mart",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.rt-mart.com.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "sams_club",
    name: "山姆会员店",
    aliases: [
      {
        alias: "Sam's Club",
        locale: "en",
      },
      {
        alias: "山姆",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.samsclub.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "wumart",
    name: "物美",
    aliases: [],
    websiteUrl: "https://www.wumart.com/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "carrefour",
    name: "家乐福",
    aliases: [
      {
        alias: "Carrefour",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.carrefour.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "cr_vanguard",
    name: "华润万家",
    aliases: [],
    websiteUrl: "https://www.crv.com.cn/",
    regions: ["cn"],
    tagKeys: ["supermarket"],
    generic: false,
  },
  {
    key: "meiyijia",
    name: "美宜佳",
    aliases: [],
    websiteUrl: "https://www.meiyijia.com.cn/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "bianlifeng",
    name: "便利蜂",
    aliases: [],
    websiteUrl: "https://www.bianlifeng.com/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "easy_joy",
    name: "易捷",
    aliases: [
      {
        alias: "中石化易捷",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.ejoy365.com/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
  },
  {
    key: "seven_eleven_cn",
    name: "711",
    aliases: [
      {
        alias: "7-Eleven",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sej.co.jp/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
    brandKey: "seven_eleven",
  },
  {
    key: "familymart_cn",
    name: "全家",
    aliases: [
      {
        alias: "FamilyMart",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.family.co.jp/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
    brandKey: "familymart",
  },
  {
    key: "lawson_cn",
    name: "罗森",
    aliases: [
      {
        alias: "LAWSON",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lawson.co.jp/",
    regions: ["cn"],
    tagKeys: ["convenience_store"],
    generic: false,
    brandKey: "lawson",
  },
  {
    key: "haidilao",
    name: "海底捞",
    aliases: [
      {
        alias: "Haidilao",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.haidilao.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "xibei",
    name: "西贝莜面村",
    aliases: [
      {
        alias: "西贝",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.xibei.com.cn/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "laoxiangji",
    name: "老乡鸡",
    aliases: [],
    websiteUrl: "https://www.lxjchina.com.cn/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "pizza_hut",
    name: "必胜客",
    aliases: [
      {
        alias: "Pizza Hut",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pizzahut.com.cn/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "wallace",
    name: "华莱士",
    aliases: [],
    websiteUrl: "https://www.cnhls.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "kungfu",
    name: "真功夫",
    aliases: [],
    websiteUrl: "https://www.zkungfu.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "meituan_waimai",
    name: "美团外卖",
    aliases: [
      {
        alias: "美团",
        locale: "zh",
      },
      {
        alias: "Meituan",
        locale: "en",
      },
    ],
    websiteUrl: "https://waimai.meituan.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "eleme",
    name: "饿了么",
    aliases: [
      {
        alias: "Ele.me",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ele.me/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "luckin",
    name: "瑞幸咖啡",
    aliases: [
      {
        alias: "瑞幸",
        locale: "zh",
      },
      {
        alias: "luckin coffee",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lkcoffee.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "cotti",
    name: "库迪咖啡",
    aliases: [
      {
        alias: "库迪",
        locale: "zh",
      },
      {
        alias: "COTTI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cotti.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "heytea",
    name: "喜茶",
    aliases: [
      {
        alias: "HEYTEA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.heytea.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "mixue",
    name: "蜜雪冰城",
    aliases: [
      {
        alias: "MIXUE",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mxbc.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "chagee",
    name: "霸王茶姬",
    aliases: [
      {
        alias: "CHAGEE",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.chagee.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "nayuki",
    name: "奈雪的茶",
    aliases: [
      {
        alias: "奈雪",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.naixue.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "guming",
    name: "古茗",
    aliases: [],
    websiteUrl: "https://www.gumingnc.com/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
  },
  {
    key: "saizeriya_cn",
    name: "萨莉亚",
    aliases: [
      {
        alias: "Saizeriya",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.saizeriya.co.jp/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
    brandKey: "saizeriya",
  },
  {
    key: "sushiro_cn",
    name: "寿司郎",
    aliases: [
      {
        alias: "Sushiro",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.akindo-sushiro.co.jp/",
    regions: ["cn"],
    tagKeys: ["restaurant"],
    generic: false,
    brandKey: "sushiro",
  },
  {
    key: "watsons",
    name: "屈臣氏",
    aliases: [
      {
        alias: "Watsons",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.watsons.com.cn/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "lbx_pharmacy",
    name: "老百姓大药房",
    aliases: [
      {
        alias: "老百姓",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.lbxdrugs.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "yifeng",
    name: "益丰大药房",
    aliases: [
      {
        alias: "益丰",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.yfdyf.cn/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "dashenlin",
    name: "大参林",
    aliases: [],
    websiteUrl: "https://www.dslyy.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "miniso",
    name: "名创优品",
    aliases: [
      {
        alias: "MINISO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.miniso.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "anta",
    name: "安踏",
    aliases: [
      {
        alias: "ANTA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.anta.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "li_ning",
    name: "李宁",
    aliases: [
      {
        alias: "Li-Ning",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.lining.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "hla",
    name: "海澜之家",
    aliases: [
      {
        alias: "HLA",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.hla.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "xiaomi",
    name: "小米",
    aliases: [
      {
        alias: "Xiaomi",
        locale: "en",
      },
      {
        alias: "Mi",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.mi.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "huawei",
    name: "华为",
    aliases: [
      {
        alias: "HUAWEI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.huawei.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "suning",
    name: "苏宁易购",
    aliases: [
      {
        alias: "苏宁",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.suning.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "jd_electronics",
    name: "京东电器",
    aliases: [],
    websiteUrl: "https://www.jd.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "taobao",
    name: "淘宝",
    aliases: [
      {
        alias: "Taobao",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.taobao.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tmall",
    name: "天猫",
    aliases: [
      {
        alias: "Tmall",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.tmall.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "jd",
    name: "京东",
    aliases: [
      {
        alias: "JD",
        locale: "en",
      },
      {
        alias: "京东商城",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.jd.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "pinduoduo",
    name: "拼多多",
    aliases: [
      {
        alias: "PDD",
        locale: "en",
      },
      {
        alias: "Temu",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pinduoduo.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "douyin_mall",
    name: "抖音商城",
    aliases: [
      {
        alias: "抖音",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.douyin.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "xianyu",
    name: "闲鱼",
    aliases: [],
    websiteUrl: "https://www.goofish.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "vipshop",
    name: "唯品会",
    aliases: [
      {
        alias: "VIP",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.vip.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "iqiyi",
    name: "爱奇艺",
    aliases: [
      {
        alias: "iQIYI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.iqiyi.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "tencent_video",
    name: "腾讯视频",
    aliases: [
      {
        alias: "WeTV",
        locale: "en",
      },
    ],
    websiteUrl: "https://v.qq.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "youku",
    name: "优酷",
    aliases: [
      {
        alias: "Youku",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.youku.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "bilibili",
    name: "哔哩哔哩",
    aliases: [
      {
        alias: "B站",
        locale: "zh",
      },
      {
        alias: "bilibili",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.bilibili.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "qq_music",
    name: "QQ音乐",
    aliases: [],
    websiteUrl: "https://y.qq.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "netease_music",
    name: "网易云音乐",
    aliases: [],
    websiteUrl: "https://music.163.com/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
  },
  {
    key: "daiso_cn",
    name: "大创",
    aliases: [
      {
        alias: "DAISO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.daiso-sangyo.co.jp/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
    brandKey: "daiso",
  },
  {
    key: "nitori_cn",
    name: "宜得利",
    aliases: [
      {
        alias: "NITORI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.nitori.co.jp/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
    brandKey: "nitori",
  },
  {
    key: "muji_cn",
    name: "无印良品",
    aliases: [
      {
        alias: "MUJI",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.muji.com/jp/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
    brandKey: "muji",
  },
  {
    key: "uniqlo_cn",
    name: "优衣库",
    aliases: [
      {
        alias: "UNIQLO",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.uniqlo.com/jp/",
    regions: ["cn"],
    tagKeys: ["shopping"],
    generic: false,
    brandKey: "uniqlo",
  },
  {
    key: "didi",
    name: "滴滴出行",
    aliases: [
      {
        alias: "滴滴",
        locale: "zh",
      },
      {
        alias: "DiDi",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.didiglobal.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "amap_taxi",
    name: "高德打车",
    aliases: [
      {
        alias: "高德",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.amap.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "railway_12306",
    name: "铁路12306",
    aliases: [
      {
        alias: "12306",
        locale: "en",
      },
      {
        alias: "中国铁路",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.12306.cn/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "air_china",
    name: "中国国航",
    aliases: [
      {
        alias: "Air China",
        locale: "en",
      },
      {
        alias: "国航",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.airchina.com.cn/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "china_eastern",
    name: "东方航空",
    aliases: [
      {
        alias: "东航",
        locale: "zh",
      },
      {
        alias: "China Eastern",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.ceair.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "china_southern",
    name: "南方航空",
    aliases: [
      {
        alias: "南航",
        locale: "zh",
      },
      {
        alias: "China Southern",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.csair.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "hello_bike",
    name: "哈啰",
    aliases: [
      {
        alias: "哈啰单车",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.hello-inc.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "sinopec",
    name: "中国石化",
    aliases: [
      {
        alias: "中石化",
        locale: "zh",
      },
      {
        alias: "Sinopec",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sinopec.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "petrochina",
    name: "中国石油",
    aliases: [
      {
        alias: "中石油",
        locale: "zh",
      },
      {
        alias: "PetroChina",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.petrochina.com.cn/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "huaxiaozhu",
    name: "花小猪打车",
    aliases: [
      {
        alias: "花小猪",
        locale: "zh",
      },
    ],
    websiteUrl: "https://hxz.didichuxing.com/",
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: false,
  },
  {
    key: "cn_highway_toll",
    name: "高速公路通行费",
    aliases: [
      {
        alias: "高速费",
        locale: "zh",
      },
      {
        alias: "ETC",
        locale: "en",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["transport"],
    generic: true,
  },
  {
    key: "china_mobile",
    name: "中国移动",
    aliases: [
      {
        alias: "China Mobile",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.10086.cn/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "china_unicom",
    name: "中国联通",
    aliases: [
      {
        alias: "China Unicom",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.10010.com/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "china_telecom",
    name: "中国电信",
    aliases: [
      {
        alias: "China Telecom",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.189.cn/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "state_grid",
    name: "国家电网",
    aliases: [
      {
        alias: "电费",
        locale: "zh",
      },
      {
        alias: "State Grid",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.sgcc.com.cn/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "cn_water",
    name: "自来水公司",
    aliases: [
      {
        alias: "水费",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: true,
  },
  {
    key: "cn_gas",
    name: "燃气公司",
    aliases: [
      {
        alias: "燃气费",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: true,
  },
  {
    key: "china_life",
    name: "中国人寿",
    aliases: [
      {
        alias: "China Life",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.chinalife.com.cn/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "ping_an",
    name: "中国平安",
    aliases: [
      {
        alias: "平安保险",
        locale: "zh",
      },
      {
        alias: "Ping An",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.pingan.com/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "cpic",
    name: "太平洋保险",
    aliases: [
      {
        alias: "CPIC",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.cpic.com.cn/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "zhongan",
    name: "众安保险",
    aliases: [
      {
        alias: "众安",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.zhongan.com/",
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: false,
  },
  {
    key: "cn_property_management",
    name: "物业公司",
    aliases: [
      {
        alias: "物业费",
        locale: "zh",
      },
      {
        alias: "房东",
        locale: "zh",
      },
      {
        alias: "房租",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["living_expenses"],
    generic: true,
  },
  {
    key: "cn_pharmacy",
    name: "药房",
    aliases: [
      {
        alias: "调剂药房",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "cn_nursery",
    name: "幼儿园",
    aliases: [
      {
        alias: "托儿所",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "cn_training",
    name: "培训班",
    aliases: [
      {
        alias: "补习班",
        locale: "zh",
      },
      {
        alias: "兴趣班",
        locale: "zh",
      },
    ],
    websiteUrl: null,
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: true,
  },
  {
    key: "new_oriental",
    name: "新东方",
    aliases: [
      {
        alias: "New Oriental",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.neworiental.org/",
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "tal",
    name: "学而思",
    aliases: [],
    websiteUrl: "https://www.xueersi.com/",
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "cn_tax_office",
    name: "税务局",
    aliases: [
      {
        alias: "个税",
        locale: "zh",
      },
      {
        alias: "个人所得税",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.chinatax.gov.cn/",
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "cn_social_security",
    name: "社保",
    aliases: [
      {
        alias: "社会保险",
        locale: "zh",
      },
      {
        alias: "医保",
        locale: "zh",
      },
      {
        alias: "公积金",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.12333.gov.cn/",
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "china_post",
    name: "中国邮政",
    aliases: [
      {
        alias: "邮局",
        locale: "zh",
      },
      {
        alias: "China Post",
        locale: "en",
      },
    ],
    websiteUrl: "https://www.chinapost.com.cn/",
    regions: ["cn"],
    tagKeys: ["public_service"],
    generic: false,
  },
  {
    key: "china_sports_lottery",
    name: "中国体育彩票",
    aliases: [
      {
        alias: "体彩",
        locale: "zh",
      },
      {
        alias: "彩票",
        locale: "zh",
      },
    ],
    websiteUrl: "https://www.lottery.gov.cn/",
    regions: ["cn"],
    tagKeys: ["entertainment"],
    generic: false,
  },
] as const satisfies readonly LedgerSetupMerchantTemplate[];
