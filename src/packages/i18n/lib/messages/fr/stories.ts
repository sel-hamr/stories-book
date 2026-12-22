import type { Messages } from "../en/index";

export const storiesFr: Pick<Messages, "storyEmails" | "stories"> = {
  storyEmails: {
    ready: {
      subject: "Votre Histoire « {title} » est prête",
      body: "{title} est prête à lire, avec {names} en héros.",
      action: "Lire l'Histoire",
    },
    failed: {
      subject: "Nous n'avons pas pu terminer votre Histoire",
      body: "Un problème est survenu pendant la création de votre Histoire. Vos {credits} Crédits sont de retour sur votre solde : vous pouvez réessayer.",
      action: "Voir mes Histoires",
    },
  },
  stories: {
    metaTitle: "Histoires",
    title: "Histoires",
    lead: "Toutes vos Histoires, les plus récentes d'abord.",
    newStory: "Nouvelle Histoire",
    empty: "Pas encore d'Histoire. Écrivez une idée et vos enfants deviennent les héros.",
    untitled: "Une Histoire en préparation",
    pages: "{count} pages",
    status: {
      queued: "En attente",
      generating: "En cours d'écriture et d'illustration",
      ready: "Prête",
      failed: "Échec, Crédits remboursés",
    },
    notifications: {
      "story-ready": "« {title} » est prête à lire.",
      "story-failed": "Une Histoire a échoué et ses Crédits ont été remboursés.",
      dismiss: "Marquer comme lu",
    },
    reader: {
      back: "Toutes les Histoires",
      progress: "{done} pages prêtes sur {total}. Cette page se met à jour toute seule.",
      failed: "Cette Histoire n'a pas pu être créée. Ses {credits} Crédits ont été remboursés.",
      page: "Page {number}",
      illustrating: "Illustration en cours…",
    },
    create: {
      metaTitle: "Nouvelle Histoire",
      titleLead: "Une nouvelle",
      titleAccent: "Histoire",
      title: "Une nouvelle Histoire",
      lead: "Décrivez ce qui se passe. Nous écrivons l'Histoire et illustrons chaque page.",
      prompt: "De quoi parle l'Histoire ?",
      promptPlaceholder: "Yasmine découvre une porte au fond de la bibliothèque…",
      promptHint: "Quelques phrases : un lieu, un problème, un ami… (1000 caractères au plus).",
      starring: "Avec",
      noChildren: "Ajoutez d'abord un Profil Enfant, depuis votre page Compte.",
      photo: "Photo de {name}",
      photoCta: "Ajouter une photo de {name}",
      photoLimits: "Visage bien visible · JPEG, PNG ou WebP · 5 Mo max · supprimée après le dessin",
      photoHint:
        "Une photo nette du visage, en JPEG, PNG ou WebP. Elle est supprimée dès que l'Avatar est dessiné.",
      length: "Longueur",
      lengths: { short: "Courte", medium: "Moyenne", long: "Longue" },
      lengthPages: { short: "8 pages", medium: "12 pages", long: "16 pages" },
      readingLevel: "Niveau de lecture",
      readingLevelAuto: "Adapté au plus jeune enfant",
      readingLevels: { "3-5": "3 à 5 ans", "6-8": "6 à 8 ans", "9-12": "9 à 12 ans" },
      style: "Style d'illustration",
      tone: "Ton",
      language: "Langue de l'Histoire",
      consent:
        "J'accepte d'envoyer ces photos à {provider} ({country}) pour dessiner les Avatars de mes enfants. Chaque photo est supprimée juste après.",
      cost: "{cost} Crédits · {balance} disponibles",
      cancel: "Annuler",
      close: "Fermer",
      submit: "Créer l'Histoire",
      notEnough:
        "Pas assez de Crédits pour cette Histoire. Achetez un Pack de Crédits ou passez à Pro.",
      errors: {
        prompt: "Décrivez l'Histoire en 1000 caractères au plus.",
        children: "Choisissez au moins un enfant qui peut être le héros d'une Histoire.",
        photos: "Ajoutez une photo (JPEG, PNG ou WebP, 5 Mo au plus) pour chaque enfant héros.",
        consent: "Acceptez l'envoi des photos pour dessiner les Avatars.",
        length: "Cette longueur n'est pas incluse dans votre Plan.",
        options: "Choisissez un style, un ton et une langue.",
        "too-many-in-progress": "Deux Histoires sont déjà en cours. Attendez que l'une se termine.",
        "insufficient-credits":
          "Pas assez de Crédits pour cette Histoire. Achetez un Pack de Crédits ou passez à Pro.",
      },
    },
  },
};
