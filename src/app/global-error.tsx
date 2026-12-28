"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#faf7f2",
          color: "#1a1917",
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif',
        }}
      >
        <div
          style={{
            maxWidth: "440px",
            width: "100%",
            backgroundColor: "#ffffff",
            border: "1px solid #e6dfd4",
            borderRadius: "24px",
            padding: "28px",
            display: "grid",
            gap: "16px",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 600, color: "#1f6b3a" }}>Tomeband</div>
          <h1 style={{ margin: 0, fontSize: "24px", lineHeight: 1.2 }}>
            Could not open this screen
          </h1>
          <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.6, color: "#5c5852" }}>
            Try reloading below. If you opened this link inside Telegram or another in-app browser, tap the menu and choose Open in Chrome or Safari.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", paddingTop: "4px" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "48px",
                padding: "0 22px",
                borderRadius: "999px",
                border: "none",
                backgroundColor: "#1f6b3a",
                color: "#ffffff",
                fontSize: "16px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  window.localStorage.removeItem("tomeband_active_session_v2");
                } catch {
                  // ignore
                }
                window.location.href = "/";
              }}
              style={{
                minHeight: "48px",
                padding: "0 18px",
                borderRadius: "999px",
                border: "1px solid #e6dfd4",
                backgroundColor: "#ede8df",
                color: "#1a1917",
                fontSize: "15px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Open Home
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
