import type { Dictionary } from "../dictionary";
// 简体中文 UI 字典。结构必须与 ./en.ts 完全一致。

export const zh: Dictionary = {
  languageSwitcher: {
    label: "语言",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "本页面为机器翻译，仍在审核中。德语版本为准。",

  siteHeader: {
    logoSubtitle: "CMS 模板",
    logoAria: "首页",
    openMenu: "打开菜单",
    closeMenu: "关闭菜单",
  },

  siteFooter: {
    role: "带页面构建器的 CMS 模板",
    tagline: "一个带页面构建器、博客和活动管理的 CMS 模板。",
    sectionPage: "网站",
    sectionLegal: "联系方式与法律信息",
    visdpLabel: "责任人（V.i.S.d.P.）：",
  },

  siteUi: {
    blog: {
      eyebrow: "动态",
      heading: "文章与动态。",
      lead: "最新动态与文章。",
      readMore: "阅读更多",
      minShort: "分钟",
      readingTime: "分钟阅读",
      back: "动态",
      empty: "目前尚未发布任何文章。",
    },
    events: {
      backToAll: "所有日程",
      upcoming: "即将到来的日程",
      past: "过往的日程",
      eyebrowUpcoming: "即将开始",
      eyebrowPast: "回顾",
      registrationOpen: "可报名",
    },
  },

  common: {
    loading: "加载中…",
    back: "返回",
    readMore: "了解更多",
    contact: "联系",
    home: "首页",
    onThisPage: "本页内容",
    pageNav: "页面导航",
  },

  notFound: {
    errorLabel: "错误 404",
    popularPages: "热门页面",
    backHome: "返回首页",
    contactCta: "取得联系",
    helpHeading: "没有找到你要找的内容？",
    helpDirect: "直接给我们写信",
    helpText: "告诉我们你在寻找什么——我们很乐意帮忙。",
    navHome: "首页",
    navAbout: "关于",
    navTopics: "博客",
    navContact: "联系",
  },

  shop: {
    title: "商店",
    products: "产品",
    intro:
      "高品质产品，价格透明，并可选用优惠码。",
    empty: "目前暂无可用产品。",
    inStock: "有货",
    onOrder: "按订单制作",
    soldOut: "售罄",
    checkout: "结账",
    paymentByTransfer: "银行转账付款",
  },

  forms: {
    name: "姓名",
    email: "电子邮箱",
    password: "密码",
    message: "留言",
    subject: "主题",
    submit: "提交",
    send: "发送",
    required: "必填",
    success: "谢谢！你的留言已发送。",
    error: "出了点问题。请重试。",
  },

  auth: {
    login: "登录",
    signUp: "注册",
    noAccount: "还没有账户？",
    registerNow: "立即注册",
    forgotPassword: "忘记密码？",
  },
};
