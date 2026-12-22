import { accountEn } from "./account";
import { accountEmailsEn } from "./account-emails";
import { billingEn } from "./billing";
import { commonEn } from "./common";
import { devCheckoutEn } from "./dev-checkout";
import { devPanelEn } from "./dev-panel";
import { familyEn } from "./family";
import { landingEndEn } from "./landing-end";
import { landingStoryEn } from "./landing-story";
import { landingTrustEn } from "./landing-trust";
import { libraryEn } from "./library";
import { printingEn } from "./printing";
import { renderingEn } from "./rendering";
import { storiesEn } from "./stories";
import { storyOptionsEn } from "./story-options";
import { transferEn } from "./transfer";

/** The English dictionary is the reference shape every other locale must match. */
export const en = {
  ...commonEn,
  ...landingStoryEn,
  ...landingTrustEn,
  ...landingEndEn,
  ...accountEn,
  ...accountEmailsEn,
  ...devCheckoutEn,
  ...devPanelEn,
  ...familyEn,
  ...storiesEn,
  ...storyOptionsEn,
  ...billingEn,
  ...transferEn,
  ...libraryEn,
  ...renderingEn,
  ...printingEn,
};

type Widen<T> = T extends string
  ? string
  : T extends readonly (infer Item)[]
    ? Widen<Item>[]
    : { [Key in keyof T]: Widen<T[Key]> };

export type Messages = Widen<typeof en>;
