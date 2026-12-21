import type { Messages } from "../en/index";

export const devPanelAr: Pick<Messages, "devPanel"> = {
  devPanel: {
    title: "DevUI",
    current: "الحساب الحالي",
    signedOut: "غير مسجّل الدخول",
    switch: "تبديل الحساب",
    switching: "جارٍ التبديل…",
    reportIssue: "الإبلاغ عن مشكلة",
    report: {
      title: "الإبلاغ عن مشكلة",
      lead: "تُنشأ كمشكلة في GitHub مع سياق هذه الصفحة.",
      close: "إغلاق",
      kind: "النوع",
      kinds: { bug: "خلل", idea: "فكرة" },
      titleField: "العنوان",
      happened: "ماذا حدث؟",
      idea: "ما الفكرة؟",
      steps: "خطوات إعادة الإنتاج",
      stepsHint: "1. افتح…\n2. انقر…",
      expected: "ما الذي كان يجب أن يحدث؟",
      why: "لماذا يهم ذلك؟",
      contextHint: "يُضاف رابط الصفحة والحساب واللغة ووضع الألوان وحجم الشاشة تلقائيًا.",
      submit: "إنشاء المشكلة",
      sending: "جارٍ الإنشاء…",
      filed: "تم إنشاء المشكلة.",
      missing: "أضف عنوانًا وتفاصيل.",
      failed: "رفض GitHub المشكلة:",
    },
  },
};
