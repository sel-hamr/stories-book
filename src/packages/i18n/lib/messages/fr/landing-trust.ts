import type { Messages } from "../en/index";

export const landingTrustFr: Pick<Messages, "tones" | "proof" | "pricing"> = {
  tones: {
    title: "Choisissez le Ton de l'Histoire",
    paletteTone: "Ton : drôle",
    cases: [
      {
        word: "Coucher.",
        title: "Des pages calmes pour les dernières minutes de la journée",
        body: ["Des phrases courtes, des images douces", "et une fin qui apaise."],
      },
      {
        word: "Aventure.",
        title: "Des quêtes où ils ouvrent la voie",
        body: ["Forêts, océans et planètes lointaines,", "votre enfant résout chaque énigme."],
      },
      {
        word: "Drôle.",
        title: "Des fous rires à chaque page",
        body: ["Quiproquos et animaux qui parlent", "pour que la lecture soit le meilleur moment."],
      },
    ],
  },
  proof: {
    titleStart: "Sa photo reste",
    titleMuted: "la sienne.",
    previous: "Promesse précédente",
    next: "Promesse suivante",
    photosKept: "Photo d'enfant conservée une fois son Avatar dessiné",
    consents: "Consentements, chacun enregistré",
    purgeDays: "Jours pour purger les sauvegardes après la suppression de votre Compte",
    promises: [
      {
        promise:
          "La photo de votre enfant sert une seule fois, à dessiner l'Avatar, et elle est supprimée dès que l'Avatar est prêt.",
        name: "Photo supprimée",
        detail: "Seul l'Avatar illustré est conservé",
      },
      {
        promise:
          "Rien n'est envoyé à un fournisseur d'illustration sans votre consentement exprès, demandé à chaque envoi de photo.",
        name: "Consentement d'abord",
        detail: "Chaque consentement est enregistré avec sa date",
      },
      {
        promise:
          "Vos Histoires restent privées. Une Histoire ne devient publique que si vous la publiez, et les vrais prénoms peuvent être remplacés par un Pseudonyme.",
        name: "Privé par défaut",
        detail: "Tout lecteur peut signaler une Histoire publique",
      },
      {
        promise:
          "Stories Book respecte la loi marocaine 09-08 sur les données personnelles, avec un traitement déclaré à la CNDP.",
        name: "CNDP et loi 09-08",
        detail: "Supprimez votre Compte et ses données à tout moment",
      },
    ],
  },
  pricing: {
    titleStart: "Des formules simples,",
    titleMuted: "payées en dirhams",
    lead: "Commencez gratuitement, passez à Pro quand le coucher réclame une nouvelle Histoire chaque semaine. Prix de départ en MAD, susceptibles d'évoluer.",
    period: "Période de facturation",
    monthly: "Mensuel",
    yearly: "Annuel",
    save: ", 17 % d'économie",
    startingAt: "À partir de",
    billedYearly: ", 990 MAD facturés à l'année",
    mostLoved: "Le plus aimé",
    plans: [
      {
        name: "Gratuit",
        blurb: "Pour découvrir Stories Book avec un enfant.",
        unit: "pour commencer",
        cta: "Commencer gratuitement",
        features: [
          "2 Crédits de bienvenue, environ 2 Histoires courtes",
          "1 Profil enfant",
          "Tous les Thèmes, Styles et Tons",
          "PDF avec filigrane",
        ],
      },
      {
        name: "Pro",
        blurb: "Pour une nouvelle Histoire chaque semaine.",
        unit: "MAD par mois",
        cta: "Passer à Pro",
        features: [
          "8 Crédits par mois, environ 8 Histoires",
          "Jusqu'à 4 Profils enfant",
          "Illustrations HD et narration",
          "PDF sans filigrane, -15 % sur les Livres imprimés",
        ],
      },
      {
        name: "Livre imprimé",
        blurb: "Un vrai livre de n'importe quelle Histoire, pour l'étagère.",
        unit: "MAD + livraison",
        cta: "Voir comment marche l'impression",
        features: [
          "Imprimé et relié au Maroc",
          "Livré chez vous",
          "Carte, virement ou paiement à la livraison",
          "Plusieurs Chapitres dans un livre",
        ],
      },
    ],
  },
};
