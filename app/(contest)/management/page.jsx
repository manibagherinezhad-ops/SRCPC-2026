import { redirect } from "next/navigation";
import { readContestState } from "../contest-state";

export default async function ManagementPage() {
  const state = await readContestState();
  if (!state?.me?.admin) redirect("/");
  return null;
}
