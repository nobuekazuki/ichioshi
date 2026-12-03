/*
 * 一押しの店 — 店舗データ（このファイルだけで地図・一覧・詳細ページが更新されます）
 *
 * ■ 追加・編集のしかた
 *   1) admin.html をブラウザで開き、フォームで編集 →「shops.js を書き出す」でこのファイルを置き換える
 *   2) もしくはこのファイルを直接編集（項目は下の「項目の説明」参照）
 *
 * ■ 項目の説明
 *   id          : 英数字とハイフンのみ。URL（/shops/<id>/）になる。一度決めたら変えない
 *   name        : 店名（地図の吹き出しに出る名前）
 *   officialName: 正式名称（任意）
 *   genre       : GENRES のキー（it / fr / jp / cn / es / wine）
 *   genreDetail : 料理ジャンルの補足（例「天ぷら」）
 *   area        : AREAS のキー。mainMap:true のエリアだけがトップの地図に載る
 *   address     : 所在地（公式・各予約サイトで照合したもの）
 *   lat, lng    : 緯度経度（国土地理院 住所検索APIで取得。geo に精度を記録）
 *   hours / holiday / tel / budget : 確認できたものだけ記入。不明なら空のまま（＝非表示）
 *   website / reserve : URL。sns は [{label:"Instagram", url:"..."}]
 *   recommend   : おすすめポイント（運営者が記入。AIは記入しない）
 *   photos      : [{src:"images/okamu-1.jpg", alt:"…", credit:"撮影：運営者"}]（撮影・許諾済みのみ）
 *   checked     : 情報を確認した日
 *   memo        : 運営者用メモ（サイトには表示されない）
 */

