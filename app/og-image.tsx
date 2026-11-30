import { ImageResponse } from "next/og";
import { themeTokens } from "./theme";

export function buildOgImage(title: string, eyebrow: string) {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: "64px 74px", flexDirection: "column", justifyContent: "space-between", color: themeTokens.light.text, background: themeTokens.light.bg, fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: 24, fontWeight: 700, letterSpacing: "-1px" }}><div style={{ display: "flex", width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 8, color: themeTokens.light["on-primary"], background: themeTokens.light.primary, fontSize: 29 }}>B<span style={{ color: themeTokens.light.accent }}>.</span></div>brandlens</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 930 }}><div style={{ color: themeTokens.light["accent-text"], fontSize: 17, fontWeight: 700, letterSpacing: "3px", textTransform: "uppercase" }}>{eyebrow}</div><div style={{ fontSize: 65, fontWeight: 600, letterSpacing: "-3px", lineHeight: 1.04 }}>{title}</div></div>
      <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 20, borderTop: `1px solid ${themeTokens.light.border}`, color: themeTokens.light["text-muted"], fontSize: 16 }}><span>Approved sources · Campaign assets · Reviewer approval</span><span>BrandLens</span></div>
    </div>,
    { width: 1200, height: 630 },
  );
}
