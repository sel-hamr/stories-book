import type { Messages } from "../en/index";

export const accountEmailsFr: Pick<Messages, "accountEmails"> = {
  accountEmails: {
    greeting: "Bonjour {name},",
    ignore: "Si vous n'avez rien demandé, vous pouvez ignorer cet e-mail.",
    oneHour: "Ce lien est valable une heure.",
    verify: {
      subject: "Confirmez votre e-mail pour Stories Book",
      body: "Confirmez cette adresse e-mail pour finir de créer votre Compte Stories Book.",
      action: "Confirmer mon e-mail",
    },
    reset: {
      subject: "Réinitialisez votre mot de passe Stories Book",
      body: "Quelqu'un a demandé à réinitialiser le mot de passe de votre Compte Stories Book.",
      action: "Choisir un nouveau mot de passe",
    },
    changeEmail: {
      subject: "Approuvez le nouvel e-mail de votre Compte Stories Book",
      body: "Vous avez demandé à remplacer l'e-mail de votre Compte par {newEmail}. Approuvez ici, puis confirmez depuis la nouvelle adresse.",
      action: "Approuver le changement",
    },
  },
};
