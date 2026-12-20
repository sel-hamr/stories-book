import type { Messages } from "../en/index";

export const landingEndFr: Pick<Messages, "faq" | "finalCta" | "footer"> = {
  faq: {
    titleStart: "Vos questions,",
    titleMuted: "nos réponses",
    lead: "Ce que les parents demandent avant de créer leur première Histoire.",
    curious: "Encore une question ?",
    curiousBody:
      "Écrivez-nous en français, en anglais ou en arabe : une vraie personne vous répondra.",
    emailTeam: "Écrire à l'équipe Stories Book",
    items: [
      {
        question: "Que devient la photo de mon enfant ?",
        answer:
          "Elle sert une seule fois à dessiner un Avatar illustré, puis elle est supprimée aussitôt. Nous gardons l'Avatar, jamais la photo, et nous demandons votre consentement avant de l'envoyer au fournisseur d'illustration.",
      },
      {
        question: "Quelle est la longueur d'une Histoire ?",
        answer:
          "Vous choisissez 8, 12 ou 16 pages illustrées. Les Histoires plus longues coûtent plus de Crédits, et vous pouvez toujours continuer avec un nouveau Chapitre.",
      },
      {
        question: "Quelles langues puis-je choisir ?",
        answer:
          "Le français, l'anglais et l'arabe. Chaque Histoire est écrite dans l'une d'elles, et les Histoires en arabe se lisent de droite à gauche.",
      },
      {
        question: "Plusieurs enfants peuvent-ils être dans la même Histoire ?",
        answer:
          "Oui. Ajoutez un Profil enfant pour chacun, puis choisissez qui joue. Animaux, grands-parents et amis peuvent rejoindre l'Histoire comme Personnages secondaires.",
      },
      {
        question: "Comment fonctionnent les Livres imprimés ?",
        answer:
          "Commandez un exemplaire imprimé de n'importe quelle Histoire terminée. Nous l'imprimons, le relions et le livrons partout au Maroc. Payez par carte, virement ou à la livraison avec un acompte.",
      },
      {
        question: "Comment payer, et puis-je résilier ?",
        answer:
          "Les formules se paient en MAD par carte, ou par virement bancaire. Vous pouvez résilier Pro à tout moment et le garder jusqu'à la fin de la période payée.",
      },
    ],
  },
  finalCta: {
    titleStart: "L'histoire de ce soir",
    titleMuted: "les met en scène.",
    lead: "Ajoutez votre enfant, choisissez un Thème et lisez ensemble votre première Histoire, gratuitement.",
    cta: "Créer une histoire gratuite",
    secondary: "Voir comment ça marche",
  },
  footer: {
    label: "Pied de page",
    newsletterTitle: "Un nouveau Thème à essayer, une fois par mois.",
    email: "Adresse e-mail",
    subscribe: "S'abonner",
    subscribed: "Abonné",
    thanks: "Merci, la prochaine lettre est en route.",
    rights: "© 2026 Stories Book. Fait au Maroc.",
    legal: "Données personnelles traitées selon la loi 09-08, déclarées à la CNDP.",
    columns: [
      {
        title: "Histoires",
        links: ["Comment ça marche", "Styles d'illustration", "Fonctionnalités", "Tons"],
      },
      { title: "Parents", links: ["Vie privée et photos", "Tarifs", "Questions"] },
      { title: "Contact", links: ["Nous écrire", "Livres imprimés", "Retour en haut"] },
    ],
  },
};
