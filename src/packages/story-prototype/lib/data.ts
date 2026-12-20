// PROTOTYPE (throwaway): mock data for the Story creation/reading mockup. No API, no AI.
export type Lang = "en" | "fr" | "ar";
export type Step = "upload" | "avatar" | "wait" | "read";

export const LANGS: Lang[] = ["en", "fr", "ar"];
export const dirOf = (l: Lang) => (l === "ar" ? "rtl" : "ltr");

export const SAMPLE_PHOTO = "https://picsum.photos/seed/kid-photo/600/600";
export const AVATAR =
  "https://api.dicebear.com/9.x/adventurer/svg?seed=Yasmine&backgroundColor=ffd5dc";
export const pageImage = (i: number, w = 900, h = 650) =>
  `https://picsum.photos/seed/story-page-${i}/${w}/${h}`;

export const TITLE: Record<Lang, string> = {
  en: "Yasmine and the Moon Lantern",
  fr: "Yasmine et la lanterne de lune",
  ar: "ياسمين وفانوس القمر",
};

export const PAGES: Record<Lang, string[]> = {
  en: [
    "One quiet night in Marrakech, Yasmine found a lantern glowing on her windowsill.",
    "Inside the lantern, a tiny moon whispered: “I am lost. Will you help me home?”",
    "Yasmine put on her yellow scarf and tiptoed past her sleeping cat, Mimi.",
    "The streets of the medina shimmered silver as the lantern lit the way.",
    "At the edge of the desert, the dunes rose like sleeping camels.",
    "A wise old owl pointed a wing toward the highest dune of all.",
    "Yasmine climbed and climbed, and lifted the lantern to the sky.",
    "The little moon floated home, and smiled down on Yasmine every night after.",
  ],
  fr: [
    "Par une nuit calme à Marrakech, Yasmine trouva une lanterne qui brillait sur sa fenêtre.",
    "Dans la lanterne, une petite lune murmura : « Je suis perdue. Tu m'aides à rentrer ? »",
    "Yasmine mit son foulard jaune et passa sur la pointe des pieds devant Mimi, sa chatte endormie.",
    "Les ruelles de la médina scintillaient d'argent sous la lumière de la lanterne.",
    "Au bord du désert, les dunes ressemblaient à des chameaux endormis.",
    "Une vieille chouette pointa son aile vers la plus haute dune.",
    "Yasmine grimpa, grimpa, et leva la lanterne vers le ciel.",
    "La petite lune rentra chez elle, et sourit à Yasmine chaque nuit depuis.",
  ],
  ar: [
    "في ليلة هادئة بمراكش، وجدت ياسمين فانوسًا يتوهج على نافذتها.",
    "داخل الفانوس، همس قمر صغير: «أنا تائه. هل تساعدينني على العودة إلى بيتي؟»",
    "لبست ياسمين وشاحها الأصفر، ومشت على أطراف أصابعها قرب قطتها النائمة ميمي.",
    "تلألأت أزقة المدينة القديمة بلون فضي، والفانوس ينير الطريق.",
    "عند حافة الصحراء، ارتفعت الكثبان كأنها جمال نائمة.",
    "أشارت بومة حكيمة بجناحها نحو أعلى كثيب.",
    "تسلقت ياسمين وتسلقت، ثم رفعت الفانوس نحو السماء.",
    "طار القمر الصغير إلى بيته، وصار يبتسم لياسمين كل ليلة.",
  ],
};

type Key =
  | "upload"
  | "uploadHint"
  | "useSample"
  | "choose"
  | "consent"
  | "next"
  | "avatar"
  | "avatarHint"
  | "photoDeleted"
  | "generate"
  | "credits"
  | "wait"
  | "waitHint"
  | "leave"
  | "read"
  | "page"
  | "of"
  | "restart"
  | "ready";

export const T: Record<Lang, Record<Key, string>> = {
  en: {
    upload: "Add a photo of Yasmine",
    uploadHint: "Used only to draw her Avatar for this Story, then deleted.",
    useSample: "Use a sample photo",
    choose: "Choose a photo",
    consent: "I am Yasmine's guardian and agree to send this photo for processing.",
    next: "Continue",
    avatar: "Meet Yasmine's Avatar",
    avatarHint: "She'll look like this on every page.",
    photoDeleted: "Photo deleted",
    generate: "Create the Story",
    credits: "Uses 1 Credit",
    wait: "Writing and illustrating…",
    waitHint: "You can leave this page. We'll notify you when it's ready.",
    leave: "Notify me later",
    read: "Read the Story",
    page: "Page",
    of: "of",
    restart: "Start over",
    ready: "Your Story is ready!",
  },
  fr: {
    upload: "Ajoutez une photo de Yasmine",
    uploadHint: "Utilisée seulement pour dessiner son Avatar pour cette histoire, puis supprimée.",
    useSample: "Utiliser une photo d'exemple",
    choose: "Choisir une photo",
    consent: "Je suis le tuteur de Yasmine et j'accepte l'envoi de cette photo.",
    next: "Continuer",
    avatar: "Voici l'Avatar de Yasmine",
    avatarHint: "Elle aura ce visage sur chaque page.",
    photoDeleted: "Photo supprimée",
    generate: "Créer l'histoire",
    credits: "Coûte 1 crédit",
    wait: "Écriture et illustration…",
    waitHint: "Vous pouvez quitter cette page. Nous vous préviendrons.",
    leave: "Me prévenir plus tard",
    read: "Lire l'histoire",
    page: "Page",
    of: "sur",
    restart: "Recommencer",
    ready: "Votre histoire est prête !",
  },
  ar: {
    upload: "أضف صورة لياسمين",
    uploadHint: "تُستعمل فقط لرسم صورتها الرمزية لهذه القصة، ثم تُحذف.",
    useSample: "استعمل صورة تجريبية",
    choose: "اختر صورة",
    consent: "أنا ولي أمر ياسمين وأوافق على إرسال هذه الصورة للمعالجة.",
    next: "متابعة",
    avatar: "تعرّف على صورة ياسمين الرمزية",
    avatarHint: "ستظهر هكذا في كل صفحة.",
    photoDeleted: "تم حذف الصورة",
    generate: "أنشئ القصة",
    credits: "تستهلك رصيدًا واحدًا",
    wait: "نكتب ونرسم…",
    waitHint: "يمكنك مغادرة الصفحة. سنخبرك عندما تجهز.",
    leave: "أخبرني لاحقًا",
    read: "اقرأ القصة",
    page: "صفحة",
    of: "من",
    restart: "ابدأ من جديد",
    ready: "قصتك جاهزة!",
  },
};
