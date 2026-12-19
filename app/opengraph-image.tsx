import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";
export const alt = `${SITE.name} aircraft and turbine spare parts`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OG() {
  return new ImageResponse(
    (<div style={{ width: "100%", height: "100%", background: "#142d4e", color: "#fff", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, borderLeft: "24px solid #f08a24" }}>
      <div style={{ fontSize: 84, fontWeight: 800 }}>{SITE.name}</div>
      <div style={{ fontSize: 40, marginTop: 24, color: "#cfe0f1" }}>Aircraft, turbine and engine spare parts, quoted to the part number</div>
      <div style={{ fontSize: 28, marginTop: 48, color: "#f08a24" }}>Houston, Texas · Request a quote</div>
    </div>), size);
}
