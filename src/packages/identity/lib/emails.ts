import type { EmailMessage } from "../../email/index";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

interface LinkEmail {
  to: string;
  subject: string;
  greeting: string;
  body: string;
  action: string;
  url: string;
  footer: string;
}

// Plain, inline-styled HTML: email clients ignore stylesheets. The text part carries the bare link.
function linkEmail({ to, subject, greeting, body, action, url, footer }: LinkEmail): EmailMessage {
  const href = escapeHtml(url);
  const html = `<div style="font-family:Arial,sans-serif;color:#14342a;line-height:1.6;max-width:520px">
<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(body)}</p>
<p><a href="${href}" style="display:inline-block;background:#1b4b3a;color:#f8f4ec;padding:12px 22px;border-radius:999px;text-decoration:none">${escapeHtml(action)}</a></p>
<p style="color:#5c6b62;font-size:13px">${escapeHtml(footer)}</p>
<p style="color:#5c6b62;font-size:13px">Stories Book</p>
</div>`;
  const text = `${greeting}\n\n${body}\n\n${action}: ${url}\n\n${footer}\n\nStories Book`;
  return { to, subject, html, text };
}

const IGNORE = "If you did not ask for this, you can ignore this email.";

export function verifyEmailMessage(to: string, name: string, url: string): EmailMessage {
  return linkEmail({
    to,
    subject: "Verify your email for Stories Book",
    greeting: `Hello ${name},`,
    body: "Confirm this email address to finish setting up your Stories Book Account.",
    action: "Verify my email",
    url,
    footer: `This link works for one hour. ${IGNORE}`,
  });
}

export function resetPasswordMessage(to: string, name: string, url: string): EmailMessage {
  return linkEmail({
    to,
    subject: "Reset your Stories Book password",
    greeting: `Hello ${name},`,
    body: "Someone asked to reset the password of your Stories Book Account.",
    action: "Choose a new password",
    url,
    footer: `This link works for one hour. ${IGNORE}`,
  });
}

export function approveEmailChangeMessage(
  to: string,
  name: string,
  newEmail: string,
  url: string,
): EmailMessage {
  return linkEmail({
    to,
    subject: "Approve the new email of your Stories Book Account",
    greeting: `Hello ${name},`,
    body: `You asked to change your Account email to ${newEmail}. Approve it here, then confirm from the new address.`,
    action: "Approve the change",
    url,
    footer: IGNORE,
  });
}
