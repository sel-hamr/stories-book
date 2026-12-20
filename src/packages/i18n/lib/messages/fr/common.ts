import type { Messages } from "../en/index";

export const commonFr: Pick<Messages, "common" | "nav" | "hero"> = {
  common: {
    metaTitle: "Stories Book : votre enfant est le héros de l'histoire",
    metaDescription:
      "Des histoires illustrées et personnalisées dont vos enfants sont les héros, en français, en anglais ou en arabe. À lire à l'écran, à écouter, ou à recevoir imprimées partout au Maroc.",
    skipToContent: "Aller au contenu principal",
    home: "Accueil Stories Book",
    language: "Langue",
    toLight: "Passer au thème clair",
    toDark: "Passer au thème sombre",
    drag: "Glisser",
    countOf: "{index} sur {count}",
  },
  nav: {
    label: "Principale",
    howItWorks: "Comment ça marche",
    styles: "Styles",
    pricing: "Tarifs",
    questions: "Questions",
    createStory: "Créer une histoire",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
  },
  hero: {
    titleStart: "Votre enfant est",
    titleAccent: "le héros de l'histoire.",
    lead: "Des histoires illustrées dont vos enfants sont les héros, dessinés tels qu'ils sont, en français, en anglais ou en arabe.",
    cta: "Créer une histoire",
    cardChapter: "Chapitre 2",
    cardTitle: "Adam et la lanterne",
    cardMeta: "12 pages illustrées, ton du coucher",
    scrollCue: "Aller à la section suivante",
  },
};
