import { readFile, rm, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ContestEndPage } from "../src/shared/ContestEndPage.mjs";

const read = (path, encoding) => readFile(new URL(path, import.meta.url), encoding);
const [css, logo, regularFont, blackFont] = await Promise.all([
  read("../src/contest-end.css", "utf8"),
  read("../public/art/brand-color.webp", "base64"),
  read("../public/fonts/YekanBakh-Regular.woff", "base64"),
  read("../public/fonts/YekanBakh-Black.woff", "base64"),
]);

const content = renderToStaticMarkup(
  createElement(ContestEndPage, { logo: `data:image/webp;base64,${logo}` }),
);

await writeFile(new URL("../deploy/contest-end-502.html", import.meta.url), `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SRCPC 2026</title>
<style>
@font-face { font-family: YekanBakh; src: url(data:font/woff;base64,${regularFont}) format("woff"); font-weight: 400; font-display: swap; }
@font-face { font-family: YekanBakh; src: url(data:font/woff;base64,${blackFont}) format("woff"); font-weight: 900; font-display: swap; }
body { margin: 0; }
${css}
</style>
</head>
<body>
${content}
</body>
</html>
`, "utf8");

await rm(new URL("../public/contest-end-502.html", import.meta.url), { force: true });
