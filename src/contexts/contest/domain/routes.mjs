const paths = {
  arena: "/",
  submissions: "/submissions",
  standings: "/standings",
  admin: "/management",
};

export function contestView(pathname) {
  return Object.keys(paths).find(view => paths[view] === pathname) ?? "arena";
}

export function contestHref(view, teamHint) {
  const pathname = paths[view];
  return teamHint ? { pathname, query: { team: teamHint } } : pathname;
}
