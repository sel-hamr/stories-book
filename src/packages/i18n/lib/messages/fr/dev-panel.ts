import type { Messages } from "../en/index";

export const devPanelFr: Pick<Messages, "devPanel"> = {
  devPanel: {
    title: "DevUI",
    current: "Compte actuel",
    signedOut: "Déconnecté",
    switch: "Changer de compte",
    switching: "Changement…",
    reportIssue: "Signaler un problème",
    report: {
      title: "Signaler un problème",
      lead: "Créé comme issue GitHub avec le contexte de cette page.",
      close: "Fermer",
      kind: "Type",
      kinds: { bug: "Bug", idea: "Idée" },
      titleField: "Titre",
      happened: "Que s'est-il passé ?",
      idea: "Quelle est l'idée ?",
      steps: "Étapes pour reproduire",
      stepsHint: "1. Ouvrir…\n2. Cliquer…",
      expected: "Qu'aurait-il dû se passer ?",
      why: "Pourquoi est-ce important ?",
      contextHint:
        "L'URL de la page, le compte, la langue, le mode de couleur et la taille d'écran sont ajoutés pour vous.",
      submit: "Créer l'issue",
      sending: "Création…",
      filed: "Issue créée.",
      missing: "Ajoutez un titre et des détails.",
      failed: "GitHub a refusé l'issue :",
    },
  },
};
