"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  downloadQr,
  QR_FORMAT_LABELS,
  QR_FORMAT_ORDER,
  type QrFormat,
} from "@/lib/qr-codes/export";
import { cn } from "@/lib/utils";
import type { QrErrorCorrection } from "@/lib/qr-codes/types";
import { Download, Loader2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

type QrPreviewProps = {
  value: string;
  fgColor?: string;
  bgColor?: string;
  margin?: number;
  errorCorrection?: QrErrorCorrection;
  /** Base filename (without extension) for downloads. */
  filename?: string;
  className?: string;
  /** Hide the download buttons (e.g. inline list thumbnails). */
  hideDownloads?: boolean;
  size?: number;
};

export default function QrPreview({
  value,
  fgColor = "#000000",
  bgColor = "#FFFFFF",
  margin = 2,
  errorCorrection = "M",
  filename = "qr-code",
  className,
  hideDownloads = false,
  size = 240,
}: QrPreviewProps) {
  const [svg, setSvg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<QrFormat | null>(null);
  const hasValue = value.trim().length > 0;

  useEffect(() => {
    let cancelled = false;
    if (!value.trim()) {
      return;
    }
    QRCode.toString(value, {
      type: "svg",
      margin,
      errorCorrectionLevel: errorCorrection,
      color: { dark: fgColor, light: bgColor },
    })
      .then((out) => {
        if (!cancelled) {
          setSvg(out);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Fehler");
      });
    return () => {
      cancelled = true;
    };
  }, [value, fgColor, bgColor, margin, errorCorrection]);

  async function handleDownload(format: QrFormat) {
    if (!value.trim()) return;
    setBusy(format);
    setError(null);
    try {
      await downloadQr(
        { value, fgColor, bgColor, margin, errorCorrection },
        format,
        filename,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Download fehlgeschlagen");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <div
        className="rounded-md border border-border p-3"
        style={{ background: bgColor, width: size + 24, height: size + 24 }}
      >
        {!hasValue ? (
          <div className="flex h-full w-full items-center justify-center text-center text-xs text-muted-foreground">
            Ziel-URL eingeben…
          </div>
        ) : error ? (
          <div className="flex h-full w-full items-center justify-center text-center text-xs text-destructive">
            {error}
          </div>
        ) : svg ? (
          <div
            className="h-full w-full [&>svg]:h-full [&>svg]:w-full"
            // qrcode emits a static, self-contained SVG string we control the inputs to.
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-center text-xs text-muted-foreground">
            Ziel-URL eingeben…
          </div>
        )}
      </div>

      {!hideDownloads && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={!hasValue || !svg || busy !== null}>
              {busy ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Download className="mr-1.5 h-4 w-4" />
              )}
              {busy ? `${busy.toUpperCase()}…` : "Download"}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center">
            <DropdownMenuLabel>Format wählen</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {QR_FORMAT_ORDER.map((format) => (
              <DropdownMenuItem key={format} onSelect={() => handleDownload(format)}>
                {QR_FORMAT_LABELS[format]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
