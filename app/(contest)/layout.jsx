import Root from "../../src/Root";
import { readContestState } from "./contest-state";

export const dynamic = "force-dynamic";

export default async function ContestLayout({ children }) {
  const state = await readContestState();
  return (
    <>
      {children}
      <Root initialState={state} />
    </>
  );
}
