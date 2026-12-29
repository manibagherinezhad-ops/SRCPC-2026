"use client";
import React, { useState, useEffect } from "react";
export function ThemeToggle() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || "light");
    const media = matchMedia("(prefers-color-scheme: dark)");
    const change = () => {
      try {
        if (localStorage.getItem("srcpc:theme")) return;
      } catch {
      }
      const next = media.matches ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      setTheme(next);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("srcpc:theme", next);
    } catch {
    }
    setTheme(next);
  }
  return <button className="theme-toggle" type="button" aria-label="حالت تاریک" aria-pressed={theme === "dark"} title={theme === "dark" ? "تغییر به حالت روشن" : "تغییر به حالت تاریک"} onClick={toggle}><svg className="pixel-theme-icon" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" focusable="false">{theme === "dark" ? <><path d="M11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 4h3v3H4zM17 4h3v3h-3zM4 17h3v3H4zM17 17h3v3h-3z" /><path d="M9 7h6v2h2v6h-2v2H9v-2H7V9h2z" /><path className="pixel-icon-shine" d="M9 9h4v2H9zM9 11h2v2H9z" /></> : <><path d="M10 2h6v2h-4v2h-2v6h2v2h2v2h6v-2h2v4h-2v2h-4v2H8v-2H4v-2H2v-8h2V6h2V4h4z" /><path className="pixel-icon-shine" d="M6 8h2v6H6zM8 14h2v2H8z" /><path className="pixel-icon-star" d="M19 3h2v2h2v2h-2v2h-2V7h-2V5h2z" /></>}</svg></button>;
}
