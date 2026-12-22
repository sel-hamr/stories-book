import type { Messages } from "../en/index";

export const accountFr: Pick<Messages, "auth"> = {
  auth: {
    showcase: {
      label: "Histoires lues ce soir",
      show: "Afficher l'image {index}",
      slides: [
        {
          caption: "Adam, 6 ans, trouve une lanterne qui éclaire le chemin à travers la forêt",
        },
        {
          caption: "Yasmine, 7 ans, suit une étoile tombée jusqu'en haut de la colline",
        },
        {
          caption: "Salma et sa grand-mère lisent la dernière page avant d'éteindre",
        },
        { caption: "Ilyas, 5 ans, réclame encore un chapitre" },
      ],
    },
    email: "E-mail",
    password: "Mot de passe",
    passwordHint: "Au moins 8 caractères.",
    busy: "Un instant…",
    or: "ou",
    google: "Continuer avec Google",
    backToSignIn: "Retour à la connexion",
    signIn: {
      metaTitle: "Connexion",
      title: "Bon retour",
      accent: "parmi nous.",
      lead: "Connectez-vous pour lire vos Histoires et commencer la suivante.",
      newHere: "Nouveau sur Stories Book ?",
      createAccount: "Créer un Compte",
      submit: "Se connecter",
      forgot: "Mot de passe oublié ?",
      passwordReset: "Votre mot de passe est changé. Connectez-vous avec le nouveau.",
      signedOut: "Vous êtes déconnecté.",
    },
    devLogin: {
      title: "Comptes de test",
      lead: "Développement uniquement. Connectez-vous avec un Compte de test, sans mot de passe.",
      roles: {
        FreeParent: "Parent Free",
        ProParent: "Parent Pro",
        PublicParent: "Parent avec Histoires publiques",
        Admin: "Admin",
      },
    },
    signUp: {
      metaTitle: "Créer votre Compte",
      title: "Créez votre",
      accent: "Compte.",
      lead: "Un seul Compte pour toute la famille. Vos enfants n'en ont jamais besoin.",
      haveAccount: "Vous avez déjà un Compte ?",
      signIn: "Se connecter",
      name: "Votre nom",
      submit: "Créer mon Compte",
    },
    verify: {
      metaTitle: "Vérifiez votre boîte mail",
      title: "Vérifiez votre",
      accent: "boîte mail.",
      sentTo: "Nous avons envoyé un lien à",
      yourEmail: "votre e-mail",
      leadEnd:
        "Ouvrez-le pour vérifier votre e-mail et c'est parti. Le lien est valable une heure.",
      noEmail: "Pas d'e-mail ? Regardez dans vos spams, ou",
      signIn: "connectez-vous",
      newLink: "pour recevoir un nouveau lien.",
    },
    forgot: {
      metaTitle: "Mot de passe oublié",
      title: "Mot de passe",
      accent: "oublié ?",
      lead: "Indiquez l'e-mail de votre Compte et nous vous enverrons un lien pour en choisir un nouveau.",
      sent: "Si un Compte utilise {email}, un lien de réinitialisation est en route. Il est valable une heure.",
      submit: "Envoyer le lien",
    },
    reset: {
      metaTitle: "Choisir un nouveau mot de passe",
      title: "Choisissez un nouveau",
      accent: "mot de passe.",
      lead: "Vous vous connecterez avec lui désormais, sur tous vos appareils.",
      newPassword: "Nouveau mot de passe",
      submit: "Enregistrer le mot de passe",
      newLink: "M'envoyer un nouveau lien",
    },
    account: {
      metaTitle: "Votre Compte",
      title: "Bonjour,",
      signedInAs: "Connecté avec {email}.",
      changeEmail: "Changer d'e-mail",
      sent: "Nous avons envoyé un lien à {email}. Approuvez le changement, puis confirmez depuis {newEmail}.",
      newEmail: "Nouvel e-mail",
      submit: "Changer mon e-mail",
      signOut: "Se déconnecter",
    },
    privacy: {
      consentsTitle: "Vos consentements",
      noConsents: "Aucun consentement enregistré pour l'instant.",
      types: {
        personalisation: "Histoires personnalisées",
        "transfer-abroad": "Photo de {name} envoyée à {provider}",
        publishing: "Publication d'une Histoire",
      },
      deleteTitle: "Supprimer votre compte",
      deleteLead:
        "Supprime votre compte et tout son contenu immédiatement : profils d'enfants, Histoires, Avatars, crédits. Les paiements restent pour la comptabilité, et vos consentements comme preuve légale.",
      typeDelete: "Tapez DELETE pour confirmer",
      deleteSubmit: "Supprimer mon compte",
      confirm: "Supprimer votre compte et tout son contenu ? C'est définitif.",
      errors: {
        confirm: "Tapez DELETE pour confirmer.",
        admin:
          "Un compte Admin ne peut pas se supprimer. Demandez d'abord à un autre Admin de retirer vos droits.",
      },
    },
    twoFactor: {
      lead: "Saisissez le code à 6 chiffres de votre application d'authentification.",
      backupLead:
        "Saisissez l'un des codes de secours notés à l'activation de la 2FA. Chacun ne sert qu'une fois.",
      code: "Code",
      backupCode: "Code de secours",
      trustDevice: "Faire confiance à cet appareil pendant 30 jours",
      submit: "Vérifier",
      useBackup: "Utiliser un code de secours",
      useApp: "Utiliser l'application d'authentification",
    },
    errors: {
      INVALID_CODE: "Ce code n'est pas le bon. Vérifiez votre application et réessayez.",
      ACCOUNT_BANNED:
        "Ce compte est suspendu. Contactez-nous si vous pensez qu'il s'agit d'une erreur.",
      INVALID_EMAIL_OR_PASSWORD: "Cet e-mail et ce mot de passe ne correspondent pas.",
      EMAIL_NOT_VERIFIED:
        "Vérifiez d'abord votre e-mail. Nous venons de vous envoyer un nouveau lien.",
      PASSWORD_TOO_SHORT: "Utilisez au moins 8 caractères pour votre mot de passe.",
      PASSWORD_TOO_LONG: "Ce mot de passe est trop long.",
      INVALID_EMAIL: "Cette adresse e-mail ne semble pas correcte.",
      INVALID_TOKEN: "Ce lien n'est plus valable. Demandez-en un nouveau.",
      TOKEN_EXPIRED: "Ce lien a expiré. Demandez-en un nouveau.",
      USER_ALREADY_EXISTS: "Un Compte utilise déjà cet e-mail.",
      account_not_linked:
        "Un Compte utilise déjà cet email. Connectez-vous avec votre mot de passe et vérifiez votre email grâce au lien envoyé, puis vous pourrez aussi utiliser Google.",
      invalid_code: "La connexion avec Google n'a pas abouti. Veuillez réessayer.",
      state_mismatch: "La connexion avec Google n'a pas abouti. Veuillez réessayer.",
      fallback: "Un problème est survenu. Veuillez réessayer.",
    },
  },
};
