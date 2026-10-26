// ---------------------------------------------------------------------------
// Arabic UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const ar: Dictionary = {
  languageSwitcher: {
    label: "اللغة",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "تُرجمت هذه الصفحة آليًا ولا تزال قيد المراجعة. النسخة الألمانية هي المرجع المعتمد.",

  siteHeader: {
    logoSubtitle: "قالب إدارة محتوى",
    logoAria: "الصفحة الرئيسية",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
  },

  siteFooter: {
    role: "قالب إدارة محتوى مع منشئ صفحات",
    tagline: "قالب إدارة محتوى يضم منشئ صفحات ومدونة وإدارة فعاليات.",
    sectionPage: "الموقع",
    sectionLegal: "المعلومات القانونية والتواصل",
    visdpLabel: "المسؤول (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "الأخبار",
      heading: "المقالات والأخبار.",
      lead: "أخبار ومقالات.",
      readMore: "اقرأ المزيد",
      minShort: "دقيقة",
      readingTime: "دقيقة قراءة",
      back: "الأخبار",
      empty: "لم تُنشَر أي مقالات بعد.",
    },
    events: {
      backToAll: "كل المواعيد",
      upcoming: "المواعيد القادمة",
      past: "المواعيد السابقة",
      eyebrowUpcoming: "قريباً",
      eyebrowPast: "استعراض",
      registrationOpen: "التسجيل متاح",
    },
  },

  common: {
    loading: "جارٍ التحميل…",
    back: "رجوع",
    readMore: "اعرف المزيد",
    contact: "تواصل",
    home: "الصفحة الرئيسية",
    onThisPage: "في هذه الصفحة",
    pageNav: "التنقل في الصفحة",
  },

  notFound: {
    errorLabel: "خطأ 404",
    popularPages: "الصفحات الشائعة",
    backHome: "العودة إلى الصفحة الرئيسية",
    contactCta: "تواصل معنا",
    helpHeading: "ألم تجد ما كنت تبحث عنه؟",
    helpDirect: "راسلنا مباشرة",
    helpText: "أخبرنا عمّا تبحث — يسعدنا مساعدتك.",
    navHome: "الصفحة الرئيسية",
    navAbout: "من أنا",
    navTopics: "المدوّنة",
    navContact: "تواصل",
  },

  shop: {
    title: "المتجر",
    products: "المنتجات",
    intro:
      "منتجات عالية الجودة بأسعار شفافة ورموز خصم اختيارية.",
    empty: "لا توجد منتجات متاحة في الوقت الحالي.",
    inStock: "متوفر",
    onOrder: "يُصنع حسب الطلب",
    soldOut: "نفدت الكمية",
    checkout: "إتمام الشراء",
    paymentByTransfer: "الدفع عبر التحويل البنكي",
  },

  forms: {
    name: "الاسم",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    message: "الرسالة",
    subject: "الموضوع",
    submit: "إرسال",
    send: "إرسال",
    required: "مطلوب",
    success: "شكرًا لك! تم إرسال رسالتك.",
    error: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
  },

  auth: {
    login: "تسجيل الدخول",
    signUp: "إنشاء حساب",
    noAccount: "ليس لديك حساب؟",
    registerNow: "سجّل الآن",
    forgotPassword: "هل نسيت كلمة المرور؟",
  },
};
