import { redirect } from "next/navigation";
import { currentAccount } from "../packages/identity/server";
import { HomePage } from "../packages/landing/index";

export default async function Page() {
  // A signed-in visitor has no use for the marketing page; send them to their account.
  if (await currentAccount()) redirect("/account");
  return <HomePage />;
}
