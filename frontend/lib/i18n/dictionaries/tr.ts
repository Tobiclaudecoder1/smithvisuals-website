// ---------------------------------------------------------------------------
// Turkish UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const tr: Dictionary = {
  languageSwitcher: {
    label: "Dil",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "Bu sayfa makineyle çevrildi ve hâlâ inceleme aşamasındadır. Almanca sürüm bağlayıcıdır.",

  siteHeader: {
    logoSubtitle: "CMS Şablonu",
    logoAria: "Ana sayfa",
    openMenu: "Menüyü aç",
    closeMenu: "Menüyü kapat",
  },

  siteFooter: {
    role: "Sayfa oluşturuculu CMS şablonu",
    tagline: "Sayfa oluşturucu, blog ve etkinlik yönetimine sahip bir CMS şablonu.",
    sectionPage: "Site",
    sectionLegal: "Yasal & iletişim",
    visdpLabel: "Sorumlu (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "Güncel",
      heading: "Yazılar & haberler.",
      lead: "Haberler ve yazılar.",
      readMore: "Devamını oku",
      minShort: "dk",
      readingTime: "dk okuma",
      back: "Güncel",
      empty: "Henüz hiçbir yazı yayımlanmadı.",
    },
    events: {
      backToAll: "Tüm tarihler",
      upcoming: "Yaklaşan tarihler",
      past: "Geçmiş tarihler",
      eyebrowUpcoming: "Yakında",
      eyebrowPast: "Geçmişe bakış",
      registrationOpen: "Kayıt açık",
    },
  },

  common: {
    loading: "Yükleniyor…",
    back: "Geri",
    readMore: "Daha fazla bilgi",
    contact: "İletişim",
    home: "Ana sayfa",
    onThisPage: "Bu sayfada",
    pageNav: "Sayfa gezinmesi",
  },

  notFound: {
    errorLabel: "HATA 404",
    popularPages: "Popüler sayfalar",
    backHome: "Ana sayfaya dön",
    contactCta: "İletişime geçin",
    helpHeading: "Aradığınızı bulamadınız mı?",
    helpDirect: "Bize doğrudan yazın",
    helpText: "Ne aradığınızı söyleyin — yardımcı olmaktan mutluluk duyarız.",
    navHome: "Ana sayfa",
    navAbout: "Hakkında",
    navTopics: "Blog",
    navContact: "İletişim",
  },

  shop: {
    title: "Mağaza",
    products: "Ürünler",
    intro:
      "Şeffaf fiyatlandırma ve isteğe bağlı indirim kodlarıyla yüksek kaliteli ürünler.",
    empty: "Şu anda mevcut ürün bulunmamaktadır.",
    inStock: "stokta",
    onOrder: "Siparişe göre üretilir",
    soldOut: "Tükendi",
    checkout: "Ödeme",
    paymentByTransfer: "Banka havalesiyle ödeme",
  },

  forms: {
    name: "Ad",
    email: "E-posta",
    password: "Parola",
    message: "Mesaj",
    subject: "Konu",
    submit: "Gönder",
    send: "Gönder",
    required: "Zorunlu",
    success: "Teşekkürler! Mesajınız gönderildi.",
    error: "Bir şeyler ters gitti. Lütfen tekrar deneyin.",
  },

  auth: {
    login: "Giriş yap",
    signUp: "Kaydol",
    noAccount: "Hesabınız yok mu?",
    registerNow: "Şimdi kaydolun",
    forgotPassword: "Parolanızı mı unuttunuz?",
  },
};
