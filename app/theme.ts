import themeTokens from "./theme.json";

export { themeTokens };

function declarations(tokens: (typeof themeTokens)["light"] | (typeof themeTokens)["dark"]) {
  return Object.entries(tokens).map(([name, value]) => `  --${name}: ${value};`).join("\n");
}

export const themeStyles = `:root {\n${declarations(themeTokens.light)}\n  color-scheme: light;\n}\n:root[data-theme="dark"] {\n${declarations(themeTokens.dark)}\n  color-scheme: dark;\n}`;

export const themeInitScript = `(() => {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  let theme = systemTheme;
  try {
    const savedTheme = window.localStorage.getItem("brandlens-theme");
    if (savedTheme === "light" || savedTheme === "dark") theme = savedTheme;
  } catch {}
  root.dataset.theme = theme;
  const color = getComputedStyle(root).getPropertyValue("--bg").trim();
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor && color) themeColor.setAttribute("content", color);
})();`;
