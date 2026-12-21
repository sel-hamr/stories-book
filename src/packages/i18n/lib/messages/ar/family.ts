import type { Messages } from "../en/index";

export const familyAr: Pick<Messages, "family"> = {
  family: {
    credits: {
      title: "أرصدتك",
      plan: "أرصدة الخطة",
      planHint: "من خطة {plan}. تُستهلك أولًا.",
      pack: "أرصدة الحزم",
      packHint: "من حزم الأرصدة والهدايا. لا تنتهي أبدًا.",
      total: "{total} رصيد، أي حوالي {stories} قصص قصيرة.",
    },
    children: {
      title: "ملفات الأطفال",
      cap: "{count} من {cap} في خطة {plan}.",
      empty: "لا يوجد ملف طفل بعد. أضف طفلك لتبدأ قصة.",
      add: "أضف ملف طفل",
      firstName: "الاسم الأول",
      birthDate: "تاريخ الميلاد",
      preferences: "التفضيلات",
      preferencesHint: "ما يحبه: الحيوانات، الأماكن، الألعاب المفضلة…",
      pickDate: "اختر تاريخًا",
      save: "حفظ",
      edit: "تعديل",
      cancel: "إلغاء",
      delete: "حذف",
      confirmDelete: "حذف ملف {name}؟ لا يمكن التراجع عن ذلك.",
      readOnly: "للقراءة فقط",
      readOnlyHint:
        "فوق حد خطتك: محفوظ ويمكن عرضه، لكن لا يمكنه أن يكون بطل قصة جديدة. انتقل إلى Pro لاستخدامه مجددًا.",
      capReached: "بلغت حد خطة {plan}. انتقل إلى Pro لإضافة المزيد من ملفات الأطفال.",
      errors: {
        "cap-reached": "بلغت حد ملفات الأطفال في خطتك. انتقل إلى Pro لإضافة المزيد.",
        firstName: "أدخل الاسم الأول (60 حرفًا كحد أقصى).",
        birthDate: "أدخل تاريخ ميلاد صحيحًا، ليس في المستقبل.",
        preferences: "يجب أن تكون التفضيلات أقل من 500 حرف.",
        "read-only": "ملف الطفل هذا للقراءة فقط في خطتك الحالية.",
        "not-found": "ملف الطفل هذا لم يعد موجودًا.",
      },
    },
  },
};
