// ---------------------------------------------------------------------------
// Russian UI dictionary. Must mirror the shape of ./de.ts exactly — the
// `Dictionary` type in ../dictionary.ts enforces this at compile time.
// ---------------------------------------------------------------------------

import type { Dictionary } from "../dictionary";

export const ru: Dictionary = {
  languageSwitcher: {
    label: "Язык",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "Эта страница переведена машинно и всё ещё проверяется. Немецкая версия является авторитетной.",

  siteHeader: {
    logoSubtitle: "CMS-шаблон",
    logoAria: "Главная",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
  },

  siteFooter: {
    role: "CMS-шаблон с конструктором страниц",
    tagline: "CMS-шаблон с конструктором страниц, блогом и управлением мероприятиями.",
    sectionPage: "Сайт",
    sectionLegal: "Правовая информация и контакты",
    visdpLabel: "Ответственный (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "Новости",
      heading: "Статьи и новости.",
      lead: "Новости и статьи.",
      readMore: "Читать далее",
      minShort: "мин",
      readingTime: "мин чтения",
      back: "Новости",
      empty: "Пока не опубликовано ни одной статьи.",
    },
    events: {
      backToAll: "Все даты",
      upcoming: "Предстоящие даты",
      past: "Прошедшие даты",
      eyebrowUpcoming: "Скоро",
      eyebrowPast: "Ретроспектива",
      registrationOpen: "Регистрация открыта",
    },
  },

  common: {
    loading: "Загрузка…",
    back: "Назад",
    readMore: "Узнать больше",
    contact: "Контакт",
    home: "Главная",
    onThisPage: "На этой странице",
    pageNav: "Навигация по странице",
  },

  notFound: {
    errorLabel: "ОШИБКА 404",
    popularPages: "Популярные страницы",
    backHome: "Вернуться на главную",
    contactCta: "Связаться",
    helpHeading: "Не нашли то, что искали?",
    helpDirect: "Напишите нам напрямую",
    helpText: "Расскажите, что вы ищете — мы с радостью поможем.",
    navHome: "Главная",
    navAbout: "Обо мне",
    navTopics: "Блог",
    navContact: "Контакт",
  },

  shop: {
    title: "Магазин",
    products: "Товары",
    intro:
      "Высококачественные товары с прозрачными ценами и опциональными скидочными кодами.",
    empty: "В настоящий момент товаров нет в наличии.",
    inStock: "в наличии",
    onOrder: "Изготавливается на заказ",
    soldOut: "Распродано",
    checkout: "Оформление заказа",
    paymentByTransfer: "Оплата банковским переводом",
  },

  forms: {
    name: "Имя",
    email: "Электронная почта",
    password: "Пароль",
    message: "Сообщение",
    subject: "Тема",
    submit: "Отправить",
    send: "Отправить",
    required: "Обязательно",
    success: "Спасибо! Ваше сообщение отправлено.",
    error: "Что-то пошло не так. Пожалуйста, попробуйте ещё раз.",
  },

  auth: {
    login: "Войти",
    signUp: "Зарегистрироваться",
    noAccount: "Нет аккаунта?",
    registerNow: "Зарегистрируйтесь сейчас",
    forgotPassword: "Забыли пароль?",
  },
};
