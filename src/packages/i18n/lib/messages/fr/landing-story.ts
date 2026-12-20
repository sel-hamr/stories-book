import type { Messages } from "../en/index";

export const landingStoryFr: Pick<Messages, "statement" | "showcase" | "process" | "tools"> = {
  statement: {
    title: "Ce qui rend l'histoire unique",
    lineStart: "Une histoire du soir où votre enfant tient la",
    lineLantern: "lanterne,",
    lineMuted: "traverse la forêt et rentre à la maison sous les",
    lineStars: "étoiles.",
    lead: "Stories Book écrit et illustre une nouvelle Histoire autour des enfants que vous décrivez : celui qui écoute est celui qu'on voit à chaque page.",
    cardLink: "{tag} : voir comment ça marche",
    cards: [
      {
        tag: "Son visage",
        title: "Dessiné tel qu'il est",
        body: "Une photo devient un Avatar illustré, identique à chaque page.",
      },
      {
        tag: "Sa langue",
        title: "Français, anglais ou arabe",
        body: "Chaque Histoire est écrite dans la langue que parle votre famille.",
      },
      {
        tag: "Ses proches",
        title: "Un chat, une mamie, un meilleur ami",
        body: "Ajoutez les personnages qui comptent pour lui, décrits en quelques mots.",
      },
      {
        tag: "Son rythme",
        title: "Des mots à sa portée",
        body: "Choisissez un niveau de lecture pour que les jeunes lecteurs suivent seuls.",
      },
    ],
  },
  showcase: {
    pagesCount: "8 à 16",
    pagesLabel: "Pages illustrées dans chaque Histoire",
    styleTitle: "Un style pour toute l'Histoire",
    styleBody:
      "Choisi une fois, il garde le même rendu sur chaque page et dans chaque Chapitre suivant.",
    titleStart: "Tous les styles,",
    titleAccent: "son visage.",
    previous: "Style précédent",
    next: "Style suivant",
    announce: "{style}, style {index} sur {count}",
    shots: [
      { style: "Aquarelle", mood: "Lavis doux, grain du papier" },
      { style: "Dessin animé", mood: "Formes franches, couleurs vives" },
      { style: "Papier découpé", mood: "Carton superposé et ombres" },
      { style: "Livre classique", mood: "Conte de l'âge d'or" },
      { style: "Pâte à modeler", mood: "Rond, tactile, lumineux" },
      { style: "Encre et couleur", mood: "Traits vifs, couleurs profondes" },
    ],
  },
  process: {
    titleStart: "D'une photo",
    titleAccent: "à un livre entier",
    steps: [
      {
        title: "Ajoutez votre enfant",
        body: "Un prénom, un âge et ce qu'il aime. Frères, sœurs et cousins peuvent aussi venir.",
      },
      {
        title: "Envoyez une photo",
        body: "Elle devient un Avatar illustré, puis la photo est supprimée aussitôt.",
      },
      {
        title: "Choisissez l'histoire",
        body: "Partez d'un Thème ou de votre idée, puis choisissez un Style d'illustration et un Ton.",
      },
      {
        title: "Lisez-la ensemble",
        body: "Recevez un livre illustré de 8, 12 ou 16 pages à lire, télécharger ou faire imprimer.",
      },
    ],
    premise: "Adam, 6 ans, trouve une lanterne qui éclaire le chemin du retour à travers la forêt",
    choices: [
      { label: "Thème", value: "Perdu et retrouvé" },
      { label: "Style", value: "Aquarelle" },
      { label: "Ton", value: "Coucher" },
    ],
    imageAlt: "Une double page de livre illustré qui devient nette",
    ready: "12 pages prêtes",
    avatarDrawn: "Avatar dessiné, photo supprimée",
  },
  tools: {
    titleStart: "Une Histoire qui ne cesse de",
    titleAccent: "grandir",
    leadStart: "Lisez-la, écoutez-la, tenez-la,",
    leadEnd: "et revenez pour le Chapitre suivant.",
    previous: "Fonctionnalité précédente",
    next: "Fonctionnalité suivante",
    region: "Fonctionnalités",
    items: [
      {
        title: "Trois langues",
        body: "Écrivez chaque Histoire en français, en anglais ou en arabe, de droite à gauche compris.",
      },
      {
        title: "Narration",
        body: "Une voix chaleureuse lit l'Histoire à voix haute, page après page. Inclus dans Pro.",
      },
      {
        title: "Un PDF à garder",
        body: "Téléchargez un PDF net à lire sur tout écran ou à imprimer chez vous.",
      },
      {
        title: "Livres imprimés",
        body: "Commandez un vrai exemplaire imprimé, livré chez vous partout au Maroc.",
      },
      {
        title: "Séries et Chapitres",
        body: "Poursuivez une Histoire dans un nouveau Chapitre, avec les mêmes héros et le même style.",
      },
      {
        title: "Histoires publiques et Remix",
        body: "Publiez une Histoire sous un Pseudonyme, ou remixez-en une avec vos propres enfants.",
      },
    ],
  },
};
