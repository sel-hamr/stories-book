import type { Messages } from "../en/index";

export const accountEmailsAr: Pick<Messages, "accountEmails"> = {
  accountEmails: {
    greeting: "مرحبًا {name}،",
    ignore: "إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة.",
    oneHour: "هذا الرابط صالح لمدة ساعة واحدة.",
    verify: {
      subject: "أكّد بريدك الإلكتروني لـ Stories Book",
      body: "أكّد عنوان البريد الإلكتروني هذا لإكمال إعداد حسابك في Stories Book.",
      action: "تأكيد بريدي الإلكتروني",
    },
    reset: {
      subject: "أعد تعيين كلمة مرور Stories Book",
      body: "طلب أحدهم إعادة تعيين كلمة مرور حسابك في Stories Book.",
      action: "اختيار كلمة مرور جديدة",
    },
    changeEmail: {
      subject: "وافق على البريد الإلكتروني الجديد لحسابك في Stories Book",
      body: "طلبت تغيير البريد الإلكتروني لحسابك إلى {newEmail}. وافق هنا، ثم أكّد من العنوان الجديد.",
      action: "الموافقة على التغيير",
    },
  },
};
