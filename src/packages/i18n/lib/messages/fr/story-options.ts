import type { Messages } from "../en/index";

export const storyOptionsFr: Pick<Messages, "storyOptions"> = {
  storyOptions: {
    start: "Comment commence-t-elle ?",
    modes: { theme: "Un Thème", prompt: "Mon idée", "own-text": "Mon propre texte" },
    theme: "Thème",
    themes: {
      space: "Voyage dans l'espace",
      ocean: "Sous la mer",
      forest: "Forêt enchantée",
      dinosaurs: "Dinosaures",
      pirates: "Gentils pirates",
      "magic-school": "École de magie",
    },
    ownText: "Votre texte",
    ownTextHint:
      "Nous le découpons en pages et l'illustrons, en gardant vos mots (8000 caractères au plus).",
    secondary: "Personnages secondaires",
    secondaryHint:
      "Jusqu'à 3, décrits en quelques mots : un animal, un grand-parent, un ami. Sans photo.",
    secondaryPlaceholder: "Pistache, un petit chat gris",
    hd: "Illustrations en HD avec votre Formule.",
    series: "Série de {count} Chapitres",
    chapter: "Chapitre {number}",
    continue: {
      action: "Continuer l'Histoire",
      title: "Chapitre",
      accent: "suivant",
      lead: "Mêmes héros, mêmes Avatars, même style, ton et langue. Écrivez la suite.",
      prompt: "Que se passe-t-il ensuite ?",
      promptPlaceholder: "La tortue montre à Adam le chemin d'une cité de corail cachée…",
      inherited: "Avec {names}. Le style, le ton et la langue restent les mêmes.",
      addChildren: "Ajouter un enfant (facultatif)",
      submit: "Créer le Chapitre",
    },
    remove: {
      action: "Supprimer cette Histoire",
      confirm:
        "Supprimer définitivement cette Histoire ? Ses Crédits ne sont pas remboursés. Les autres Chapitres restent.",
    },
    errors: {
      "secondary-characters": "3 personnages secondaires au plus, de 200 caractères chacun.",
      "not-continuable": "Seul le dernier Chapitre terminé d'une Série peut être continué.",
      "not-found": "Cette Histoire n'existe plus.",
      "in-progress": "Cette Histoire est encore en préparation. Supprimez-la une fois terminée.",
    },
  },
};
