import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const themes = JSON.parse(readFileSync(resolve("app/theme.json"), "utf8"));

function rgb(hex) {
  const value = hex.slice(1);
  if (!/^[\da-fA-F]{6}$/.test(value)) throw new Error(`Unsupported theme color: ${hex}`);
  return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255);
}

function luminance(hex) {
  const [red, green, blue] = rgb(hex).map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const checks = [];
const neutralSurfaces = ["bg", "surface", "surface-alt"];
const textTokens = ["text", "text-muted", "accent-text", "primary", "success", "warning", "danger", "info"];

for (const theme of ["light", "dark"]) {
  for (const foreground of textTokens) {
    for (const background of neutralSurfaces) {
      checks.push([theme, foreground, background, 4.5, "text"]);
    }
  }
  for (const background of neutralSurfaces) {
    checks.push([theme, "border", background, 3, "visible boundary"]);
    checks.push([theme, "accent", background, 3, "focus ring / UI accent"]);
  }
  checks.push([theme, "on-primary", "primary", 4.5, "primary button label"]);
  checks.push([theme, "on-primary", "primary-hover", 4.5, "primary hover label"]);
  checks.push([theme, "on-accent", "accent", 4.5, "accent button label"]);
}

let failed = false;
console.log("Theme | Foreground / background | Ratio | Minimum | Result");
console.log("--- | --- | ---: | ---: | ---");
for (const [theme, foregroundKey, backgroundKey, minimum, role] of checks) {
  const tokens = themes[theme];
  const foreground = tokens[foregroundKey];
  const background = tokens[backgroundKey];
  if (!foreground || !background) throw new Error(`Missing ${theme} token for ${role}: ${foregroundKey}/${backgroundKey}`);
  const ratio = contrast(foreground, background);
  const passed = ratio >= minimum;
  if (!passed) failed = true;
  console.log(`${theme} | ${role}: ${foregroundKey} / ${backgroundKey} | ${ratio.toFixed(2)}:1 | ${minimum.toFixed(1)}:1 | ${passed ? "PASS" : "FAIL"}`);
}

if (failed) process.exitCode = 1;
