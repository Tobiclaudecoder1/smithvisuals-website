"use client";

import { useEffect } from "react";

// Catches errors thrown in the root layout itself. It replaces the whole
// document, so globals.css is not guaranteed to be loaded — keep styling inline.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="de">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily:
            "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          background: "#fff",
          color: "#2D3C4B",
          padding: "1.5rem",
        }}
      >
        <main style={{ maxWidth: "32rem", textAlign: "center" }}>
          <p
            style={{
              fontSize: "0.75rem",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#F57A26",
              fontWeight: 600,
            }}
          >
            Fehler
          </p>
          <h1
            style={{
              marginTop: "0.75rem",
              fontSize: "1.75rem",
              fontWeight: 700,
              lineHeight: 1.15,
            }}
          >
            Es ist ein unerwarteter Fehler aufgetreten
          </h1>
          <p style={{ marginTop: "0.75rem", color: "rgba(45,60,75,0.7)" }}>
            Bitte laden Sie die Seite neu. Sollte das Problem bestehen bleiben,
            versuchen Sie es später erneut.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1.5rem",
              border: "none",
              borderRadius: "0.5rem",
              background: "#2D3C4B",
              color: "#fff",
              padding: "0.75rem 1.5rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Erneut versuchen
          </button>
        </main>
      </body>
    </html>
  );
}
