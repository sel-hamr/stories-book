import type { Messages } from "../en/index";

export const billingFr: Pick<Messages, "paymentEmails" | "priceEmails" | "billing"> = {
  paymentEmails: {
    action: "Aller à mon compte",
    renewalFailed: {
      subject: "Nous n'avons pas pu renouveler votre offre {plan}",
      retry:
        "Votre carte a été refusée au renouvellement de votre offre {plan}. Nous réessaierons dans quelques jours. Votre offre reste active jusqu'au {date} ; mettez votre carte à jour d'ici là pour la garder.",
      last: "Votre carte a de nouveau été refusée au renouvellement de votre offre {plan}. Le {date}, votre compte repasse en Free si le renouvellement n'est toujours pas payé.",
    },
    downgraded: {
      subject: "Votre compte est repassé en Free",
      cancelled:
        "Votre abonnement a pris fin comme demandé. Vos histoires restent lisibles et vos crédits de pack sont conservés. Les crédits Pro restants sont perdus.",
      unpaid:
        "Nous n'avons pas pu renouveler votre abonnement : votre compte est repassé en Free. Vos histoires restent lisibles et vos crédits de pack sont conservés. Les crédits Pro restants sont perdus.",
    },
  },
  priceEmails: {
    subject: "Le prix de votre offre {plan} change le {date}",
    body: "Le {date}, votre offre {plan} passe à une nouvelle version à {amount} par mois (contre {previous} aujourd'hui). Rien ne change d'ici là, et vous pouvez changer ou résilier votre offre depuis votre compte.",
    bodyYearly:
      "Le {date}, votre offre {plan} passe à une nouvelle version à {amount} par an (contre {previous} aujourd'hui). Rien ne change d'ici là, et vous pouvez changer ou résilier votre offre depuis votre compte.",
    action: "Aller à mon compte",
  },
  billing: {
    title: "Offre et paiements",
    current: "Vous êtes sur l'offre {plan}.",
    renews: "Renouvellement le {date} ({amount}).",
    endsOn: "Prend fin le {date}. Pas de renouvellement ni de remboursement.",
    grace:
      "Le dernier renouvellement a échoué. Nous réessaierons ; votre offre prend fin le {date} s'il reste impayé.",
    monthly: "Passer Pro, {amount} par mois",
    yearly: "Passer Pro, {amount} par an",
    proPitch: "{credits} crédits chaque mois, jusqu'à {children} profils enfant, illustrations HD.",
    cancel: "Annuler à la fin de la période",
    confirmCancel: "Annuler votre abonnement ? Vous gardez Pro jusqu'à la fin de la période payée.",
    resume: "Garder mon abonnement",
    packTitle: "Pack de crédits",
    pack: "Acheter {credits} crédits pour {amount}",
    packHint: "Les crédits de pack n'expirent jamais et sont utilisés après ceux de l'offre.",
    returned:
      "Merci ! Votre paiement est en cours de confirmation ; il apparaît ici dans un instant.",
  },
};
