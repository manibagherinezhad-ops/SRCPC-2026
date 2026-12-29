const keywords = new Set(
  "int long double float char bool void auto const static unsigned signed short return if else for while do break continue switch case default struct class public private protected using namespace std template typename new delete true false nullptr include define import from as def lambda yield in is not and or pass with try except finally raise async await None True False global nonlocal assert del elif print input range len list map sorted enumerate zip sum min max cin cout scanf printf main self let var function package func defer select go chan type interface println match mut impl trait pub fn enum use loop nil null".split(" "),
);

const pythonTokens = /#[^\n]*|\b(?:r|f|b|u|rf|fr)?(?:"""[\s\S]*?"""|'''[\s\S]*?''')|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|[^\s]/gi;
const otherTokens = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z_][A-Za-z_0-9]*|\d+(?:\.\d+)?|[^\s]/g;

export function fingerprint(source, language) {
  const python = language === "python3";
  const names = new Map();
  const window = [];
  const hashes = new Set();
  let greatest = 0;
  for (const [raw] of source.matchAll(python ? pythonTokens : otherTokens)) {
    if (python ? raw.startsWith("#") : raw.startsWith("//") || raw.startsWith("/*")) continue;
    let token = raw;
    if (/^[A-Za-z_]\w*$/.test(token) && !keywords.has(token)) {
      if (!names.has(token)) names.set(token, "v" + names.size);
      token = names.get(token);
    }
    window.push(token);
    if (window.length < 5) continue;
    const hash = hashTokens(window);
    window.shift();
    if (hashes.size < 512 || hash < greatest) {
      hashes.add(hash);
      if (hashes.size > 512) hashes.delete(greatest);
      if (hashes.size === 512) greatest = Math.max(...hashes);
    }
  }
  if (!hashes.size && window.length) hashes.add(hashTokens(window));
  return hashes;
}

function hashTokens(tokens) {
  const text = tokens.join("\x1f");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

export function similarityPercent(reference, submission) {
  const total = reference.size + submission.size;
  if (!total) return null;
  let overlap = 0;
  for (const hash of submission) if (reference.has(hash)) overlap++;
  return Math.round(200 * overlap / total);
}
