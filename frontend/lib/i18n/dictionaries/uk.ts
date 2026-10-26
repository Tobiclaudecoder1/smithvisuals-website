// ---------------------------------------------------------------------------
// Ukrainian UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const uk: Dictionary = {
  languageSwitcher: {
    label: "Мова",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "Цю сторінку перекладено машинно, і вона ще перебуває на перевірці. Німецька версія є авторитетною.",

  siteHeader: {
    logoSubtitle: "CMS-шаблон",
    logoAria: "Головна",
    openMenu: "Відкрити меню",
    closeMenu: "Закрити меню",
  },

  siteFooter: {
    role: "CMS-шаблон із конструктором сторінок",
    tagline: "CMS-шаблон із конструктором сторінок, блогом та керуванням подіями.",
    sectionPage: "Сайт",
    sectionLegal: "Правова інформація та контакти",
    visdpLabel: "Відповідальний (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "Новини",
      heading: "Статті та новини.",
      lead: "Новини та статті.",
      readMore: "Читати далі",
      minShort: "хв",
      readingTime: "хв читання",
      back: "Новини",
      empty: "Поки що не опубліковано жодної статті.",
    },
    events: {
      backToAll: "Усі дати",
      upcoming: "Найближчі дати",
      past: "Минулі дати",
      eyebrowUpcoming: "Незабаром",
      eyebrowPast: "Ретроспектива",
      registrationOpen: "Реєстрація відкрита",
    },
  },

  common: {
    loading: "Завантаження…",
    back: "Назад",
    readMore: "Дізнатися більше",
    contact: "Контакт",
    home: "Головна",
    onThisPage: "На цій сторінці",
    pageNav: "Навігація сторінкою",
  },

  notFound: {
    errorLabel: "ПОМИЛКА 404",
    popularPages: "Популярні сторінки",
    backHome: "Повернутися на головну",
    contactCta: "Зв’язатися",
    helpHeading: "Не знайшли те, що шукали?",
    helpDirect: "Напишіть нам напряму",
    helpText: "Розкажіть, що ви шукаєте — ми залюбки допоможемо.",
    navHome: "Головна",
    navAbout: "Про мене",
    navTopics: "Блог",
    navContact: "Контакт",
  },

  shop: {
    title: "Магазин",
    products: "Товари",
    intro:
      "Високоякісні товари з прозорими цінами та опціональними промокодами.",
    empty: "Наразі товарів немає в наявності.",
    inStock: "в наявності",
    onOrder: "Виготовляється на замовлення",
    soldOut: "Розпродано",
    checkout: "Оформлення замовлення",
    paymentByTransfer: "Оплата банківським переказом",
  },

  forms: {
    name: "Ім’я",
    email: "Електронна пошта",
    password: "Пароль",
    message: "Повідомлення",
    subject: "Тема",
    submit: "Надіслати",
    send: "Надіслати",
    required: "Обов’язково",
    success: "Дякуємо! Ваше повідомлення надіслано.",
    error: "Щось пішло не так. Будь ласка, спробуйте ще раз.",
  },

  auth: {
    login: "Увійти",
    signUp: "Зареєструватися",
    noAccount: "Немає акаунта?",
    registerNow: "Зареєструйтеся зараз",
    forgotPassword: "Забули пароль?",
  },
};
