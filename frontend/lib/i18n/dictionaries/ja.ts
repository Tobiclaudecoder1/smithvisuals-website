import type { Dictionary } from "../dictionary";
// 日本語 UI 辞書。構造は ./en.ts と完全に一致させること。

export const ja: Dictionary = {
  languageSwitcher: {
    label: "言語",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "このページは機械翻訳されたもので、現在レビュー中です。ドイツ語版が正本となります。",

  siteHeader: {
    logoSubtitle: "CMSテンプレート",
    logoAria: "ホーム",
    openMenu: "メニューを開く",
    closeMenu: "メニューを閉じる",
  },

  siteFooter: {
    role: "ページビルダー搭載のCMSテンプレート",
    tagline: "ページビルダー、ブログ、イベント管理を備えたCMSテンプレート。",
    sectionPage: "サイト",
    sectionLegal: "お問い合わせ・法的情報",
    visdpLabel: "責任者（V.i.S.d.P.）：",
  },

  siteUi: {
    blog: {
      eyebrow: "お知らせ",
      heading: "投稿とお知らせ。",
      lead: "最新のお知らせと投稿。",
      readMore: "続きを読む",
      minShort: "分",
      readingTime: "分で読めます",
      back: "お知らせ",
      empty: "まだ投稿は公開されていません。",
    },
    events: {
      backToAll: "すべての日程",
      upcoming: "今後の日程",
      past: "過去の日程",
      eyebrowUpcoming: "近日開催",
      eyebrowPast: "振り返り",
      registrationOpen: "申し込み受付中",
    },
  },

  common: {
    loading: "読み込み中…",
    back: "戻る",
    readMore: "詳しく見る",
    contact: "お問い合わせ",
    home: "ホーム",
    onThisPage: "このページの内容",
    pageNav: "ページナビゲーション",
  },

  notFound: {
    errorLabel: "エラー 404",
    popularPages: "人気のページ",
    backHome: "ホームに戻る",
    contactCta: "お問い合わせ",
    helpHeading: "お探しのものが見つかりませんでしたか？",
    helpDirect: "直接ご連絡ください",
    helpText: "お探しの内容をお知らせください——喜んでお手伝いします。",
    navHome: "ホーム",
    navAbout: "プロフィール",
    navTopics: "ブログ",
    navContact: "お問い合わせ",
  },

  shop: {
    title: "ショップ",
    products: "商品",
    intro:
      "透明な価格設定と任意の割引コードに対応した高品質な商品。",
    empty: "現在、ご利用いただける商品はありません。",
    inStock: "在庫あり",
    onOrder: "受注生産",
    soldOut: "売り切れ",
    checkout: "お会計",
    paymentByTransfer: "銀行振込でのお支払い",
  },

  forms: {
    name: "お名前",
    email: "メールアドレス",
    password: "パスワード",
    message: "メッセージ",
    subject: "件名",
    submit: "送信",
    send: "送信する",
    required: "必須",
    success: "ありがとうございます！メッセージを送信しました。",
    error: "問題が発生しました。もう一度お試しください。",
  },

  auth: {
    login: "ログイン",
    signUp: "新規登録",
    noAccount: "アカウントをお持ちでないですか？",
    registerNow: "今すぐ登録",
    forgotPassword: "パスワードをお忘れですか？",
  },
};
