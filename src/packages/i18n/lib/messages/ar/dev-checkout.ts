import type { Messages } from "../en/index";

export const devCheckoutAr: Pick<Messages, "devCheckout"> = {
  devCheckout: {
    metaTitle: "دفع تجريبي",
    title: "دفع",
    accent: "تجريبي.",
    lead: "للتطوير فقط (PAYMENTS_MODE=mock). كل زر يرسل إلى مسار الويب هوك الحقيقي الرسالة نفسها التي يرسلها مزوّد دفع حقيقي.",
    startLead: "ابدأ دفعًا تجريبيًا لحسابك: 99 درهمًا، Pro شهري. ستُفتح صفحة الدفع التجريبي.",
    start: "ابدأ دفعًا تجريبيًا",
    item: "المنتج",
    amount: "المبلغ",
    status: "الحالة",
    statuses: { pending: "قيد الانتظار", paid: "مدفوع", failed: "فشل" },
    actions: {
      "pay-success": "نجاح الدفع",
      "pay-fail": "فشل الدفع",
      "trigger-renewal": "تشغيل التجديد",
      "renewal-fail": "فشل التجديد",
    },
    sent: "أُرسل الويب هوك: أجاب المعالج بـ {status}.",
    events: "الويب هوك المستلمة",
    noEvents: "لا شيء بعد.",
    back: "العودة إلى حيث بدأ الدفع",
  },
};
