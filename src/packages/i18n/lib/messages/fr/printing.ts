import type { Messages } from "../en/index";

export const printingFr: Pick<Messages, "printingEmails" | "printing"> = {
  printingEmails: {
    action: "Suivre ma commande",
    subject: {
      paid: "Votre livre imprimé {order} est payé",
      "deposit-paid": "L’acompte de votre livre imprimé {order} est payé",
      printing: "Votre livre imprimé {order} est en cours d’impression",
      shipped: "Votre livre imprimé {order} est en route",
      delivered: "Votre livre imprimé {order} a été livré",
      cancelled: "Votre commande de livre imprimé {order} est annulée",
      refused: "Votre commande de livre imprimé {order} est annulée",
    },
    body: {
      paid: "Nous avons reçu votre paiement de {paid} pour « {title} ». Nous l’imprimons bientôt et vous prévenons à l’expédition.",
      "deposit-paid":
        "Nous avons reçu votre acompte de {paid} pour « {title} ». Nous l’imprimons bientôt. Vous réglez les {cash} restants en espèces au livreur.",
      printing:
        "« {title} » est en cours d’impression. Nous vous enverrons le numéro de suivi à l’expédition.",
      shipped:
        "« {title} » a été expédié avec {carrier}. Numéro de suivi : {tracking}. Il arrive en général en quelques jours.",
      delivered: "« {title} » a été livré. Bonne lecture en famille !",
      cashCollected:
        "« {title} » a été livré et les {cash} réglés en espèces ont bien été reçus. Bonne lecture en famille !",
      cancelled:
        "Votre commande de « {title} » est annulée. Motif : {reason}. Si vous avez payé en ligne, nous vous remboursons.",
      refused:
        "Votre commande de « {title} » est annulée car le colis a été refusé à la livraison. Motif : {reason}. Les livres imprimés sont personnalisés : l’acompte de {paid} n’est pas remboursé.",
    },
  },
  printing: {
    order: "Commander un livre imprimé",
    orderHint: "Un vrai livre de cette histoire, imprimé et livré chez vous.",
    metaTitle: "Livre imprimé",
    title: "Commander un livre imprimé",
    lead: "Nous imprimons votre histoire en vrai livre et la livrons partout au Maroc.",
    chapters: "Chapitres du livre",
    chapter: "Chapitre {number} : {title}",
    delivery: "Adresse de livraison",
    recipient: "Nom complet",
    phone: "Téléphone",
    address: "Adresse",
    city: "Ville",
    paymentTitle: "Paiement",
    full: "Payer en ligne maintenant ({amount})",
    cod: "Paiement à la livraison : un acompte de {amount} maintenant, {cash} en espèces à la livraison",
    codHint:
      "Les livres imprimés sont personnalisés et ne peuvent pas être retournés : si le colis est refusé, l’acompte n’est pas remboursé.",
    book: "Livre",
    discount: "Remise {plan} (-{percent} %)",
    deliveryFee: "Livraison",
    total: "Total",
    deposit: "Payé en ligne",
    cashOnDelivery: "En espèces à la livraison",
    submit: "Commander et payer",
    errors: {
      chapters: "Choisissez au moins un chapitre terminé de cette série.",
      recipient: "Indiquez le nom complet du destinataire.",
      phone: "Indiquez un numéro que le livreur peut appeler.",
      address: "Indiquez l’adresse de livraison.",
      city: "Indiquez la ville.",
      "not-payable": "Cette commande ne peut plus être payée.",
      unavailable: "Ce moyen de paiement n’est pas disponible.",
    },
    ordersTitle: "Livres imprimés",
    ordersEmpty:
      "Aucun livre imprimé pour l’instant. Commandez-en un depuis une histoire terminée.",
    orderNumber: "Commande {order}",
    statusLabel: "Statut",
    status: {
      "pending-payment": "En attente de paiement",
      paid: "Payé",
      "deposit-paid": "Acompte payé (paiement à la livraison)",
      printing: "En impression",
      shipped: "Expédié",
      delivered: "Livré",
      cancelled: "Annulé",
    },
    tracking: "{carrier}, numéro de suivi {tracking}",
    cancelled: "Motif : {reason}",
    payNow: "Payer {amount}",
    payWith: "Payer avec",
    open: "Ouvrir",
    back: "Retour à mon compte",
  },
};
