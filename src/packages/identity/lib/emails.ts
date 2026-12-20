import type { EmailMessage } from "../../email/index";
import { directionOf, format, getMessages, type Locale } from "../../i18n/index";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Email clients load no web fonts reliably: name the UI fonts first, then safe fallbacks.
const FONT_STACK: Record<"latin" | "arabic", string> = {
  latin: "'Hanken Grotesk',Arial,sans-serif",
  arabic: "'IBM Plex Sans Arabic',Tahoma,'Segoe UI',Arial,sans-serif",
};

interface LinkEmail {
  to: string;
  locale: Locale;
  subject: string;
  greeting: string;
  body: string;
  action: string;
  url: string;
  footer: string;
}

// Plain, inline-styled HTML: email clients ignore stylesheets. The text part carries the bare link.
function linkEmail(email: LinkEmail): EmailMessage {
  const { to, locale, subject, greeting, body, action, url, footer } = email;
  const dir = directionOf(locale);
  const font = locale === "ar" ? FONT_STACK.arabic : FONT_STACK.latin;
  const href = escapeHtml(url);
  const html = `<div dir="${dir}" lang="${locale}" style="font-family:${font};color:#14342a;line-height:1.6;max-width:520px;text-align:${dir === "rtl" ? "right" : "left"}">
<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(body)}</p>
<p><a href="${href}" style="display:inline-block;background:#1b4b3a;color:#f8f4ec;padding:12px 22px;border-radius:999px;text-decoration:none">${escapeHtml(action)}</a></p>
<p style="color:#5c6b62;font-size:13px">${escapeHtml(footer)}</p>
<p style="color:#5c6b62;font-size:13px" dir="ltr">Stories Book</p>
</div>`;
  const text = `${greeting}\n\n${body}\n\n${action}: ${url}\n\n${footer}\n\nStories Book`;
  return { to, subject, html, text };
}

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
