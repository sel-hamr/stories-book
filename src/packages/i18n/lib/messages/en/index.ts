import { accountEn } from "./account";
import { accountEmailsEn } from "./account-emails";
import { commonEn } from "./common";
import { devCheckoutEn } from "./dev-checkout";
import { familyEn } from "./family";
import { landingEndEn } from "./landing-end";
import { landingStoryEn } from "./landing-story";
import { landingTrustEn } from "./landing-trust";
import { storiesEn } from "./stories";

/** The English dictionary is the reference shape every other locale must match. */
export const en = {
  ...commonEn,
  ...landingStoryEn,
  ...landingTrustEn,
  ...landingEndEn,
  ...accountEn,
  ...accountEmailsEn,
  ...devCheckoutEn,
  ...familyEn,
  ...storiesEn,
};

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer Item)[]
    ? Widen<Item>[]
    : { [Key in keyof T]: Widen<T[Key]> };

export type Messages = Widen<typeof en>;
