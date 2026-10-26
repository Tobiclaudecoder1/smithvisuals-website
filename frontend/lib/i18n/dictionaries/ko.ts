import type { Dictionary } from "../dictionary";
// 한국어 UI 사전. ./de.ts와 구조가 정확히 일치해야 합니다 — ../dictionary.ts의 `Dictionary` 타입이 컴파일 시점에 이를 강제합니다.

export const ko: Dictionary = {
  languageSwitcher: {
    label: "언어",
    de: "Deutsch",
    en: "English",
  },

  i18nNotice:
    "이 페이지는 기계 번역되었으며 아직 검토 중입니다. 독일어 버전이 정본입니다.",

  siteHeader: {
    logoSubtitle: "CMS 템플릿",
    logoAria: "홈",
    openMenu: "메뉴 열기",
    closeMenu: "메뉴 닫기",
  },

  siteFooter: {
    role: "페이지 빌더가 있는 CMS 템플릿",
    tagline: "페이지 빌더, 블로그, 일정 관리를 갖춘 CMS 템플릿입니다.",
    sectionPage: "사이트",
    sectionLegal: "연락처 및 법적 고지",
    visdpLabel: "책임자 (V.i.S.d.P.):",
  },

  siteUi: {
    blog: {
      eyebrow: "소식",
      heading: "글과 소식.",
      lead: "최신 소식과 글.",
      readMore: "더 보기",
      minShort: "분",
      readingTime: "분 읽기",
      back: "소식",
      empty: "아직 게시된 글이 없습니다.",
    },
    events: {
      backToAll: "전체 일정",
      upcoming: "예정된 일정",
      past: "지난 일정",
      eyebrowUpcoming: "곧 진행",
      eyebrowPast: "돌아보기",
      registrationOpen: "신청 가능",
    },
  },

  common: {
    loading: "불러오는 중…",
    back: "뒤로",
    readMore: "자세히 보기",
    contact: "연락처",
    home: "홈",
    onThisPage: "이 페이지에서",
    pageNav: "페이지 탐색",
  },

  notFound: {
    errorLabel: "오류 404",
    popularPages: "인기 페이지",
    backHome: "홈으로 돌아가기",
    contactCta: "문의하기",
    helpHeading: "찾으시던 것을 찾지 못하셨나요?",
    helpDirect: "직접 문의하기",
    helpText: "무엇을 찾고 계신지 알려주세요 — 기꺼이 도와드리겠습니다.",
    navHome: "홈",
    navAbout: "소개",
    navTopics: "블로그",
    navContact: "연락처",
  },

  shop: {
    title: "상점",
    products: "제품",
    intro:
      "투명한 가격과 선택적 할인 코드를 갖춘 고품질 제품.",
    empty: "현재 이용 가능한 제품이 없습니다.",
    inStock: "재고 있음",
    onOrder: "주문 제작",
    soldOut: "품절",
    checkout: "결제",
    paymentByTransfer: "계좌 이체 결제",
  },

  forms: {
    name: "이름",
    email: "이메일",
    password: "비밀번호",
    message: "메시지",
    subject: "제목",
    submit: "제출",
    send: "보내기",
    required: "필수",
    success: "감사합니다! 메시지가 전송되었습니다.",
    error: "문제가 발생했습니다. 다시 시도해 주세요.",
  },

  auth: {
    login: "로그인",
    signUp: "회원가입",
    noAccount: "계정이 없으신가요?",
    registerNow: "지금 등록하기",
    forgotPassword: "비밀번호를 잊으셨나요?",
  },
};
