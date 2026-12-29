(() => {
  const root = document.documentElement;
  let savedTheme;
  try {
    savedTheme = localStorage.getItem("srcpc:theme");
    if (!localStorage.getItem("orbit:introduced")) root.classList.add("first-visit");
  } catch {}
  root.dataset.theme = savedTheme === "dark" || savedTheme === "light"
    ? savedTheme
    : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})();
