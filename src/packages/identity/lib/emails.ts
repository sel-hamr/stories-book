import { type EmailMessage, linkEmail } from "../../email/index";
import { format, getMessages, type Locale } from "../../i18n/index";

interface Recipient {
  to: string;
  name: string;
  locale: Locale;
}

export function verifyEmailMessage({ to, name, locale }: Recipient, url: string): EmailMessage {
  const text = getMessages(locale).accountEmails;
  return linkEmail({
    to,
    locale,
    ...text.verify,
    greeting: format(text.greeting, { name }),
    url,
    footer: `${text.oneHour} ${text.ignore}`,
  });
}

export function resetPasswordMessage({ to, name, locale }: Recipient, url: string): EmailMessage {
  const text = getMessages(locale).accountEmails;
  return linkEmail({
    to,
    locale,
    ...text.reset,
    greeting: format(text.greeting, { name }),
    url,
    footer: `${text.oneHour} ${text.ignore}`,
  });
}

export function approveEmailChangeMessage(
  { to, name, locale }: Recipient,
  newEmail: string,
  url: string,
): EmailMessage {
  const text = getMessages(locale).accountEmails;
  return linkEmail({
    to,
    locale,
    subject: text.changeEmail.subject,
    body: format(text.changeEmail.body, { newEmail }),
    action: text.changeEmail.action,
    greeting: format(text.greeting, { name }),
    url,
    footer: text.ignore,
  });
}
