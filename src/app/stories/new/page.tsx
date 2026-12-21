import { redirect } from "next/navigation";

/** The New Story form lives in a drawer on the Stories page. */
export default function Page() {
  redirect("/stories?new");
}
