import type { Messages } from "../en/index";

export const familyFr: Pick<Messages, "family"> = {
  family: {
    credits: {
      title: "Vos Crédits",
      plan: "Crédits du Plan",
      planHint: "Inclus dans votre Plan {plan}. Utilisés en premier.",
      pack: "Crédits de Pack",
      packHint: "Packs de Crédits et cadeaux. Ils n'expirent jamais.",
      total: "{total} Crédits, environ {stories} Histoires courtes.",
    },
    children: {
      title: "Profils Enfant",
      cap: "{count} sur {cap} avec votre Plan {plan}.",
      empty:
        "Aucun Profil Enfant pour l'instant. Ajoutez votre enfant pour commencer une Histoire.",
      add: "Ajouter un Profil Enfant",
      firstName: "Prénom",
      birthDate: "Date de naissance",
      preferences: "Préférences",
      preferencesHint: "Ce qu'il ou elle aime : animaux, lieux, jouets préférés…",
      pickDate: "Choisir une date",
      save: "Enregistrer",
      edit: "Modifier",
      cancel: "Annuler",
      delete: "Supprimer",
      confirmDelete: "Supprimer le Profil Enfant de {name} ? C'est définitif.",
      readOnly: "Lecture seule",
      readOnlyHint:
        "Au-delà de la limite de votre Plan : conservé et visible, mais ne peut pas être le héros d'une nouvelle Histoire. Passez à Pro pour l'utiliser à nouveau.",
      capReached:
        "Vous avez atteint la limite de votre Plan {plan}. Passez à Pro pour ajouter des Profils Enfant.",
      errors: {
        "cap-reached":
          "La limite de Profils Enfant de votre Plan est atteinte. Passez à Pro pour en ajouter.",
        firstName: "Saisissez un prénom (60 caractères au plus).",
        birthDate: "Saisissez une vraie date de naissance, pas dans le futur.",
        preferences: "Les préférences doivent faire moins de 500 caractères.",
        "read-only": "Ce Profil Enfant est en lecture seule avec votre Plan actuel.",
        "not-found": "Ce Profil Enfant n'existe plus.",
      },
    },
  },
};
