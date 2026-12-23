import { ImageResponse } from "next/og";

export const alt =
  "Enrique Becerra (ModLovelace) | Ingeniero de Soluciones & Tech Lead";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0d110f",
          padding: "80px",
          fontFamily: "system-ui, -apple-system, sans-serif",
          color: "#f4f6f4",
          border: "1px solid #1e2823",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "20px",
            color: "#9aa59f",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor: "#10b981",
            }}
          />
          <span>modlovelace.com</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "72px",
              fontWeight: "700",
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            Enrique Becerra
          </div>
          <div
            style={{
              width: "72px",
              height: "4px",
              backgroundColor: "#10b981",
            }}
          />
          <div
            style={{
              fontSize: "28px",
              color: "#10b981",
              fontWeight: "600",
            }}
          >
            Ingeniero de Soluciones &amp; Tech Lead · Mobile, Web &amp; Desktop
          </div>
          <div
            style={{
              fontSize: "22px",
              color: "#9aa59f",
              maxWidth: "960px",
              lineHeight: "1.45",
            }}
          >
            Arquitectura de Software · Liderazgo de Equipos · Open Source &amp; I+D
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1e2823",
            paddingTop: "24px",
            fontSize: "18px",
            color: "#7f8c85",
          }}
        >
          <span>modlovelace.com · lab.modlovelace.com</span>
          <span>github.com/ModLovelace</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
