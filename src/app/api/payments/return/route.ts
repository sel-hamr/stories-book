// Payzone sends the Parent back with a POST (an encrypted status we don't need: the callback is
// what records the payment). 303 lands them, with a GET, on the page they paid from, on our own
// origin only.
function back(request: Request): Response {
  const requested = new URL(request.url);
  const origin = new URL(process.env.BETTER_AUTH_URL ?? requested.origin).origin;
  const to = new URL(requested.searchParams.get("to") ?? "/account", origin);
  const target = to.origin === origin ? to : new URL("/account", origin);
  return Response.redirect(target, 303);
}

export const POST = back;
export const GET = back;
