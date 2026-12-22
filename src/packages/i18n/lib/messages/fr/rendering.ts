import type { Messages } from "../en/index";

export const renderingFr: Pick<Messages, "rendering"> = {
  rendering: {
    pdf: {
      download: "Télécharger le PDF",
      watermarked:
        "Les PDF du Plan Free portent une petite marque Stories Book. Passez à Pro pour un PDF sans marque.",
      watermark: "Fait avec Stories Book",
      starring: "Avec {names}",
      chapter: "Chapitre {number}",
      page: "{number}",
      end: "Fin",
    },
    narration: {
      title: "Narration",
      add: "Ajouter la narration · {cost} Crédits",
      addHint: "Une voix chaleureuse lit chaque page à voix haute, dans la langue de l'Histoire.",
      proOnly: "La narration est incluse dans Pro.",
      goPro: "Voir Pro",
      notEnough: "Pas assez de Crédits pour la narration ({cost} nécessaires).",
      confirm: "Ajouter la narration pour {cost} Crédits ?",
      status: {
        queued: "La narration va commencer.",
        generating: "Enregistrement de la narration… {done} pages sur {total}.",
        ready: "Écoutez toute l'Histoire, ou page par page.",
        failed:
          "La narration n'a pas pu être enregistrée. Ses {credits} Crédits ont été remboursés.",
      },
      retry: "Réessayer · {cost} Crédits",
      playAll: "Écouter l'Histoire",
      pause: "Pause",
      listen: "Écouter la page {number}",
      errors: {
        "not-ready": "L'Histoire doit être terminée avant la narration.",
        "not-allowed": "La narration est incluse dans Pro.",
        "insufficient-credits": "Pas assez de Crédits pour la narration.",
        "already-narrated": "Cette Histoire a déjà sa narration.",
        "not-found": "Cette Histoire n'existe plus.",
      },
    },
  },
};
