import { ImageResponse } from "next/og";
export const alt = "YOUR SHOE BRAND: wholesale footwear for retailers and distributors"; export const size = { width: 1200, height: 630 }; export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "linear-gradient(135deg,#0a0a0c,#1c1c24)", color: "#f3f2ee" }}>
    <div style={{ display: "flex", fontSize: 28, letterSpacing: 8, color: "#d4b97f" }}>YOUR SHOE BRAND</div>
    <div style={{ display: "flex", fontSize: 84, lineHeight: 1.05 }}>Premium Footwear. Wholesale Prices. Built for Business.</div>
    <div style={{ display: "flex", fontSize: 30, color: "#a2a3ab" }}>B2B footwear for retailers, wholesalers and distributors</div></div>, size);
}
