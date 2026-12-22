import type { Messages } from "../en/index";

export const renderingAr: Pick<Messages, "rendering"> = {
  rendering: {
    pdf: {
      download: "تنزيل ملف PDF",
      watermarked:
        "تحمل ملفات PDF في الخطة المجانية علامة Stories Book صغيرة. اشترك في Pro لملف بلا علامة.",
      watermark: "صُنعت بواسطة Stories Book",
      starring: "بطولة {names}",
      chapter: "الفصل {number}",
      page: "{number}",
      end: "النهاية",
    },
    narration: {
      title: "السرد الصوتي",
      add: "إضافة السرد الصوتي · {cost} رصيد",
      addHint: "صوت دافئ يقرأ كل صفحة بلغة القصة.",
      proOnly: "السرد الصوتي متاح في Pro.",
      goPro: "اكتشف Pro",
      notEnough: "الرصيد غير كافٍ للسرد الصوتي (المطلوب {cost}).",
      confirm: "إضافة السرد الصوتي مقابل {cost} رصيد؟",
      status: {
        queued: "سيبدأ السرد الصوتي قريبًا.",
        generating: "جارٍ تسجيل السرد… {done} من {total} صفحات.",
        ready: "استمع إلى القصة كاملة أو صفحة بصفحة.",
        failed: "تعذّر تسجيل السرد الصوتي. أُعيدت {credits} رصيد إلى حسابك.",
      },
      retry: "أعد المحاولة · {cost} رصيد",
      playAll: "استمع إلى القصة",
      pause: "إيقاف مؤقت",
      listen: "استمع إلى الصفحة {number}",
      errors: {
        "not-ready": "يجب أن تكتمل القصة قبل السرد الصوتي.",
        "not-allowed": "السرد الصوتي متاح في Pro.",
        "insufficient-credits": "الرصيد غير كافٍ للسرد الصوتي.",
        "already-narrated": "لهذه القصة سرد صوتي بالفعل.",
        "not-found": "لم تعد هذه القصة موجودة.",
      },
    },
  },
};
