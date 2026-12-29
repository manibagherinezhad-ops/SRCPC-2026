// Final results of the on-site contest of 26 November 2026, from the published
// results table. Used only for that contest, and only while the server has no
// points of its own (the local database was started without the submissions).
const LAST_START = Date.parse("2026-12-01T00:00:00Z");

// id, name, score, place on the round (0 to 1): the eight on the inner orbits
// are spread evenly and the five outside sit in their gaps, so names do not meet.
const TEAMS = [
  ["idk", "IDK", 800, 0],
  ["pamara", "Pamara", 800, 0.25],
  ["pigeon", "کفتر کاکل به سر", 800, 0.5],
  ["altf4", "Alt+F4", 800, 0.75],
  ["sal", "SAL", 700, 0.875],
  ["alberta-jade", "Alberta Jade", 600, 0.375],
  ["tle", "TLE", 600, 0.125],
  ["ologn", "O(logn)", 600, 0.625],
  ["nothing", "Nothing", 300, 0.8125],
  ["iliya", "iliya", 300, 0.4375],
  ["re", "RE", 200, 0.1875],
  ["free-listener", "مستمع آزاد", 100, 0.9375],
  ["matikan", "ماتیکان", 100, 0.5625],
];

const totals = [...new Set(TEAMS.map(([, , total]) => total))];

// Teams with the same score share a place (1, 1, 1, 1, 5) and a colour.
export const FINAL_RESULTS = TEAMS.map(([id, name, total, place]) => ({
  id, name, total, place,
  rank: TEAMS.findIndex((team) => team[2] === total) + 1,
  tier: totals.indexOf(total) + 1,
}));

export const hasFinalResults = (contestStart) => contestStart < LAST_START;
