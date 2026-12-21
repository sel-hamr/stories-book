// Payzone sends the Parent back with a POST (an encrypted status we don't need: the callback is
// what records the payment). 303 lands them, with a GET, on the page they paid from, on our own
// origin only.
function back(request: Request): Response {
  const url = new URL(request.url);
  const to = url.searchParams.get("to") ?? "/account";
  const path = /^\/(?![/\\])/.test(to) ? to : "/account";
  return Response.redirect(new URL(path, process.env.BETTER_AUTH_URL ?? url.origin), 303);
}

export const POST = back;
export const GET = back;
