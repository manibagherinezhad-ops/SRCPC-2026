// Letters that people type differently from how the title is written.
const SAME = { "ي": "ی", "ك": "ک", "آ": "ا", "أ": "ا", "إ": "ا", "ة": "ه", "ø": "o", "$": "s" };
const DROPPED = /['’‘`\u200c\u064b-\u0652]/u;

// Simplified text plus, for each of its characters, the position it came from.
function simplify(text, lettersOnly) {
  let simple = "";
  const from = [];
  for (let i = 0; i < text.length; i++) {
    const lower = text[i].toLowerCase();
    if (DROPPED.test(lower)) continue;
    const character = SAME[lower] ?? lower.normalize("NFD")[0];
    if (lettersOnly && !/[\p{L}\p{N}]/u.test(character)) continue;
    simple += character;
    from.push(i);
  }
  return { simple, from };
}

function findIn(text, needle, lettersOnly) {
  const { simple, from } = simplify(text, lettersOnly);
  const at = simple.indexOf(needle);
  return at < 0 ? null : [from[at], from[at + needle.length - 1] + 1];
}

// Where the needle shows in a field. A match on the Persian name marks the whole Latin one.
function inField(text, persian, needle, lettersOnly) {
  return findIn(text, needle, lettersOnly)
    ?? (persian && findIn(persian, needle, lettersOnly) ? [0, text.length] : null);
}

// Every word has to appear in the title or the artist. A longer query also
// matches with spacing ignored, so "my life" finds "m y . l i f e".
export function searchTracks(tracks, query) {
  const words = simplify(query).simple.split(/\s+/).filter(Boolean);
  const joined = simplify(query, true).simple;
  if (!words.length) return null;
  const results = [];
  tracks.forEach((track, index) => {
    let hits = words.map(word => ({
      title: inField(track.title, track.titleFa, word),
      artist: inField(track.artist, track.artistFa, word),
    }));
    if (!hits.every(hit => hit.title || hit.artist)) {
      if (joined.length < 4) return;
      const hit = {
        title: inField(track.title, track.titleFa, joined, true),
        artist: inField(track.artist, track.artistFa, joined, true),
      };
      if (!hit.title && !hit.artist) return;
      hits = [hit];
    }
    results.push({ index, title: hits.map(hit => hit.title).filter(Boolean), artist: hits.map(hit => hit.artist).filter(Boolean) });
  });
  return results;
}