window.ICHIOSHI = {
  site: {
    name: "一押しの店",
    tagline: "本当においしい店だけを。",
    url: "https://nobuekazuki.github.io/ichioshi", // ← 独自ドメインに移したら書き換え（SEO・共有URLに使用）
    contactEmail: "",           // ← お問い合わせ用メールアドレス（空なら非表示）
    contactFormUrl: ""          // ← Googleフォーム等のURL（任意）
  },

  GENRES: {
    it:   { flag: "🇮🇹", label: "イタリア料理" },
    fr:   { flag: "🇫🇷", label: "フランス料理" },
    jp:   { flag: "🇯🇵", label: "日本料理" },
    cn:   { flag: "🇨🇳", label: "中国料理" },
    es:   { flag: "🇪🇸", label: "スペイン料理" },
    wine: { flag: "🍷",   label: "ワインバー" }
  },

  AREAS: {
    esaka: { name: "江坂", pref: "大阪府吹田市", mainMap: true,
             station: { name: "江坂駅", lat: 34.75864, lng: 135.49722 } },
    other: { name: "その他の一押しの店", mainMap: false }
  },

  shops: [
    /* ───────── 江坂 ───────── */
    {
      id: "okamu", name: "okamu", officialName: "Esaka's Italian OKAMU",
      genre: "it", genreDetail: "イタリア料理・ピッツァ", area: "esaka",
      address: "大阪府吹田市豊津町23-5 kurose Bldg 1F",
      lat: 34.759949, lng: 135.493225, geo: "番地",
      hours: "", holiday: "",
      tel: "06-6155-4040",
      budget: "夜 ¥5,000〜¥5,999 ／ 昼 ¥1,000〜¥1,999",
      website: "",
      sns: [{ label: "Instagram", url: "https://www.instagram.com/okamu_esakas_italian/" }],
      reserve: "https://www.tablecheck.com/okamu-esakas-italian",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "同名・類似名の別店舗と混同しないこと。豊津町23-5のEsaka's Italian OKAMU。営業時間は公式で未確認のため空欄。"
    },
    {
      id: "tsuchiya", name: "つちや", officialName: "旬彩天 つちや",
      genre: "jp", genreDetail: "天ぷら・会席", area: "esaka",
      address: "大阪府吹田市豊津町41-4",
      lat: 34.760548, lng: 135.490997, geo: "番地",
      hours: "昼 火〜土 12:00〜14:00（L.O.13:00）／ 夜 月〜土 18:00〜21:00（L.O.20:00）",
      holiday: "日曜日",
      tel: "06-6338-2288",
      budget: "夜 ¥10,000〜¥14,999 ／ 昼 ¥6,000〜¥7,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: ""
    },
    {
      id: "mei", name: "メイ", officialName: "メイ",
      genre: "cn", genreDetail: "中国料理（完全予約制）", area: "esaka",
      address: "大阪府吹田市江坂町1-21-39",
      lat: 34.758106, lng: 135.500351, geo: "番地",
      hours: "18:00〜23:00（L.O.22:00）", holiday: "不定休",
      tel: "06-4861-7228",
      budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: ""
    },
    {
      id: "geno", name: "ジェノ", officialName: "オステリア エ バール ジェノ",
      genre: "es", genreDetail: "スペイン料理", area: "esaka",
      address: "大阪府吹田市豊津町5-5",
      lat: 34.760872, lng: 135.494446, geo: "番地",
      hours: "水〜日 17:30〜22:00", holiday: "月曜日・火曜日（年1回の長期休業あり）",
      tel: "06-6821-8878",
      budget: "夜 ¥6,000〜¥7,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "店名にOsteriaとあるが料理はスペイン料理。"
    },
    {
      id: "le-vert-frais", name: "ル ヴェール フレ", officialName: "Le Vert Frais",
      genre: "fr", genreDetail: "フランス料理・ビストロ", area: "esaka",
      address: "大阪府吹田市豊津町5-17 スリーエスマンション1F",
      lat: 34.76104, lng: 135.493378, geo: "番地",
      hours: "", holiday: "",
      tel: "06-6338-1414",
      budget: "夜 ¥4,000〜¥4,999 ／ 昼 ¥2,000〜¥2,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "営業時間・定休日は最新の公式情報が見つからず空欄。"
    },
    {
      id: "maiido-due-b", name: "マイード ドゥエーベ", officialName: "Maiido Due B",
      genre: "it", genreDetail: "イタリア料理", area: "esaka",
      address: "大阪府吹田市垂水町3-30-13 ライブビルディング101",
      lat: 34.75869, lng: 135.501129, geo: "番地",
      hours: "11:30〜14:30（L.O.14:00）／ 18:00〜22:00（L.O.21:00）",
      holiday: "水曜日",
      tel: "06-6192-0110",
      budget: "夜 ¥5,000〜¥5,999 ／ 昼 ¥1,000〜¥1,999",
      website: "https://www.maiido-due-b.com/", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: ""
    },
    {
      id: "hanauta", name: "ハナウタ", officialName: "ハナウタ",
      genre: "wine", genreDetail: "ワインバー・バル（自然派ワイン）", area: "esaka",
      address: "大阪府吹田市江坂町1-22-10 第1梓ビル203",
      lat: 34.757999, lng: 135.49884, geo: "番地",
      hours: "", holiday: "火曜日",
      tel: "080-4760-3322",
      budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: ""
    },
    {
      id: "toyomaru", name: "豊。", officialName: "豊。（とよまる）",
      genre: "jp", genreDetail: "和食・魚料理", area: "esaka",
      address: "大阪府吹田市豊津町18-1",
      lat: 34.758675, lng: 135.493118, geo: "番地",
      hours: "月〜土 17:00〜24:00（L.O.23:30）", holiday: "日曜日・祝日",
      tel: "06-6330-1005",
      budget: "夜 ¥3,000〜¥4,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: "読みは「とよまる」。"
    },

    /* ───────── その他の一押しの店 ───────── */
    {
      id: "torisho-ishii", name: "鳥匠 いし井", officialName: "鳥匠 いし井",
      genre: "jp", genreDetail: "焼鳥", area: "other",
      address: "大阪府大阪市北区西天満3-11-4 1F",
      lat: 34.695621, lng: 135.505997, geo: "番地",
      hours: "", holiday: "",
      tel: "06-7708-7864",
      budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "完全予約制。東京・麻布十番の「鳥匠いし井 ひな」とは別店舗。"
    },
    {
      id: "sanzen", name: "燦然", officialName: "",
      genre: "", genreDetail: "", area: "other",
      address: "", lat: null, lng: null, geo: "",
      hours: "", holiday: "", tel: "", budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "",
      memo: "【要確認】同名の店舗を特定できず。所在地・ジャンルが確認できるまで地図・詳細は非表示。"
    },
    {
      id: "sushi-ikegami", name: "鮨 池上", officialName: "鮨処 池上",
      genre: "jp", genreDetail: "鮨", area: "other",
      address: "大阪府摂津市千里丘1-5-8",
      lat: 34.791847, lng: 135.55011, geo: "番地",
      hours: "17:30〜／20:30〜 の二部制（日・祝は20:15〜）", holiday: "月曜日・火曜日",
      tel: "", budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "【要確認】摂津市千里丘の「鮨処 池上」と判断。意図した店舗か確認を。"
    },
    {
      id: "fukushima-sawada", name: "福島 澤田", officialName: "澤田",
      genre: "jp", genreDetail: "日本料理・懐石", area: "other",
      address: "大阪府大阪市福島区福島4-2-50",
      lat: 34.693058, lng: 135.482529, geo: "番地",
      hours: "", holiday: "",
      tel: "090-4576-7699",
      budget: "¥20,000〜¥29,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: "完全予約制。"
    },
    {
      id: "bottega-dai", name: "ボッテガ ダイ", officialName: "Bottega DAI",
      genre: "it", genreDetail: "イタリア料理", area: "other",
      address: "兵庫県川西市中央町7-14",
      lat: 34.827843, lng: 135.414459, geo: "番地",
      hours: "夜 17:30〜22:30（L.O.21:00）／ 土日祝 昼 12:00〜",
      holiday: "月曜日",
      tel: "072-756-2588",
      budget: "", website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "営業時間はぐるなび掲載値。来店前の確認を推奨。"
    },
    {
      id: "barbera", name: "バルベラ", officialName: "Barbera",
      genre: "it", genreDetail: "イタリア料理（関大前）", area: "other",
      address: "大阪府吹田市千里山東1-10-1",
      lat: 34.773518, lng: 135.508804, geo: "番地",
      hours: "昼 水・木・金 11:30〜13:30 ／ 夜 火〜金 18:00〜22:00・土・祝 17:00〜22:00（L.O.20:00）",
      holiday: "日曜日・月曜日",
      tel: "06-6337-0235",
      budget: "¥6,000〜¥7,999",
      website: "https://www.bar-bera.com/", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02", memo: ""
    },
    {
      id: "ore-beate", name: "オーレベアーテ", officialName: "Ore beate",
      genre: "it", genreDetail: "イタリア料理", area: "other",
      address: "大阪府豊中市蛍池東町1-6-21 メゾンドグリ1F",
      lat: 34.795189, lng: 135.449768, geo: "街区",
      hours: "昼 水・金・土 11:30〜15:00（L.O.13:00）／ 夜 月〜土 18:00〜22:00（L.O.21:00）",
      holiday: "日曜日・不定休",
      tel: "06-4400-1565",
      budget: "夜 ¥8,000〜¥9,999 ／ 昼 ¥3,000〜¥3,999",
      website: "", sns: [{ label: "Instagram", url: "https://www.instagram.com/orebeate_osaka/" }], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "2024年に大阪市北区中津から蛍池へ移転。位置は街区（6番）レベル。"
    },
    {
      id: "la-liberta", name: "ラ・リベルタ", officialName: "CUCINA ITALIANA La liberta",
      genre: "it", genreDetail: "イタリア料理（完全予約制）", area: "other",
      address: "大阪府箕面市船場西3-6-43 バリューコート壱番館105",
      lat: 34.818703, lng: 135.489807, geo: "番地",
      hours: "", holiday: "月曜日・不定休",
      tel: "070-2310-1400",
      budget: "夜 ¥8,000〜¥9,999 ／ 昼 ¥3,000〜¥3,999",
      website: "", sns: [], reserve: "",
      recommend: "", photos: [], checked: "2026-12-02",
      memo: "【要確認】箕面・船場西の La liberta と判断。食べログ別ページに旧番号072-727-1400の記載あり。"
    }
  ]
};
