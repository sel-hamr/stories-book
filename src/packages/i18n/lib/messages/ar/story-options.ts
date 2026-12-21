import type { Messages } from "../en/index";

export const storyOptionsAr: Pick<Messages, "storyOptions"> = {
  storyOptions: {
    start: "كيف تبدأ القصة؟",
    modes: { theme: "موضوع جاهز", prompt: "فكرتي", "own-text": "نصّي الخاص" },
    theme: "الموضوع",
    themes: {
      space: "رحلة إلى الفضاء",
      ocean: "تحت البحر",
      forest: "الغابة المسحورة",
      dinosaurs: "الديناصورات",
      pirates: "القراصنة الطيبون",
      "magic-school": "مدرسة السحر",
    },
    ownText: "نصّك",
    ownTextHint: "نقسّمه إلى صفحات ونرسمه مع الحفاظ على كلماتك (حتى 8000 حرف).",
    secondary: "شخصيات ثانوية",
    secondaryHint: "حتى 3، بكلمات قليلة: حيوان أليف، جدّ أو جدّة، صديق. بدون صورة.",
    secondaryPlaceholder: "فستق، قطّ رمادي صغير",
    hd: "رسوم بجودة عالية HD في خطتك.",
    series: "سلسلة من {count} فصول",
    chapter: "الفصل {number}",
    continue: {
      action: "أكمل القصة",
      title: "الفصل",
      accent: "التالي",
      lead: "نفس الأبطال ونفس الشخصيات المرسومة ونفس الأسلوب والطابع واللغة. اكتب ما يحدث بعد ذلك.",
      prompt: "ماذا يحدث بعد ذلك؟",
      promptPlaceholder: "ترشد السلحفاة آدم إلى مدينة مرجانية مخفية…",
      inherited: "بطولة {names}. يبقى الأسلوب والطابع واللغة كما هي.",
      addChildren: "أضف طفلًا (اختياري)",
      submit: "إنشاء الفصل",
    },
    remove: {
      action: "حذف هذه القصة",
      confirm: "حذف هذه القصة نهائيًا؟ لا يُستردّ رصيدها. تبقى الفصول الأخرى.",
    },
    errors: {
      "secondary-characters": "3 شخصيات ثانوية على الأكثر، 200 حرف لكل منها.",
      "not-continuable": "لا يمكن إكمال إلا آخر فصل منتهٍ في السلسلة.",
      "not-found": "هذه القصة لم تعد موجودة.",
      "in-progress": "هذه القصة لا تزال قيد الإنشاء. احذفها بعد انتهائها.",
    },
  },
};
