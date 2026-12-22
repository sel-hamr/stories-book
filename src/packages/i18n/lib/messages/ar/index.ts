import type { Messages } from "../en/index";
import { accountAr } from "./account";
import { accountEmailsAr } from "./account-emails";
import { billingAr } from "./billing";
import { commonAr } from "./common";
import { devCheckoutAr } from "./dev-checkout";
import { devPanelAr } from "./dev-panel";
import { familyAr } from "./family";
import { landingEndAr } from "./landing-end";
import { landingStoryAr } from "./landing-story";
import { landingTrustAr } from "./landing-trust";
import { libraryAr } from "./library";
import { printingAr } from "./printing";
import { renderingAr } from "./rendering";
import { storiesAr } from "./stories";
import { storyOptionsAr } from "./story-options";
import { transferAr } from "./transfer";

export const ar: Messages = {
  ...commonAr,
  ...landingStoryAr,
  ...landingTrustAr,
  ...landingEndAr,
  ...accountAr,
  ...accountEmailsAr,
  ...devCheckoutAr,
  ...devPanelAr,
  ...familyAr,
  ...storiesAr,
  ...storyOptionsAr,
  ...billingAr,
  ...transferAr,
  ...libraryAr,
  ...renderingAr,
  ...printingAr,
};
