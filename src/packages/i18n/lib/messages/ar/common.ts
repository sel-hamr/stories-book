import type { Messages } from "../en/index";

export const commonAr: Pick<Messages, "common" | "nav" | "hero"> = {
  common: {
    metaTitle: "Stories Book: طفلك هو بطل الحكاية",
    metaDescription:
      "حكايات مصوّرة ومخصّصة أبطالها أطفالك، بالفرنسية أو الإنجليزية أو العربية. اقرأها على الشاشة، أو استمع إليها، أو اطلبها مطبوعة مع التوصيل في المغرب.",
    skipToContent: "انتقل إلى المحتوى الرئيسي",
    home: "الصفحة الرئيسية لـ Stories Book",
    language: "اللغة",
    toLight: "التبديل إلى المظهر الفاتح",
    toDark: "التبديل إلى المظهر الداكن",
    drag: "اسحب",
    countOf: "{index} من {count}",
  },
  nav: {
    label: "القائمة الرئيسية",
    howItWorks: "كيف يعمل",
    styles: "الأساليب",
    pricing: "الأسعار",
    questions: "الأسئلة",
    signIn: "تسجيل الدخول",
    createStory: "أنشئ حكاية",
    openMenu: "افتح القائمة",
    closeMenu: "أغلق القائمة",
  },
  hero: {
    titleStart: "طفلك هو",
    titleAccent: "بطل الحكاية.",
    lead: "حكايات مصوّرة أبطالها أطفالك، مرسومون كما هم، بالفرنسية أو الإنجليزية أو العربية.",
    cta: "أنشئ حكاية",
    storiesLabel: "أمثلة من الحكايات",
    showStory: "اعرض {title}",
    storyAnnounce: "{title}، الحكاية {index} من {count}",
    stories: [
      { chapter: "الفصل 2", title: "آدم والفانوس", meta: "12 صفحة مصوّرة، نبرة ما قبل النوم" },
      { chapter: "الفصل 1", title: "ياسمين والنجمة الساقطة", meta: "16 صفحة مصوّرة، نبرة المغامرة" },
      { chapter: "الفصل 4", title: "سلمى والكلب المتكلّم", meta: "8 صفحات مصوّرة، نبرة مضحكة" },
      { chapter: "الفصل 3", title: "إلياس والخريطة السرية", meta: "12 صفحة مصوّرة، نبرة المغامرة" },
      { chapter: "الفصل 1", title: "نوح والقمر النعسان", meta: "8 صفحات مصوّرة، نبرة ما قبل النوم" },
    ],
    scrollCue: "انتقل إلى القسم التالي",
  },
};
