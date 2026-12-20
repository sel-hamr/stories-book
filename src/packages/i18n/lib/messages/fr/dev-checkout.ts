import type { Messages } from "../en/index";

export const devCheckoutFr: Pick<Messages, "devCheckout"> = {
  devCheckout: {
    metaTitle: "Paiement simulé",
    title: "Paiement",
    accent: "simulé.",
    lead: "Développement uniquement (PAYMENTS_MODE=mock). Chaque bouton envoie au vrai webhook le message qu’enverrait un vrai prestataire.",
    startLead:
      "Lancez un paiement de test pour votre Compte : 99 MAD, Pro mensuel. La page de paiement simulé s’ouvre.",
    start: "Lancer un paiement de test",
    item: "Article",
    amount: "Montant",
    status: "Statut",
    statuses: { pending: "En attente", paid: "Payé", failed: "Échoué" },
    actions: {
      "pay-success": "Paiement réussi",
      "pay-fail": "Paiement échoué",
      "trigger-renewal": "Déclencher le renouvellement",
      "renewal-fail": "Renouvellement échoué",
    },
    sent: "Webhook envoyé : le gestionnaire a répondu {status}.",
    events: "Webhooks reçus",
    noEvents: "Aucun pour l’instant.",
    back: "Retour au point de départ du paiement",
  },
};
