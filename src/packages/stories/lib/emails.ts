import { type EmailMessage, linkEmail } from "../../email/index";
import { format, getMessages, type Locale } from "../../i18n/index";

interface Recipient {
  to: string;
  name: string;
  /** The Story's language: the Parent chose it, so the email speaks it too. */
  locale: Locale;
  url: string;
}

export function storyReadyMessage(
  recipient: Recipient & { title: string; names: string[] },
): EmailMessage {
  const { to, name, locale, url, title, names } = recipient;
  const text = getMessages(locale);
  const list = new Intl.ListFormat(locale, { type: "conjunction" }).format(names);
  return linkEmail({
    to,
    locale,
    subject: format(text.storyEmails.ready.subject, { title }),
    greeting: format(text.accountEmails.greeting, { name }),
    body: format(text.storyEmails.ready.body, { title, names: list }),
    action: text.storyEmails.ready.action,
    url,
  });
}

export function storyFailedMessage(recipient: Recipient & { credits: number }): EmailMessage {
  const { to, name, locale, url, credits } = recipient;
  const text = getMessages(locale);
  return linkEmail({
    to,
    locale,
    subject: text.storyEmails.failed.subject,
    greeting: format(text.accountEmails.greeting, { name }),
    body: format(text.storyEmails.failed.body, { credits }),
    action: text.storyEmails.failed.action,
    url,
  });
}
