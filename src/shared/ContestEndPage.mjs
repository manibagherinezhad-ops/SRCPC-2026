import { createElement } from "react";

export function ContestEndPage({ logo = "/art/brand-color.webp" } = {}) {
  return createElement("main", { className: "contest-end-page" },
    createElement("section", { id: "end-screen", "aria-labelledby": "contest-ended-heading" },
      createElement("img", { src: logo, alt: "SRCPC" }),
      createElement("h1", { id: "contest-ended-heading" }, "آفرین، خسته نباشید!"),
      createElement("p", null, "مسابقه به پایان رسید. ممنون که در SRCPC شرکت کردید."),
    ),
  );
}
