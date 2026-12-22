import type { Messages } from "../en/index";
import { accountFr } from "./account";
import { accountEmailsFr } from "./account-emails";
import { billingFr } from "./billing";
import { commonFr } from "./common";
import { devCheckoutFr } from "./dev-checkout";
import { devPanelFr } from "./dev-panel";
import { familyFr } from "./family";
import { landingEndFr } from "./landing-end";
import { landingStoryFr } from "./landing-story";
import { landingTrustFr } from "./landing-trust";
import { libraryFr } from "./library";
import { printingFr } from "./printing";
import { renderingFr } from "./rendering";
import { storiesFr } from "./stories";
import { storyOptionsFr } from "./story-options";
import { transferFr } from "./transfer";

export const fr: Messages = {
  ...commonFr,
  ...landingStoryFr,
  ...landingTrustFr,
  ...landingEndFr,
  ...accountFr,
  ...accountEmailsFr,
  ...devCheckoutFr,
  ...devPanelFr,
  ...familyFr,
  ...storiesFr,
  ...storyOptionsFr,
  ...billingFr,
  ...transferFr,
  ...libraryFr,
  ...renderingFr,
  ...printingFr,
};
